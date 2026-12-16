import { createClient } from '@supabase/supabase-js';

// 服务端按请求携带的用户令牌创建客户端：权限仍然由 RLS 判定，
// 这里只负责把“当前是谁”传给数据库，不用 service_role 绕开权限。
export function createSupabaseForRequest(request) {
  const url = process.env.SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    const err = new Error('服务端缺少 SUPABASE_URL 或 SUPABASE_ANON_KEY');
    err.code = 'NO_ENV';
    throw err;
  }

  const authHeader = request.headers.get('authorization') || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';

  return createClient(url, anonKey, {
    global: {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    },
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
