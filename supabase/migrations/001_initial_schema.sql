-- ============================================================================
-- Birthday Buddy - PostgreSQL / Supabase Initial Schema
-- ============================================================================
-- Includes tables:
--   1. user_settings
--   2. people
--   3. reminder_preferences
--   4. gift_ideas
--   5. birthday_wishes
--   6. notifications
--   7. push_subscriptions
--   8. birthday_history
-- Plus Row Level Security (RLS), indexes, triggers, and Storage bucket setup.
-- ============================================================================

-- Enable UUID generation
create extension if not exists "pgcrypto";

-- Helper function for updated_at timestamps
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$;

-- ============================================================================
-- 1. USER SETTINGS
-- ============================================================================
create table if not exists public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Friend',
  theme text not null default 'system' check (theme in ('light', 'dark', 'system')),
  accent_color text not null default 'lavender' check (accent_color in ('lavender', 'rose', 'violet', 'indigo', 'emerald')),
  timezone text not null default 'Asia/Kolkata',
  default_notification_time text not null default '09:00',
  default_reminder_days integer[] not null default array[30, 14, 7, 3, 1, 0],
  sound_enabled boolean not null default true,
  confetti_enabled boolean not null default true,
  currency_symbol text not null default '₹',
  monthly_gift_budget numeric(10, 2) not null default 5000,
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now())
);

alter table public.user_settings enable row level security;

create policy "Users can view own settings"
  on public.user_settings for select
  using (auth.uid() = user_id);

create policy "Users can insert own settings"
  on public.user_settings for insert
  with check (auth.uid() = user_id);

create policy "Users can update own settings"
  on public.user_settings for update
  using (auth.uid() = user_id);

create policy "Users can delete own settings"
  on public.user_settings for delete
  using (auth.uid() = user_id);

create trigger on_user_settings_updated
  before update on public.user_settings
  for each row execute function public.handle_updated_at();

-- ============================================================================
-- 2. PEOPLE
-- ============================================================================
create table if not exists public.people (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) > 0),
  photo_url text,
  birth_month integer not null check (birth_month between 1 and 12),
  birth_day integer not null check (birth_day between 1 and 31),
  birth_year integer check (birth_year is null or (birth_year >= 1900 and birth_year <= 2100)),
  relationship text not null default 'Friend' check (
    relationship in ('Family', 'Friend', 'Best Friend', 'Relative', 'Teacher', 'Colleague', 'Other')
  ),
  phone_country_code text default '+91',
  phone_number text,
  email text,
  city text,
  personal_notes text,
  favourite_things text,
  gift_preferences text,
  important_details text,
  is_favourite boolean not null default false,
  is_demo boolean not null default false,
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now())
);

create index if not exists idx_people_user_id on public.people(user_id);
create index if not exists idx_people_birth_month_day on public.people(birth_month, birth_day);

alter table public.people enable row level security;

create policy "Users can view own people"
  on public.people for select
  using (auth.uid() = user_id);

create policy "Users can insert own people"
  on public.people for insert
  with check (auth.uid() = user_id);

create policy "Users can update own people"
  on public.people for update
  using (auth.uid() = user_id);

create policy "Users can delete own people"
  on public.people for delete
  using (auth.uid() = user_id);

create trigger on_people_updated
  before update on public.people
  for each row execute function public.handle_updated_at();

-- ============================================================================
-- 3. REMINDER PREFERENCES (Per-Person)
-- ============================================================================
create table if not exists public.reminder_preferences (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  person_id uuid not null references public.people(id) on delete cascade,
  enabled boolean not null default true,
  use_global_defaults boolean not null default true,
  reminder_days integer[] not null default array[30, 14, 7, 3, 1, 0],
  notification_time text not null default '09:00',
  sound_enabled boolean not null default true,
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now()),
  unique (person_id)
);

create index if not exists idx_reminder_prefs_user_id on public.reminder_preferences(user_id);

alter table public.reminder_preferences enable row level security;

create policy "Users can view own reminder preferences"
  on public.reminder_preferences for select
  using (auth.uid() = user_id);

create policy "Users can insert own reminder preferences"
  on public.reminder_preferences for insert
  with check (auth.uid() = user_id);

create policy "Users can update own reminder preferences"
  on public.reminder_preferences for update
  using (auth.uid() = user_id);

create policy "Users can delete own reminder preferences"
  on public.reminder_preferences for delete
  using (auth.uid() = user_id);

create trigger on_reminder_preferences_updated
  before update on public.reminder_preferences
  for each row execute function public.handle_updated_at();

-- ============================================================================
-- 4. GIFT IDEAS
-- ============================================================================
create table if not exists public.gift_ideas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  person_id uuid references public.people(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  description text,
  estimated_price numeric(10, 2) not null default 0 check (estimated_price >= 0),
  actual_price numeric(10, 2) check (actual_price is null or actual_price >= 0),
  product_url text,
  notes text,
  status text not null default 'Idea' check (status in ('Idea', 'Planned', 'Purchased', 'Wrapped', 'Given')),
  is_remember_idea boolean not null default false,
  target_year integer,
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now())
);

create index if not exists idx_gift_ideas_user_id on public.gift_ideas(user_id);
create index if not exists idx_gift_ideas_person_id on public.gift_ideas(person_id);

alter table public.gift_ideas enable row level security;

create policy "Users can view own gift ideas"
  on public.gift_ideas for select
  using (auth.uid() = user_id);

create policy "Users can insert own gift ideas"
  on public.gift_ideas for insert
  with check (auth.uid() = user_id);

create policy "Users can update own gift ideas"
  on public.gift_ideas for update
  using (auth.uid() = user_id);

create policy "Users can delete own gift ideas"
  on public.gift_ideas for delete
  using (auth.uid() = user_id);

create trigger on_gift_ideas_updated
  before update on public.gift_ideas
  for each row execute function public.handle_updated_at();

-- ============================================================================
-- 5. BIRTHDAY WISHES
-- ============================================================================
create table if not exists public.birthday_wishes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  person_id uuid references public.people(id) on delete cascade,
  category text not null default 'Emotional' check (
    category in ('Emotional', 'Funny', 'Short', 'Formal', 'Best Friend', 'Family', 'Custom')
  ),
  message text not null check (char_length(trim(message)) > 0),
  is_sent boolean not null default false,
  sent_at timestamptz,
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now())
);

create index if not exists idx_birthday_wishes_user_id on public.birthday_wishes(user_id);
create index if not exists idx_birthday_wishes_person_id on public.birthday_wishes(person_id);

alter table public.birthday_wishes enable row level security;

create policy "Users can view own birthday wishes"
  on public.birthday_wishes for select
  using (auth.uid() = user_id);

create policy "Users can insert own birthday wishes"
  on public.birthday_wishes for insert
  with check (auth.uid() = user_id);

create policy "Users can update own birthday wishes"
  on public.birthday_wishes for update
  using (auth.uid() = user_id);

create policy "Users can delete own birthday wishes"
  on public.birthday_wishes for delete
  using (auth.uid() = user_id);

create trigger on_birthday_wishes_updated
  before update on public.birthday_wishes
  for each row execute function public.handle_updated_at();

-- ============================================================================
-- 6. NOTIFICATIONS (Deduplicated History + Delivery Tracking)
-- ============================================================================
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  person_id uuid not null references public.people(id) on delete cascade,
  days_before integer not null check (days_before >= 0),
  target_year integer not null,
  dedupe_key text not null,
  title text not null,
  body text not null,
  channel text not null default 'in_app' check (channel in ('in_app', 'web_push', 'both')),
  delivery_status text not null default 'pending' check (delivery_status in ('pending', 'delivered', 'failed', 'in_app_only')),
  is_read boolean not null default false,
  scheduled_for timestamptz not null,
  delivered_at timestamptz,
  error_message text,
  created_at timestamptz not null default timezone('utc'::text, now()),
  unique (user_id, dedupe_key)
);

create index if not exists idx_notifications_user_id on public.notifications(user_id);
create index if not exists idx_notifications_created_at on public.notifications(created_at desc);

alter table public.notifications enable row level security;

create policy "Users can view own notifications"
  on public.notifications for select
  using (auth.uid() = user_id);

create policy "Users can insert own notifications"
  on public.notifications for insert
  with check (auth.uid() = user_id);

create policy "Users can update own notifications"
  on public.notifications for update
  using (auth.uid() = user_id);

create policy "Users can delete own notifications"
  on public.notifications for delete
  using (auth.uid() = user_id);

-- ============================================================================
-- 7. PUSH SUBSCRIPTIONS (Web Push API)
-- ============================================================================
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default timezone('utc'::text, now()),
  unique (user_id, endpoint)
);

alter table public.push_subscriptions enable row level security;

create policy "Users can manage own push subscriptions"
  on public.push_subscriptions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ============================================================================
-- 8. STORAGE BUCKET FOR PROFILE PHOTOS
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

create policy "Avatar images are publicly accessible"
  on storage.objects for select
  using (bucket_id = 'avatars');

create policy "Users can upload avatars to their own folder"
  on storage.objects for insert
  with check (
    bucket_id = 'avatars'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users can update their own avatars"
  on storage.objects for update
  using (
    bucket_id = 'avatars'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

create policy "Users can delete their own avatars"
  on storage.objects for delete
  using (
    bucket_id = 'avatars'
    and auth.uid()::text = (storage.foldername(name))[1]
  );
