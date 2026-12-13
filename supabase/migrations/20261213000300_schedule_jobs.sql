create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

create or replace function public.call_cp_api(p_action text) returns bigint
language sql security definer set search_path = '' as $$
  select net.http_post(
    url := 'https://jlplposfkgafqaagbnna.supabase.co/functions/v1/cp-api',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')),
    body := jsonb_build_object('action', p_action),
    timeout_milliseconds := 150000);
$$;
revoke execute on function public.call_cp_api(text) from public, anon, authenticated;

select cron.schedule('cp-sync-ratings', '*/30 * * * *', $$select public.call_cp_api('cron-ratings')$$);
select cron.schedule('cp-sync-contests', '7 */6 * * *', $$select public.call_cp_api('cron-contests')$$);
