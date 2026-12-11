-- =====================================================================
-- Green KSA - registration tickets
-- Supabase Auth adds custom app_metadata after the user row is inserted,
-- so the guard now checks a one-time "ticket" instead. The "register"
-- Edge Function creates a ticket only after the fields and the CAPTCHA
-- have passed. A direct sign-up through the public Auth API has no ticket
-- and is rejected.
-- =====================================================================

create table if not exists public.registration_tickets (
    email       text primary key,
    created_at  timestamptz not null default now()
);

comment on table public.registration_tickets is 'One-time tickets created by the register Edge Function (service role only).';

alter table public.registration_tickets enable row level security;
revoke all on public.registration_tickets from anon, authenticated;

create or replace function public.require_registration_function()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    ticket_found boolean;
begin
    delete from public.registration_tickets
     where email = lower(new.email)
       and created_at > now() - interval '5 minutes'
    returning true into ticket_found;

    if ticket_found is null then
        raise exception 'Please register through the Green KSA sign-up page.';
    end if;
    return new;
end;
$$;

revoke all on function public.require_registration_function() from public, anon, authenticated;
