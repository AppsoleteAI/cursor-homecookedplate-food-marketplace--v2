-- Offering id on a charitable gift, so the Charitable chip can find that plate or listing.
-- Leave area_offers_and_charitable_gifts.sql unrun.

alter table public.charitable_gifts
  add column if not exists listing_id text;

alter table public.charitable_gifts
  drop constraint if exists charitable_gifts_listing_id_len;

alter table public.charitable_gifts
  add constraint charitable_gifts_listing_id_len
  check (listing_id is null or char_length(listing_id) between 1 and 80);
