// 智能报修小助手：表结构
// 在 Supabase 控制台的 SQL 编辑器中按顺序执行本文件，再执行 rls.sql。

-- 1. 成员表：把账号和小组绑在一起，权限判断靠它
create table if not exists public.profiles (
  user_id      uuid primary key references auth.users (id) on delete cascade,
  group_id     text not null,
  display_name text,
  created_at   timestamptz not null default now()
);

-- 2. 报修表：一条记录就是一单报修
create table if not exists public.reports (
  id              uuid primary key default gen_random_uuid(),
  group_id        text not null,
  name            text not null check (char_length(name) between 1 and 20),
  area            text not null,
  device          text not null,
  issue           text not null check (char_length(issue) between 1 and 200),
  status          text not null default 'pending'
                  check (status in ('pending', 'processing', 'done')),
  ai_suggestion   jsonb,
  ai_generated_at timestamptz,
  created_by      uuid references auth.users (id),
  created_at      timestamptz not null default now()
);

-- 3. 常用查询加索引：按小组、按时间、按状态
create index if not exists reports_group_created_idx on public.reports (group_id, created_at desc);
create index if not exists reports_group_status_idx on public.reports (group_id, status);

-- 4. 取当前登录者的小组：security definer 让它在 RLS 策略里也能用
create or replace function public.current_group()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select group_id from public.profiles where user_id = auth.uid();
$$;

-- 5. 把教师给的测试账号绑定到同一小组（把 uuid 换成实际账号的 id）
-- insert into public.profiles (user_id, group_id, display_name) values
--   ('<测试账号A的user_id>', 'group-01', '测试账号A'),
--   ('<测试账号B的user_id>', 'group-01', '测试账号B');
