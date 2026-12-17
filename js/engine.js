/* ============================================================
 * 场地布置方案生成平台 —— 生成与评估引擎（engine.js）
 * 对应计划书：
 *  - 分目标二：输入模板 + 提示词 → 生成
 *  - 分目标三：三维评估（空间匹配 / 群体匹配 / 落地可行性）
 *  - 可选：接入 OpenAI 兼容接口做 AI 生成
 * ============================================================ */

const Engine = (function () {
  const KB = window.KB;

  /* ---------- 工具 ---------- */
  const byId = (list, id) => list.find(x => x.id === id);
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));

  function nameOf(id, list) { const o = byId(list, id); return o ? o.name : id; }

  /* 活动默认物资清单 */
  function activityMaterials(actId) {
    const map = {
      group: ['折叠桌租赁', '排椅租赁', '装饰物料'],
      outreach: ['展板', '咨询台', '引导标识', '装饰物料'],
      lecture: ['投影设备', '音响设备', '排椅租赁', '麦克风'],
      festival: ['舞台搭建', '音响设备', '灯光/装饰物料', '排椅租赁', '围挡/护栏'],
      clinic: ['折叠桌租赁', '一次性医废容器', '免洗洗手液', '引导标识'],
      parentchild: ['地毯/地垫', '软包材料', '装饰物料'],
      sport: ['围挡/护栏', '排椅租赁', '音响设备'],
      recruit: ['折叠桌租赁', '排椅租赁', '引导标识'],
      counsel: ['折叠桌租赁', '排椅租赁', '装饰物料'],
      icebreak: ['地毯/地垫', '可移动座椅', '装饰物料']
    };
    return map[actId] ? [...map[actId]] : ['折叠桌租赁', '排椅租赁', '引导标识'];
  }

  /* 群体附加物资 */
  function groupMaterials(grpId) {
    const map = {
      elderly: ['扶手/防滑条', '引导标识'],
      child: ['软包材料', '电源保护盖', '地毯/地垫'],
      vis_imp: ['软包材料', '盲道/触觉引导', '扶手'],
      motor_imp: ['坡道/扶手', '低位台面'],
      hear_imp: ['字幕显示屏', '引导标识'],
      maternal: ['排椅租赁', '引导标识'],
      women: ['引导标识']
    };
    return map[grpId] || [];
  }

  /* ---------- 构造提示词 ---------- */
  function buildPrompt(input) {
    const actName = nameOf(input.activity, KB.ACTIVITY_TYPES);
    const grpName = nameOf(input.group, KB.SERVICE_GROUPS);
    const area = (input.length && input.width) ? (input.length * input.width).toFixed(1) : '未提供';
    const rules = collectRules(input).map(r => `· ${r.text}（${r.group}）`).join('\n') || '通用规则';
    return KB.PROMPT_TEMPLATE
      .replace('{{activity}}', actName)
      .replace('{{group}}', grpName)
      .replace('{{goal}}', input.goal || '未填写')
      .replace('{{people}}', input.people || '未填写')
      .replace('{{length}}', input.length || '未填写')
      .replace('{{width}}', input.width || '未填写')
      .replace('{{area}}', area)
      .replace('{{budget}}', input.budget || '未提供')
      .replace('{{materials}}', input.materials || '未提供')
      .replace('{{special}}', input.special || '无')
      .replace('{{rules}}', rules);
  }

  /* 收集对该输入生效的规则（群体 + 活动 + 组合） */
  function collectRules(input) {
    const rules = [];
    KB.RULE_LIBRARY.forEach(r => {
      if (r.groups && r.groups.includes(input.group)) rules.push(r);
      if (r.activities && r.activities.includes(input.activity)) rules.push(r);
    });
    // 组合规则
    const combo = KB.COMBO_RULES[`${input.activity}_${input.group}`];
    if (combo) combo.forEach(t => rules.push({ id: 'combo', group: '组合场景', text: t }));
    return rules;
  }

  /* ---------- 规则生成器（离线可用） ---------- */
  function ruleGenerate(input) {
    const actName = nameOf(input.activity, KB.ACTIVITY_TYPES);
    const grpName = nameOf(input.group, KB.SERVICE_GROUPS);
    const actProfile = KB.ACTIVITY_PROFILES[input.activity] || {};
    const grpProfile = KB.GROUP_PROFILES[input.group] || { priority: [], rules: [] };
    const hasSize = input.length && input.width;
    const area = hasSize ? +(input.length * input.width).toFixed(1) : null;
    const people = input.people ? parseInt(input.people) : null;
    const rules = collectRules(input);

    /* 空间分区 */
    const zones = [];
    const zonePlan = {
      group: [{ name: '主活动讨论区', pct: 0.7 }, { name: '物资/准备区', pct: 0.2 }, { name: '出入口缓冲', pct: 0.1 }],
      outreach: [{ name: '展板展示区', pct: 0.35 }, { name: '咨询服务区', pct: 0.25 }, { name: '人流主动线', pct: 0.3 }, { name: '休息区', pct: 0.1 }],
      lecture: [{ name: '听众区', pct: 0.6 }, { name: '讲台/讲授区', pct: 0.2 }, { name: '器材/控场区', pct: 0.1 }, { name: '过道', pct: 0.1 }],
      festival: [{ name: '表演舞台区', pct: 0.2 }, { name: '观众区', pct: 0.45 }, { name: '互动体验区', pct: 0.2 }, { name: '后勤/疏散', pct: 0.15 }],
      clinic: [{ name: '分诊登记区', pct: 0.15 }, { name: '候诊区', pct: 0.25 }, { name: '咨询/检查隔间', pct: 0.45 }, { name: '出口通道', pct: 0.15 }],
      parentchild: [{ name: '游戏活动区', pct: 0.5 }, { name: '家长陪护区', pct: 0.3 }, { name: '婴儿护理区', pct: 0.2 }],
      sport: [{ name: '竞技区', pct: 0.55 }, { name: '观赛区', pct: 0.3 }, { name: '检录/休息区', pct: 0.15 }],
      recruit: [{ name: '取号填表区', pct: 0.25 }, { name: '等待区', pct: 0.35 }, { name: '审核发证区', pct: 0.25 }, { name: '通道', pct: 0.15 }],
      counsel: [{ name: '接待等候区', pct: 0.3 }, { name: '私密咨询室', pct: 0.6 }, { name: '储物/茶水', pct: 0.1 }],
      icebreak: [{ name: '开放互动区', pct: 0.8 }, { name: '物资/休息区', pct: 0.2 }]
    };
    const zs = zonePlan[input.activity] || zonePlan.group;
    zs.forEach(z => {
      zones.push({
        name: z.name,
        ratio: Math.round(z.pct * 100) + '%',
        area: area ? (area * z.pct).toFixed(1) + '㎡' : '—'
      });
    });

    /* 座位形式 */
    let seating = actProfile.seating || '根据活动选择合适座位形式';
    if (grpProfile.priority.includes('seating') && grpProfile.rules) {
      seating += '；' + grpProfile.rules.find(r => r.includes('椅')) || '';
    }
    if (input.group === 'elderly') seating += '；前排设优先座与轮椅停靠位';
    if (input.group === 'motor_imp') seating += '；后排/侧边预留轮椅位，通道不小于 1.2m';

    /* 动线 */
    let circulation = actProfile.circulation || '保证通行顺畅';
    if (input.group === 'vis_imp') circulation += '；全程无高差，盲道连续，关键节点触觉+语音提示';
    if (input.group === 'elderly') circulation += '；动线平缓，避免长距离行走，中途设休息点';

    /* 无障碍 */
    const acc = [];
    if (grpProfile.priority.includes('accessibility')) acc.push(...grpProfile.rules);
    acc.push(actProfile.accessibility || '');
    const accessibility = acc.filter(Boolean).join('；') || '按通用无障碍标准预留通道与扶手';

    /* 安全 */
    const safety = [];
    if (grpProfile.priority.includes('safety')) safety.push(...grpProfile.rules);
    if (actProfile.safety) safety.push(actProfile.safety);
    if (people) safety.push(`按 ${people} 人核算疏散通道宽度（每百人 ≥0.6m），保持出口畅通`);
    safety.push('场地电路、消防设施检查合格，配备急救包');
    const safetyText = safety.filter(Boolean).join('；');

    /* 氛围 */
    let atmosphere = actProfile.atmosphere || '符合活动基调';
    if (input.special) atmosphere += '；兼顾：' + input.special;

    /* 物资清单 + 预算 */
    const matList = [...new Set([...activityMaterials(input.activity), ...groupMaterials(input.group)])];
    const materials = matList.map(m => ({
      name: m,
      price: KB.MATERIAL_PRICES[m] || 50,
      note: ''
    }));
    let budgetEstimate = materials.reduce((s, m) => s + m.price, 0);
    if (people) budgetEstimate += Math.ceil(people / 20) * 30; // 耗材
    let budgetNote = '';
    if (input.budget) {
      const b = parseInt(input.budget);
      if (!isNaN(b)) budgetNote = budgetEstimate <= b ? `估算约 ${budgetEstimate} 元，在预算 ${b} 元内 ✅` : `估算约 ${budgetEstimate} 元，超出预算 ${b} 元 ⚠️，建议精简物资或调整规模`;
    } else {
      budgetNote = `估算约 ${budgetEstimate} 元（未提供预算，仅供参考）`;
    }

    /* 注意事项（防错提醒） */
    const notes = [
      `优先保障「${grpName}」的${grpProfile.priority.map(p => nameOf(p, KB.LAYOUT_ELEMENTS)).join('、')}需求`,
      '布置完成后须进行动线走查与安全巡检，确认无绊倒、无锐角、通道畅通',
      '预留 10% 机动面积应对临时需求',
      '对 AI/规则生成的内容须由社工复核后再落地，避免刻板印象'
    ];
    if (comboRules(input)) notes.unshift('⚠️ 该组合有专项规则：' + comboRules(input));

    return {
      source: 'rule',
      summary: `为「${actName}」面向「${grpName}」生成场地布置方案` + (area ? `（场地 ${area}㎡）` : '') + (people ? `，${people} 人参与` : ''),
      zones, seating, circulation, accessibility,
      safety: safetyText, atmosphere,
      materials, budgetEstimate, budgetNote, notes,
      appliedRules: rules
    };
  }

  function comboRules(input) {
    const c = KB.COMBO_RULES[`${input.activity}_${input.group}`];
    return c ? c.join('；') : '';
  }

  /* ---------- 三维评估 ---------- */
  function evaluate(plan, input) {
    const grpProfile = KB.GROUP_PROFILES[input.group] || { priority: [], rules: [] };
    const actProfile = KB.ACTIVITY_PROFILES[input.activity] || {};
    const dims = {};

    // 维度1：空间布局与活动目标匹配度
    let s1 = 80;
    if (input.length && input.width) s1 += 8;
    if (input.goal) s1 += 5;
    if (plan.zones && plan.zones.length >= 3) s1 += 5;
    if (!input.length || !input.width) s1 -= 10;
    dims.space = { score: clamp(s1, 0, 100), rationale: buildSpaceRationale(plan, input) };

    // 维度2：设施细节与群体特征（安全/无障碍）匹配度
    let s2 = 70;
    const hasAcc = (plan.accessibility || '').length > 10;
    const hasSafety = (plan.safety || '').length > 10;
    if (hasAcc) s2 += 10;
    if (hasSafety) s2 += 10;
    if (grpProfile.priority.includes('safety') && /软包|防滑|遮挡|防护/.test(plan.safety)) s2 += 5;
    if (grpProfile.priority.includes('accessibility') && /盲道|轮椅|扶手|低位|坡道/.test(plan.accessibility)) s2 += 5;
    dims.group = { score: clamp(s2, 0, 100), rationale: buildGroupRationale(plan, input) };

    // 维度3：方案落地可行性
    let s3 = 75;
    if (plan.materials && plan.materials.length) s3 += 8;
    if (plan.budgetNote) s3 += 8;
    if (/超出/.test(plan.budgetNote || '')) s3 -= 10;
    if (input.people && input.length && input.width) {
      const perCapita = (input.length * input.width) / parseInt(input.people);
      if (perCapita < 1.0) s3 -= 12; // 过密
      else if (perCapita < 1.5) s3 -= 5;
      else s3 += 5;
    }
    dims.feasibility = { score: clamp(s3, 0, 100), rationale: buildFeasibilityRationale(plan, input) };

    const avg = Math.round((dims.space.score + dims.group.score + dims.feasibility.score) / 3);
    return { dims, overall: avg, level: avg >= 85 ? '优秀' : avg >= 70 ? '良好' : avg >= 60 ? '合格' : '待改进' };
  }

  function buildSpaceRationale(plan, input) {
    const r = [];
    if (input.length && input.width) r.push(`已结合场地尺寸（${input.length}×${input.width}m）量化分区`); else r.push('缺少场地尺寸，分区为定性建议');
    if (plan.zones.length >= 3) r.push(`划分了 ${plan.zones.length} 个功能区，覆盖活动主要环节`);
    if (input.goal) r.push('呼应活动目标：' + input.goal);
    return r.join('；') + '。';
  }
  function buildGroupRationale(plan, input) {
    const grpName = nameOf(input.group, KB.SERVICE_GROUPS);
    const r = [`针对「${grpName}」配置`];
    if (/盲道|软包|无锐角/.test(plan.accessibility + plan.safety)) r.push('满足视障/防碰撞需求');
    if (/轮椅|通道|低位/.test(plan.accessibility)) r.push('满足肢体残障通行需求');
    if (/防滑|扶手|休息/.test(plan.safety + plan.accessibility)) r.push('兼顾老年友好');
    if (/监护|软包|遮挡/.test(plan.safety)) r.push('覆盖儿童安全要点');
    if (r.length === 1) r.push('建议复核群体专项需求是否全部覆盖');
    return r.join('，') + '。';
  }
  function buildFeasibilityRationale(plan, input) {
    const r = [];
    r.push(plan.budgetNote || '预算未评估');
    if (input.people && input.length && input.width) {
      const pc = ((input.length * input.width) / parseInt(input.people)).toFixed(2);
      r.push(`人均面积约 ${pc}㎡` + (pc < 1.0 ? '（偏拥挤，建议控制人数或扩大场地）' : '（合理）'));
    }
    if (plan.materials.length) r.push(`物资清单 ${plan.materials.length} 项，可直接采购/租赁`);
    return r.join('；') + '。';
  }

  /* ---------- AI 生成（OpenAI 兼容接口） ---------- */
  async function aiGenerate(input, settings) {
    const prompt = buildPrompt(input);
    const body = {
      model: settings.model || 'gpt-4o-mini',
      messages: [
        { role: 'system', content: '你是资深社工场地布置顾问，输出结构化、可落地的中文方案。' },
        { role: 'user', content: prompt }
      ],
      temperature: 0.7
    };
    const resp = await fetch(`${settings.baseURL.replace(/\/$/, '')}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${settings.apiKey}` },
      body: JSON.stringify(body)
    });
    if (!resp.ok) throw new Error(`AI 接口返回 ${resp.status}：${await resp.text()}`);
    const json = await resp.json();
    const text = json.choices && json.choices[0] && json.choices[0].message && json.choices[0].message.content;
    if (!text) throw new Error('AI 返回内容为空');
    return text;
  }

  /* ---------- 对外主入口 ---------- */
  async function generate(input, opts = {}) {
    const prompt = buildPrompt(input);
    let plan;
    if (opts.useAI && opts.ai && opts.ai.apiKey && opts.ai.baseURL) {
      const text = await aiGenerate(input, opts.ai);
      plan = { source: 'ai', aiText: text, prompt };
      // AI 文本也走评估（基于输入），给出参考分
      plan.evaluation = evaluate({ ...ruleGenerate(input) }, input);
    } else {
      plan = ruleGenerate(input);
      plan.prompt = prompt;
      plan.evaluation = evaluate(plan, input);
    }
    return plan;
  }

  return { generate, buildPrompt, collectRules };
})();

window.Engine = Engine;
