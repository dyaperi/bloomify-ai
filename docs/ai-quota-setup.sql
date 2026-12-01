-- ============================================================
-- Bloomify AI — Kuota penjanaan AI (WAJIB untuk /api/design/generate)
-- Jalankan di Supabase → SQL Editor.
-- ============================================================

create table if not exists public.ai_generations (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.ai_generations enable row level security;

-- Least privilege: pengguna hanya boleh baca & cipta baris sendiri
revoke all on public.ai_generations from anon;
grant select, insert on public.ai_generations to authenticated;
grant usage, select on all sequences in schema public to authenticated;

drop policy if exists "ai_generations_own_select" on public.ai_generations;
create policy "ai_generations_own_select"
  on public.ai_generations for select to authenticated
  using (auth.uid() = user_id);

drop policy if exists "ai_generations_own_insert" on public.ai_generations;
create policy "ai_generations_own_insert"
  on public.ai_generations for insert to authenticated
  with check (auth.uid() = user_id);

create index if not exists ai_generations_user_time
  on public.ai_generations (user_id, created_at desc);

-- Pengesahan
select user_id, count(*) as hari_ini
from public.ai_generations
where created_at > now() - interval '24 hours'
group by user_id;
