-- heithorganization: tasks and push subscriptions.
-- Every row belongs to a user, and Row Level Security keeps users apart.

create type public.task_status as enum ('todo', 'doing', 'done');
create type public.task_priority as enum ('low', 'medium', 'high');

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  description text check (char_length(description) <= 5000),
  status public.task_status not null default 'todo',
  priority public.task_priority not null default 'medium',
  due_at timestamptz,
  remind_minutes_before integer check (remind_minutes_before >= 0),
  -- Derived by the trigger below; read by the reminder job.
  remind_at timestamptz,
  reminded_at timestamptz,
  position double precision not null default 0,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index tasks_user_position_idx on public.tasks (user_id, status, position);
-- Partial index: the reminder job only ever looks at pending reminders.
create index tasks_pending_reminders_idx on public.tasks (remind_at)
  where reminded_at is null and status <> 'done';

-- Keeps remind_at in sync and re-arms the reminder when the date changes.
create function public.tasks_before_write() returns trigger
language plpgsql as $$
begin
  new.remind_at := case
    when new.due_at is null or new.remind_minutes_before is null then null
    else new.due_at - make_interval(mins => new.remind_minutes_before)
  end;

  if tg_op = 'UPDATE' then
    new.updated_at := now();
    if new.remind_at is distinct from old.remind_at then
      new.reminded_at := null;
    end if;
  end if;

  -- No reminder for a task that is already past due.
  if new.remind_at is not null and new.reminded_at is null and new.due_at < now() then
    new.reminded_at := now();
  end if;

  return new;
end;
$$;

create trigger tasks_before_write
  before insert or update on public.tasks
  for each row execute function public.tasks_before_write();

alter table public.tasks enable row level security;

create policy "Users manage their own tasks" on public.tasks
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now()
);

create index push_subscriptions_user_idx on public.push_subscriptions (user_id);

alter table public.push_subscriptions enable row level security;

create policy "Users manage their own devices" on public.push_subscriptions
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
