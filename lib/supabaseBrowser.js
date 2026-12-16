import { createClient } from '@supabase/supabase-js';

let client = null;

// 浏览器端只用来登录、取会话令牌；业务读写都走 /api，不在这里直接改库。
export function getSupabaseBrowser() {
  if (client) return client;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey) return null;

  client = createClient(url, anonKey);
  return client;
}

export async function authFetch(input, init = {}) {
  const supabase = getSupabaseBrowser();
  const headers = new Headers(init.headers || {});
  headers.set('Content-Type', 'application/json');

  if (supabase) {
    const { data } = await supabase.auth.getSession();
    const token = data?.session?.access_token;
    if (token) headers.set('Authorization', `Bearer ${token}`);
  }

  return fetch(input, { ...init, headers });
}
