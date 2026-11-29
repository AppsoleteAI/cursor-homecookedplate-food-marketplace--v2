import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { protectedProcedure, publicProcedure } from '../../create-context';
import { decode } from 'base64-arraybuffer';
import { mediaFrameSource, scanVideo } from '../../../lib/image-security';
import { buyerPremiumCovers, platemakerMayEnter } from '../../../lib/trial-access';
import { foodReviewLinkClip, storedMealVideoAddress } from '@/lib/food-review-clips';
import { auditTextField } from '../../../lib/text-audit';
import { missingColumn, notifyModerators } from '../../../lib/content-moderation';
import { loadPublicProfiles } from '../../../lib/public-profiles';

async function membershipProfile(admin: { from: (table: string) => any }, userId: string) {
  const withDates = 'username, role, membership_tier, trial_ends_at, stripe_subscription_id, apple_original_transaction_id, apple_expires_at, apple_revoked_at, google_purchase_token, google_expires_at';
  const first = await admin.from('profiles').select(withDates).eq('id', userId).maybeSingle();
  if (first.error && /apple_expires_at|apple_revoked_at|google_expires_at/.test(first.error.message || '')) {
    return admin.from('profiles')
      .select('username, role, membership_tier, trial_ends_at, stripe_subscription_id, apple_original_transaction_id, google_purchase_token')
      .eq('id', userId)
      .maybeSingle();
  }
  return first;
}

function missingTable(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  return error.code === 'PGRST205' || error.code === '42P01' || /food_review_clips/i.test(error.message ?? '') || /schema cache/i.test(error.message ?? '');
}

export const listClipsProcedure = publicProcedure
  .input(z.object({ metroArea: z.string().optional() }).optional())
  .query(async ({ ctx }) => {
  let listed = await ctx.supabaseAdmin
    .from('food_review_clips')
    .select('id, user_id, meal_name, author, role, video_url, poster_url, duration_seconds, created_at, hidden')
    .order('created_at', { ascending: false })
    .limit(50);
  if (listed.error && missingColumn(listed.error.message, 'hidden')) {
    listed = await ctx.supabaseAdmin
      .from('food_review_clips')
      .select('id, user_id, meal_name, author, role, video_url, poster_url, duration_seconds, created_at')
      .order('created_at', { ascending: false })
      .limit(50) as typeof listed;
  }
  const { data, error } = listed;
  if (error) {
    if (missingTable(error)) return [];
    console.error('[Clips] List failed:', error.message);
    return [];
  }
  const rows = (data || []) as {
    id: string;
    user_id: string;
    meal_name: string;
    author: string;
    role: 'platemaker' | 'platetaker';
    video_url: string;
    poster_url: string | null;
    duration_seconds: number;
    created_at: string;
    hidden?: boolean;
  }[];
  const profiles = await loadPublicProfiles(ctx.supabaseAdmin, rows.map((row) => row.user_id));
  return rows.flatMap((row) => {
    if (row.hidden === true) return [];
    return [{
      id: row.id,
      userId: row.user_id,
      mealName: row.meal_name,
      author: row.author,
      authorImage: profiles.get(row.user_id)?.profile_image || '',
      role: row.role,
      videoUri: row.video_url,
      posterUri: row.poster_url || '',
      durationSeconds: row.duration_seconds,
      createdAt: row.created_at,
      counts: { smile: 0, heart: 0, star: 0 },
      reactionsByUser: {},
    }];
  });
});

export const publishClipProcedure = protectedProcedure
  .input(z.object({
    mealName: z.string().min(1).max(80),
    base64Data: z.string().min(20),
    mimeType: z.string().min(3).max(80),
    durationSeconds: z.number().int().positive().max(20),
    posterUri: z.string().max(500).optional(),
  }))
  .mutation(async ({ input, ctx }) => {
    const { data: profile } = await membershipProfile(ctx.supabaseAdmin, ctx.userId);
    const cookMayPost = profile?.role === 'platemaker' && platemakerMayEnter(profile);
    const buyerMayPost = Boolean(profile && buyerPremiumCovers(profile));
    if (!profile || (!cookMayPost && !buyerMayPost)) {
      throw new TRPCError({ code: 'FORBIDDEN', message: 'Posting a clip is for a premium membership.' });
    }
    const mealNameScan = await auditTextField(ctx.supabaseAdmin, ctx.userId, 'clip_meal_name', input.mealName);
    if (mealNameScan.blocked || !mealNameScan.value) {
      throw new TRPCError({ code: 'BAD_REQUEST', message: 'That meal name cannot be posted.' });
    }

    const arrayBuffer = decode(input.base64Data);
    const scanResult = await scanVideo(
      arrayBuffer,
      input.mimeType,
      ctx.ai,
      ctx.media ? mediaFrameSource(ctx.media) : undefined,
    );
    if (!scanResult.allowed) {
      throw new TRPCError({ code: 'BAD_REQUEST', message: scanResult.reason ?? 'That clip did not pass the video check.' });
    }

    const extension = input.mimeType.includes('quicktime') ? 'mov' : 'mp4';
    const fileName = `${ctx.userId}/clips/${Date.now()}.${extension}`;
    const uploaded = await ctx.supabaseAdmin.storage.from('meal-media').upload(fileName, arrayBuffer, {
      contentType: input.mimeType,
      upsert: false,
    });
    if (uploaded.error) {
      throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'The clip could not be stored.' });
    }
    const publicUrl = ctx.supabaseAdmin.storage.from('meal-media').getPublicUrl(fileName).data.publicUrl;
    const id = `clip-${Date.now()}`;
    const role = profile.role === 'platemaker' ? 'platemaker' : 'platetaker';
    const { error } = await ctx.supabaseAdmin.from('food_review_clips').insert({
      id,
      user_id: ctx.userId,
      meal_name: mealNameScan.value,
      author: profile.username || 'Cook',
      role,
      video_url: publicUrl,
      poster_url: input.posterUri?.startsWith('https://') ? input.posterUri : null,
      duration_seconds: input.durationSeconds,
    });
    if (error) {
      if (missingTable(error)) {
        throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'The shared clip timeline is not on this kitchen yet.' });
      }
      throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'The clip could not be posted.' });
    }
    return {
      id,
      userId: ctx.userId,
      mealName: mealNameScan.value,
      author: profile.username || 'Cook',
      role,
      videoUri: publicUrl,
      posterUri: input.posterUri?.startsWith('https://') ? input.posterUri : '',
      durationSeconds: input.durationSeconds,
      createdAt: new Date().toISOString(),
      counts: { smile: 0, heart: 0, star: 0 },
      reactionsByUser: {},
    };
  });

export const publishClipLinkProcedure = protectedProcedure
  .input(z.object({
    mealName: z.string().min(1).max(80),
    videoUrl: z.string().min(12).max(500),
  }))
  .mutation(async ({ input, ctx }) => {
    const link = foodReviewLinkClip(input.videoUrl);
    if (!link) {
      throw new TRPCError({ code: 'BAD_REQUEST', message: 'Paste a YouTube, Facebook, TikTok, or Reddit link.' });
    }
    const { data: profile } = await membershipProfile(ctx.supabaseAdmin, ctx.userId);
    const cookMayPost = profile?.role === 'platemaker' && platemakerMayEnter(profile);
    const buyerMayPost = Boolean(profile && buyerPremiumCovers(profile));
    if (!profile || (!cookMayPost && !buyerMayPost)) {
      throw new TRPCError({ code: 'FORBIDDEN', message: 'Posting a clip is for a premium membership.' });
    }
    const id = `clip-${Date.now()}`;
    const role = profile.role === 'platemaker' ? 'platemaker' : 'platetaker';
    const mealNameScan = await auditTextField(ctx.supabaseAdmin, ctx.userId, 'clip_meal_name', input.mealName);
    if (mealNameScan.blocked || !mealNameScan.value) {
      throw new TRPCError({ code: 'BAD_REQUEST', message: 'That meal name cannot be posted.' });
    }
    const mealName = mealNameScan.value;
    const { error } = await ctx.supabaseAdmin.from('food_review_clips').insert({
      id,
      user_id: ctx.userId,
      meal_name: mealName,
      author: profile.username || 'Cook',
      role,
      video_url: link.videoUri,
      poster_url: link.posterUri.startsWith('https://') ? link.posterUri : null,
      duration_seconds: 20,
    });
    if (error) {
      if (missingTable(error)) {
        throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'The shared clip timeline is not on this kitchen yet.' });
      }
      throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'The clip could not be posted.' });
    }
    return {
      id,
      userId: ctx.userId,
      mealName,
      author: profile.username || 'Cook',
      role,
      videoUri: link.videoUri,
      posterUri: link.posterUri,
      durationSeconds: 20,
      durationMeasured: false as const,
      createdAt: new Date().toISOString(),
      counts: { smile: 0, heart: 0, star: 0 },
      reactionsByUser: {},
    };
  });

export const publishStoredClipProcedure = protectedProcedure
  .input(z.object({
    mealName: z.string().min(1).max(80),
    videoUrl: z.string().min(12).max(500),
    durationSeconds: z.number().int().positive().max(20),
    posterUri: z.string().max(500).optional(),
  }))
  .mutation(async ({ input, ctx }) => {
    if (!storedMealVideoAddress(input.videoUrl, ctx.userId)) {
      throw new TRPCError({ code: 'BAD_REQUEST', message: 'That video is not stored for this account.' });
    }
    const { data: profile } = await membershipProfile(ctx.supabaseAdmin, ctx.userId);
    const cookMayPost = profile?.role === 'platemaker' && platemakerMayEnter(profile);
    const buyerMayPost = Boolean(profile && buyerPremiumCovers(profile));
    if (!profile || (!cookMayPost && !buyerMayPost)) {
      throw new TRPCError({ code: 'FORBIDDEN', message: 'Posting a clip is for a premium membership.' });
    }
    const mealNameScan = await auditTextField(ctx.supabaseAdmin, ctx.userId, 'clip_meal_name', input.mealName);
    if (mealNameScan.blocked || !mealNameScan.value) {
      throw new TRPCError({ code: 'BAD_REQUEST', message: 'That meal name cannot be posted.' });
    }
    const id = `clip-${Date.now()}`;
    const role = profile.role === 'platemaker' ? 'platemaker' : 'platetaker';
    const poster = input.posterUri?.startsWith('https://') ? input.posterUri : null;
    const { error } = await ctx.supabaseAdmin.from('food_review_clips').insert({
      id,
      user_id: ctx.userId,
      meal_name: mealNameScan.value,
      author: profile.username || 'Cook',
      role,
      video_url: input.videoUrl,
      poster_url: poster,
      duration_seconds: input.durationSeconds,
    });
    if (error) {
      if (missingTable(error)) {
        throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'The shared clip timeline is not on this kitchen yet.' });
      }
      throw new TRPCError({ code: 'INTERNAL_SERVER_ERROR', message: 'The clip could not be posted.' });
    }
    return {
      id,
      userId: ctx.userId,
      mealName: mealNameScan.value,
      author: profile.username || 'Cook',
      role,
      videoUri: input.videoUrl,
      posterUri: poster || '',
      durationSeconds: input.durationSeconds,
      createdAt: new Date().toISOString(),
      counts: { smile: 0, heart: 0, star: 0 },
      reactionsByUser: {},
    };
  });

export const reportClipProcedure = protectedProcedure
  .input(z.object({ clipId: z.string().min(1).max(80) }))
  .mutation(async ({ input, ctx }) => {
    const clip = await ctx.supabaseAdmin
      .from('food_review_clips')
      .select('id, user_id, meal_name')
      .eq('id', input.clipId)
      .maybeSingle();
    if (clip.error || !clip.data) {
      throw new TRPCError({ code: 'NOT_FOUND', message: 'That clip is not on the timeline.' });
    }
    if (clip.data.user_id === ctx.userId) {
      throw new TRPCError({ code: 'FORBIDDEN', message: 'You cannot report your own clip.' });
    }
    const saved = await ctx.supabaseAdmin.from('content_reports').insert({
      reporter_id: ctx.userId,
      target_type: 'clip',
      target_id: input.clipId,
      status: 'pending',
    });
    if (saved.error) {
      throw new TRPCError({ code: 'PRECONDITION_FAILED', message: 'This report was not saved. The moderator queue is not on this kitchen yet.' });
    }
    await ctx.supabaseAdmin.from('food_review_clips').update({ hidden: true }).eq('id', input.clipId);
    await notifyModerators(ctx.supabaseAdmin, ctx.userId, {
      title: 'Clip report',
      body: `A clip for ${clip.data.meal_name || 'a plate'} is waiting for a moderator.`,
    });
    return { reported: true };
  });
