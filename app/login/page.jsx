'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getSupabaseBrowser } from '../../lib/supabaseBrowser';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [configured, setConfigured] = useState(true);

  useEffect(() => {
    setConfigured(Boolean(getSupabaseBrowser()));
    const supabase = getSupabaseBrowser();
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      if (data?.session) router.replace('/');
    });
  }, [router]);

  async function onSubmit(e) {
    e.preventDefault();
    setMessage('');
    const supabase = getSupabaseBrowser();
    if (!supabase) {
      setMessage('还没有配置 Supabase 地址和匿名密钥，请在 .env.local 里填写后重启。');
      return;
    }
    if (!email.trim() || !password) {
      setMessage('请填写邮箱和密码。');
      return;
    }

    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);

    if (error) {
      setMessage(`登录失败：${error.message}`);
      return;
    }
    router.replace('/');
  }

  return (
    <section className="mx-auto max-w-md space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">登录</h1>
        <p className="mt-1 text-sm text-slate-500">使用本组的测试账号登录，登录后才能查看和提交报修。</p>
      </div>

      {!configured ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          当前没有配置数据库连接，页面仍可浏览演示数据，但无法登录。配置文件见项目根目录的 .env.example。
        </div>
      ) : null}

      {message ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{message}</div>
      ) : null}

      <form onSubmit={onSubmit} className="card space-y-4">
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">邮箱</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
            placeholder="test-a@example.com"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">密码</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
            placeholder="••••••"
          />
        </div>
        <button type="submit" disabled={busy} className="btn btn-primary w-full disabled:opacity-60">
          {busy ? '正在登录…' : '登录'}
        </button>
      </form>

      <p className="text-xs leading-relaxed text-slate-500">
        账号由教师统一创建，同组的两个测试账号属于同一个小组，登录后能看到彼此的报修。账号密码不写进代码和文档。
      </p>
    </section>
  );
}
