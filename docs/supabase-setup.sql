-- ============================================================
-- Bloomify AI — Supabase setup (v2, hardened)
-- ------------------------------------------------------------
-- Jalankan di Supabase → SQL Editor. Selamat dijalankan berulang
-- (idempotent) untuk kebanyakan blok.
--
-- Perubahan v2 berbanding v1:
--   1. `profiles.role` DIBUANG — peranan hanya dari app_metadata
--      (tidak boleh diubah pengguna langsung)
--   2. Backfill profil untuk pengguna sedia ada
--   3. Had saiz & jenis fail pada bucket
--   4. Penjual mesti role=seller DAN aal=aal2 untuk baca resit
--   5. Tetamu diblok dari muat naik resit + kuota 5/24j
--   6. Trigger updated_at
-- ============================================================

-- ------------------------------------------------------------
-- 1. PROFIL  (tiada lajur role — sengaja)
-- ------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  whatsapp_consent boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Buang lajur role jika versi v1 sudah dijalankan
alter table public.profiles drop column if exists role;

-- Baca & kemas kini baris sendiri sahaja
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Tiada polisi INSERT/DELETE: pengguna tidak boleh cipta atau padam
-- baris profil sendiri. Hanya trigger (security definer) yang boleh.

revoke insert, delete on public.profiles from anon, authenticated;

-- updated_at automatik
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists profiles_touch_updated_at on public.profiles;
create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();

-- ------------------------------------------------------------
-- 2. TRIGGER: cipta profil untuk setiap pengguna baharu
-- ------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, phone, whatsapp_consent)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.raw_user_meta_data->>'phone', ''),
    coalesce((new.raw_user_meta_data->>'whatsapp_consent')::boolean, false)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ------------------------------------------------------------
-- 3. BACKFILL: profil untuk pengguna yang SUDAH wujud
--    (akaun ujian yang dicipta sebelum trigger ini)
-- ------------------------------------------------------------
insert into public.profiles (id, full_name, phone, whatsapp_consent)
select
  u.id,
  coalesce(u.raw_user_meta_data->>'full_name', ''),
  coalesce(u.raw_user_meta_data->>'phone', ''),
  coalesce((u.raw_user_meta_data->>'whatsapp_consent')::boolean, false)
from auth.users u
on conflict (id) do nothing;

-- ------------------------------------------------------------
-- 4. BANTUAN PERANAN & ASSURANCE
--    Peranan dibaca daripada JWT (app_metadata), bukan jadual.
-- ------------------------------------------------------------
create or replace function public.current_role()
returns text
language sql stable
as $$
  select coalesce(auth.jwt() -> 'app_metadata' ->> 'role', 'customer');
$$;

create or replace function public.current_aal()
returns text
language sql stable
as $$
  select coalesce(auth.jwt() ->> 'aal', 'aal1');
$$;

create or replace function public.is_anonymous_user()
returns boolean
language sql stable
as $$
  select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false);
$$;

-- Penjual = role seller DAN MFA (aal2)
create or replace function public.is_seller()
returns boolean
language sql stable
as $$
  select public.current_role() = 'seller' and public.current_aal() = 'aal2';
$$;

-- ------------------------------------------------------------
-- 5. BUCKET PERIBADI (saiz & jenis fail dihadkan)
-- ------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('bouquet-designs',  'bouquet-designs',  false, 5242880,  array['image/png','image/jpeg','image/webp']),
  ('design-revisions', 'design-revisions', false, 5242880,  array['image/png','image/jpeg','image/webp']),
  ('payment-receipts', 'payment-receipts', false, 5242880,  array['image/png','image/jpeg','application/pdf'])
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- ------------------------------------------------------------
-- 6. POLISI STORAN
--    Laluan: <bucket>/<user_id>/<...>
-- ------------------------------------------------------------

-- Reka bentuk: pemilik sahaja, semua operasi
drop policy if exists "designs_owner_rw" on storage.objects;
create policy "designs_owner_rw"
  on storage.objects for all
  to authenticated
  using (
    bucket_id = 'bouquet-designs'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'bouquet-designs'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Revisi: pemilik sahaja
drop policy if exists "revisions_owner_rw" on storage.objects;
create policy "revisions_owner_rw"
  on storage.objects for all
  to authenticated
  using (
    bucket_id = 'design-revisions'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'design-revisions'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Resit: pemilik boleh muat naik & baca, TIDAK boleh padam
--         Tetamu (anonymous) DIBLOK
drop policy if exists "receipts_owner_insert" on storage.objects;
create policy "receipts_owner_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'payment-receipts'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.is_anonymous_user() = false
  );

drop policy if exists "receipts_owner_select" on storage.objects;
create policy "receipts_owner_select"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'payment-receipts'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "receipts_no_delete" on storage.objects;
create policy "receipts_no_delete"
  on storage.objects for delete
  to authenticated
  using (false);

-- Penjual (role + aal2) boleh baca resit untuk pengesahan manual
drop policy if exists "receipts_seller_read" on storage.objects;
create policy "receipts_seller_read"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'payment-receipts'
    and public.is_seller() = true
  );

-- ------------------------------------------------------------
-- 7. PERLINDUNGAN PENYALAHGUNAAN TETAMU
--    Kuota muat naik: 5 fail / 24 jam bagi setiap sesi tetamu.
--    (Kuota penjanaan imej dikuatkuasakan di n8n.)
-- ------------------------------------------------------------
create or replace function public.enforce_guest_upload_quota()
returns trigger
language plpgsql
security definer
set search_path = public, storage
as $$
declare
  recent integer;
begin
  if public.is_anonymous_user() is true then
    select count(*) into recent
    from storage.objects o
    where o.bucket_id = new.bucket_id
      and (storage.foldername(o.name))[1] = auth.uid()::text
      and o.created_at > now() - interval '24 hours';

    if recent >= 5 then
      raise exception 'Had muat naik tetamu dicapai (5 fail setiap 24 jam).';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists guest_upload_quota on storage.objects;
create trigger guest_upload_quota
  before insert on storage.objects
  for each row execute function public.enforce_guest_upload_quota();

-- ------------------------------------------------------------
-- 8. PENGESAHAN SELEPAS JALAN
-- ------------------------------------------------------------
-- Senarai bucket (jangkaan: 3, public = false)
select id, public, file_size_limit, allowed_mime_types from storage.buckets order by id;

-- RLS hidup pada profiles
select relname, relrowsecurity from pg_class where relname = 'profiles';

-- Polisi storan
select policyname, cmd, roles::text from pg_policies
where schemaname = 'storage' and tablename = 'objects' order by policyname;

-- Profil untuk semua pengguna sedia ada (jangkaan: bilangan = bilangan auth.users)
select (select count(*) from auth.users) as users,
       (select count(*) from public.profiles) as profiles;
