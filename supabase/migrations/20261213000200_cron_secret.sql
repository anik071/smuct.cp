-- Shared secret that scheduled jobs send to the cp-api Edge Function
select vault.create_secret(encode(extensions.gen_random_bytes(24), 'hex'), 'cron_secret', 'Sent by pg_cron to the cp-api Edge Function');

create or replace function public.check_cron_secret(s text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from vault.decrypted_secrets where name = 'cron_secret' and decrypted_secret = s);
$$;
revoke execute on function public.check_cron_secret(text) from public, anon, authenticated;
grant execute on function public.check_cron_secret(text) to service_role;
