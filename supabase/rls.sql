-- 智能报修小助手：访问规则
-- 先执行 schema.sql。这里的规则是“数据库自己守门”，前端拦不住的请求也过不去。

alter table public.profiles enable row level security;
alter table public.reports  enable row level security;

-- 成员表：只能看自己那一行
drop policy if exists profiles_select_self on public.profiles;
create policy profiles_select_self on public.profiles
  for select using (auth.uid() = user_id);

drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 报修表：读、写、改都限定在本组
drop policy if exists reports_select_group on public.reports;
create policy reports_select_group on public.reports
  for select using (auth.uid() is not null and group_id = public.current_group());

drop policy if exists reports_insert_group on public.reports;
create policy reports_insert_group on public.reports
  for insert with check (
    auth.uid() is not null
    and group_id = public.current_group()
    and created_by = auth.uid()
  );

drop policy if exists reports_update_group on public.reports;
create policy reports_update_group on public.reports
  for update using (group_id = public.current_group())
  with check (group_id = public.current_group());

-- 有意不建 delete 策略：这个练习不提供删除功能，误删的代价比不删大
