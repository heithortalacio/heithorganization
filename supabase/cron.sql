-- Runs the reminder job every minute. Run this once in the Supabase SQL editor
-- after the app is deployed, replacing the two placeholders.
--   <APP_URL>     e.g. https://heithorganization.vercel.app
--   <CRON_SECRET> the same value as the CRON_SECRET env var on Vercel

create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.schedule(
  'send-task-reminders',
  '* * * * *',
  $$
  select net.http_post(
    url := '<APP_URL>/api/cron/reminders',
    headers := jsonb_build_object('Authorization', 'Bearer <CRON_SECRET>')
  );
  $$
);

-- To stop it: select cron.unschedule('send-task-reminders');
