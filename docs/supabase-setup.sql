-- ============================================================
-- Bloomify AI — Supabase setup (v3)
-- ------------------------------------------------------------
-- Perubahan v3 (patch keselamatan selepas semakan bebas):
--   1. GRANT eksplisit least-privilege (Data API auto-grant dimatikan)
--   2. UPDATE profil dihadkan kepada lajur tertentu sahaja
--   3. whatsapp_consent dihurai selamat (safe_bool) — tiada cast ::boolean
--   4. Trigger kuota tetamu DIBUANG (kuota dipindah ke backend n8n)
--   5. Resit: polisi RESTRICTIVE menolak UPDATE & DELETE
--   6. Penjual = app_metadata.role=seller DAN aal2 (kekal)
--   7. Semua fungsi: search_path dikosongkan + EXECUTE dihadkan
--   8. Tiada ALTER TABLE yang merosakkan (projek baharu)
--   9. Bucket: nilai lalai selamat, had fail boleh disemak di Dashboard
--  10. Query pengesahan selepas eksekusi
--
-- Projek ini BAHARU: v1/v2 tidak pernah dijalankan. Skrip ini boleh
-- dijalankan berulang tanpa kehilangan data.
-- ============================================================

-- ------------------------------------------------------------
-- 0. Pembersihan sisa v1/v2 (jika ada yang pernah dijalankan)
--    Tidak menyentuh data. Selamat jika tiada.
-- ------------------------------------------------------------
drop trigger if exists guest_upload_quota on storage.objects;
drop function if exists public.enforce_guest_upload_quota();
drop function if exists public.touch_updated_at();

-- Amaran (bukan tindakan) jika lajur role wujud daripada v1
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles' and column_name = 'role'
  ) then
    raise warning 'Lajur public.profiles.role dijumpai. Ia TIDAK digunakan oleh v3. Semak manual sebelum menggugurkannya.';
  end if;
end $$;

-- ------------------------------------------------------------
-- 1. JADUAL PROFIL — tiada lajur role (sengaja)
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

-- updated_at automatik (fungsi ringkas, bukan security definer)
create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_touch_updated_at on public.profiles;
create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();

-- ------------------------------------------------------------
-- 2. GRANT LEAST-PRIVILEGE
--    Data API auto-grant dimatikan semasa projek dicipta, jadi
--    kebenaran mesti diberi secara eksplisit.
-- ------------------------------------------------------------
grant usage on schema public to authenticated;

revoke all on public.profiles from anon;
revoke insert, delete, truncate, references, trigger on public.profiles from authenticated, anon;

grant select on public.profiles to authenticated;

-- Hanya lajur ini boleh dikemas kini oleh pengguna
grant update (full_name, phone, whatsapp_consent) on public.profiles to authenticated;

-- ------------------------------------------------------------
-- 3. POLISI RLS — PROFIL
-- ------------------------------------------------------------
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
-- baris profil. Hanya trigger security definer yang boleh.

-- ------------------------------------------------------------
-- 4. FUNGSI BANTUAN
--    Semua: search_path dikosongkan, nama penuh digunakan.
-- ------------------------------------------------------------
create or replace function public.safe_bool(raw text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case lower(btrim(coalesce(raw, '')))
    when 'true' then true
    when 't'    then true
    when '1'    then true
    when 'yes'  then true
    when 'y'    then true
    when 'on'   then true
    else false
  end;
$$;

create or replace function public.current_role()
returns text
language sql
stable
set search_path = ''
as $$
  select coalesce(
    auth.jwt() -> 'app_metadata' ->> 'role',
    case
      when coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then 'guest'
      else 'customer'
    end
  );
$$;

create or replace function public.current_aal()
returns text
language sql
stable
set search_path = ''
as $$
  select coalesce(auth.jwt() ->> 'aal', 'aal1');
$$;

create or replace function public.is_anonymous_user()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false);
$$;

-- Penjual = peranan dipercayai DAN MFA lengkap
create or replace function public.is_seller()
returns boolean
language sql
stable
set search_path = ''
as $$
  select public.current_role() = 'seller'
     and public.current_aal() = 'aal2';
$$;

-- ------------------------------------------------------------
-- 5. TRIGGER PROFIL BAHARU
-- ------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name, phone, whatsapp_consent)
  values (
    new.id,
    nullif(btrim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), ''),
    nullif(btrim(coalesce(new.raw_user_meta_data ->> 'phone', '')), ''),
    public.safe_bool(new.raw_user_meta_data ->> 'whatsapp_consent')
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
-- 6. BACKFILL PROFIL UNTUK PENGGUNA SEDIA ADA
-- ------------------------------------------------------------
insert into public.profiles (id, full_name, phone, whatsapp_consent)
select
  u.id,
  nullif(btrim(coalesce(u.raw_user_meta_data ->> 'full_name', '')), ''),
  nullif(btrim(coalesce(u.raw_user_meta_data ->> 'phone', '')), ''),
  public.safe_bool(u.raw_user_meta_data ->> 'whatsapp_consent')
from auth.users u
on conflict (id) do nothing;

-- ------------------------------------------------------------
-- 7. KEBENARAN FUNGSI
--    Semua fungsi: buang EXECUTE daripada PUBLIC, beri hanya
--    kepada peranan yang perlu.
-- ------------------------------------------------------------
revoke all on function public.safe_bool(text) from PUBLIC, anon;
revoke all on function public.current_role() from PUBLIC, anon;
revoke all on function public.current_aal() from PUBLIC, anon;
revoke all on function public.is_anonymous_user() from PUBLIC, anon;
revoke all on function public.is_seller() from PUBLIC, anon;
revoke all on function public.handle_new_user() from PUBLIC, anon, authenticated;
revoke all on function public.touch_updated_at() from PUBLIC, anon, authenticated;

grant execute on function public.safe_bool(text) to authenticated;
grant execute on function public.current_role() to authenticated;
grant execute on function public.current_aal() to authenticated;
grant execute on function public.is_anonymous_user() to authenticated;
grant execute on function public.is_seller() to authenticated;

-- ------------------------------------------------------------
-- 8. BUCKET PERIBADI
--    Nilai lalai selamat: private. Had saiz/MIME disemak jika
--    lajur wujud; jika tidak, tetapkan melalui Dashboard
--    (Storage → bucket → Settings) mengikut nilai di bawah.
-- ------------------------------------------------------------
insert into storage.buckets (id, name, public)
values
  ('bouquet-designs',  'bouquet-designs',  false),
  ('design-revisions', 'design-revisions', false),
  ('payment-receipts', 'payment-receipts', false)
on conflict (id) do update set public = false;

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'storage' and table_name = 'buckets' and column_name = 'file_size_limit'
  ) then
    update storage.buckets
       set file_size_limit = 5242880,
           allowed_mime_types = array['image/png','image/jpeg','image/webp']
     where id in ('bouquet-designs','design-revisions');

    update storage.buckets
       set file_size_limit = 5242880,
           allowed_mime_types = array['image/png','image/jpeg','application/pdf']
     where id = 'payment-receipts';
  else
    raise notice 'Tetapkan had fail melalui Dashboard: 5 MB; imej (designs) / imej+PDF (receipts).';
  end if;
end $$;

-- ------------------------------------------------------------
-- 9. POLISI STORAN
--    Laluan objek: <user_id>/<fail>
-- ------------------------------------------------------------

-- Reka bentuk: pemilik sahaja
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

-- Resit: pemilik boleh MUAT NAIK dan BACA sahaja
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

-- Kunci mati: RESTRICTIVE (AND dengan semua polisi lain).
-- Walaupun polisi permissive baharu ditambah kemudian, resit
-- tetap tidak boleh diubah atau dipadam oleh pelanggan.
drop policy if exists "receipts_no_update" on storage.objects;
create policy "receipts_no_update"
  on storage.objects as restrictive for update
  to authenticated
  using (bucket_id <> 'payment-receipts')
  with check (bucket_id <> 'payment-receipts');

drop policy if exists "receipts_no_delete" on storage.objects;
create policy "receipts_no_delete"
  on storage.objects as restrictive for delete
  to authenticated
  using (bucket_id <> 'payment-receipts');

-- Penjual: role dipercayai + aal2, baca sahaja
drop policy if exists "receipts_seller_read" on storage.objects;
create policy "receipts_seller_read"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'payment-receipts'
    and public.is_seller()
  );

-- ------------------------------------------------------------
-- 10. KUOTA TETAMU — TIADA TRIGGER DI SINI
--     Trigger kuota pada storage.objects telah DIBUANG (v2).
--     Sebab: trigger pada storage.objects berjalan dalam konteks
--     Storage API, sukar diuji, dan tidak atomik merentas
--     instance. Kuota dikuatkuasakan dalam backend n8n yang
--     dipercayai (lihat docs/security-review-supabase.md §1.4).
--     Log masuk tetamu kekal DIMATIKAN sehingga itu siap.
-- ------------------------------------------------------------

-- ------------------------------------------------------------
-- 11. PENGESAHAN SELEPAS EKSEKUSI
-- ------------------------------------------------------------

-- 11.1 GRANT pada profiles (jangkaan: authenticated SELECT;
--      UPDATE hanya full_name, phone, whatsapp_consent)
select grantee, privilege_type, column_name
from information_schema.column_privileges
where table_schema = 'public' and table_name = 'profiles'
order by grantee, privilege_type, column_name nulls first;

-- 11.2 RLS hidup
select relname, relrowsecurity, relforcerowsecurity
from pg_class where relname = 'profiles';

-- 11.3 Polisi profil
select policyname, cmd, permissive
from pg_policies
where schemaname = 'public' and tablename = 'profiles'
order by policyname;

-- 11.4 Polisi storan (jangkaan: 3 permissive + 2 restrictive untuk resit)
select policyname, cmd, permissive
from pg_policies
where schemaname = 'storage' and tablename = 'objects'
order by permissive, policyname;

-- 11.5 Bucket private
select id, public, file_size_limit, allowed_mime_types
from storage.buckets
where id in ('bouquet-designs','design-revisions','payment-receipts')
order by id;

-- 11.6 Backfill profil lengkap
select
  (select count(*) from auth.users)      as users,
  (select count(*) from public.profiles) as profiles,
  (select count(*) from auth.users u
    where not exists (select 1 from public.profiles p where p.id = u.id)) as tanpa_profil;

-- 11.7 EXECUTE fungsi
select p.proname,
       has_function_privilege('authenticated', p.oid, 'EXECUTE') as auth_boleh,
       has_function_privilege('anon', p.oid, 'EXECUTE')          as anon_boleh
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in ('safe_bool','current_role','current_aal',
                    'is_anonymous_user','is_seller','handle_new_user','touch_updated_at')
order by p.proname;
