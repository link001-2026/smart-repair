# 智能报修小助手（smart-repair）

办公设备报修网站：登记故障、跟踪状态、按状态筛选，并在详情页生成三条 AI 排查建议。技术栈 Next.js 14（App Router）+ Tailwind CSS + Supabase + Vercel。

## 功能

| 功能 | 位置 | 说明 |
|---|---|---|
| 新建报修 | `app/new/page.jsx` | 姓名、办公区、设备、故障描述；必填项在页面和服务端各校验一次 |
| 报修列表 | `app/page.jsx` | 按小组展示；四个筛选按钮，点“全部”恢复完整列表，刷新回到“全部” |
| 报修详情 | `app/reports/[id]/page.jsx` | 故障描述、报修人、时间；三个状态按钮可改状态 |
| 状态流转 | `app/api/reports/[id]/route.js` | 只允许 pending / processing / done；乐观更新，失败回滚并提示 |
| 登录 | `app/login/page.jsx` | 邮箱密码登录，账号由教师创建 |
| 同组可见 | `supabase/rls.sql` | 读、写、改都限定在本组；未登录一律拒绝 |
| AI 建议 | `app/api/reports/[id]/suggest/route.js` | 只对有权查看的报修生成；三条建议存进 `ai_suggestion`，刷新和换账号都能看到 |
| 连点保护 | 详情页 + 接口 | 生成中按钮禁用，并再拦一次重复请求 |
| 失败处理 | 详情页 | 生成失败保留原报修与已有建议，可重试；保存失败单独提示 |
| 密钥保护 | `lib/ai.js` | 只在服务端读环境变量，不进浏览器、不进仓库 |

## 本地运行

```bash
npm install
cp .env.example .env.local   # 填写真实值
npm run dev                  # http://localhost:3000
```

不填环境变量也能打开页面：列表和详情显示带“演示”角标的示例数据，用于先看界面；演示记录的状态修改和 AI 建议只在当前页面模拟，不写库。

## 准备数据库

1. Supabase 新建项目，打开 SQL 编辑器。
2. 先执行 `supabase/schema.sql`（建 `profiles`、`reports` 和 `current_group()`）。
3. 再执行 `supabase/rls.sql`（开启行级权限并建权限策略）。
4. Authentication 里创建两个测试账号，然后把它们的 `user_id` 绑到同一小组：

```sql
insert into public.profiles (user_id, group_id, display_name) values
  ('<账号A的user_id>', 'group-01', '测试账号A'),
  ('<账号B的user_id>', 'group-01', '测试账号B');
```

两个账号的 `group_id` 相同，才能互相看到报修。数据库访问规则不要关闭。

## 准备 AI 服务

`.env.local` 填 `AI_API_BASE`、`AI_API_KEY`、`AI_MODEL`（OpenAI 兼容接口）。没有额度时设 `AI_MOCK=1`，接口返回三条标注为模拟的建议。正式密钥只能填服务端变量，绝不能填进任何 `NEXT_PUBLIC_` 开头的变量。

## 部署到 Vercel

1. Vercel 导入本仓库，生产分支设为 `main`。
2. Settings → Environment Variables 填 `NEXT_PUBLIC_SUPABASE_URL`、`NEXT_PUBLIC_SUPABASE_ANON_KEY`、`SUPABASE_URL`、`SUPABASE_ANON_KEY`、`AI_API_BASE`、`AI_API_KEY`、`AI_MODEL`。
3. 填完环境变量后重新部署一次，让新版本读到新配置；Preview 与 Production 建议用两套数据库。

## 目录结构

```
smart-repair/
├── app/
│   ├── page.jsx                    报修列表 + 状态筛选
│   ├── new/page.jsx                新建报修
│   ├── reports/[id]/page.jsx       详情 + 状态操作 + AI 建议
│   ├── login/page.jsx              登录
│   └── api/reports/                列表、详情、状态、建议接口
├── components/NavBar.jsx
├── lib/                            Supabase 客户端、AI 封装、常量、演示数据
├── supabase/schema.sql rls.sql     建表与权限
├── docs/                           验收清单、排错记录
└── .env.example
```

## 已验证与未验证

已验证：`npm run build` 通过，9 条路由构建成功；列表、筛选、详情、必填拦截、生成中禁用、三条建议展示在浏览器里实际操作过；未配置环境时接口返回 503，页面退回演示数据并提示。

未验证：真实 Supabase 项目上的登录、跨账号共享、RLS 拦截，以及真实 AI 调用与保存——需要课堂提供的数据库和密钥，链路尚未在本机跑通，不要当成已经通过。

## 安全说明

- 仓库里没有真实密钥，`.env.example` 只有变量名和占位符。
- 数据库权限由 RLS 判定，接口不使用 service_role 绕过权限。
- AI 调用只记录报修编号、耗时和结果，不记录姓名与故障原文。
- 没有实现删除功能，也没有为 `reports` 建 delete 策略。
