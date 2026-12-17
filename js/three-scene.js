/* ============================================================
 * 场地布置方案生成平台 —— 真 3D 场景模块（three-scene.js）
 * 基于 Three.js r128：透视相机 / PBR 材质 / 方向光软阴影 /
 * 轨道控制（旋转·缩放·平移）。按活动类型生成写实 3D 场地布置。
 * 依赖全局 THREE 与 THREE.OrbitControls（js/vendor/）。
 * ============================================================ */

const Visual3D = (function () {
  const COLORS = [0x93c5fd, 0xf9a8d4, 0x86efac, 0xfcd34d, 0xa5b4fc, 0xfda4af, 0x67e8f9, 0xcbd5e1, 0xfde68a, 0xc4b5fd];

  /* ---------- 文字精灵（用于分区标签 / 尺寸标注） ---------- */
  function makeTextSprite(text, opts = {}) {
    const fontSize = opts.fontSize || 56;
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    ctx.font = `bold ${fontSize}px "Microsoft YaHei","PingFang SC",sans-serif`;
    const pad = 18;
    const metrics = ctx.measureText(text);
    const w = Math.ceil(metrics.width) + pad * 2;
    const h = fontSize + pad * 2;
    canvas.width = w; canvas.height = h;
    // 背景
    ctx.fillStyle = opts.bg || 'rgba(255,255,255,0.85)';
    roundRect(ctx, 0, 0, w, h, 12); ctx.fill();
    ctx.strokeStyle = opts.border || 'rgba(0,0,0,0.15)'; ctx.lineWidth = 2;
    roundRect(ctx, 1, 1, w - 2, h - 2, 12); ctx.stroke();
    // 文字
    ctx.font = `bold ${fontSize}px "Microsoft YaHei","PingFang SC",sans-serif`;
    ctx.fillStyle = opts.color || '#1e293b';
    ctx.textBaseline = 'middle'; ctx.textAlign = 'center';
    ctx.fillText(text, w / 2, h / 2 + 2);
    const tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.LinearFilter;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    const sp = new THREE.Sprite(mat);
    const scale = opts.scale || 1;
    sp.scale.set((w / h) * 1.4 * scale, 1.4 * scale, 1);
    sp.renderOrder = 999;
    return sp;
  }
  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  /* ---------- 归一化 rect → 世界坐标 ---------- */
  function worldFromRect(r, L, W) {
    return {
      x: -L / 2 + (r.x + r.w / 2) * L,
      z: -W / 2 + (r.y + r.h / 2) * W,
      sx: r.w * L,
      sz: r.h * W
    };
  }

  /* ---------- 家具工厂 ---------- */
  function makeChair(color = 0x8b5e34) {
    const g = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.06, 0.45), new THREE.MeshStandardMaterial({ color, roughness: 0.6 }));
    seat.position.y = 0.45; seat.castShadow = true; seat.receiveShadow = true;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.5, 0.06), new THREE.MeshStandardMaterial({ color, roughness: 0.6 }));
    back.position.set(0, 0.73, -0.2); back.castShadow = true;
    for (const [dx, dz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.45, 0.05), new THREE.MeshStandardMaterial({ color: 0x3f2d1a, roughness: 0.7 }));
      leg.position.set(dx, 0.225, dz); leg.castShadow = true;
      g.add(leg);
    }
    g.add(seat); g.add(back);
    return g;
  }
  function makeTable(w = 1.2, d = 0.6, color = 0xa9794b) {
    const g = new THREE.Group();
    const top = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), new THREE.MeshStandardMaterial({ color, roughness: 0.5 }));
    top.position.y = 0.75; top.castShadow = true; top.receiveShadow = true;
    for (const [dx, dz] of [[-w / 2 + 0.06, -d / 2 + 0.06], [w / 2 - 0.06, -d / 2 + 0.06], [-w / 2 + 0.06, d / 2 - 0.06], [w / 2 - 0.06, d / 2 - 0.06]]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.75, 0.06), new THREE.MeshStandardMaterial({ color: 0x5a3d20, roughness: 0.7 }));
      leg.position.set(dx, 0.375, dz); leg.castShadow = true;
      g.add(leg);
    }
    g.add(top);
    return g;
  }
  function makeBlock(w, h, d, color, rough = 0.7) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: rough }));
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }

  /* ---------- 按活动摆放家具 ---------- */
  function placeFurniture(root, activity, L, W, layout) {
    const rectOf = name => layout.rects.find(r => r.name === name);
    const put = (obj, rectName, dx = 0, dz = 0) => {
      const r = rectOf(rectName); if (!r) return;
      const p = worldFromRect(r, L, W);
      obj.position.set(p.x + dx, 0, p.z + dz);
      root.add(obj);
    };

    /* 讲座 / 庆典：排椅 */
    if (activity === 'lecture' || activity === 'festival') {
      const zoneName = activity === 'lecture' ? '听众区' : '观众区';
      const r = rectOf(zoneName);
      if (r) {
        const p = worldFromRect(r, L, W);
        const rows = activity === 'lecture' ? 8 : 6, cols = 10;
        const sx = (p.sx - 1.0) / (cols - 1), sz = (p.sz - 1.2) / (rows - 1);
        for (let i = 0; i < rows; i++) {
          for (let j = 0; j < cols; j++) {
            const c = makeChair();
            c.position.set(p.x - p.sx / 2 + 0.5 + j * sx, 0, p.z - p.sz / 2 + 0.6 + i * sz);
            c.rotation.y = 0; // 面向 -Z（舞台在远处）
            root.add(c);
          }
        }
      }
      if (activity === 'lecture') put(makeTable(1.6, 0.8), '讲台/讲授区');
      if (activity === 'festival') {
        // 舞台：高起的平台
        const r = rectOf('表演舞台区');
        if (r) {
          const p = worldFromRect(r, L, W);
          const stage = makeBlock(p.sx, 0.5, p.sz, 0x4b5563, 0.6);
          stage.position.set(p.x, 0.25, p.z); root.add(stage);
        }
      }
    }

    /* 小组 / 破冰：围坐成圈 */
    if (activity === 'group' || activity === 'icebreak') {
      const r = rectOf(activity === 'group' ? '主活动讨论区' : '开放互动区');
      if (r) {
        const p = worldFromRect(r, L, W);
        const n = activity === 'icebreak' ? 16 : 12;
        const rad = Math.min(p.sx, p.sz) * 0.36;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2;
          const c = makeChair();
          c.position.set(p.x + Math.cos(a) * rad, 0, p.z + Math.sin(a) * rad);
          c.rotation.y = a + Math.PI / 2; // 朝向圆心
          root.add(c);
        }
        // 中央矮桌
        if (activity === 'group') {
          const t = makeTable(1.2, 1.2, 0xb08968);
          t.position.set(p.x, 0, p.z); root.add(t);
        }
      }
    }

    /* 社区宣传：两侧展板 */
    if (activity === 'outreach') {
      for (const side of [-1, 1]) {
        const r = rectOf(side < 0 ? '展板展示区' : '咨询服务区');
        if (!r) continue;
        const p = worldFromRect(r, L, W);
        const count = 6;
        for (let i = 0; i < count; i++) {
          const panel = makeBlock(0.06, 1.2, 0.8, side < 0 ? 0x60a5fa : 0x34d399, 0.5);
          panel.position.set(p.x, 0.6, p.z - p.sz / 2 + 0.5 + i * ((p.sz - 1) / (count - 1)));
          root.add(panel);
        }
        if (side > 0) put(makeTable(1.2, 0.6), '咨询服务区');
      }
    }

    /* 义诊 / 咨询：隔间桌椅 + 隔断 */
    if (activity === 'clinic' || activity === 'counsel') {
      const names = activity === 'clinic'
        ? ['咨询/检查隔间 1', '咨询/检查隔间 2']
        : ['咨询室 A', '咨询室 B', '咨询室 C'];
      names.forEach(nm => {
        const r = rectOf(nm); if (!r) return;
        const p = worldFromRect(r, L, W);
        const t = makeTable(1.0, 0.6, 0xd1d5db);
        t.position.set(p.x - p.sx * 0.15, 0, p.z); root.add(t);
        const c1 = makeChair(0x64748b); c1.position.set(p.x - p.sx * 0.15, 0, p.z + 0.7); root.add(c1);
        const c2 = makeChair(0x64748b); c2.position.set(p.x + p.sx * 0.2, 0, p.z - 0.3); c2.rotation.y = Math.PI; root.add(c2);
        // 隔断矮墙
        if (p.sz > 1) {
          const wall = makeBlock(p.sx * 0.9, 1.1, 0.05, 0x94a3b8, 0.8);
          wall.position.set(p.x, 0.55, p.z - p.sz / 2 + 0.05); root.add(wall);
        }
      });
      if (activity === 'clinic') put(makeTable(1.2, 0.5), '分诊登记区');
    }

    /* 文体竞赛：中场线 + 观赛椅 */
    if (activity === 'sport') {
      const r = rectOf('竞技区');
      if (r) {
        const p = worldFromRect(r, L, W);
        const line = makeBlock(0.08, 0.02, p.sz * 0.95, 0xffffff, 0.5);
        line.position.set(p.x, 0.02, p.z); root.add(line);
      }
      const s = rectOf('观赛区');
      if (s) {
        const p = worldFromRect(s, L, W);
        for (let i = 0; i < 5; i++) {
          for (let j = 0; j < 4; j++) {
            const c = makeChair(0x64748b);
            c.position.set(p.x - p.sx / 2 + 0.3 + j * 0.5, 0, p.z - p.sz / 2 + 0.5 + i * 0.55);
            c.rotation.y = -Math.PI / 2;
            root.add(c);
          }
        }
      }
    }

    /* 招募登记：流水线窗口桌 */
    if (activity === 'recruit') {
      ['取号填表区', '等待区', '审核区', '发证区'].forEach(nm => {
        const r = rectOf(nm); if (!r) return;
        const p = worldFromRect(r, L, W);
        const t = makeTable(p.sx * 0.7, 0.5, 0xa9794b);
        t.position.set(p.x, 0, p.z - p.sz * 0.25); root.add(t);
      });
    }

    /* 亲子：彩色玩具方块 */
    if (activity === 'parentchild') {
      const r = rectOf('游戏活动区');
      if (r) {
        const p = worldFromRect(r, L, W);
        const cols = [0xfb7185, 0xfbbf24, 0x34d399, 0x60a5fa, 0xa78bfa];
        for (let i = 0; i < 10; i++) {
          const b = makeBlock(0.4, 0.4, 0.4, cols[i % cols.length], 0.5);
          b.position.set(p.x - p.sx / 2 + 0.5 + (i % 5) * (p.sx / 6), 0.2, p.z - p.sz / 2 + 0.5 + Math.floor(i / 5) * (p.sz / 3));
          root.add(b);
        }
      }
    }
  }

  /* ---------- 挂载 3D 场景到容器 ---------- */
  function mount(container, input, plan) {
    if (!window.THREE) {
      container.innerHTML = '<div class="loading" style="color:#dc2626">未加载 Three.js，无法渲染 3D 模型。请检查 js/vendor/ 目录。</div>';
      return { dispose() {}, exportPNG() { alert('3D 未加载'); }, resetCamera() {} };
    }
    const THREE = window.THREE;
    container.innerHTML = '';
    const L = Math.max(2, parseFloat(input.length) || 12);
    const W = Math.max(2, parseFloat(input.width) || 8);
    const layout = (window.KB && window.KB.LAYOUTS && window.KB.LAYOUTS[input.activity])
      ? window.KB.LAYOUTS[input.activity]
      : fallback3DLayout(plan);

    const width = container.clientWidth || 800;
    const height = 480;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf1f5f9);
    scene.fog = new THREE.Fog(0xf1f5f9, Math.max(L, W) * 2.2, Math.max(L, W) * 4);

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    const camDist = Math.max(L, W) * 1.15;
    camera.position.set(camDist * 0.85, camDist * 0.95, camDist * 0.85);

    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputEncoding = THREE.sRGBEncoding;
    container.appendChild(renderer.domElement);

    const controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(0, 0.4, 0);
    controls.maxPolarAngle = Math.PI / 2.05;
    controls.minDistance = 3;
    controls.maxDistance = camDist * 2.5;

    /* 灯光 */
    scene.add(new THREE.HemisphereLight(0xffffff, 0xcbd5e1, 0.65));
    scene.add(new THREE.AmbientLight(0xffffff, 0.25));
    const dir = new THREE.DirectionalLight(0xffffff, 1.15);
    dir.position.set(L * 0.6, Math.max(L, W) * 1.3, W * 0.7);
    dir.castShadow = true;
    dir.shadow.mapSize.width = 2048; dir.shadow.mapSize.height = 2048;
    const d = Math.max(L, W) / 2 + 4;
    dir.shadow.camera.left = -d; dir.shadow.camera.right = d;
    dir.shadow.camera.top = d; dir.shadow.camera.bottom = -d;
    dir.shadow.camera.near = 0.5; dir.shadow.camera.far = 60;
    dir.shadow.bias = -0.0006;
    scene.add(dir);

    /* 地面 */
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(L, W), new THREE.MeshStandardMaterial({ color: 0xe9e4d8, roughness: 0.9 }));
    floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

    /* 分区薄板（凸起） */
    layout.rects.forEach((r, i) => {
      const p = worldFromRect(r, L, W);
      const zone = makeBlock(p.sx * 0.96, 0.07, p.sz * 0.96, COLORS[i % COLORS.length], 0.55);
      zone.material.transparent = true; zone.material.opacity = 0.92;
      zone.position.set(p.x, 0.035, p.z); scene.add(zone);
      // 标签
      const label = plan && plan.zones && plan.zones[i]
        ? `${r.name}\n${plan.zones[i].area || ''}` : r.name;
      const sp = makeTextSprite(label, { scale: Math.min(p.sx, p.sz) * 0.16 + 0.5, fontSize: 52 });
      sp.position.set(p.x, 1.6, p.z); scene.add(sp);
    });

    /* 围墙：后/左/右 + 前墙留门洞 */
    const wallH = 3.0, wallT = 0.15, wallColor = 0xf8fafc;
    const addWall = (x, z, w, d) => {
      const wall = makeBlock(w, wallH, d, wallColor, 0.95);
      wall.position.set(x, wallH / 2, z); scene.add(wall);
    };
    addWall(0, -W / 2, L + wallT, wallT);          // 后墙
    addWall(-L / 2, 0, wallT, W + wallT);          // 左墙
    addWall(L / 2, 0, wallT, W + wallT);           // 右墙
    const doorW = Math.min(L * 0.18, 2.4);
    addWall(-L / 4 - doorW / 2, W / 2, L / 2 - doorW / 2, wallT); // 前墙左段
    addWall(L / 4 + doorW / 2, W / 2, L / 2 - doorW / 2, wallT);  // 前墙右段

    /* 入口指示 */
    const entrance = makeBlock(doorW, 0.04, 0.5, 0x16a34a, 0.6);
    entrance.position.set(0, 0.02, W / 2 - 0.1); scene.add(entrance);
    const entLabel = makeTextSprite('入口', { scale: 0.7, color: '#15803d', bg: 'rgba(255,255,255,0.9)' });
    entLabel.position.set(0, 1.2, W / 2 + 0.4); scene.add(entLabel);

    /* 家具 */
    const furnGroup = new THREE.Group();
    placeFurniture(furnGroup, input.activity, L, W, layout);
    scene.add(furnGroup);

    /* 尺寸标注 */
    const lenLabel = makeTextSprite(`长 ${L} m`, { scale: 0.6, fontSize: 44, color: '#475569' });
    lenLabel.position.set(0, 3.3, -W / 2 - 0.6); scene.add(lenLabel);
    const widLabel = makeTextSprite(`宽 ${W} m`, { scale: 0.6, fontSize: 44, color: '#475569' });
    widLabel.position.set(L / 2 + 0.7, 3.3, 0); scene.add(widLabel);

    /* 动画循环 */
    let raf = 0; let running = true;
    const animate = () => {
      if (!running) return;
      raf = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    /* 自适应大小 */
    const ro = new ResizeObserver(() => {
      const w = container.clientWidth || width;
      if (w === 0) return;
      camera.aspect = w / height; camera.updateProjectionMatrix();
      renderer.setSize(w, height);
    });
    ro.observe(container);

    /* 导出 */
    function exportPNG(filename) {
      renderer.render(scene, camera);
      const a = document.createElement('a');
      a.download = filename; a.href = renderer.domElement.toDataURL('image/png');
      document.body.appendChild(a); a.click(); a.remove();
    }
    function resetCamera() {
      camera.position.set(camDist * 0.85, camDist * 0.95, camDist * 0.85);
      controls.target.set(0, 0.4, 0); controls.update();
    }
    function dispose() {
      running = false; cancelAnimationFrame(raf); ro.disconnect(); controls.dispose();
      scene.traverse(obj => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) { (Array.isArray(obj.material) ? obj.material : [obj.material]).forEach(m => m.dispose()); }
      });
      renderer.dispose();
      if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
    }

    return { dispose, exportPNG, resetCamera };
  }

  function fallback3DLayout(plan) {
    const zones = (plan && plan.zones && plan.zones.length) ? plan.zones : [{ name: '场地', ratio: '100%' }];
    const rects = []; let y = 0.04; const gap = 0.02; const usable = 0.92 - gap * (zones.length - 1);
    zones.forEach(z => {
      const pct = parseFloat(z.ratio) / 100 || (1 / zones.length);
      const h = usable * pct;
      rects.push({ name: z.name, x: 0.06, y, w: 0.88, h });
      y += h + gap;
    });
    return { rects };
  }

  return { mount };
})();

window.Visual3D = Visual3D;
