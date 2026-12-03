/* =========================================================================
 * PHOTON //TWIN  —  machines.js
 * 5 道工序设备 / 光伏组件 / 六轴机器人 / AGV / 辅助构件
 * ========================================================================= */
(function () {
  const T = THREE;
  const FX = window.FX;
  const C = FX.C;

  /* ------------------------------------------------------------ 光伏组件 */
  FX.texCellCached = null;
  function makeModule(opts) {
    opts = opts || {};
    const g = new T.Group();
    const cellTex = FX.texCellCached || (FX.texCellCached = FX.texCell());
    const cellMat = new T.MeshStandardMaterial({
      map: cellTex,
      metalness: 0.35,
      roughness: 0.32,
      emissive: new T.Color(0x123c78),
      emissiveIntensity: 1.35
    });
    const panel = new T.Mesh(new T.BoxGeometry(3.1, 0.07, 2.0), cellMat);
    panel.castShadow = true;
    g.add(panel);

    const glassMat = new T.MeshPhysicalMaterial({
      color: 0xbfe6ff,
      metalness: 0,
      roughness: 0.05,
      transparent: true,
      opacity: 0.16,
      depthWrite: false
    });
    const glass = new T.Mesh(new T.BoxGeometry(3.16, 0.035, 2.04), glassMat);
    glass.position.y = 0.05;
    g.add(glass);

    const frameMat = FX.M.steel(0x8fa6c2);
    const fr = 0.06;
    for (const s of [-1, 1]) {
      const a = new T.Mesh(new T.BoxGeometry(3.26, 0.1, fr), frameMat);
      a.position.set(0, 0, s * 1.05);
      g.add(a);
      const b = new T.Mesh(new T.BoxGeometry(fr, 0.1, 2.16), frameMat);
      b.position.set(s * 1.6, 0, 0);
      g.add(b);
    }
    const rimLight = FX.strip(3.28, 0.02, 2.12, 0x4fd6ff, 0.35);
    rimLight.position.y = 0.055;
    g.add(rimLight);
    const jb = FX.box(0.34, 0.12, 0.22, FX.M.hull2(0x3a5573), 0.9, 0.02, 1.02);
    g.add(jb);
    g.traverse((o) => (o.userData.isModule = true));
    g.userData.module = true;
    return g;
  }
  FX.makeModule = makeModule;

  /* ------------------------------------------------------------ 机台底座 */
  function plinth(w, d) {
    const g = new T.Group();
    const base = FX.panelBox(w, 0.42, d, FX.M.hull2(0x152740), 0x2f7dff, 0.3);
    base.position.y = 0.21;
    g.add(base);
    const stripe = new T.Mesh(
      new T.PlaneGeometry(w * 0.98, 0.26),
      new T.MeshBasicMaterial({ map: FX.texHazard(), transparent: true, opacity: 0.5 })
    );
    stripe.position.set(0, 0.16, d / 2 + 0.005);
    g.add(stripe);
    const pool = FX.pool(w * 0.62, 0x2f7dff, 0.06);
    pool.position.y = 0.02;
    g.add(pool);
    const gap = new T.Mesh(new T.BoxGeometry(w, 0.06, d), new T.MeshBasicMaterial({ color: 0x01050b }));
    gap.position.y = 0.44;
    g.add(gap);
    return g;
  }

  function cabinet(w, h, d, x, z, screenTitle, screenSub) {
    const g = new T.Group();
    const body = FX.panelBox(w, h, d, FX.M.hull(), 0x4fd6ff, 0.26);
    body.position.set(x, h / 2, z);
    g.add(body);
    const screen = new T.Mesh(new T.PlaneGeometry(w * 0.72, h * 0.5), FX.M.screen(FX.texScreen(screenTitle, screenSub)));
    screen.position.set(x, h * 0.62, z + d / 2 + 0.011);
    g.add(screen);
    const glow = FX.glowSprite(0x2f7dff, 4);
    glow.position.set(x, h * 0.62, z + d / 2 + 0.3);
    glow.material.opacity = 0.16;
    g.add(glow);
    return g;
  }

  /* 地面工位框线（数字孪生分区） */
  function zoneFrame(w, d, color, op) {
    const g = new T.Group();
    const mat = new T.MeshBasicMaterial({ color: color || 0x2f9dff, transparent: true, opacity: op === undefined ? 0.45 : op, blending: T.AdditiveBlending, depthWrite: false });
    const t = 0.08;
    const seg = [
      [w, 0, 0, d / 2],
      [w, 0, 0, -d / 2],
      [t, 0, w / 2, 0],
      [t, 0, -w / 2, 0]
    ];
    seg.forEach(([sw, sy, sx, sz], i) => {
      const geo = i < 2 ? new T.PlaneGeometry(sw, t) : new T.PlaneGeometry(t, d);
      const m = new T.Mesh(geo, mat);
      m.rotation.x = -Math.PI / 2;
      m.position.set(sx, 0.035, sz);
      g.add(m);
    });
    // 四角短标记
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const a = new T.Mesh(new T.PlaneGeometry(1.6, t), mat);
      a.rotation.x = -Math.PI / 2; a.rotation.z = Math.PI / 4;
      a.position.set(sx * (w / 2 - 0.5), 0.035, sz * (d / 2 - 0.5));
      g.add(a);
    }
    return g;
  }

  /* 通用机台外壳：实体板 + 深色观察窗 + 底部灯带 */
  function shell(w, h, d, y, color) {
    const g = new T.Group();
    const body = FX.panelBox(w, h, d, FX.M.hull(color === undefined ? 0x93b6d4 : color), 0x6fe0ff, 0.55);
    body.position.y = y;
    g.add(body);
    /* 压条分缝 */
    const ribMat = new T.MeshBasicMaterial({ color: 0x0a1c2e, transparent: true, opacity: 0.6 });
    for (let i = 0; i < 6; i++) {
      const rib = new T.Mesh(new T.PlaneGeometry(0.05, h * 0.94), ribMat);
      rib.position.set(-w / 2 + (w / 6) * (i + 0.5), y, d / 2 + 0.016);
      g.add(rib);
    }
    // 底部冷光灯带
    const strip = FX.strip(w * 0.94, 0.05, 0.05, 0x4fd6ff, 0.6);
    strip.position.set(0, y - h / 2 + 0.06, d / 2 + 0.02);
    g.add(strip);
    const strip2 = strip.clone();
    strip2.position.z = -d / 2 - 0.02;
    g.add(strip2);
    // 侧面窗
    for (const s of [-1, 1]) {
      const win = new T.Mesh(
        new T.PlaneGeometry(w * 0.86, h * 0.46),
        new T.MeshPhysicalMaterial({
          color: 0x08243c, metalness: 0.35, roughness: 0.12,
          transparent: true, opacity: 0.72, side: T.DoubleSide
        })
      );
      win.position.set(0, y + h * 0.12, s * (d / 2 + 0.012));
      win.rotation.y = s > 0 ? 0 : Math.PI;
      g.add(win);
      const winEdge = FX.strip(w * 0.88, 0.02, 0.02, 0x4fd6ff, 0.5);
      winEdge.position.set(0, y + h * 0.12 + h * 0.23, s * (d / 2 + 0.02));
      g.add(winEdge);
    }
    /* 通风百叶 */
    const ventMat = new T.MeshBasicMaterial({ color: 0x08192a });
    for (let i = 0; i < 7; i++) {
      const v = new T.Mesh(new T.PlaneGeometry(w * 0.2, 0.035), ventMat);
      v.position.set(-w * 0.3, y - h / 2 + 0.22 + i * 0.075, d / 2 + 0.014);
      g.add(v);
    }
    /* 四角螺栓 */
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      const b = new T.Mesh(new T.CylinderGeometry(0.07, 0.07, 0.04, 8), FX.M.steel(0x9db4cc));
      b.rotation.x = Math.PI / 2;
      b.position.set(sx * (w / 2 - 0.22), y + sy * (h / 2 - 0.18), d / 2 + 0.03);
      g.add(b);
    }
    return g;
  }

  /* =====================================================================
   * ST-01  自动串焊机
   * ===================================================================== */
  function buildStringer(x) {
    const g = new T.Group();
    g.position.x = x;
    g.add(plinth(10.8, 7.4));

    /* 主罩壳：上下两层 + 深色观察窗 */
    const lower = shell(9.8, 1.05, 5.2, 1.32, 0x5d80a3);
    g.add(lower);
    const upper = shell(9.8, 1.35, 5.2, 2.62, 0x7a9cbb);
    g.add(upper);

    /* 层间灯缝 */
    const seam = FX.strip(9.9, 0.06, 0.06, 0x9fe8ff, 0.9);
    seam.position.set(0, 1.9, 2.62);
    g.add(seam);
    const seam2 = seam.clone();
    seam2.position.z = -2.62;
    g.add(seam2);

    /* 面板分缝 */
    const seamMat = new T.MeshBasicMaterial({ color: 0x0b2036, transparent: true, opacity: 0.55 });
    for (let i = 0; i < 5; i++) {
      const l = new T.Mesh(new T.PlaneGeometry(0.04, 1.0), seamMat);
      l.position.set(-3.9 + i * 1.95, 1.32, 2.61);
      g.add(l);
      const l2 = new T.Mesh(new T.PlaneGeometry(0.04, 1.25), seamMat);
      l2.position.set(-3.9 + i * 1.95, 2.62, 2.61);
      g.add(l2);
    }

    /* 顶部龙门横梁 + 排风管 */
    const postMat = FX.M.hull(0x3d5d80);
    for (let i = 0; i < 3; i++) {
      const px = -3.4 + i * 3.4;
      const beam = FX.panelBox(0.42, 0.3, 5.4, postMat, 0x6fe0ff, 0.4);
      beam.position.set(px, 3.55, 0);
      g.add(beam);
      const lamp = FX.strip(0.2, 0.06, 4.4, 0x6fe0ff, 0.55);
      lamp.position.set(px, 3.4, 0);
      g.add(lamp);
    }
    for (const sx of [-2.6, 0, 2.6]) {
      const pipe = FX.cyl(0.16, 0.16, 4.2, FX.M.steel(0x7f97b5), 10);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(sx, 3.95, 0);
      g.add(pipe);
      const cap = FX.cyl(0.26, 0.26, 0.2, FX.M.steel(0x5d7695), 12);
      cap.rotation.x = Math.PI / 2;
      cap.position.set(sx, 3.95, 2.2);
      g.add(cap);
    }

    /* 进出料口（发光框 + 暗腔） */
    for (const s of [-1, 1]) {
      const mouth = new T.Mesh(new T.PlaneGeometry(3.2, 1.5), new T.MeshBasicMaterial({ color: 0x02080f }));
      mouth.position.set(s * 4.92, 1.35, 0);
      mouth.rotation.y = s * Math.PI / 2;
      g.add(mouth);
      /* 腔体内 EL 冷光（从进出料口透出） */
      const elPanel = new T.Mesh(
        new T.PlaneGeometry(2.9, 1.35),
        new T.MeshBasicMaterial({ color: 0x9fe6ff, transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })
      );
      elPanel.position.set(s * 4.86, 1.4, 0);
      elPanel.rotation.y = s * Math.PI / 2;
      g.add(elPanel);
      const frame = FX.strip(0.07, 1.9, 4.0, 0x4fd6ff, 0.5);
      frame.position.set(s * 4.94, 1.5, 0);
      g.add(frame);
      const glow = FX.pool(1.9, 0x4fd6ff, 0.2);
      glow.position.set(s * 5.4, 0.06, 0);
      g.add(glow);
    }

    /* 红外加热灯组（透过观察窗可见） */
    const irMat = new T.MeshBasicMaterial({ color: 0xff8f36, transparent: true, opacity: 0.55 });
    const irs = [];
    for (let i = 0; i < 4; i++) {
      const ir = new T.Mesh(new T.BoxGeometry(1.6, 0.05, 3.2), irMat.clone());
      ir.position.set(-3.5 + i * 2.3, 1.62, 0);
      g.add(ir);
      irs.push(ir);
    }

    /* 端部电控柜 + 铭牌 */
    g.add(cabinet(1.25, 1.75, 0.8, 5.7, 2.0, '串焊参数', 'SOLDERING / ST-01'));
    const plate = new T.Mesh(new T.PlaneGeometry(1.6, 0.44), FX.M.screen(FX.texScreen('ST-01 串焊', 'CELL STRINGER')));
    plate.position.set(-4.1, 2.6, 2.64);
    g.add(plate);

    /* 顶部信号灯 */
    const beacon = new T.Mesh(new T.CylinderGeometry(0.1, 0.12, 0.24, 10), new T.MeshBasicMaterial({ color: 0x35e0a1 }));
    beacon.position.set(4.6, 3.5, 2.2);
    g.add(beacon);

    return {
      group: g,
      parts: { 串焊罩壳: upper, 红外加热台: irs[1], 进出料口: lower, 排风系统: g.children[0] },
      update(t) {
        irs.forEach((ir, i) => {
          ir.material.opacity = 0.28 + 0.4 * (0.5 + 0.5 * Math.sin(t * 2.4 + i * 0.9));
        });
        beacon.material.color.setHex(Math.sin(t * 3) > 0 ? 0x35e0a1 : 0x0d3a2a);
      }
    };
  }

  /* =====================================================================
   * ST-02  排版敷设机
   * ===================================================================== */
  function buildLayer(x) {
    const g = new T.Group();
    g.position.x = x;
    g.add(plinth(10.6, 7));

    const body = FX.panelBox(9.4, 1.0, 4.4, FX.M.hull(0x8aa8c6), 0x4fd6ff, 0.26);
    body.position.y = 1.0;
    g.add(body);

    // 龙门架
    const postMat = FX.M.steel(0x53688a);
    const posts = [];
    for (const s of [-1, 1]) {
      const p = FX.panelBox(0.4, 3.9, 0.4, FX.M.hull2(0x577594), 0x4fd6ff, 0.4);
      p.position.set(0, 2.6, s * 3.0);
      g.add(p);
      posts.push(p);
      const st = FX.strip(0.06, 3.4, 0.06, 0x4fd6ff, 0.45);
      st.position.set(0.22, 2.6, s * 3.22);
      g.add(st);
    }
    const beam = FX.panelBox(0.34, 0.42, 6.4, FX.M.hull2(0x6d8bab), 0x4fd6ff, 0.42);
    beam.position.set(0, 4.35, 0);
    g.add(beam);
    const rack = FX.strip(0.1, 0.06, 6.1, 0xa8d8ff, 0.55);
    rack.position.set(0.24, 4.55, 0);
    g.add(rack);

    // 龙门滑车 + 真空吸盘
    const carriage = new T.Group();
    const carBody = FX.panelBox(0.9, 0.5, 1.1, FX.M.hull(0x527093), 0x4fd6ff, 0.5);
    carriage.add(carBody);
    const arm = new T.Mesh(new T.BoxGeometry(0.16, 1.0, 0.16), postMat);
    arm.position.y = -0.6;
    carriage.add(arm);
    const head = FX.panelBox(2.6, 0.12, 2.2, FX.M.hull2(0x5f7e9f), 0x4fd6ff, 0.45);
    head.position.y = -1.15;
    carriage.add(head);
    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        if (i === 0 && j === 0) continue;
        const cup = FX.cyl(0.07, 0.1, 0.1, FX.M.rubber(), 10);
        cup.position.set(i * 0.95, -1.25, j * 0.8);
        carriage.add(cup);
      }
    }
    const gripGlow = FX.glowSprite(0x4fd6ff, 2.6);
    gripGlow.position.y = -1.25;
    gripGlow.material.opacity = 0.2;
    carriage.add(gripGlow);
    carriage.position.set(0, 4.0, 0);
    g.add(carriage);

    // 玻璃料仓（叠片）
    const mag = new T.Group();
    mag.position.set(0, 0, 4.4);
    const magFrame = FX.panelBox(4.4, 0.16, 2.6, FX.M.hull2(0x6b8aab), 0x4fd6ff, 0.3);
    magFrame.position.y = 0.5;
    mag.add(magFrame);
    for (let i = 0; i < 9; i++) {
      const gl = new T.Mesh(new T.BoxGeometry(3.9, 0.03, 2.2), FX.M.glass());
      gl.position.set(0, 0.62 + i * 0.11, 0);
      mag.add(gl);
      if (i % 3 === 0) {
        const ln = new T.LineSegments(new T.EdgesGeometry(gl.geometry), new T.LineBasicMaterial({ color: 0x69c8ff, transparent: true, opacity: 0.35 }));
        ln.position.copy(gl.position);
        mag.add(ln);
      }
    }
    for (const sx of [-2.2, 2.2]) {
      for (const sz of [-1.3, 1.3]) {
        const p = FX.box(0.08, 1.5, 0.08, postMat, sx, 0.9, sz);
        mag.add(p);
      }
    }
    g.add(mag);

    // 对位平台 + 激光十字
    const align = new T.Mesh(new T.BoxGeometry(4.4, 0.06, 3.0), new T.MeshStandardMaterial({ color: 0x54718f, metalness: 0.7, roughness: 0.35 }));
    align.position.set(-3.2, 1.55, 0);
    g.add(align);
    const cross1 = FX.strip(4.2, 0.02, 0.02, 0x35e0a1, 0.55);
    cross1.position.set(-3.2, 1.6, 0);
    g.add(cross1);
    const cross2 = FX.strip(0.02, 0.02, 2.8, 0x35e0a1, 0.55);
    cross2.position.set(-3.2, 1.6, 0);
    g.add(cross2);

    g.add(cabinet(1.2, 1.6, 0.8, 5.5, -1.6, '排版参数', 'LAY-UP / ST-02'));

    return {
      group: g,
      parts: { 上料机械手: carriage, 真空吸盘: head, 定位平台: align, 玻璃料仓: mag },
      update(t) {
        const s = Math.sin(t * 0.75);
        carriage.position.x = s * 3.0;
        carriage.position.y = 4.0 - Math.max(0, Math.cos(t * 0.75)) * 1.5;
        head.rotation.z = Math.sin(t * 0.75) * 0.05;
      }
    };
  }

  /* =====================================================================
   * ST-03  真空层压机
   * ===================================================================== */
  function buildLaminator(x) {
    const g = new T.Group();
    g.position.x = x;
    g.add(plinth(11.4, 8));

    // 下舱
    const lower = FX.panelBox(9.2, 1.0, 6.2, FX.M.hull(0x7b9bba), 0x4fd6ff, 0.3);
    lower.position.y = 1.22;
    g.add(lower);

    const heat = new T.Mesh(new T.PlaneGeometry(8.6, 5.6), new T.MeshBasicMaterial({ color: 0xff8a3c, transparent: true, opacity: 0.32 }));
    heat.rotation.x = -Math.PI / 2;
    heat.position.y = 1.73;
    g.add(heat);
    const heatGlow = FX.pool(4.6, 0xff7a2a, 0.22);
    heatGlow.position.y = 1.74;
    g.add(heatGlow);

    // 上舱（可升降）
    const upper = new T.Group();
    const lid = FX.panelBox(9.2, 1.1, 6.2, FX.M.hull(0x8fb0cf), 0x6fe0ff, 0.4);
    upper.add(lid);
    const lidStripe = FX.strip(8.8, 1.16, 0.06, 0x2f7dff, 0.12);
    upper.add(lidStripe);
    const ribMat2 = new T.MeshBasicMaterial({ color: 0x0a1b2c, transparent: true, opacity: 0.5 });
    for (let i = 0; i < 7; i++) {
      for (const s of [-1, 1]) {
        const rib = new T.Mesh(new T.PlaneGeometry(0.05, 1.0), ribMat2);
        rib.position.set(-3.9 + i * 1.3, 0, s * 3.12);
        upper.add(rib);
      }
    }
    // 观察窗
    const win = new T.Mesh(new T.PlaneGeometry(7.6, 1.6), FX.M.glass());
    win.position.set(0, 0.2, 3.12);
    upper.add(win);
    upper.position.y = 2.9;
    g.add(upper);

    // 液压缸
    const cyls = [];
    for (const sx of [-4.0, 4.0]) {
      for (const sz of [-2.5, 2.5]) {
        const barrel = FX.cyl(0.24, 0.24, 2.0, FX.M.steel(0x6d829f), 14);
        barrel.position.set(sx, 2.5, sz);
        g.add(barrel);
        const rod = FX.cyl(0.11, 0.11, 1.8, FX.M.steel(0xc7d8ec), 12);
        rod.position.set(sx, 3.5, sz);
        g.add(rod);
        cyls.push(rod);
      }
    }

    // 真空管路
    const pipeMat = FX.M.steel(0x7f97b5);
    for (let i = -1; i <= 1; i++) {
      const p = FX.cyl(0.09, 0.09, 5.6, pipeMat, 10);
      p.rotation.x = Math.PI / 2;
      p.position.set(i * 2.6, 3.9, 0);
      g.add(p);
    }

    // 侧面液压站
    const station = FX.panelBox(1.6, 1.9, 2.2, FX.M.hull2(0x2c4260), 0x4fd6ff, 0.26);
    station.position.set(5.4, 0.95, 2.4);
    g.add(station);
    const tank = FX.cyl(0.42, 0.42, 1.3, FX.M.steel(0x8aa2bd), 16);
    tank.position.set(5.4, 2.5, 2.4);
    g.add(tank);

    g.add(cabinet(1.3, 1.75, 0.8, -5.4, 2.6, '层压曲线', 'LAMINATE / ST-03'));

    // 蒸汽/热浪
    const haze = FX.glowSprite(0xffb648, 9);
    haze.position.set(0, 1.9, 0);
    haze.material.opacity = 0.14;
    g.add(haze);

    return {
      group: g,
      parts: { 上舱盖: lid, 真空压合舱: upper, 加热平台: heat, 液压升降: cyls[0] },
      update(t) {
        const cyc = (t % 12) / 12;
        const open = cyc < 0.5 ? Math.sin(cyc * Math.PI * 2) : 0;
        const lift = Math.max(0, Math.sin(cyc * Math.PI * 2)) * 1.05;
        upper.position.y = 2.9 + lift;
        cyls.forEach((r) => (r.position.y = 3.5 + lift * 0.5));
        heat.material.opacity = 0.22 + 0.16 * (0.5 + 0.5 * Math.sin(t * 2.2)) * (1 - lift);
        heatGlow.material.opacity = 0.12 + 0.1 * (1 - lift);
        haze.material.opacity = 0.08 + 0.1 * lift;
        upper.rotation.x = open * 0.0;
      }
    };
  }

  /* =====================================================================
   * ST-04  EL 检测
   * ===================================================================== */
  function buildEL(x) {
    const g = new T.Group();
    g.position.x = x;
    g.add(plinth(10.6, 7));

    // 暗箱
    const chamberMat = new T.MeshStandardMaterial({ color: 0x22344f, metalness: 0.6, roughness: 0.55 });
    const chamber = new T.Mesh(new T.BoxGeometry(8.4, 4.2, 5.2), chamberMat);
    chamber.position.y = 2.6;
    chamber.castShadow = true;
    g.add(chamber);
    FX.edges(chamber, 0x4fd6ff, 0.4);

    // 出入口
    for (const s of [-1, 1]) {
      const hole = new T.Mesh(new T.PlaneGeometry(3.6, 1.9), new T.MeshBasicMaterial({ color: 0x000308 }));
      hole.position.set(s * 4.21, 1.95, 0);
      hole.rotation.y = s * Math.PI / 2;
      g.add(hole);
      const frame = FX.strip(0.06, 2.2, 4.2, 0x35e0a1, 0.55);
      frame.position.set(s * 4.24, 2.0, 0);
      g.add(frame);
      const inner = FX.pool(1.5, 0x4fd6ff, 0.4);
      inner.position.set(s * 4.18, 1.55, 0);
      inner.rotation.x = -Math.PI / 2;
      g.add(inner);
      const spill = FX.glowSprite(0x6fe0ff, 5);
      spill.position.set(s * 4.6, 1.9, 0);
      spill.material.opacity = 0.22;
      g.add(spill);
    }

    /* 侧面分缝 + 铭牌 + 顶部桥架 */
    const seamMat = new T.MeshBasicMaterial({ color: 0x081b2c, transparent: true, opacity: 0.55 });
    for (let i = 0; i < 6; i++) {
      for (const s of [-1, 1]) {
        const rib = new T.Mesh(new T.PlaneGeometry(0.05, 3.6), seamMat);
        rib.position.set(-3.4 + i * 1.36, 2.6, s * 2.61);
        g.add(rib);
      }
    }
    const plate = new T.Mesh(new T.PlaneGeometry(1.7, 0.46), FX.M.screen(FX.texScreen('ST-04 EL', 'INSPECTION UNIT')));
    plate.position.set(-2.4, 3.4, 2.63);
    g.add(plate);
    const bcMat = new T.MeshBasicMaterial({ color: 0x35e0a1 });
    const bc = new T.Mesh(new T.SphereGeometry(0.12, 10, 8), bcMat);
    bc.position.set(3.6, 4.85, 0);
    g.add(bc);
    const bcGlow = FX.glowSprite(0x35e0a1, 1.6);
    bcGlow.position.copy(bc.position);
    bcGlow.material.opacity = 0.5;
    g.add(bcGlow);

    // 顶部导轨 + 相机
    const rail = FX.panelBox(8.0, 0.16, 0.5, FX.M.steel(0x5d7695), 0x4fd6ff, 0.35);
    rail.position.set(0, 4.85, 0);
    g.add(rail);
    const cam = new T.Group();
    const camBody = FX.panelBox(0.6, 0.55, 0.7, FX.M.hull(0x4b6686), 0x4fd6ff, 0.5);
    cam.add(camBody);
    const lens = FX.cyl(0.16, 0.16, 0.3, FX.M.steel(0x3f5a78), 14);
    lens.position.y = -0.4;
    cam.add(lens);
    const lensGlow = FX.glowSprite(0x6fe0ff, 1.1);
    lensGlow.position.y = -0.55;
    cam.add(lensGlow);
    cam.position.set(0, 4.5, 0);
    g.add(cam);

    // 扫描光面
    const scanMat = new T.MeshBasicMaterial({
      color: 0x5fe0ff,
      transparent: true,
      opacity: 0.28,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide
    });
    const scan = new T.Mesh(new T.PlaneGeometry(4.6, 2.4), scanMat);
    scan.rotation.y = Math.PI / 2;
    scan.position.set(0, 2.2, 0);
    g.add(scan);

    // 内部 EL 发光板
    const elGlow = new T.Mesh(new T.PlaneGeometry(3.4, 2.1), new T.MeshBasicMaterial({ color: 0x2b7fff, transparent: true, opacity: 0.35 }));
    elGlow.rotation.x = -Math.PI / 2;
    elGlow.position.y = 1.75;
    g.add(elGlow);

    // NG 分流
    const ng = FX.panelBox(2.2, 0.5, 1.6, FX.M.hull2(0x435f80), 0xff5470, 0.5);
    ng.position.set(3.2, 1.3, 3.0);
    g.add(ng);
    const ngLight = FX.glowSprite(0xff5470, 1.4);
    ngLight.position.set(3.2, 1.7, 3.0);
    ngLight.material.opacity = 0.35;
    g.add(ngLight);

    g.add(cabinet(1.2, 1.7, 0.8, -5.4, -2.2, 'EL 判级', 'EL VISION / ST-04'));

    return {
      group: g,
      parts: { EL相机: cam, 检测暗箱: chamber, 扫描光栅: scan, 分选机构: ng },
      update(t) {
        const p = (t * 0.42) % 1;
        scan.position.x = -3.6 + p * 7.2;
        cam.position.x = -3.2 + p * 6.4;
        scanMat.opacity = 0.16 + 0.22 * Math.sin(p * Math.PI);
        lensGlow.material.opacity = 0.5 + 0.5 * Math.sin(t * 5);
      }
    };
  }

  /* =====================================================================
   * ST-05  自动装框机
   * ===================================================================== */
  function buildFramer(x) {
    const g = new T.Group();
    g.position.x = x;
    g.add(plinth(11, 7.6));

    const table = FX.panelBox(9.0, 0.85, 5.6, FX.M.hull(0x8fadc9), 0x4fd6ff, 0.28);
    table.position.y = 1.15;
    g.add(table);

    // 四角夹紧块
    const clamps = [];
    const clampMat = FX.M.hull(0x6f8fb0);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const cl = new T.Group();
        const blk = FX.panelBox(0.8, 0.5, 0.8, clampMat, 0x6fe0ff, 0.55);
        cl.add(blk);
        const tip = FX.strip(0.5, 0.06, 0.5, 0x4fd6ff, 0.7);
        tip.position.y = 0.3;
        cl.add(tip);
        cl.position.set(sx * 2.9, 1.85, sz * 2.1);
        cl.userData.home = cl.position.clone();
        cl.userData.dir = new T.Vector3(sx, 0, sz);
        g.add(cl);
        clamps.push(cl);
      }
    }

    // 边框料仓
    const mag = new T.Group();
    mag.position.set(-1.5, 0, 3.6);
    for (let i = 0; i < 7; i++) {
      const fr = new T.Mesh(
        new T.BoxGeometry(3.5, 0.08, 0.14),
        new T.MeshStandardMaterial({ color: 0xb9c9dd, metalness: 0.9, roughness: 0.25 })
      );
      fr.position.set(0, 0.9 + i * 0.14, 0);
      mag.add(fr);
      const fr2 = fr.clone();
      fr2.position.z = 1.0;
      mag.add(fr2);
    }
    const magBase = FX.panelBox(4.2, 0.8, 1.6, FX.M.hull2(0x2c4260), 0x4fd6ff, 0.28);
    magBase.position.y = 0.4;
    mag.add(magBase);
    g.add(mag);

    // 涂胶龙门
    const glueG = new T.Group();
    const gb = FX.panelBox(0.3, 0.3, 5.4, FX.M.steel(0x5a7392), 0x4fd6ff, 0.35);
    gb.position.set(2.8, 3.4, 0);
    glueG.add(gb);
    const nozzle = new T.Group();
    const nb = FX.panelBox(0.36, 0.42, 0.36, FX.M.hull(0x527093), 0x4fd6ff, 0.5);
    nozzle.add(nb);
    const nt = FX.cyl(0.05, 0.09, 0.22, FX.M.steel(0xc7d8ec), 10);
    nt.position.y = -0.32;
    nozzle.add(nt);
    const ng = FX.glowSprite(0x35e0a1, 0.9);
    ng.position.y = -0.44;
    nozzle.add(ng);
    nozzle.position.set(2.8, 3.0, 0);
    glueG.add(nozzle);
    g.add(glueG);

    // 压合头
    const press = FX.panelBox(3.0, 0.7, 3.6, FX.M.hull2(0x6d8bab), 0x4fd6ff, 0.4);
    press.position.set(0.4, 3.55, 0);
    g.add(press);
    for (const sx of [-1.2, 1.2]) {
      const rodd = FX.cyl(0.08, 0.08, 1.2, FX.M.steel(0xc7d8ec), 10);
      rodd.position.set(0.4 + sx, 4.4, 0);
      g.add(rodd);
    }

    g.add(cabinet(1.2, 1.7, 0.8, 5.2, 2.4, '装框压力', 'FRAME / ST-05'));

    return {
      group: g,
      parts: { '边框定位/四角夹紧工作台': clamps[0], 角键料仓: mag, 涂胶机构: nozzle, 压合头: press },
      update(t) {
        const p = (Math.sin(t * 0.9) + 1) / 2;
        clamps.forEach((cl) => {
          cl.position.copy(cl.userData.home).addScaledVector(cl.userData.dir, -0.45 * p);
        });
        press.position.y = 3.55 - 0.35 * p;
        nozzle.position.z = Math.sin(t * 1.3) * 2.2;
        nozzle.position.y = 3.0 - 0.1 * Math.abs(Math.sin(t * 1.3));
      }
    };
  }

  /* =====================================================================
   * 六轴机器人
   * ===================================================================== */
  function buildRobot(x, z) {
    const g = new T.Group();
    g.position.set(x, 0, z);
    g.rotation.y = -0.5;

    const base = FX.cyl(0.62, 0.72, 0.35, new T.MeshStandardMaterial({ color: 0xc3d7ea, metalness: 0.45, roughness: 0.42 }), 24);
    base.position.y = 0.18;
    base.castShadow = true;
    g.add(base);
    const baseRing = FX.strip(1.5, 0.03, 1.5, 0x2f7dff, 0.4);
    baseRing.position.y = 0.02;
    g.add(baseRing);

    const yaw = new T.Group();
    yaw.position.y = 0.4;
    g.add(yaw);
    const turret = FX.cyl(0.45, 0.5, 0.5, new T.MeshStandardMaterial({ color: 0xd6e6f4, metalness: 0.4, roughness: 0.46 }), 20);
    turret.position.y = 0.25;
    yaw.add(turret);

    const shoulder = new T.Group();
    shoulder.position.y = 0.55;
    yaw.add(shoulder);
    const upperArmMat = new T.MeshStandardMaterial({ color: 0xcfe0f0, metalness: 0.5, roughness: 0.4 });
    const ua = FX.box(0.38, 1.85, 0.46, upperArmMat, 0, 0.9, 0);
    shoulder.add(ua);
    const uaEdge = FX.edges(ua, 0x4fd6ff, 0.35);
    shoulder.add(uaEdge);
    const j2 = FX.cyl(0.2, 0.2, 0.56, FX.M.steel(0x8ca3bf), 16);
    j2.rotation.z = Math.PI / 2;
    shoulder.add(j2);

    const elbow = new T.Group();
    elbow.position.y = 1.82;
    shoulder.add(elbow);
    const fa = FX.box(0.3, 1.5, 0.36, upperArmMat, 0, 0.75, 0);
    elbow.add(fa);
    elbow.add(FX.edges(fa, 0x4fd6ff, 0.35));
    const j3 = FX.cyl(0.17, 0.17, 0.44, FX.M.steel(0x8ca3bf), 16);
    j3.rotation.z = Math.PI / 2;
    elbow.add(j3);

    const wrist = new T.Group();
    wrist.position.y = 1.5;
    elbow.add(wrist);
    const wr = FX.cyl(0.16, 0.16, 0.34, FX.M.steel(0xbfd0e4), 14);
    wrist.add(wr);
    const hand = FX.panelBox(0.55, 0.16, 0.42, FX.M.hull2(0x54718f), 0x4fd6ff, 0.5);
    hand.position.y = -0.22;
    wrist.add(hand);
    for (const s of [-1, 1]) {
      const finger = FX.box(0.08, 0.3, 0.1, FX.M.steel(0xd6e4f4), s * 0.2, -0.42, 0);
      wrist.add(finger);
    }
    const toolGlow = FX.glowSprite(0x4fd6ff, 1.4);
    toolGlow.position.y = -0.5;
    toolGlow.material.opacity = 0.22;
    wrist.add(toolGlow);

    return {
      group: g,
      update(t) {
        yaw.rotation.y = Math.sin(t * 0.55) * 0.9;
        shoulder.rotation.z = -0.35 + Math.sin(t * 0.7 + 0.6) * 0.32;
        elbow.rotation.z = 0.75 + Math.sin(t * 0.7 + 1.4) * 0.35;
        wrist.rotation.z = -0.4 + Math.sin(t * 0.9) * 0.25;
      }
    };
  }

  /* =====================================================================
   * AGV
   * ===================================================================== */
  function buildAGV() {
    const g = new T.Group();
    const body = FX.panelBox(3.6, 0.5, 1.9, FX.M.hull(0x577594), 0x4fd6ff, 0.5);
    body.position.y = 0.62;
    g.add(body);
    const skirt = FX.strip(3.5, 0.09, 1.82, 0x2f7dff, 0.5);
    skirt.position.y = 0.4;
    g.add(skirt);
    for (const sx of [-1.2, 1.2]) {
      for (const sz of [-0.82, 0.82]) {
        const w = FX.cyl(0.3, 0.3, 0.18, FX.M.rubber(), 16);
        w.rotation.x = Math.PI / 2;
        w.position.set(sx, 0.3, sz);
        g.add(w);
      }
    }
    const deck = FX.panelBox(3.0, 0.1, 1.5, FX.M.hull2(0x527093), 0x6fe0ff, 0.35);
    deck.position.y = 0.92;
    g.add(deck);
    const cargo = FX.makeModule();
    cargo.scale.set(0.78, 1, 0.78);
    cargo.position.set(0, 1.05, 0);
    g.add(cargo);
    const beacon = new T.Mesh(new T.SphereGeometry(0.11, 12, 10), new T.MeshBasicMaterial({ color: 0xffb648 }));
    beacon.position.set(-1.4, 1.15, 0);
    g.add(beacon);
    const beaconGlow = FX.glowSprite(0xffb648, 1.6);
    beaconGlow.position.copy(beacon.position);
    g.add(beaconGlow);
    const head = new T.Mesh(new T.PlaneGeometry(2.2, 0.9), new T.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.22, blending: T.AdditiveBlending, depthWrite: false }));
    head.position.set(0, 0.05, -1.6);
    head.rotation.x = -Math.PI / 2;
    g.add(head);
    return { group: g, beacon, beaconGlow };
  }

  /* =====================================================================
   * 场景装配
   * ===================================================================== */
  FX.buildFactory = function (scene) {
    const world = new T.Group();
    scene.add(world);

    const stationDefs = [
      {
        id: 'ST-01', code: 'CELL', name: '自动串焊机', en: 'STRING SOLDERING MACHINE',
        x: -38, build: buildStringer,
        desc: '红外加热焊接平台，将电池片按 10BB 栅线高速串接，在线检测焊接偏移并自动剔除不良品。',
        metrics: [
          { k: '设备温度', k2: 'TEMP', v: 43.5, u: '℃', d: 0.4 },
          { k: '运行节拍', k2: 'TAKT', v: 99.1, u: 's', d: 0.6 },
          { k: '产能 / 小时', k2: 'CAPACITY', v: 1240, u: '片', d: 6 },
          { k: '负载', k2: 'LOAD', v: 72, u: '%', d: 3 }
        ]
      },
      {
        id: 'ST-02', code: 'LAY', name: '排版敷设机', en: 'GLASS LAY-UP UNIT',
        x: -19, build: buildLayer,
        desc: '玻璃上料机械手按版型自动敷设 EVA 与电池串，重复定位精度 ±0.3mm，兼容 182 / 210 双版型。',
        metrics: [
          { k: '定位精度', k2: 'ACCURACY', v: 0.28, u: 'mm', d: 0.03, fix: 2 },
          { k: '运行节拍', k2: 'TAKT', v: 21.6, u: 's', d: 0.5 },
          { k: '产能 / 小时', k2: 'CAPACITY', v: 1180, u: '片', d: 5 },
          { k: '负载', k2: 'LOAD', v: 64, u: '%', d: 3 }
        ]
      },
      {
        id: 'ST-03', code: 'LAM', name: '真空层压机', en: 'VACUUM LAMINATOR',
        x: 0, build: buildLaminator,
        desc: '双腔真空层压：抽真空后加压加热完成 EVA 交联固化，温度均匀性 ±1.5℃，单腔节拍 780s。',
        metrics: [
          { k: '上舱温度', k2: 'TEMP', v: 148.6, u: '℃', d: 0.8 },
          { k: '真空度', k2: 'VACUUM', v: -0.098, u: 'MPa', d: 0.002, fix: 3 },
          { k: '压合压力', k2: 'PRESSURE', v: 0.95, u: 'bar', d: 0.02, fix: 2 },
          { k: '负载', k2: 'LOAD', v: 78, u: '%', d: 3 }
        ]
      },
      {
        id: 'ST-04', code: 'EL', name: 'EL 检测工位', en: 'EL INSPECTION',
        x: 19, build: buildEL,
        desc: '红外 EL 成像检测隐裂、断栅、混片与虚焊，AI 判级准确率 99.2%，NG 自动分流至返修区。',
        metrics: [
          { k: '曝光时间', k2: 'EXPOSURE', v: 1.2, u: 's', d: 0.05, fix: 2 },
          { k: '判级准确率', k2: 'ACCURACY', v: 99.2, u: '%', d: 0.06, fix: 2 },
          { k: '检测节拍', k2: 'TAKT', v: 12.4, u: 's', d: 0.3 },
          { k: '今日 NG', k2: 'DEFECT', v: 23, u: '片', d: 1 }
        ]
      },
      {
        id: 'ST-05', code: 'FRM', name: '自动装框机', en: 'FRAME ASSEMBLY MACHINE',
        x: 38, build: buildFramer,
        desc: '铝边框自动上料、角键植入与四角同步压合，同步完成接线盒安装与成品尺寸复检。',
        metrics: [
          { k: '压合压力', k2: 'PRESSURE', v: 4.8, u: 'kN', d: 0.06, fix: 2 },
          { k: '运行节拍', k2: 'TAKT', v: 19.8, u: 's', d: 0.4 },
          { k: '产能 / 小时', k2: 'CAPACITY', v: 1160, u: '片', d: 5 },
          { k: '负载', k2: 'LOAD', v: 75, u: '%', d: 3 }
        ]
      }
    ];

    const stations = [];
    stationDefs.forEach((def, i) => {
      const built = def.build(def.x);
      built.group.traverse((o) => {
        if (o.isMesh) {
          o.userData.station = i;
          o.castShadow = true;
          o.receiveShadow = true;
        }
      });
      world.add(built.group);
      const zone = zoneFrame(13.2, 9.6, 0x2f9dff, 0.4);
      zone.position.set(def.x, 0, 0);
      world.add(zone);
      stations.push({
        index: i,
        id: def.id,
        code: def.code,
        name: def.name,
        en: def.en,
        x: def.x,
        desc: def.desc,
        metrics: def.metrics,
        group: built.group,
        parts: built.parts,
        update: built.update,
        status: i === 2 ? 'standby' : 'running',
        labelY: 5.6,
        focus: { pos: new T.Vector3(def.x - 11.5, 4.4, 12.5), look: new T.Vector3(def.x + 0.5, 2.4, 0) }
      });
    });

    /* ---- 传送带（分段穿过工位）---- */
    const conv = FX.buildConveyor(132, 0);
    world.add(conv);

    /* ---- 光伏组件（产线上的在制品）---- */
    const modules = [];
    for (let i = 0; i < 12; i++) {
      const m = FX.makeModule();
      m.position.set(-58 + i * 10.6, 1.31, 0);
      if (i % 3 === 1) m.rotation.y = Math.PI; // 朝向变化
      world.add(m);
      modules.push(m);
    }

    /* ---- 六轴机器人 ---- */
    const robot = buildRobot(-13.6, 9.4);
    world.add(robot.group);

    /* ---- AGV ---- */
    const agv = buildAGV();
    agv.group.position.set(-30, 0, -11.5);
    world.add(agv.group);

    /* ---- 流向箭头 ---- */
    const arrowShape = new T.Shape();
    arrowShape.moveTo(0, 0.55);
    arrowShape.lineTo(0.42, -0.3);
    arrowShape.lineTo(0.14, -0.3);
    arrowShape.lineTo(0.14, -0.62);
    arrowShape.lineTo(-0.14, -0.62);
    arrowShape.lineTo(-0.14, -0.3);
    arrowShape.lineTo(-0.42, -0.3);
    arrowShape.closePath();
    const arrowGeo = new T.ShapeGeometry(arrowShape);
    const arrows = [];
    for (let x = -60; x <= 60; x += 7.5) {
      for (const z of [-3.3, 3.3]) {
        const a = new T.Mesh(arrowGeo, new T.MeshBasicMaterial({ color: 0x4fb8ff, transparent: true, opacity: 0.22, blending: T.AdditiveBlending, depthWrite: false }));
        a.rotation.x = -Math.PI / 2;
        a.rotation.z = -Math.PI / 2;
        a.position.set(x, 0.045, z);
        a.userData.x = x;
        world.add(a);
        arrows.push(a);
      }
    }

    /* ---- 工位地面编号 ---- */
    stations.forEach((s, i) => {
      const tex = FX.canvasTex(256, 128, (g, w, h) => {
        g.clearRect(0, 0, w, h);
        g.fillStyle = 'rgba(120,200,255,0.55)';
        g.font = 'bold 86px Consolas, monospace';
        g.textAlign = 'center';
        g.fillText(String(i + 1).padStart(2, '0'), w / 2, 94);
        g.font = '20px "Microsoft YaHei", sans-serif';
        g.fillStyle = 'rgba(120,200,255,0.4)';
        g.fillText(s.code, w / 2, 120);
      });
      const m = new T.Mesh(new T.PlaneGeometry(3.4, 1.7), new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: T.AdditiveBlending }));
      m.rotation.x = -Math.PI / 2;
      m.rotation.z = Math.PI;
      m.position.set(s.x, 0.05, 5.6);
      world.add(m);
    });

    /* ---- 辅助构件：料架 / 托盘 / 电缆桥架 ---- */
    const palletMat = FX.M.hull2(0x3a5573);
    for (let i = 0; i < 6; i++) {
      const p = new T.Group();
      const base = FX.panelBox(3.2, 0.28, 2.4, palletMat, 0x2f7dff, 0.2);
      base.position.y = 0.14;
      p.add(base);
      for (let k = 0; k < 3; k++) {
        const m = FX.makeModule();
        m.scale.set(0.85, 1, 0.85);
        m.position.set(0, 0.34 + k * 0.12, 0);
        p.add(m);
      }
      p.position.set(-54 + i * 22, 0, 17.5 + (i % 2) * 3.2);
      p.rotation.y = 0.2 * (i % 3);
      world.add(p);
    }

    // 电缆桥架沿墙
    for (const z of [-27, 27]) {
      const tray = new T.Mesh(new T.BoxGeometry(120, 0.18, 0.8), FX.M.steel(0x4a5f7c));
      tray.position.set(0, 6.6, z);
      world.add(tray);
    }

    /* ---- 状态灯柱 ---- */
    const beacons = [];
    stations.forEach((s) => {
      const pole = FX.cyl(0.05, 0.05, 2.2, FX.M.steel(0x6f86a4), 8);
      pole.position.set(s.x + 6.4, 1.1, -4.2);
      world.add(pole);
      const lampMat = new T.MeshBasicMaterial({ color: s.status === 'running' ? 0x35e0a1 : 0xffb648 });
      const lamp = new T.Mesh(new T.SphereGeometry(0.12, 12, 10), lampMat);
      lamp.position.set(s.x + 6.4, 2.2, -4.2);
      world.add(lamp);
      const gl = FX.glowSprite(lampMat.color, 1.6);
      gl.position.copy(lamp.position);
      world.add(gl);
      beacons.push({ lamp, gl, station: s });
    });

    /* ---- 更新 ---- */
    let clock = 0;
    let running = true;
    let removed = new Set();

    function update(dt, t) {
      if (running) clock += dt;
      const tt = clock;

      stations.forEach((s) => {
        if (removed.has(s.index)) return;
        s.update(tt);
      });
      robot.group.visible && robot.update(tt);

      // 组件沿产线移动
      if (running) {
        modules.forEach((m, i) => {
          m.position.x += dt * 1.55;
          if (m.position.x > 66) m.position.x = -66 - (i % 3) * 3;
        });
      }

      // AGV 巡航
      const ax = -30 + Math.sin(tt * 0.16) * 34;
      agv.group.position.x = ax;
      agv.group.rotation.y = Math.cos(tt * 0.16) > 0 ? 0 : Math.PI;
      agv.beacon.material.color.setHex(Math.sin(tt * 7) > 0 ? 0xffb648 : 0x552e00);
      agv.beaconGlow.material.opacity = Math.sin(tt * 7) > 0 ? 0.9 : 0.15;

      arrows.forEach((a) => {
        const phase = ((tt * 1.4 - a.userData.x * 0.05) % 4 + 4) % 4;
        a.material.opacity = phase < 1 ? 0.34 * (1 - Math.abs(phase - 0.5) * 1.2) : 0.06;
      });

      beacons.forEach((b) => {
        const on = b.station.status === 'running' ? (Math.sin(tt * 3 + b.station.x) > -0.4 ? 1 : 0.25) : 0.6 + 0.4 * Math.sin(tt * 2);
        b.gl.material.opacity = 0.35 + on * 0.5;
      });
    }

    return {
      group: world,
      stations,
      modules,
      conv,
      robot,
      agv,
      beacons,
      get running() { return running; },
      set running(v) { running = v; },
      get time() { return clock; },
      update,
      stationAt(x) {
        let best = null, bd = 1e9;
        stations.forEach((s) => {
          const d = Math.abs(s.x - x);
          if (d < bd) { bd = d; best = s; }
        });
        return best;
      },
      removeStation(i) {
        const s = stations[i];
        if (!s) return;
        s.group.visible = false;
        removed.add(i);
      },
      restoreAll() {
        removed.clear();
        stations.forEach((s) => (s.group.visible = true));
        stations.forEach((s, i) => (s.status = i === 2 ? 'standby' : 'running'));
      }
    };
  };
})();
