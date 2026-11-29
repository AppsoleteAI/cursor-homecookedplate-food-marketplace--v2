import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { scanImage } from '@/backend/lib/image-security';
import { clipAuthorPhoto } from '@/lib/food-review-clips';

const root = resolve(__dirname, '../..');
const read = (rel: string) => readFileSync(resolve(root, rel), 'utf8');

const JPEG = Uint8Array.from([
  0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10,
  0x4a, 0x46, 0x49, 0x46, 0x00, 0x01, 0x01, 0x00, 0x00, 0x01, 0x00, 0x01, 0x00, 0x00,
  0xff, 0xd9,
]);

const saved = 'https://example.supabase.co/storage/v1/object/public/profile-images/user-1/1.jpg';
const next = 'https://example.supabase.co/storage/v1/object/public/profile-images/user-1/2.jpg';
const other = 'https://example.supabase.co/storage/v1/object/public/profile-images/user-2/1.jpg';

function five(run: () => void) {
  for (let pass = 1; pass <= 5; pass += 1) run();
}

describe('profile avatar and clip photo', () => {
  it('stores a profile photo when the scanner is down', async () => {
    for (let pass = 1; pass <= 5; pass += 1) {
      const missing = await scanImage(JPEG.buffer, '', 'profile', 'image/jpeg');
      expect(missing.allowed).toBe(true);
      expect(missing.flags).toContain('NSFW_SCAN_UNAVAILABLE');
      const thrown = await scanImage(JPEG.buffer, '', 'profile', 'image/jpeg', {
        run: async () => {
          throw new Error('down');
        },
      });
      expect(thrown.allowed).toBe(true);
      const unsafe = await scanImage(JPEG.buffer, '', 'profile', 'image/jpeg', {
        run: async () => ({ response: 'UNSAFE' }),
      });
      expect(unsafe.allowed).toBe(false);
      expect(unsafe.flags).toContain('NSFW_DETECTED');
      const meal = await scanImage(JPEG.buffer, '', 'meal', 'image/jpeg');
      expect(meal.allowed).toBe(false);
    }
  });

  it('shows the live profile photo on the poster’s clips and the looked-up photo on someone else’s', () => {
    five(() => {
      expect(clipAuthorPhoto({
        userId: 'user-1',
        authorImage: saved,
        viewerId: 'user-1',
        viewerPhoto: saved,
      })).toBe(saved);
      expect(clipAuthorPhoto({
        userId: 'user-1',
        authorImage: saved,
        viewerId: 'user-1',
        viewerPhoto: next,
      })).toBe(next);
      expect(clipAuthorPhoto({
        userId: 'user-1',
        authorImage: saved,
        viewerId: 'user-1',
        viewerPhoto: '',
      })).toBeNull();
      expect(clipAuthorPhoto({
        userId: 'user-2',
        authorImage: other,
        viewerId: 'user-1',
        viewerPhoto: saved,
      })).toBe(other);
      expect(clipAuthorPhoto({
        userId: 'user-2',
        authorImage: '',
        viewerId: 'user-1',
        viewerPhoto: saved,
      })).toBeNull();
      expect(clipAuthorPhoto({})).toBeNull();
    });
  });

  it('uses one camera and library upload on both profile screens, and does not store the photo on the clip', () => {
    five(() => {
      const profile = read('app/(tabs)/profile.tsx');
      const edit = read('app/edit-profile.tsx');
      const clips = read('backend/trpc/routes/clips/route.ts');
      const feed = read('app/(tabs)/food-review-clips.tsx');
      expect(profile).toContain('Take Photo');
      expect(profile).toContain('Choose from Library');
      expect(profile).toContain('uploadProfile');
      expect(edit).toContain('Take Photo');
      expect(edit).toContain('Choose from Library');
      expect(edit).toContain('uploadProfile');
      expect(edit).not.toContain('photo-1494790108377-be9c29b29330');
      expect(edit).toContain('storedProfilePhoto(profileImage)');
      expect(clips).toContain('loadPublicProfiles');
      expect(clips).not.toContain('profile_image:');
      expect(feed).toContain('clipAuthorPhoto');
    });
  });
});
