create table if not exists public.user_training_data (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null default '{"exercises":[],"workouts":[],"history":[]}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint user_training_data_valid_shape check (
    jsonb_typeof(data) = 'object'
    and jsonb_typeof(data -> 'exercises') = 'array'
    and jsonb_typeof(data -> 'workouts') = 'array'
    and jsonb_typeof(data -> 'history') = 'array'
  )
);

alter table public.user_training_data enable row level security;

create policy "Users can read their own training data"
  on public.user_training_data for select
  using (auth.uid() = user_id);

create policy "Users can create their own training data"
  on public.user_training_data for insert
  with check (auth.uid() = user_id);

create policy "Users can update their own training data"
  on public.user_training_data for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create or replace function public.delete_account()
returns void
language plpgsql
security definer
set search_path = auth, public
as $$
begin
  delete from auth.users
  where id = auth.uid();
end;
$$;

revoke all on function public.delete_account() from public;
grant execute on function public.delete_account() to authenticated;
