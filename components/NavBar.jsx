'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getSupabaseBrowser } from '../lib/supabaseBrowser';

export default function NavBar() {
  const [email, setEmail] = useState('');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const supabase = getSupabaseBrowser();
    if (!supabase) {
      setReady(true);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      setEmail(data?.session?.user?.email || '');
      setReady(true);
    });
    const sub = supabase.auth.onAuthStateChange((_event, session) => {
      setEmail(session?.session?.user?.email || '');
    });
    return () => sub.data.subscription.unsubscribe();
  }, []);

  async function signOut() {
    const supabase = getSupabaseBrowser();
    if (supabase) await supabase.auth.signOut();
    window.location.href = '/';
  }

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex w-full max-w-3xl items-center justify-between px-4 py-3">
        <div className="flex items-center gap-4">
          <Link href="/" className="text-base font-semibold text-slate-900">
            智能报修小助手
          </Link>
          <Link href="/" className="text-sm text-slate-600 hover:text-slate-900">
            报修列表
          </Link>
          <Link href="/new" className="text-sm text-slate-600 hover:text-slate-900">
            新建报修
          </Link>
        </div>
        <div className="flex items-center gap-3 text-sm text-slate-500">
          {ready && email ? (
            <>
              <span className="hidden sm:inline">{email}</span>
              <button onClick={signOut} className="text-slate-600 underline-offset-2 hover:underline">
                退出登录
              </button>
            </>
          ) : (
            <Link href="/login" className="text-slate-600 underline-offset-2 hover:underline">
              {ready ? '登录' : '…'}
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
