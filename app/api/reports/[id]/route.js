import { createSupabaseForRequest } from '../../../../lib/supabaseServer';

export const dynamic = 'force-dynamic';

const ALLOWED = ['pending', 'processing', 'done'];

function fail(message, code, status) {
  return Response.json({ ok: false, code, message }, { status });
}

export async function GET(request, { params }) {
  let supabase;
  try {
    supabase = createSupabaseForRequest(request);
  } catch (e) {
    if (e.code === 'NO_ENV') return fail('服务端未配置数据库连接', 'NO_ENV', 503);
    throw e;
  }

  const { data: userData } = await supabase.auth.getUser();
  if (!userData?.user) return fail('请先登录', 'UNAUTHENTICATED', 401);

  const { data, error } = await supabase
    .from('reports')
    .select('id,name,area,device,issue,status,created_at,ai_suggestion')
    .eq('id', params.id)
    .maybeSingle();

  if (error) return fail(error.message, 'DB_ERROR', 500);
  // 组外的人查同一编号同样拿不到数据，不额外解释原因
  if (!data) return fail('没有找到这条报修', 'NOT_FOUND', 404);

  return Response.json({ ok: true, data });
}

export async function PATCH(request, { params }) {
  let supabase;
  try {
    supabase = createSupabaseForRequest(request);
  } catch (e) {
    if (e.code === 'NO_ENV') return fail('服务端未配置数据库连接', 'NO_ENV', 503);
    throw e;
  }

  const { data: userData } = await supabase.auth.getUser();
  if (!userData?.user) return fail('请先登录', 'UNAUTHENTICATED', 401);

  let body;
  try {
    body = await request.json();
  } catch {
    return fail('请求格式不正确', 'BAD_REQUEST', 400);
  }

  const status = String(body?.status || '');
  if (!ALLOWED.includes(status)) return fail('状态取值不合法', 'BAD_STATUS', 400);

  const { data, error } = await supabase
    .from('reports')
    .update({ status })
    .eq('id', params.id)
    .select('id,status')
    .maybeSingle();

  if (error) return fail(error.message, 'DB_ERROR', 500);
  if (!data) return fail('没有权限修改这条报修', 'FORBIDDEN', 403);

  return Response.json({ ok: true, data });
}
