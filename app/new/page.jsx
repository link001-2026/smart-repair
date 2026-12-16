'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { authFetch } from '../../lib/supabaseBrowser';
import { AREAS, DEVICES } from '../../lib/constants';

export default function NewReportPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: '', area: AREAS[0], device: DEVICES[0], issue: '' });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [serverError, setServerError] = useState('');

  function update(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: '' }));
  }

  function validate() {
    const next = {};
    if (!form.name.trim()) next.name = '请填写测试姓名';
    if (!form.issue.trim()) next.issue = '请填写故障描述';
    if (form.issue.trim().length > 200) next.issue = '故障描述请控制在 200 字以内';
    if (form.name.trim().length > 20) next.name = '测试姓名请控制在 20 字以内';
    return next;
  }

  async function onSubmit(e) {
    e.preventDefault();
    setServerError('');
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSubmitting(true);
    try {
      const res = await authFetch('/api/reports', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      const json = await res.json();

      if (!res.ok) {
        setServerError(json.message || '提交失败，请稍后重试');
        return;
      }

      router.push(`/reports/${json.data.id}`);
    } catch {
      setServerError('网络异常，提交没有完成，请重试');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">新建报修</h1>
        <p className="mt-1 text-sm text-slate-500">带 * 的是必填项，提交后会生成本组的报修记录。</p>
      </div>

      {serverError ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {serverError}
        </div>
      ) : null}

      <form onSubmit={onSubmit} className="card space-y-5" noValidate>
        <Field label="测试姓名" required error={errors.name}>
          <input
            value={form.name}
            onChange={(e) => update('name', e.target.value)}
            placeholder="如：张三"
            className={`w-full rounded-lg border px-3 py-2 text-sm outline-none ${
              errors.name ? 'border-red-400' : 'border-slate-300 focus:border-blue-500'
            }`}
          />
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="办公区" required>
            <select
              value={form.area}
              onChange={(e) => update('area', e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {AREAS.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </Field>

          <Field label="设备" required>
            <select
              value={form.device}
              onChange={(e) => update('device', e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              {DEVICES.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </Field>
        </div>

        <Field label="故障描述" required error={errors.issue} hint={`${form.issue.length}/200`}>
          <textarea
            value={form.issue}
            onChange={(e) => update('issue', e.target.value)}
            rows={5}
            placeholder="写清楚看到的现象，例如：发送打印任务后没有反应，面板显示就绪但不出纸。"
            className={`w-full resize-y rounded-lg border px-3 py-2 text-sm outline-none ${
              errors.issue ? 'border-red-400' : 'border-slate-300 focus:border-blue-500'
            }`}
          />
        </Field>

        <div className="flex items-center gap-3">
          <button type="submit" disabled={submitting} className="btn btn-primary disabled:opacity-60">
            {submitting ? '正在提交…' : '提交报修'}
          </button>
          <Link href="/" className="btn">
            返回列表
          </Link>
        </div>
      </form>
    </section>
  );
}

function Field({ label, required, error, hint, children }) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between">
        <label className="text-sm font-medium text-slate-700">
          {label}
          {required ? <span className="ml-0.5 text-red-600">*</span> : null}
        </label>
        {hint ? <span className="text-xs text-slate-400">{hint}</span> : null}
      </div>
      {children}
      {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : null}
    </div>
  );
}
