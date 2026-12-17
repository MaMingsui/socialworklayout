/* ============================================================
 * 场地布置方案生成平台 —— 知识库（data.js）
 * 对应计划书：
 *  - 分目标一：活动类型 × 服务群体 × 布置要素 三维映射 + 标签体系
 *  - 分目标二：输入模板 / 提示词模板 / 分类型规则库
 * ============================================================ */

/* ---------- 1. 活动类型库（实地活动类型） ---------- */
const ACTIVITY_TYPES = [
  { id: 'group',        name: '小组活动',     desc: '小规模、强互动、平等分享，如支持性小组、成长小组' },
  { id: 'outreach',     name: '社区宣传',     desc: '面向流动人群的信息传播与展位咨询' },
  { id: 'lecture',      name: '培训讲座',     desc: '单向讲授为主，配投影/板书，人数较多' },
  { id: 'festival',     name: '节日庆典',     desc: '有舞台/表演，观众聚集，氛围营造为主' },
  { id: 'clinic',       name: '义诊咨询',     desc: '分诊—咨询—检查流程，需私密与卫生' },
  { id: 'parentchild',  name: '亲子活动',     desc: '家长与儿童共同参与，游戏化、安全优先' },
  { id: 'sport',        name: '文体竞赛',     desc: '有竞技区与观赛区分隔，动线单向' },
  { id: 'recruit',      name: '招募登记',     desc: '填表—审核—发证流水线，排队秩序' },
  { id: 'counsel',      name: '咨询服务',     desc: '一对一私密沟通，安静、无干扰' },
  { id: 'icebreak',     name: '破冰团建',     desc: '强互动、需要移动与围坐，座位灵活' }
];

/* ---------- 2. 服务群体库 ---------- */
const SERVICE_GROUPS = [
  { id: 'elderly',     name: '老年人',           desc: '行动较慢、无障碍与防滑需求高' },
  { id: 'child',       name: '儿童',             desc: '高安全需求、监护视线、低矮设施' },
  { id: 'youth',       name: '青少年',           desc: '活跃、需互动空间与引导' },
  { id: 'women',       name: '妇女',             desc: '可能携带儿童，需哺乳/照护空间' },
  { id: 'vis_imp',     name: '残障人士（视障）', desc: '无锐角、软包、盲道、触觉引导' },
  { id: 'hear_imp',    name: '残障人士（听障）', desc: '视觉信息为主、字幕、振动提醒' },
  { id: 'motor_imp',   name: '残障人士（肢体）', desc: '轮椅回转、宽通道、低位台面' },
  { id: 'maternal',    name: '孕产妇',           desc: '休息区、就近卫生间、避免拥挤' },
  { id: 'adult',       name: '普通成年人',       desc: '通用标准布置' },
  { id: 'lowincome',   name: '低保/困难群体',    desc: '需隐私保护、简洁清晰的指引' }
];

/* ---------- 3. 布置要素库（六大核心要素 + 衍生） ---------- */
const LAYOUT_ELEMENTS = [
  { id: 'zoning',    name: '空间分区' },
  { id: 'seating',   name: '座位形式' },
  { id: 'circulation', name: '动线设计' },
  { id: 'accessibility', name: '无障碍设施' },
  { id: 'safety',    name: '安全防护' },
  { id: 'atmosphere', name: '氛围营造' },
  { id: 'materials', name: '物资配置' },
  { id: 'signage',   name: '标识引导' }
];

/* ---------- 4. 分目标一：三维映射关系 ----------
 * 每个「活动类型」定义其典型布置需求；
 * 每个「服务群体」定义其优先级要素与强制规则；
 * 组合时取并集 + 群体优先级置顶。
 * -------------------------------------------------- */

// 4a. 活动类型 → 典型布置需求（要素 + 默认策略）
const ACTIVITY_PROFILES = {
  group: {
    seating: '圈形或马蹄形围坐，确保每位参与者视线平等',
    zoning: '单一主活动区 + 角落物资准备区',
    circulation: '动线简洁，避免穿越讨论区',
    atmosphere: '温馨、私密，暖色调灯光'
  },
  outreach: {
    seating: '以站位为主，设少量休息座椅',
    zoning: '展位/展板区 + 咨询台 + 人流主动线',
    circulation: '单向左进右出，避免对冲',
    signage: '醒目主标题 + 分区指引牌',
    atmosphere: '醒目、信息密度高'
  },
  lecture: {
    seating: '排椅面向讲台/投影，预留过道',
    zoning: '讲授区 + 听众区 + 后方器材/控场区',
    circulation: '左右两条过道，后排先入',
    atmosphere: '专业、专注，投影清晰'
  },
  festival: {
    seating: '舞台前方观众席，后排站位',
    zoning: '表演舞台区 + 观众区 + 互动/体验区 + 后勤区',
    circulation: '观众与演员分流，预留疏散通道',
    atmosphere: '热烈、节日装饰、音响灯光'
  },
  clinic: {
    seating: '候诊排椅 + 独立咨询隔间',
    zoning: '分诊台 → 候诊区 → 咨询/检查隔间 → 出口',
    circulation: '单向流程线，医患分流',
    accessibility: '低位登记台面',
    safety: '医疗废弃物专用容器、手消点'
  },
  parentchild: {
    seating: '地垫 + 矮椅，亲子并坐',
    zoning: '游戏活动区 + 家长陪护区 + 婴儿护理区',
    circulation: '圆角无锐角，地垫防滑',
    safety: '电源遮挡、边角软包、防滑地垫'
  },
  sport: {
    seating: '观赛区阶梯/排椅，与竞技区物理分隔',
    zoning: '竞技区 + 观赛区 + 检录/休息区',
    circulation: '选手与观众动线分离',
    safety: '竞技区边界防护、急救点'
  },
  recruit: {
    seating: '等候排椅',
    zoning: '取号/填表区 → 等待区 → 审核窗口 → 发证区',
    circulation: '流水线单向，设一米线',
    signage: '每一步骤清晰指引'
  },
  counsel: {
    seating: '咨询室双人沙发/座椅成 90°，避免面对面压迫',
    zoning: '接待等候区 + 独立私密咨询室（隔音）',
    circulation: '咨询室之间互不干扰',
    atmosphere: '安静、柔和、私密'
  },
  icebreak: {
    seating: '可移动座椅，随时围成圆圈或清空',
    zoning: '大面积开放互动区，无固定家具',
    circulation: '中央留出足够活动空间',
    atmosphere: '轻松、活泼，背景音乐'
  }
};

// 4b. 服务群体 → 优先级要素（置顶） + 强制规则
const GROUP_PROFILES = {
  elderly: {
    priority: ['accessibility', 'safety', 'seating', 'circulation'],
    rules: ['座椅须带靠背与扶手', '全部地面防滑处理', '动线平缓无台阶/无高差', '充足照明，避免眩光', '就近设置卫生间与休息点']
  },
  child: {
    priority: ['safety', 'materials', 'zoning'],
    rules: ['所有家具圆角或软包处理', '墙面插座加保护盖/遮挡', '监护区与活动区视线贯通', '设施高度适配儿童（矮桌矮椅）', '地面铺设防滑软垫']
  },
  youth: {
    priority: ['circulation', 'zoning', 'seating'],
    rules: ['预留足够互动与移动空间', '避免易碎/贵重物品暴露', '设专人引导与秩序维护']
  },
  women: {
    priority: ['zoning', 'safety', 'atmosphere'],
    rules: ['设置母婴/哺乳私密空间', '携带儿童时设临时托管角', '照明充足、避免偏僻通道']
  },
  vis_imp: {
    priority: ['safety', 'accessibility', 'circulation', 'materials'],
    rules: ['无锐角突出物，家具边缘软包', '地面无高差，盲道连续贯通', '关键节点设触觉引导与语音提示', '通道两侧设连续扶手', '避免悬空线缆与低矮障碍物']
  },
  hear_imp: {
    priority: ['signage', 'atmosphere', 'materials'],
    rules: ['信息以视觉呈现为主（大字/图示）', '配字幕显示屏或现场速记', '重要提醒配振动/闪光装置', '工作人员避免背对讲话，便于读唇']
  },
  motor_imp: {
    priority: ['accessibility', 'circulation', 'seating'],
    rules: ['通道宽度 ≥ 1.2m', '轮椅回转空间 ≥ 1.5m × 1.5m', '台面/登记桌低位（约 70cm）', '关键区域设扶手', '无台阶，必要处设坡道']
  },
  maternal: {
    priority: ['seating', 'zoning', 'safety'],
    rules: ['设就近休息区与卫生间', '避免拥挤与快速动线', '可靠背半躺座椅', '饮水点就近']
  },
  adult: {
    priority: ['zoning', 'seating', 'circulation'],
    rules: ['按通用标准布置，确保通行顺畅']
  },
  lowincome: {
    priority: ['signage', 'privacy', 'atmosphere'],
    rules: ['指引简洁清晰，多图文少文字', '保护隐私，避免公开叫号暴露信息', '氛围尊重、无压力']
  }
};

// 4c. 典型「活动—群体」高优先级组合（计划书示例的延伸）
const COMBO_RULES = {
  'icebreak_child':   ['儿童破冰：座椅必须可移动且圆角，全程软垫地面，监护人在场'],
  'group_elderly':    ['长者小组：圈形围坐半径缩小，每人手边设扶手与水杯位'],
  'lecture_elderly':  ['长者讲座：前排便携专座+放大版讲义，语速提示牌'],
  'festival_child':   ['儿童庆典：舞台前设防护栏，走失儿童集合点与广播预案'],
  'clinic_elderly':   ['长者义诊：低位分诊台，优先叫号，陪人通道'],
  'outreach_vis_imp': ['视障宣传：资料配大字+盲文版，设引导员一对一']
};

/* ---------- 5. 分目标二：分类型规则库（可浏览、可勾选生效） ---------- */
const RULE_LIBRARY = [
  { id: 'r_vision',  group: '视障人群',  text: '无锐角、家具软包、留出盲道、无高差', groups: ['vis_imp'] },
  { id: 'r_hearing', group: '听障人群',  text: '视觉信息为主、配字幕/显示屏、振动提醒', groups: ['hear_imp'] },
  { id: 'r_motor',   group: '肢体残障',  text: '轮椅回转≥1.5m、通道≥1.2m、低位台面、扶手', groups: ['motor_imp'] },
  { id: 'r_child',   group: '儿童',      text: '圆角软包、电源遮挡、监护视线、防滑软垫', groups: ['child'] },
  { id: 'r_elderly', group: '老年人',    text: '防滑、带扶手座椅、平缓动线、充足照明', groups: ['elderly'] },
  { id: 'r_ice',     group: '破冰活动',  text: '可移动座椅、圆形/U形布置、开放互动区', activities: ['icebreak'] },
  { id: 'r_group',   group: '小组活动',  text: '圈形/马蹄形座位、平等视线、私密氛围', activities: ['group'] },
  { id: 'r_lecture', group: '培训讲座',  text: '排椅面向讲台、双过道、投影清晰', activities: ['lecture'] },
  { id: 'r_fest',    group: '节日庆典',  text: '舞台/观众/互动分区、疏散通道、音响灯光', activities: ['festival'] },
  { id: 'r_outreach',group: '社区宣传',  text: '展位+咨询台、单向左进右出、醒目指引', activities: ['outreach'] },
  { id: 'r_clinic',  group: '义诊咨询',  text: '分诊—候诊—隔间流程、医废容器、手消点', activities: ['clinic'] },
  { id: 'r_counsel', group: '咨询服务',  text: '私密隔音、90°座位、互不干扰', activities: ['counsel'] }
];

/* ---------- 6. 分目标二：提示词模板（角色设定+背景输入+任务指令+防错提醒） ---------- */
const PROMPT_TEMPLATE = `你是一名资深社工场地布置顾问，熟悉不同实地活动与各类服务群体（含老人、儿童、残障人士等）的特殊需求。

【背景输入】
活动类型：{{activity}}
服务群体：{{group}}
活动目标：{{goal}}
参与人数：{{people}} 人
场地尺寸：长 {{length}}m × 宽 {{width}}m（约 {{area}}㎡）
预算：{{budget}}
现有物资：{{materials}}
特殊要求：{{special}}
适用规则：{{rules}}

【任务指令】
请基于以上信息，生成一份结构化的场地布置方案，必须包含以下模块：
1. 空间分区方案（结合场地尺寸给出区域划分与大致面积）
2. 座位形式
3. 动线设计
4. 无障碍设施
5. 安全防护
6. 氛围营造
7. 物资清单
8. 注意事项

【防错提醒】
- 务必优先满足{{group}}的无障碍与安全需求，不得忽略；
- 方案必须在给定场地面积与预算内可落地，不要超出现实条件；
- 避免对特定群体使用刻板印象表述，需求须有依据；
- 如信息不足，明确指出需要补充的内容，不要臆造。`;

/* ---------- 7. 分目标三：典型测试场景（3-5 个） ---------- */
const SCENARIOS = [
  {
    name: '场景一：社区老年人防诈骗讲座',
    activity: 'lecture', group: 'elderly', people: 60, length: 12, width: 8,
    goal: '向社区老年人普及防诈骗知识，提升识别能力', budget: '500 元以内',
    materials: '投影、音响、排椅 40 把', special: '老人居多，需预留轮椅位'
  },
  {
    name: '场景二：儿童亲子破冰游戏',
    activity: 'icebreak', group: 'child', people: 30, length: 10, width: 10,
    goal: '通过破冰游戏促进亲子互动与儿童社交', budget: '800 元',
    materials: '软垫、玩具、可移动小椅', special: '儿童年龄 4-8 岁，家长陪同'
  },
  {
    name: '场景三：视障人士社区义诊',
    activity: 'clinic', group: 'vis_imp', people: 25, length: 14, width: 8,
    goal: '为视障人士提供眼部健康咨询与基础检查', budget: '1200 元',
    materials: '检查床、分诊台、隔断帘', special: '全程需引导员一对一，地面无高差'
  },
  {
    name: '场景四：妇女创业市集宣传',
    activity: 'outreach', group: 'women', people: 80, length: 18, width: 10,
    goal: '宣传妇女创业扶持政策并收集报名意向', budget: '1500 元',
    materials: '展板 6 块、咨询台 2 张、宣传折页', special: '设母婴休息区'
  }
];

/* ---------- 8. 物资单价参考（用于预算估算） ---------- */
const MATERIAL_PRICES = {
  '排椅租赁': 8, '折叠桌租赁': 15, '舞台搭建': 2000, '音响设备': 500,
  '投影设备': 300, '展板': 80, '咨询台': 100, '地毯/地垫': 120,
  '围挡/护栏': 60, '引导标识': 30, '软包材料': 150, '一次性医废容器': 25,
  '免洗洗手液': 20, '装饰物料': 200, '麦克风': 80
};

/* 暴露到全局 */
window.KB = {
  ACTIVITY_TYPES, SERVICE_GROUPS, LAYOUT_ELEMENTS,
  ACTIVITY_PROFILES, GROUP_PROFILES, COMBO_RULES,
  RULE_LIBRARY, PROMPT_TEMPLATE, SCENARIOS, MATERIAL_PRICES
};
