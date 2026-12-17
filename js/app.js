/* ============================================================
 * 场地布置方案生成平台 —— UI 控制器（app.js）
 * ============================================================ */

(function () {
  const KB = window.KB;
  const Engine = window.Engine;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  /* ---------- 初始化 ---------- */
  function init() {
    // 填充活动类型
    const actSel = $('#activity');
    KB.ACTIVITY_TYPES.forEach(a => {
      const o = document.createElement('option');
      o.value = a.id; o.textContent = a.name;
      actSel.appendChild(o);
    });
    // 填充服务群体
    const grpSel = $('#group');
    KB.SERVICE_GROUPS.forEach(g => {
      const o = document.createElement('option');
      o.value = g.id; o.textContent = g.name;
      grpSel.appendChild(o);
    });

    // 标签页
    $$('.nav-tab').forEach(t => t.addEventListener('click', () => switchTab(t.dataset.tab)));

    // 生成按钮
    $('#btn-generate').addEventListener('click', onGenerate);

    // 设置（AI 接口）
    loadAISettings();
    $('#btn-settings').addEventListener('click', () => $('#settings-modal').classList.add('open'));
    $('#settings-close').addEventListener('click', () => $('#settings-modal').classList.remove('open'));
    $('#settings-save').addEventListener('click', saveAISettings);
    $('#use-ai').addEventListener('change', updateAIStatus);

    // 渲染规则库与场景
    renderRules();
    renderScenarios();

    // 默认填一个场景做演示
    applyScenario(KB.SCENARIOS[0]);

    switchTab('generate');
    updateAIStatus();
  }

  /* ---------- 标签页 ---------- */
  function switchTab(name) {
    $$('.nav-tab').forEach(t => t.classList.toggle('active', t.dataset.tab === name));
    $$('.tab-pane').forEach(p => p.classList.toggle('active', p.id === 'tab-' + name));
  }

  /* ---------- 收集输入 ---------- */
  function collectInput() {
    return {
      activity: $('#activity').value,
      group: $('#group').value,
      goal: $('#goal').value.trim(),
      people: $('#people').value.trim(),
      length: $('#length').value.trim(),
      width: $('#width').value.trim(),
      budget: $('#budget').value.trim(),
      materials: $('#materials').value.trim(),
      special: $('#special').value.trim()
    };
  }

  /* ---------- 校验 ---------- */
  function validate(input) {
    const errs = [];
    if (!input.activity) errs.push('请选择活动类型');
    if (!input.group) errs.push('请选择服务群体');
    if (!input.people) errs.push('请填写参与人数（必填）');
    if (!input.length || !input.width) errs.push('请填写场地长与宽（必填）');
    if (!input.goal) errs.push('请填写活动目标（必填）');
    return errs;
  }

  /* ---------- 生成 ---------- */
  async function onGenerate() {
    const input = collectInput();
    const errs = validate(input);
    const resultBox = $('#result-box');
    if (errs.length) {
      resultBox.innerHTML = `<div class="alert alert-error">请完善必填项：<br>${errs.map(e => '· ' + e).join('<br>')}</div>`;
      switchTab('generate');
      return;
    }
    const btn = $('#btn-generate');
    btn.disabled = true; btn.textContent = '生成中…';
    resultBox.innerHTML = `<div class="loading">正在生成场地布置方案…</div>`;
    try {
      const settings = getAISettings();
      const plan = await Engine.generate(input, { useAI: settings.enabled, ai: settings });
      renderResult(plan, input);
    } catch (e) {
      resultBox.innerHTML = `<div class="alert alert-error">生成失败：${e.message || e}<br>可在「设置」中关闭 AI 模式，使用内置规则引擎生成。</div>`;
    } finally {
      btn.disabled = false; btn.textContent = '生成方案';
    }
  }

  /* ---------- 渲染结果 ---------- */
  function renderResult(plan, input) {
    const box = $('#result-box');
    let html = '';
    html += `<div class="result-meta"><span class="tag tag-${plan.source}">${plan.source === 'ai' ? 'AI 生成' : '规则引擎生成'}</span><span class="muted">${plan.summary || ''}</span></div>`;

    // 3D 效果图（主） + 平面示意图（折叠辅助）
    const figL = parseFloat(input.length) || 12, figW = parseFloat(input.width) || 8;
    html += `<div class="card"><h3>3D 场地效果图 <span class="muted" style="font-weight:normal">· 拖动旋转 · 滚轮缩放 · 右键平移</span></h3><div class="scene-container" id="scene3d"></div><div class="scene-actions"><button class="btn btn-ghost btn-sm" onclick="App.reset3D()">重置视角</button></div></div>`;
    html += `<details class="prompt-box" style="margin-top:-4px"><summary>查看平面示意图（2D 俯视图）</summary><figure class="layout-figure" style="margin-top:10px">${Visual.renderSVG(input, plan)}<figcaption>图1　${esc(nameOfAct(input.activity))} × ${esc(nameOfGrp(input.group))} 平面布置示意（场地 ${figL}m × ${figW}m）</figcaption></figure></details>`;

    if (plan.source === 'ai') {
      html += `<div class="ai-output"><h3>AI 方案正文</h3><pre class="ai-text">${esc(plan.aiText)}</pre></div>`;
      html += renderEvaluation(plan.evaluation);
      html += `<details class="prompt-box"><summary>查看所用提示词（角色+背景+任务+防错）</summary><pre class="prompt-text">${esc(plan.prompt)}</pre></details>`;
    } else {
      html += `<div class="plan-grid">`;
      html += sectionCard('空间分区方案', renderZones(plan.zones));
      html += sectionCard('座位形式', `<p>${esc(plan.seating)}</p>`);
      html += sectionCard('动线设计', `<p>${esc(plan.circulation)}</p>`);
      html += sectionCard('无障碍设施', `<p>${esc(plan.accessibility)}</p>`);
      html += sectionCard('安全防护', `<p>${esc(plan.safety)}</p>`);
      html += sectionCard('氛围营造', `<p>${esc(plan.atmosphere)}</p>`);
      html += `</div>`;
      html += sectionCard('物资清单与预算估算', renderMaterials(plan.materials, plan.budgetNote));
      if (plan.appliedRules && plan.appliedRules.length) {
        html += sectionCard('已应用的规则', `<ul class="rule-list">${plan.appliedRules.map(r => `<li><b>${esc(r.group)}：</b>${esc(r.text)}</li>`).join('')}</ul>`);
      }
      html += sectionCard('注意事项（防错提醒）', `<ul class="note-list">${plan.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>`);
      html += renderEvaluation(plan.evaluation);
      html += `<details class="prompt-box"><summary>查看所用提示词（角色+背景+任务+防错）</summary><pre class="prompt-text">${esc(plan.prompt)}</pre></details>`;
    }

    html += `<div class="result-actions">
      <button class="btn btn-ghost" onclick="App.exportFigure()">导出 3D 效果图 PNG</button>
      <button class="btn btn-ghost" onclick="App.copyResult()">复制方案</button>
      <button class="btn btn-ghost" onclick="window.print()">打印 / 导出 PDF</button>
    </div>`;
    box.innerHTML = html;
    // 挂载 3D 场景（生成前先销毁旧场景，避免 WebGL 上下文泄漏）
    if (window.current3D) { try { window.current3D.dispose(); } catch (e) {} window.current3D = null; }
    window.current3D = Visual3D.mount($('#scene3d'), input, plan);
    box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function sectionCard(title, body) {
    return `<div class="card"><h3>${title}</h3>${body}</div>`;
  }

  function renderZones(zones) {
    return `<table class="zone-table"><thead><tr><th>功能区</th><th>占比</th><th>面积</th></tr></thead><tbody>${
      zones.map(z => `<tr><td>${esc(z.name)}</td><td>${esc(z.ratio)}</td><td>${esc(z.area)}</td></tr>`).join('')
    }</tbody></table>`;
  }

  function renderMaterials(mats, budgetNote) {
    let h = `<table class="mat-table"><thead><tr><th>物资</th><th>参考单价(元)</th></tr></thead><tbody>${
      mats.map(m => `<tr><td>${esc(m.name)}</td><td>${m.price}</td></tr>`).join('')
    }</tbody></table>`;
    h += `<p class="budget-note">${esc(budgetNote)}</p>`;
    return h;
  }

  function renderEvaluation(ev) {
    if (!ev) return '';
    const dimMeta = {
      space: '空间布局与活动目标匹配度',
      group: '设施细节与群体特征（安全/无障碍）匹配度',
      feasibility: '方案落地可行性'
    };
    let h = `<div class="card eval-card"><h3>三维评估 <span class="overall">综合 ${ev.overall} 分 · ${esc(ev.level)}</span></h3><div class="eval-grid">`;
    Object.keys(dimMeta).forEach(k => {
      const d = ev.dims[k];
      const color = d.score >= 85 ? '#16a34a' : d.score >= 70 ? '#2563eb' : d.score >= 60 ? '#d97706' : '#dc2626';
      h += `<div class="eval-item"><div class="eval-head"><span>${dimMeta[k]}</span><b style="color:${color}">${d.score}</b></div>
        <div class="bar"><div class="bar-fill" style="width:${d.score}%;background:${color}"></div></div>
        <p class="eval-rationale">${esc(d.rationale)}</p></div>`;
    });
    h += `</div></div>`;
    return h;
  }

  /* ---------- 规则库 / 三维映射 ---------- */
  function renderRules() {
    const box = $('#rules-list');
    box.innerHTML = KB.RULE_LIBRARY.map(r => `
      <div class="rule-item"><span class="rule-group">${esc(r.group)}</span>${esc(r.text)}</div>
    `).join('');

    // 三维映射表：活动 × 要素
    const mapBox = $('#mapping-table');
    let h = `<table class="map-table"><thead><tr><th>活动类型</th><th>座位形式</th><th>空间分区</th><th>动线</th><th>氛围</th></tr></thead><tbody>`;
    KB.ACTIVITY_TYPES.forEach(a => {
      const p = KB.ACTIVITY_PROFILES[a.id] || {};
      h += `<tr><td><b>${esc(a.name)}</b></td><td>${esc(p.seating || '—')}</td><td>${esc(p.zoning || '—')}</td><td>${esc(p.circulation || '—')}</td><td>${esc(p.atmosphere || '—')}</td></tr>`;
    });
    h += `</tbody></table>`;
    mapBox.innerHTML = h;

    // 群体优先级
    const grpBox = $('#group-priority');
    grpBox.innerHTML = KB.SERVICE_GROUPS.map(g => {
      const p = KB.GROUP_PROFILES[g.id] || { priority: [], rules: [] };
      return `<div class="grp-item"><b>${esc(g.name)}</b>
        <div class="muted">优先要素：${p.priority.map(x => esc(nameOf(x))).join('、') || '通用'}</div>
        <ul>${p.rules.map(r => `<li>${esc(r)}</li>`).join('')}</ul></div>`;
    }).join('');
  }
  function nameOf(id) { const o = KB.LAYOUT_ELEMENTS.find(x => x.id === id); return o ? o.name : id; }

  /* ---------- 典型场景 ---------- */
  function renderScenarios() {
    const box = $('#scenario-list');
    box.innerHTML = KB.SCENARIOS.map((s, i) => `
      <div class="scenario-card">
        <h4>${esc(s.name)}</h4>
        <div class="scen-meta">${esc(nameOfAct(s.activity))} · ${esc(nameOfGrp(s.group))} · ${s.people}人 · ${s.length}×${s.width}m</div>
        <p class="muted">目标：${esc(s.goal)}</p>
        <button class="btn btn-primary btn-sm" onclick="App.applyScenario(${i})">套用此场景并生成</button>
      </div>
    `).join('');
  }
  function nameOfAct(id) { const o = KB.ACTIVITY_TYPES.find(x => x.id === id); return o ? o.name : id; }
  function nameOfGrp(id) { const o = KB.SERVICE_GROUPS.find(x => x.id === id); return o ? o.name : id; }

  function applyScenario(i) {
    const s = typeof i === 'number' ? KB.SCENARIOS[i] : i;
    $('#activity').value = s.activity;
    $('#group').value = s.group;
    $('#people').value = s.people;
    $('#length').value = s.length;
    $('#width').value = s.width;
    $('#goal').value = s.goal;
    $('#budget').value = s.budget;
    $('#materials').value = s.materials;
    $('#special').value = s.special;
    switchTab('generate');
    onGenerate();
  }

  /* ---------- AI 设置 ---------- */
  function getAISettings() {
    return {
      enabled: $('#use-ai').checked,
      baseURL: $('#ai-baseurl').value.trim(),
      apiKey: $('#ai-key').value.trim(),
      model: $('#ai-model').value.trim()
    };
  }
  function loadAISettings() {
    try {
      const s = JSON.parse(localStorage.getItem('venue_ai') || '{}');
      if (s.baseURL) $('#ai-baseurl').value = s.baseURL;
      if (s.apiKey) $('#ai-key').value = s.apiKey;
      if (s.model) $('#ai-model').value = s.model;
      if (typeof s.enabled === 'boolean') $('#use-ai').checked = s.enabled;
    } catch (e) { /* ignore */ }
  }
  function saveAISettings() {
    localStorage.setItem('venue_ai', JSON.stringify(getAISettings()));
    $('#settings-modal').classList.remove('open');
    updateAIStatus();
  }
  function updateAIStatus() {
    const on = $('#use-ai').checked;
    const el = $('#ai-status');
    if (on) {
      const s = getAISettings();
      el.innerHTML = s.apiKey && s.baseURL
        ? '<span class="dot dot-green"></span> AI 模式已启用（将调用外部接口生成）'
        : '<span class="dot dot-amber"></span> AI 模式已启用，但尚未填写接口地址/密钥，将回退到规则引擎';
    } else {
      el.innerHTML = '<span class="dot dot-gray"></span> 使用内置规则引擎（离线可用，无需配置）';
    }
  }

  /* ---------- 复制结果 ---------- */
  function copyResult() {
    const text = $('#result-box').innerText;
    navigator.clipboard.writeText(text).then(() => {
      alert('方案已复制到剪贴板');
    });
  }

  /* ---------- 导出 3D 效果图 / 重置视角 ---------- */
  function exportFigure() {
    if (window.current3D) window.current3D.exportPNG('场地布置3D效果图.png');
    else alert('3D 模型尚未渲染完成');
  }
  function reset3D() {
    if (window.current3D) window.current3D.resetCamera();
  }

  /* ---------- 工具 ---------- */
  function esc(s) {
    const d = document.createElement('div');
    d.textContent = s == null ? '' : String(s);
    return d.innerHTML;
  }

  /* 暴露给内联 onclick */
  window.App = { applyScenario, copyResult, exportFigure, reset3D };

  document.addEventListener('DOMContentLoaded', init);
})();
