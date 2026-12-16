create table public.libraries (
 owner uuid primary key default auth.uid() references auth.users(id) on delete cascade,
 content jsonb not null check (jsonb_typeof(content)='object' and octet_length(content::text) <= 16777216),
 revision bigint not null default 1 check (revision>0)
);
alter table public.libraries enable row level security;
revoke all on public.libraries from public, anon, authenticated;
grant select,insert,update on public.libraries to authenticated;
create policy "owner only" on public.libraries for all to authenticated
using ((select auth.uid())=owner) with check ((select auth.uid())=owner);
