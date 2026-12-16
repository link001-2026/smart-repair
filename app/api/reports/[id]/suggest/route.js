import { createSupabaseForRequest } from '../../../../../lib/supabaseServer';
import { generateSuggestions, logAiCall } from '../../../../../lib/ai';

export const dynamic = 'force-dynamic';

function fail(message, code, status) {
  return Response.json({ ok: false, code, message }, { status });
}

export async function POST(request, { params }) {
  let supabase;
  try {
    supabase = createSupabaseForRequest(request);
  } catch (e) {
    if (e.code === 'NO_ENV') return fail('服务端未配置数据库连接', 'NO_ENV', 503);
    throw e;
  }

  // 1. 必须登录
  const { data: userData } = await supabase.auth.getUser();
  if (!userData?.user) return fail('请先登录', 'UNAUTHENTICATED', 401);

  // 2. 必须能读到这条报修：读不到说明不存在或不在本组
  const { data: report, error: readError } = await supabase
    .from('reports')
    .select('id,device,issue,status,group_id')
    .eq('id', params.id)
    .maybeSingle();

  if (readError) return fail(readError.message, 'DB_ERROR', 500);
  if (!report) return fail('没有权限访问这条报修', 'FORBIDDEN', 403);

  // 3. 故障描述为空或无设备时不调用服务，避免浪费额度
  if (!report.issue || !report.device) return fail('这条报修缺少设备或故障描述', 'EMPTY_INPUT', 400);

  // 4. 真实调用：失败也要保留原报修，不删除历史建议
  const started = Date.now();
  const result = await generateSuggestions({ device: report.device, issue: report.issue });
  logAiCall({
    reportId: report.id,
    duration: Date.now() - started,
    result: result.ok ? 'ok' : 'fail',
    reason: result.reason,
  });

  if (!result.ok) {
    const messages = {
      NOT_CONFIGURED: 'AI 服务还没有配置密钥，暂时无法获取建议。',
      TIMEOUT: '生成超时，请稍后重试。',
      UPSTREAM_ERROR: 'AI 服务暂时不可用，请稍后重试。',
      EMPTY_RESULT: '这次没有生成出可用内容，请稍后重试。',
      NETWORK: '网络异常，暂时无法获取建议。',
    };
    return fail(messages[result.reason] || '暂时无法获取建议，请稍后重试。', 'AI_FAILED', 502);
  }

  // 5. 按报修编号幂等写入：同一条报修只保留最后一次成功的建议
  const { data: saved, error: saveError } = await supabase
    .from('reports')
    .update({
      ai_suggestion: { suggestions: result.suggestions, mocked: Boolean(result.mocked) },
      ai_generated_at: new Date().toISOString(),
    })
    .eq('id', report.id)
    .select('ai_suggestion')
    .maybeSingle();

  if (saveError || !saved) {
    // 生成成功但保存失败，要单独提示，不能让人以为已经存下来了
    return fail('建议已生成，但没有保存成功。', 'SAVE_FAILED', 500);
  }

  return Response.json({ ok: true, mocked: Boolean(result.mocked), data: { ai_suggestion: saved.ai_suggestion } });
}
