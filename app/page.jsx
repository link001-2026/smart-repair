'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { authFetch } from '../lib/supabaseBrowser';
import { DEMO_REPORTS } from '../lib/demoData';
import { STATUS_LABELS, STATUS_STYLES } from '../lib/constants';

const FILTERS = [
  { key: 'all', label: '全部' },
  { key: 'pending', label: '待处理' },
  { key: 'processing', label: '处理中' },
  { key: 'done', label: '已完成' },
];

export default function ReportListPage() {
  const [reports, setReports] = useState([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let alive = true;

    async function load() {
      try {
        const res = await authFetch('/api/reports', { cache: 'no-store' });
        const json = await res.json();
        if (!alive) return;
        if (!res.ok) {
          setNotice(
            json.code === 'NO_ENV'
              ? '还没有配置数据库连接，下面显示的是演示数据'
              : json.message || '读取报修列表失败'
          );
          setReports(DEMO_REPORTS);
        } else {
          setReports(json.data || []);
        }
      } catch {
        if (!alive) return;
        setNotice('没有连到数据库，下面显示的是演示数据');
        setReports(DEMO_REPORTS);
      } finally {
        if (alive) setLoading(false);
      }
    }

    load();
    return () => {
      alive = false;
    };
  }, []);

  // 筛选只在前端做：列表本来就是按小组取全量，不必为筛选再查一次库
  const visible = filter === 'all' ? reports : reports.filter((r) => r.status === filter);

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900">报修列表</h1>
          <p className="mt-1 text-sm text-slate-500">同一小组的报修都会出现在这里，点击记录查看详情。</p>
        </div>
        <Link href="/new" className="btn btn-primary">
          新建报修
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key)}
            className={`btn btn-sm ${filter === f.key ? 'border-blue-600 bg-blue-600 text-white hover:bg-blue-700' : ''}`}
          >
            {f.label}
          </button>
        ))}
        <span className="ml-auto self-center text-xs text-slate-400">
          {loading ? '正在读取…' : `共 ${visible.length} 条`}
        </span>
      </div>

      {notice ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {notice}
        </div>
      ) : null}

      <div className="space-y-3">
        {loading ? <div className="card text-sm text-slate-500">正在读取报修记录…</div> : null}

        {!loading && visible.length === 0 ? (
          <div className="card text-sm text-slate-500">
            当前筛选下没有记录，点“全部”可以恢复完整列表。
          </div>
        ) : null}

        {visible.map((r) => (
          <Link key={r.id} href={`/reports/${r.id}`} className="card block hover:border-slate-300">
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-semibold text-slate-900">
                    {r.area} · {r.device}
                  </span>
                  {String(r.id).startsWith('demo-') ? (
                    <span className="badge bg-slate-100 text-slate-600">演示</span>
                  ) : null}
                  {r.ai_suggestion ? (
                    <span className="badge bg-indigo-50 text-indigo-700">已生成建议</span>
                  ) : null}
                </div>
                <p className="mt-1 line-clamp-2 text-sm text-slate-600">{r.issue}</p>
                <p className="mt-2 text-xs text-slate-400">
                  {r.name} · {formatTime(r.created_at)}
                </p>
              </div>
              <span className={`badge shrink-0 ${STATUS_STYLES[r.status] || 'bg-slate-100 text-slate-600'}`}>
                {STATUS_LABELS[r.status] || r.status}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}

function formatTime(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
