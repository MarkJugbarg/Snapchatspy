Supabase setup for SnapHack

This file contains the minimal SQL and env setup required to run SnapHack with Supabase.

Environment variables

Set these in your deployment platform or locally (see `.env.example`):

```
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_ANON_KEY=your-anon-key
```

SQL (run in Supabase SQL editor)

```sql
create table if not exists users (
  id uuid primary key,
  email text unique,
  username text unique,
  display_name text,
  avatar text,
  bio text,
  snap_score int default 0,
  friends_count int default 0,
  streaks_count int default 0,
  created_at timestamptz default now(),
  last_active timestamptz default now()
);

create table if not exists chats (
  id text primary key,
  name text,
  avatar text,
  last_message text,
  last_message_time bigint,
  unread_count int default 0,
  is_group boolean default false,
  participants jsonb
);

create table if not exists messages (
  id text primary key,
  chat_id text references chats(id) on delete cascade,
  sender_id uuid references users(id) on delete set null,
  content text,
  type text,
  timestamp bigint,
  is_read boolean default false,
  media_url text,
  duration int
);

create table if not exists snaps (
  id text primary key,
  sender_id uuid references users(id) on delete set null,
  recipient_id uuid references users(id) on delete cascade,
  media_url text,
  type text,
  duration int,
  timestamp bigint,
  is_viewed boolean default false,
  is_opened boolean default false,
  view_time bigint
);
```

Optional RPC: increment_snap_score

```sql
create or replace function increment_snap_score(user_id uuid, inc int)
returns void as $$
begin
  update users set snap_score = coalesce(snap_score, 0) + inc where id = user_id;
end;
$$ language plpgsql;
```

Notes
- Make sure you configure RLS and policies appropriately for production.
- For development you can use the anon key but in production consider server-side protection for admin operations.
