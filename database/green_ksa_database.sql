-- Green KSA - complete database script (all migrations in order).
-- Run once in the Supabase SQL Editor of a new project, or use: supabase db push

-- ===== supabase/migrations/20261211000001_green_ksa_schema.sql =====
-- =====================================================================
-- Green KSA: Sustainability & Vision 2030 - database schema
-- Tables, constraints, Row Level Security (RLS) and helper functions.
-- Apply with:  supabase db push   (or paste into the Supabase SQL editor)
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. profiles: one row per registered user (sign-up form data)
--    Private: each user can read only their own row.
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
    id              uuid primary key references auth.users (id) on delete cascade,
    username        text not null unique
                    check (username ~ '^[a-z0-9_.]{3,20}$'),
    full_name       text not null check (char_length(trim(full_name)) between 3 and 100),
    date_of_birth   date not null check (date_of_birth < current_date),
    gender          text not null check (gender in ('Male', 'Female')),
    academic_level  text not null check (academic_level in ('Freshman', 'Sophomore', 'Junior', 'Senior')),
    college         text not null check (char_length(trim(college)) between 2 and 120),
    home_city       text not null check (char_length(trim(home_city)) between 2 and 60),
    interests       text[] not null check (cardinality(interests) between 1 and 4
                    and interests <@ array['Recycling', 'Renewable Energy', 'Wildlife', 'Water Conservation']),
    created_at      timestamptz not null default now()
);

comment on table public.profiles is 'Sign-up details of each registered user. Readable only by the owner.';

alter table public.profiles enable row level security;

drop policy if exists "Users read own profile" on public.profiles;
create policy "Users read own profile" on public.profiles
    for select to authenticated
    using ((select auth.uid()) = id);
-- No insert/update/delete policies: rows are created by the "register" Edge Function
-- (service role) after it has checked all fields and the CAPTCHA.

-- ---------------------------------------------------------------------
-- 2. survey_responses: Environmental Awareness Survey answers
--    Private: a user can insert and read only their own responses.
-- ---------------------------------------------------------------------
create table if not exists public.survey_responses (
    id                 bigint generated always as identity primary key,
    user_id            uuid not null default auth.uid() references auth.users (id) on delete cascade,
    topics             text[] not null default '{}',
    practices          text[] not null default '{}',
    recycle_frequency  text not null check (recycle_frequency in ('Always', 'Sometimes', 'Never')),
    sgi_awareness      text not null check (sgi_awareness in ('Very well', 'A little', 'Not at all')),
    feedback           text not null check (char_length(trim(feedback)) between 10 and 500),
    created_at         timestamptz not null default now(),
    constraint survey_at_least_one_selection
        check (cardinality(topics) + cardinality(practices) >= 1),
    constraint survey_topics_valid
        check (topics <@ array['Water Conservation', 'Energy Saving', 'Recycling', 'Wildlife Protection', 'Tree Planting', 'Renewable Energy']),
    constraint survey_practices_valid
        check (practices <@ array['Turn off the tap', 'Switch off lights', 'Sort waste', 'Reusable bag', 'Public transport'])
);

comment on table public.survey_responses is 'Environmental Awareness Survey answers. Private to the user who submitted them.';

create index if not exists survey_responses_user_id_idx on public.survey_responses (user_id);

alter table public.survey_responses enable row level security;

drop policy if exists "Users insert own survey" on public.survey_responses;
create policy "Users insert own survey" on public.survey_responses
    for insert to authenticated
    with check ((select auth.uid()) = user_id);

drop policy if exists "Users read own surveys" on public.survey_responses;
create policy "Users read own surveys" on public.survey_responses
    for select to authenticated
    using ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------
-- 3. feedback: public ratings (1-5) and comments
--    Everyone can read the public columns; only signed-in users can post.
--    user_id is never readable through the API (column-level grants).
-- ---------------------------------------------------------------------
create table if not exists public.feedback (
    id            bigint generated always as identity primary key,
    user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
    display_name  text not null default '',
    rating        smallint not null check (rating between 1 and 5),
    comment       text not null check (char_length(trim(comment)) between 3 and 500),
    created_at    timestamptz not null default now()
);

comment on table public.feedback is 'Public ratings and comments. display_name is copied from the author''s username.';

create index if not exists feedback_created_at_idx on public.feedback (created_at desc);
create index if not exists feedback_user_id_idx on public.feedback (user_id);

alter table public.feedback enable row level security;

drop policy if exists "Anyone can read feedback" on public.feedback;
create policy "Anyone can read feedback" on public.feedback
    for select to anon, authenticated
    using (true);

drop policy if exists "Signed-in users post own feedback" on public.feedback;
create policy "Signed-in users post own feedback" on public.feedback
    for insert to authenticated
    with check ((select auth.uid()) = user_id);

-- Only the public columns can be selected; user_id stays private.
revoke all on public.feedback from anon, authenticated;
grant select (id, display_name, rating, comment, created_at) on public.feedback to anon, authenticated;
grant insert (rating, comment) on public.feedback to authenticated;

-- display_name always comes from the author's profile (cannot be faked).
create or replace function public.set_feedback_display_name()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
    new.user_id := auth.uid();
    select p.username into new.display_name from public.profiles p where p.id = new.user_id;
    if new.display_name is null then
        raise exception 'Profile not found for this user';
    end if;
    return new;
end;
$$;

drop trigger if exists feedback_set_display_name on public.feedback;
create trigger feedback_set_display_name
    before insert on public.feedback
    for each row execute function public.set_feedback_display_name();

-- ---------------------------------------------------------------------
-- 4. captcha_challenges: server-side CAPTCHA store (Edge Functions only)
--    RLS enabled with no policies = not reachable through the public API.
-- ---------------------------------------------------------------------
create table if not exists public.captcha_challenges (
    id           uuid primary key default gen_random_uuid(),
    answer_hash  text not null,
    expires_at   timestamptz not null default now() + interval '10 minutes',
    used         boolean not null default false,
    created_at   timestamptz not null default now()
);

comment on table public.captcha_challenges is 'Hashed CAPTCHA answers issued by the captcha Edge Function. Service role only.';

alter table public.captcha_challenges enable row level security;
revoke all on public.captcha_challenges from anon, authenticated;

-- ---------------------------------------------------------------------
-- 5. username_exists(): lets the Sign-in page tell an unregistered
--    visitor to register first, without exposing any profile data.
-- ---------------------------------------------------------------------
create or replace function public.username_exists(p_username text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
    select exists (select 1 from public.profiles where username = lower(trim(p_username)));
$$;

revoke all on function public.username_exists(text) from public;
grant execute on function public.username_exists(text) to anon, authenticated;

-- ---------------------------------------------------------------------
-- 6. Block direct sign-ups: accounts may only be created by the
--    "register" Edge Function (which checks the CAPTCHA first).
-- ---------------------------------------------------------------------
create or replace function public.require_registration_function()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
    if coalesce(new.raw_app_meta_data ->> 'registered_via', '') <> 'register-function' then
        raise exception 'Please register through the Green KSA sign-up page.';
    end if;
    return new;
end;
$$;

revoke all on function public.require_registration_function() from public, anon, authenticated;
revoke all on function public.set_feedback_display_name() from public, anon, authenticated;

drop trigger if exists require_registration_function on auth.users;
create trigger require_registration_function
    before insert on auth.users
    for each row execute function public.require_registration_function();

-- ===== supabase/migrations/20261211000002_registration_tickets.sql =====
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

-- ===== supabase/migrations/20261212000003_email_sign_in.sql =====
-- =====================================================================
-- Green KSA - sign in with username or email
-- Registration now stores the user's real email address in Supabase Auth
-- (no verification e-mail is sent). The "login" Edge Function uses this
-- helper to find an account by email. Only the service role may call it,
-- so e-mail addresses are never exposed through the public API.
-- =====================================================================

create or replace function public.user_id_for_email(p_email text)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
    select id from auth.users where lower(email) = lower(trim(p_email)) limit 1;
$$;

revoke all on function public.user_id_for_email(text) from public, anon, authenticated;
grant execute on function public.user_id_for_email(text) to service_role;

