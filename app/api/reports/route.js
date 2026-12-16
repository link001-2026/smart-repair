import { createSupabaseForRequest } from '../../../lib/supabaseServer';

export const dynamic = 'force-dynamic';

const MAX_NAME = 20;
const MAX_ISSUE = 200;

function bad(message, code = 'BAD_REQUEST', status = 400) {
  return Response.json({ ok: false, code, message }, { status });
}

export async function GET(request) {
  let supabase;
  try {
    supabase = createSupabaseForRequest(request);
  } catch (e) {
    if (e.code === 'NO_ENV') return bad('服务端未配置数据库连接', 'NO_ENV', 503);
    throw e;
  }

  const { data: userData } = await supabase.auth.getUser();
  if (!userData?.user) return bad('请先登录', 'UNAUTHENTICATED', 401);

  // 不加任何过滤条件，权限完全交给 RLS：只能看到本组的报修
  const { data, error } = await supabase
    .from('reports')
    .select('id,name,area,device,issue,status,created_at,ai_suggestion')
    .order('created_at', { ascending: false });

  if (error) return bad(error.message, 'DB_ERROR', 500);
  return Response.json({ ok: true, data });
}

export async function POST(request) {
  let supabase;
  try {
    supabase = createSupabaseForRequest(request);
  } catch (e) {
    if (e.code === 'NO_ENV') return bad('服务端未配置数据库连接', 'NO_ENV', 503);
    throw e;
  }

  const { data: userData } = await supabase.auth.getUser();
  const user = userData?.user;
  if (!user) return bad('请先登录', 'UNAUTHENTICATED', 401);

  let body;
  try {
    body = await request.json();
  } catch {
    return bad('请求格式不正确');
  }

  const name = String(body?.name || '').trim();
  const area = String(body?.area || '').trim();
  const device = String(body?.device || '').trim();
  const issue = String(body?.issue || '').trim();

  // 服务端再校验一次：前端的必填提示不能当作唯一防线
  if (!name) return bad('请填写测试姓名');
  if (name.length > MAX_NAME) return bad('测试姓名超过长度限制');
  if (!area) return bad('请选择办公区');
  if (!device) return bad('请选择设备');
  if (!issue) return bad('请填写故障描述');
  if (issue.length > MAX_ISSUE) return bad('故障描述超过长度限制');

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('group_id')
    .eq('user_id', user.id)
    .single();

  if (profileError || !profile?.group_id) {
    return bad('当前账号没有绑定小组，请联系教师', 'NO_GROUP', 403);
  }

  const { data, error } = await supabase
    .from('reports')
    .insert({
      name,
      area,
      device,
      issue,
      status: 'pending',
      group_id: profile.group_id,
      created_by: user.id,
    })
    .select('id,name,area,device,issue,status,created_at,ai_suggestion')
    .single();

  if (error) return bad(error.message, 'DB_ERROR', 500);
  return Response.json({ ok: true, data });
}
