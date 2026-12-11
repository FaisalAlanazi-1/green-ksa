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
