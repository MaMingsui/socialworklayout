/* ============================================================
 * 场地布置方案生成平台 —— 示意图绘制模块（visual.js）
 * 根据活动类型 + 场地尺寸 + 分区方案，用纯 SVG 绘制
 * 场地平面布置示意图（内联、离线、零依赖），支持导出 PNG。
 * ============================================================ */

const Visual = (function () {
  const COLORS = ['#dbeafe', '#fce7f3', '#dcfce7', '#fef3c7', '#e0e7ff', '#ffe4e6', '#cffafe', '#f1f5f9', '#fef9c3', '#ede9fe'];
  const STROKE = '#64748b';

  /* ---------- 各活动的布局模板（坐标为 0~1 比例） ---------- */
  const LAYOUTS = {
    lecture: {
      decor: 'lecture',
      rects: [
        { name: '器材/控场区', x: 0.02, y: 0.04, w: 0.14, h: 0.13 },
        { name: '讲台/讲授区', x: 0.34, y: 0.04, w: 0.32, h: 0.15 },
        { name: '听众区', x: 0.10, y: 0.24, w: 0.80, h: 0.66 },
        { name: '后墙疏散通道', x: 0.10, y: 0.92, w: 0.80, h: 0.06 }
      ]
    },
    festival: {
      decor: 'festival',
      rects: [
        { name: '表演舞台区', x: 0.20, y: 0.04, w: 0.60, h: 0.20 },
        { name: '观众区', x: 0.10, y: 0.28, w: 0.80, h: 0.52 },
        { name: '互动体验区', x: 0.05, y: 0.84, w: 0.43, h: 0.13 },
        { name: '后勤/疏散区', x: 0.52, y: 0.84, w: 0.43, h: 0.13 }
      ]
    },
    group: {
      decor: 'circle',
      rects: [
        { name: '物资/准备区', x: 0.02, y: 0.02, w: 0.18, h: 0.13 },
        { name: '主活动讨论区', x: 0.14, y: 0.16, w: 0.72, h: 0.72 },
        { name: '出入口缓冲', x: 0.42, y: 0.90, w: 0.16, h: 0.08 }
      ]
    },
    icebreak: {
      decor: 'circle',
      rects: [
        { name: '开放互动区', x: 0.05, y: 0.05, w: 0.78, h: 0.80 },
        { name: '物资/休息区', x: 0.86, y: 0.05, w: 0.12, h: 0.30 },
        { name: '出入口', x: 0.42, y: 0.88, w: 0.16, h: 0.10 }
      ]
    },
    outreach: {
      decor: 'outreach',
      rects: [
        { name: '展板展示区', x: 0.03, y: 0.06, w: 0.20, h: 0.86 },
        { name: '人流主动线', x: 0.26, y: 0.06, w: 0.48, h: 0.86 },
        { name: '咨询服务区', x: 0.77, y: 0.06, w: 0.20, h: 0.56 },
        { name: '休息区', x: 0.77, y: 0.66, w: 0.20, h: 0.26 }
      ]
    },
    clinic: {
      decor: 'clinic',
      rects: [
        { name: '分诊登记区', x: 0.04, y: 0.06, w: 0.26, h: 0.22 },
        { name: '候诊区', x: 0.04, y: 0.32, w: 0.26, h: 0.60 },
        { name: '咨询/检查隔间 1', x: 0.36, y: 0.06, w: 0.28, h: 0.42 },
        { name: '咨询/检查隔间 2', x: 0.36, y: 0.52, w: 0.28, h: 0.40 },
        { name: '出口通道', x: 0.70, y: 0.06, w: 0.26, h: 0.86 }
      ]
    },
    sport: {
      decor: 'sport',
      rects: [
        { name: '竞技区', x: 0.05, y: 0.06, w: 0.66, h: 0.88 },
        { name: '观赛区', x: 0.74, y: 0.06, w: 0.22, h: 0.88 }
      ]
    },
    recruit: {
      decor: 'flow',
      rects: [
        { name: '取号填表区', x: 0.04, y: 0.20, w: 0.20, h: 0.60 },
        { name: '等待区', x: 0.28, y: 0.20, w: 0.20, h: 0.60 },
        { name: '审核区', x: 0.52, y: 0.20, w: 0.20, h: 0.60 },
        { name: '发证区', x: 0.76, y: 0.20, w: 0.20, h: 0.60 }
      ]
    },
    counsel: {
      decor: 'rooms',
      rects: [
        { name: '接待等候区', x: 0.05, y: 0.10, w: 0.32, h: 0.80 },
        { name: '咨询室 A', x: 0.42, y: 0.10, w: 0.24, h: 0.36 },
        { name: '咨询室 B', x: 0.42, y: 0.52, w: 0.24, h: 0.38 },
        { name: '咨询室 C', x: 0.70, y: 0.10, w: 0.24, h: 0.36 },
        { name: '储物/茶水', x: 0.70, y: 0.52, w: 0.24, h: 0.38 }
      ]
    },
    parentchild: {
      decor: 'parentchild',
      rects: [
        { name: '游戏活动区', x: 0.05, y: 0.06, w: 0.58, h: 0.88 },
        { name: '家长陪护区', x: 0.68, y: 0.06, w: 0.27, h: 0.50 },
        { name: '婴儿护理区', x: 0.68, y: 0.62, w: 0.27, h: 0.32 }
      ]
    }
  };

  /* 通用兜底：按 plan.zones 比例纵向均分 */
  function fallbackLayout(plan) {
    const zones = (plan && plan.zones && plan.zones.length) ? plan.zones : [{ name: '场地', ratio: '100%' }];
    const rects = [];
    let y = 0.04;
    const gap = 0.02;
    const usable = 0.92 - gap * (zones.length - 1);
    zones.forEach((z, i) => {
      const pct = parseFloat(z.ratio) / 100 || (1 / zones.length);
      const h = usable * pct;
      rects.push({ name: z.name, x: 0.06, y: y, w: 0.88, h: h });
      y += h + gap;
    });
    return { decor: 'plain', rects };
  }

  /* ---------- 装饰层绘制 ---------- */
  function decorSvg(activity, vb) {
    const { w, h } = vb;
    let s = '';
    const seat = (cx, cy, rw, rh) => `<rect x="${cx}" y="${cy}" width="${rw}" height="${rh}" rx="2" fill="#475569" opacity="0.55"/>`;

    if (activity === 'lecture' || activity === 'festival') {
      // 排椅：在听众区画多行座椅
      const top = activity === 'lecture' ? 0.24 : 0.28;
      const rows = activity === 'lecture' ? 8 : 6;
      for (let r = 0; r < rows; r++) {
        const yy = (top + 0.05 + r * 0.06);
        for (let c = 0; c < 10; c++) {
          s += seat((0.14 + c * 0.072) * w, yy * h, 0.04 * w, 0.035 * h);
        }
      }
    }
    if (activity === 'group' || activity === 'icebreak') {
      // 围坐成圈
      const cx = 0.50 * w, cy = 0.50 * h, rad = 0.26 * Math.min(w, h);
      const n = activity === 'icebreak' ? 16 : 12;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        s += seat(cx + Math.cos(a) * rad - 0.015 * w, cy + Math.sin(a) * rad - 0.015 * h, 0.03 * w, 0.03 * h);
      }
    }
    if (activity === 'outreach') {
      // 展板：两侧列小方块
      for (let i = 0; i < 6; i++) {
        s += seat(0.05 * w, (0.10 + i * 0.13) * h, 0.16 * w, 0.08 * h);
        s += seat(0.79 * w, (0.10 + i * 0.13) * h, 0.16 * w, 0.08 * h);
      }
    }
    if (activity === 'clinic' || activity === 'counsel') {
      // 隔间内画桌椅示意
      const cells = activity === 'clinic'
        ? [[0.36, 0.06, 0.28, 0.42], [0.36, 0.52, 0.28, 0.40]]
        : [[0.42, 0.10, 0.24, 0.36], [0.42, 0.52, 0.24, 0.38], [0.70, 0.10, 0.24, 0.36], [0.70, 0.52, 0.24, 0.38]];
      cells.forEach(c => {
        s += `<rect x="${(c[0] + 0.04) * w}" y="${(c[1] + c[3] / 2 - 0.03) * h}" width="${0.08 * w}" height="${0.06 * h}" rx="3" fill="#94a3b8" opacity="0.5"/>`;
        s += seat((c[0] + c[2] / 2 - 0.02) * w, (c[1] + 0.08) * h, 0.04 * w, 0.04 * h);
      });
    }
    if (activity === 'sport') {
      // 竞技区中场线 + 观赛台阶
      s += `<line x1="${0.38 * w}" y1="${0.06 * h}" x2="${0.38 * w}" y2="${0.94 * h}" stroke="#fff" stroke-width="3" stroke-dasharray="8 6"/>`;
      s += `<circle cx="${0.38 * w}" cy="${0.50 * h}" r="${0.08 * w}" fill="none" stroke="#fff" stroke-width="3"/>`;
    }
    if (activity === 'recruit') {
      // 流水线箭头
      [0.24, 0.48, 0.72].forEach(x => {
        s += `<path d="M ${x * w} ${0.50 * h} l 14 0 m -6 -6 l 6 6 l -6 6" stroke="#0ea5e9" stroke-width="2.5" fill="none"/>`;
      });
    }
    if (activity === 'parentchild') {
      // 游戏区画几个玩具圆点
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        s += `<circle cx="${(0.34 + Math.cos(a) * 0.18) * w}" cy="${(0.50 + Math.sin(a) * 0.30) * h}" r="${0.018 * w}" fill="#f472b6"/>`;
      }
    }
    return s;
  }

  /* ---------- 主渲染：返回 SVG 字符串 ---------- */
  function renderSVG(input, plan) {
    const L = parseFloat(input.length) || 12;
    const W = parseFloat(input.width) || 8;
    const scale = 80;
    const w = Math.round(L * scale);
    const h = Math.round(W * scale);

    const layout = LAYOUTS[input.activity] || fallbackLayout(plan);
    const rects = layout.rects;

    let s = `<svg id="layout-svg" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="100%" style="background:#fff;border:1px solid #e5e7eb;border-radius:8px;" preserveAspectRatio="xMidYMid meet">`;

    // 场地外框
    s += `<rect x="0" y="0" width="${w}" height="${h}" fill="#f8fafc" stroke="${STROKE}" stroke-width="3"/>`;

    // 分区矩形
    rects.forEach((r, i) => {
      const x = r.x * w, y = r.y * h, rw = r.w * w, rh = r.h * h;
      s += `<rect x="${x}" y="${y}" width="${rw}" height="${rh}" fill="${COLORS[i % COLORS.length]}" stroke="${STROKE}" stroke-width="1.5" rx="4"/>`;
      // 标签
      const fs = Math.max(11, Math.min(15, rw / 9));
      s += `<text x="${x + rw / 2}" y="${y + 16}" text-anchor="middle" font-size="${fs}" font-weight="600" fill="#1e293b">${esc(r.name)}</text>`;
      if (plan && plan.zones) {
        const z = plan.zones[i];
        if (z && z.area && z.area !== '—') {
          s += `<text x="${x + rw / 2}" y="${y + rh - 6}" text-anchor="middle" font-size="${fs - 2}" fill="#475569">${esc(z.area)}</text>`;
        }
      }
    });

    // 装饰
    s += decorSvg(input.activity, { w, h });

    // 出入口（底边中间）
    s += `<rect x="${(0.44) * w}" y="${h - 2}" width="${0.12 * w}" height="4" fill="#16a34a"/>`;
    s += `<text x="${0.50 * w}" y="${h - 8}" text-anchor="middle" font-size="10" fill="#16a34a" font-weight="600">入口</text>`;

    // 尺寸标注
    s += `<text x="${0.50 * w}" y="14" text-anchor="middle" font-size="11" fill="#64748b">长 ${L} m</text>`;
    s += `<text x="${w - 6}" y="${0.50 * h}" text-anchor="middle" font-size="11" fill="#64748b" transform="rotate(90 ${w - 6} ${0.50 * h})">宽 ${W} m</text>`;

    s += `</svg>`;
    return s;
  }

  /* ---------- 导出 PNG ---------- */
  function exportPNG(svgEl, filename) {
    if (!svgEl) { alert('未找到示意图'); return; }
    const clone = svgEl.cloneNode(true);
    clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    const vb = svgEl.viewBox.baseVal;
    const w = vb.width || 960, ht = vb.height || 640;
    const xml = new XMLSerializer().serializeToString(clone);
    const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = function () {
      const canvas = document.createElement('canvas');
      const scale = 2;
      canvas.width = w * scale; canvas.height = ht * scale;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      const a = document.createElement('a');
      a.download = filename; a.href = canvas.toDataURL('image/png');
      document.body.appendChild(a); a.click(); a.remove();
    };
    img.onerror = function () { alert('导出失败：浏览器可能拦截了 SVG 渲染，请改用截图。'); };
    img.src = url;
  }

  function esc(s) {
    const d = document.createElement('div');
    d.textContent = s == null ? '' : String(s);
    return d.innerHTML;
  }

  return { renderSVG, exportPNG };
})();

window.Visual = Visual;
