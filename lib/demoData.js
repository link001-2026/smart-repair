// 只在没有配置数据库时用于页面演示，接口一旦可用就不会走到这里。
export const DEMO_REPORTS = [
  {
    id: 'demo-1',
    name: '张伟',
    area: '一层办公区',
    device: '打印机',
    issue: '发送打印任务后没有反应，面板一直显示就绪但不出纸。',
    status: 'pending',
    created_at: '2026-11-28T09:12:00+08:00',
    ai_suggestion: null,
  },
  {
    id: 'demo-2',
    name: '李娜',
    area: '会议室',
    device: '投影仪',
    issue: '开机后没有画面，指示灯是绿的，换了一根线也不行。',
    status: 'processing',
    created_at: '2026-11-28T10:30:00+08:00',
    ai_suggestion: {
      suggestions: [
        '1. 确认投影仪输入源切换到对应接口。',
        '2. 更换一根确定可用的视频线重试。',
        '3. 仍无画面请联系专业维修，不要自行拆机。',
      ],
    },
  },
  {
    id: 'demo-3',
    name: '王强',
    area: '财务室',
    device: '台式电脑',
    issue: '开机风扇响但屏幕一直黑屏，键盘灯不亮。',
    status: 'done',
    created_at: '2026-11-27T15:05:00+08:00',
    ai_suggestion: {
      suggestions: [
        '1. 断电后重新插拔内存条并清洁金手指。',
        '2. 更换电源线，确认插座供电正常。',
        '3. 仍无法开机请联系专业维修。',
      ],
    },
  },
];
