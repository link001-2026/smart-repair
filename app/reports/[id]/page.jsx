'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { authFetch } from '../../../lib/supabaseBrowser';
import { DEMO_REPORTS } from '../../../lib/demoData';
import { STATUS_LABELS, STATUS_STYLES } from '../../../lib/constants';

export default function ReportDetailPage({ params }) {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState('');
  const [statusBusy, setStatusBusy] = useState(false);
  const [aiState, setAiState] = useState('idle'); // idle | generating | error
  const [aiMessage, setAiMessage] = useState('');
  const [saveFailed, setSaveFailed] = useState(false);
  const busyRef = useRef(false);

  useEffect(() => {
    let alive = true;

    async function load() {
      try {
        const res = await authFetch(`/api/reports/${params.id}`, { cache: 'no-store' });
        const json = await res.json();
        if (!alive) return;
        if (!res.ok) {
          const demo = DEMO_REPORTS.find((r) => r.id === params.id);
          if (demo) {
            setReport(demo);
            setNotice('没有连到数据库，当前显示的是演示数据');
          } else {
            setNotice(json.message || '没有找到这条报修');
          }
        } else {
          setReport(json.data);
        }
      } catch {
        if (!alive) return;
        const demo = DEMO_REPORTS.find((r) => r.id === params.id);
        if (demo) {
          setReport(demo);
          setNotice('没有连到数据库，当前显示的是演示数据');
        } else {
          setNotice('读取失败，请刷新重试');
        }
      } finally {
        if (alive) setLoading(false);
      }
    }

    load();
    return () => {
      alive = false;
    };
  }, [params.id]);

  const isDemo = String(params.id).startsWith('demo-');

  async function changeStatus(next) {
    if (statusBusy || next === report.status) return;

    if (isDemo) {
      // 演示记录不写库，只在本页改状态，避免让人以为已经存下来了
      setReport((prev) => ({ ...prev, status: next }));
      setNotice('这是演示记录，状态没有写入数据库');
      return;
    }

    setStatusBusy(true);
    setNotice('');
    const previous = report.status;
    setReport((prev) => ({ ...prev, status: next }));

    try {
      const res = await authFetch(`/api/reports/${params.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: next }),
      });
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        setReport((prev) => ({ ...prev, status: previous }));
        setNotice(json.message || '状态没有改成功，请重试');
      }
    } catch {
      setReport((prev) => ({ ...prev, status: previous }));
      setNotice('网络异常，状态没有改成功');
    } finally {
      setStatusBusy(false);
    }
  }

  async function askAi(e) {
    // 连点保护：生成中按钮本身是 disabled，这里再拦一次，避免重复消耗额度
    if (busyRef.current || aiState === 'generating') return;
    busyRef.current = true;
    setAiState('generating');
    setAiMessage('');
    setSaveFailed(false);

    if (isDemo) {
      // 没有数据库时给出明确标注的模拟结果，只用来检查页面效果
      await new Promise((r) => setTimeout(r, 1200));
      setReport((prev) => ({
        ...prev,
        ai_suggestion: {
          suggestions: [
            `1. 先关闭「${report.device}」电源，等待30秒后重新开机。`,
            '2. 检查电源线与连接线是否松动、破损，换一个插座再试。',
            '3. 仍然无效请联系专业维修，不要自行拆机或带电操作。',
          ],
        },
      }));
      setAiMessage('演示记录，这是本地模拟结果，没有调用真实 AI 服务。');
      setAiState('idle');
      busyRef.current = false;
      return;
    }

    try {
      const res = await authFetch(`/api/reports/${params.id}/suggest`, { method: 'POST' });
      const json = await res.json().catch(() => ({}));

      if (!res.ok) {
        // 失败时保留原有建议，只换提示文案
        if (json.code === 'SAVE_FAILED') {
          setSaveFailed(true);
          setAiMessage('建议已生成，但没有保存成功，刷新后可能看不到。');
        } else {
          setAiMessage(json.message || '暂时无法获取建议，请稍后重试。');
        }
        setAiState('error');
        return;
      }

      setReport((prev) => ({ ...prev, ai_suggestion: json.data.ai_suggestion }));
      setAiState('idle');
      if (json.mocked) setAiMessage('当前是模拟结果，没有调用真实 AI 服务。');
    } catch {
      setAiMessage('暂时无法获取建议，请稍后重试。');
      setAiState('error');
    } finally {
      busyRef.current = false;
    }
  }

  if (loading) {
    return <div className="card text-sm text-slate-500">正在读取报修记录…</div>;
  }

  if (!report) {
    return (
      <div className="card space-y-3">
        <p className="text-sm text-red-600">{notice || '没有找到这条报修'}</p>
        <Link href="/" className="btn">
          返回列表
        </Link>
      </div>
    );
  }

  const suggestions = report.ai_suggestion?.suggestions || [];

  return (
    <section className="space-y-5">
      <div className="flex items-center justify-between">
        <Link href="/" className="text-sm text-slate-500 hover:text-slate-800">
          ← 返回列表
        </Link>
        {isDemo ? <span className="badge bg-slate-100 text-slate-600">演示记录</span> : null}
      </div>

      {notice ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {notice}
        </div>
      ) : null}

      <div className="card space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-lg font-semibold text-slate-900">
              {report.area} · {report.device}
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              报修人 {report.name} · {formatTime(report.created_at)}
            </p>
          </div>
          <span className={`badge ${STATUS_STYLES[report.status] || 'bg-slate-100 text-slate-600'}`}>
            {STATUS_LABELS[report.status] || report.status}
          </span>
        </div>

        <div className="rounded-lg bg-slate-50 px-4 py-3">
          <p className="text-xs font-medium text-slate-500">故障描述</p>
          <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-slate-800">{report.issue}</p>
        </div>

        <div>
          <p className="mb-2 text-xs font-medium text-slate-500">处理状态</p>
          <div className="flex flex-wrap gap-2">
            {['pending', 'processing', 'done'].map((s) => (
              <button
                key={s}
                type="button"
                disabled={statusBusy || report.status === s}
                onClick={() => changeStatus(s)}
                className={`btn btn-sm disabled:opacity-100 ${
                  report.status === s ? 'border-blue-600 bg-blue-50 text-blue-700' : ''
                }`}
              >
                {STATUS_LABELS[s]}
              </button>
            ))}
            <span className="self-center text-xs text-slate-400">
              {statusBusy ? '正在同步…' : ''}
            </span>
          </div>
        </div>
      </div>

      <div className="card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">AI 排查建议</h2>
            <p className="mt-1 text-xs text-slate-500">
              建议只作参考，涉及电源内部、带电拆装的情况请联系专业维修。
            </p>
          </div>
          <button
            type="button"
            onClick={askAi}
            disabled={aiState === 'generating'}
            className="btn btn-primary btn-sm disabled:opacity-60"
          >
            {aiState === 'generating' ? '正在生成…' : suggestions.length > 0 ? '重新获取建议' : '获取排查建议'}
          </button>
        </div>

        {aiState === 'generating' ? (
          <div className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-800">
            正在生成，请稍候…（生成期间不能重复点击）
          </div>
        ) : null}

        {aiState === 'error' && aiMessage ? (
          <div
            className={`rounded-lg border px-4 py-3 text-sm ${
              saveFailed
                ? 'border-amber-200 bg-amber-50 text-amber-800'
                : 'border-red-200 bg-red-50 text-red-700'
            }`}
          >
            {aiMessage}
            {!saveFailed ? (
              <button
                type="button"
                onClick={askAi}
                className="ml-2 underline underline-offset-2 hover:no-underline"
              >
                重试
              </button>
            ) : null}
          </div>
        ) : null}

        {aiMessage && aiState === 'idle' ? (
          <p className="text-xs text-slate-500">{aiMessage}</p>
        ) : null}

        {suggestions.length > 0 ? (
          <ol className="space-y-2">
            {suggestions.map((s, i) => (
              <li key={i} className="flex gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-700">
                <span className="text-slate-400">{i + 1}.</span>
                <span>{s.replace(/^\d+[.、)]\s*/, '')}</span>
              </li>
            ))}
          </ol>
        ) : (
          aiState !== 'generating' && (
            <p className="text-sm text-slate-500">还没有生成建议。点击右上角按钮，会针对这条报修的设备和故障生成三条建议。</p>
          )
        )}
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
