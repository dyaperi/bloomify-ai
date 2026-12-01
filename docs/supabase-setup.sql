-- ============================================================
-- Bloomify AI — Supabase setup (SQL)
-- Jalankan dalam Supabase → SQL Editor, satu blok pada satu masa.
-- Ganti <PROJECT> dengan ID projek anda.
-- ============================================================

-- ------------------------------------------------------------
-- 1. PROFIL & PERANAN
-- ------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  whatsapp_consent boolean default false,
  role text not null default 'customer' check (role in ('customer','seller')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- pengguna hanya boleh baca/kemas kini profil sendiri
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- peranan TIDAK boleh diubah oleh pengguna sendiri
revoke update (role) on public.profiles from authenticated, anon;

-- profil dicipta automatik selepas pendaftaran
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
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
-- 2. PERANAN SELLER (server-side sahaja)
-- ------------------------------------------------------------
-- Jalankan dengan service_role / SQL editor, bukan dari aplikasi.
-- Contoh: tetapkan app_metadata.role untuk satu akaun.
--
-- update auth.users
-- set raw_app_meta_data = raw_app_meta_data || '{"role":"seller"}'::jsonb
-- where email = 'penjual@kedai.com';
--
-- Nota: app_metadata hanya boleh ditulis oleh service_role.
-- Jangan sekali-kali menerima role daripada body permintaan.

-- ------------------------------------------------------------
-- 3. BUCKET STORAN PERIBADI
-- ------------------------------------------------------------
insert into storage.buckets (id, name, public)
values
  ('bouquet-designs',  'bouquet-designs',  false),
  ('design-revisions', 'design-revisions', false),
  ('payment-receipts', 'payment-receipts', false)
on conflict (id) do nothing;

-- Laluan objek disyorkan:
--   bouquet-designs/<user_id>/<design_id>.png
--   design-revisions/<user_id>/<design_id>/<revision_no>.png
--   payment-receipts/<user_id>/<order_id>/<receipt_id>.jpg
-- Pemilik dibaca daripada segmen pertama folder.

-- ------------------------------------------------------------
-- 4. POLISI STORAN — pemilik sahaja (baca/tulis)
-- ------------------------------------------------------------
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

drop policy if exists "receipts_owner_insert" on storage.objects;
create policy "receipts_owner_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'payment-receipts'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "receipts_owner_select" on storage.objects;
create policy "receipts_owner_select"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'payment-receipts'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Pengguna TIDAK boleh memadam resit (jejak audit).
drop policy if exists "receipts_no_delete" on storage.objects;
create policy "receipts_no_delete"
  on storage.objects for delete
  to authenticated
  using (false);

-- ------------------------------------------------------------
-- 5. NOTA PENTING
-- ------------------------------------------------------------
-- • Semua bucket adalah PRIVATE. Gunakan signed URL jangka pendek.
-- • service_role key hanya untuk n8n / server. JANGAN letak dalam frontend.
-- • RLS melindungi Supabase sahaja — Data Table n8n mempunyai kawalan sendiri.
-- • Uji dasar dengan dua akaun berbeza: cuba akses folder akaun lain (mesti 403).

-- ------------------------------------------------------------
-- 6. PENJUAL MEMBACA RESIT (untuk pengesahan manual)
-- Jalankan SELEPAS peranan seller ditetapkan pada akaun.
-- ------------------------------------------------------------
create or replace function public.is_seller()
returns boolean
language sql stable
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'seller', false);
$$;

drop policy if exists "receipts_seller_read" on storage.objects;
create policy "receipts_seller_read"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'payment-receipts' and public.is_seller());

-- AMARAN: polisi ini membenarkan semua penjual membaca semua resit.
-- Untuk MVP satu-florist ia boleh diterima; untuk berbilang penjual,
-- hadkan mengikut order_id dalam laluan objek.
