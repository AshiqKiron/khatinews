-- Free Pro referrals: 1 month per successful invite, 12 months max per person.
-- Writes are service-role only (Next.js /api/referrals). Invite tokens are stored hashed.

create type public.referral_status as enum ('pending', 'accepted', 'expired');

create table public.referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references auth.users (id) on delete cascade,
  sender_name text not null check (char_length(sender_name) between 1 and 80),
  recipient_email text not null check (char_length(recipient_email) between 3 and 254),
  token_hash text not null check (char_length(token_hash) = 64),
  status public.referral_status not null default 'pending',
  accepted_by_user_id uuid references auth.users (id) on delete set null,
  accepted_at timestamptz,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint referrals_token_hash_key unique (token_hash),
  constraint referrals_referrer_recipient_key unique (referrer_id, recipient_email),
  constraint referrals_accepted_fields_check check (
    (status = 'accepted' and accepted_by_user_id is not null and accepted_at is not null)
    or (status <> 'accepted' and accepted_by_user_id is null and accepted_at is null)
  )
);

comment on table public.referrals is
  'Free Pro invite: friend gets 1 month on claim; referrer gets 1 month, capped at 12 months per person.';

create unique index referrals_accepted_user_idx
  on public.referrals (accepted_by_user_id)
  where accepted_by_user_id is not null;

create unique index referrals_accepted_email_idx
  on public.referrals (recipient_email)
  where status = 'accepted';

create index referrals_referrer_id_idx on public.referrals (referrer_id);
create index referrals_recipient_email_idx on public.referrals (recipient_email);

create trigger referrals_set_updated_at
  before update on public.referrals
  for each row execute function public.set_updated_at();

create table public.referral_grants (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  referral_id uuid not null references public.referrals (id) on delete cascade,
  months integer not null default 1 check (months = 1),
  granted_at timestamptz not null default now(),
  constraint referral_grants_user_referral_key unique (user_id, referral_id)
);

comment on table public.referral_grants is
  'Ledger of free Pro months granted from referrals. Max 12 rows per user.';

create index referral_grants_user_id_idx on public.referral_grants (user_id);

create or replace function public.try_record_referral_grant(
  p_user_id uuid,
  p_referral_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  granted_count integer;
begin
  if p_user_id is null or p_referral_id is null then
    return false;
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text, 0));

  select count(*)::integer
    into granted_count
  from public.referral_grants
  where user_id = p_user_id;

  if granted_count >= 12 then
    return false;
  end if;

  insert into public.referral_grants (user_id, referral_id)
  values (p_user_id, p_referral_id)
  on conflict (user_id, referral_id) do nothing;

  return found;
end;
$$;

comment on function public.try_record_referral_grant(uuid, uuid) is
  'Atomically records one referral month if the user is under the 12-month cap.';

alter table public.referrals enable row level security;
alter table public.referral_grants enable row level security;

create policy "Deny client insert referrals"
  on public.referrals for insert
  to authenticated, anon
  with check (false);

create policy "Deny client update referrals"
  on public.referrals for update
  to authenticated, anon
  using (false);

create policy "Deny client delete referrals"
  on public.referrals for delete
  to authenticated, anon
  using (false);

create policy "Deny client select referrals"
  on public.referrals for select
  to authenticated, anon
  using (false);

create policy "Deny client insert referral grants"
  on public.referral_grants for insert
  to authenticated, anon
  with check (false);

create policy "Deny client update referral grants"
  on public.referral_grants for update
  to authenticated, anon
  using (false);

create policy "Deny client delete referral grants"
  on public.referral_grants for delete
  to authenticated, anon
  using (false);

create policy "Deny client select referral grants"
  on public.referral_grants for select
  to authenticated, anon
  using (false);

grant all on table public.referrals to service_role;
grant all on table public.referral_grants to service_role;
grant execute on function public.try_record_referral_grant(uuid, uuid) to service_role;

revoke all on table public.referrals from anon, authenticated;
revoke all on table public.referral_grants from anon, authenticated;
revoke all on function public.try_record_referral_grant(uuid, uuid) from public, anon, authenticated;
