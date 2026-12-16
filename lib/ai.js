// 只允许服务端调用：密钥不进入浏览器，也不进入仓库。
const SYSTEM_PROMPT = [
  '你是一名办公设备报修顾问，服务对象是没有维修经验的普通员工。',
  '请只输出三条排查建议，按序号 1. 2. 3. 排列，每条一行，不超过40字，',
  '建议必须是断电、检查连接、清洁、重启、报修这类普通人可以安全完成的操作。',
  '不要指导带电拆机、拆卸高压部件或自行更换内部元件；判断需要专业维修时，明确写出“请联系专业维修”。',
].join('');

export function isAiConfigured() {
  return Boolean(process.env.AI_API_BASE && process.env.AI_API_KEY && process.env.AI_MODEL);
}

export function isMockMode() {
  return process.env.AI_MOCK === '1';
}

// 返回 { ok, suggestions, reason, detail }
export async function generateSuggestions({ device, issue }) {
  if (isMockMode()) {
    return {
      ok: true,
      mocked: true,
      suggestions: [
        '1. 先关闭设备电源，等待30秒后重新开机。',
        '2. 检查电源线与数据线是否松动、破损。',
        '3. 仍然无效请联系专业维修，不要自行拆机。',
      ],
    };
  }

  if (!isAiConfigured()) {
    return { ok: false, reason: 'NOT_CONFIGURED', detail: 'AI 服务未配置' };
  }

  const body = {
    model: process.env.AI_MODEL,
    temperature: 0.4,
    max_tokens: 300,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      {
        role: 'user',
        content: `设备：${device}\n故障描述：${issue}\n请给出三条排查建议。`,
      },
    ],
  };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);

  try {
    const res = await fetch(`${process.env.AI_API_BASE}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${process.env.AI_API_KEY}`,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!res.ok) {
      return { ok: false, reason: 'UPSTREAM_ERROR', detail: `上游返回 ${res.status}` };
    }

    const json = await res.json();
    const text = json?.choices?.[0]?.message?.content || '';
    const suggestions = parseSuggestions(text);

    if (suggestions.length === 0) {
      return { ok: false, reason: 'EMPTY_RESULT', detail: '返回内容为空' };
    }

    // 条数异常只做截断，不因为多返回一条就判失败
    return { ok: true, mocked: false, suggestions: suggestions.slice(0, 3) };
  } catch (e) {
    const reason = e.name === 'AbortError' ? 'TIMEOUT' : 'NETWORK';
    return { ok: false, reason, detail: e.message };
  } finally {
    clearTimeout(timer);
  }
}

function parseSuggestions(text) {
  return String(text)
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .map((line) => line.replace(/^[-*•]\s*/, '').replace(/^\d+[.、)]\s*/, '').trim())
    .map((line) => `${line}`)
    .filter((line) => line.length > 0);
}

// 脱敏日志：只记录编号、耗时、结果，不记录姓名与故障原文
export function logAiCall({ reportId, duration, result, reason }) {
  console.log(
    JSON.stringify({
      tag: 'ai_call',
      report_id: reportId,
      duration_ms: duration,
      result,
      reason: reason || null,
      at: new Date().toISOString(),
    })
  );
}
