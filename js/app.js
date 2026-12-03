/* =========================================================================
 * PHOTON //TWIN  —  app.js
 * 渲染器 / 电影级巡航相机 / HUD 交互 / 特效 / 录屏
 * ========================================================================= */
(function () {
  const T = THREE;
  const FX = window.FX;
  const C = FX.C;

  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));

  const STATE = {
    selected: 0,
    tour: true,
    running: true,
    xray: false,
    dots: false,
    hiddenUI: false,
    scanning: false,
    recording: false,
    oee: 94.8,
    output: 12734,
    takt: 18.5,
    clock: 0
  };
  window.__errors = [];
  window.addEventListener('error', (e) => window.__errors.push(String(e.message)));

  /* =============================================================== 渲染器 */
  const canvas = $('#c');
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
    alpha: false
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.94;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.useLegacyLights = false;

  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(44, window.innerWidth / window.innerHeight, 0.1, 500);
  camera.position.set(-56, 9, 20);
  camera.lookAt(new T.Vector3(-26, 2.2, 0));

  /* =============================================================== 灯光 */
  const hemi = new T.HemisphereLight(0x35679e, 0x02060d, 0.5);
  scene.add(hemi);

  const key = new T.DirectionalLight(0xbcdcff, 0.72);
  key.position.set(-40, 46, 34);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -90;
  key.shadow.camera.right = 90;
  key.shadow.camera.top = 70;
  key.shadow.camera.bottom = -70;
  key.shadow.camera.near = 1;
  key.shadow.camera.far = 160;
  key.shadow.bias = -0.0007;
  key.shadow.normalBias = 0.03;
  scene.add(key);

  const rim = new T.DirectionalLight(0x3f8dff, 0.7);
  rim.position.set(60, 30, -50);
  scene.add(rim);

  const fill = new T.PointLight(0x4fd6ff, 3.2, 55, 2);
  fill.position.set(0, 6, 18);
  scene.add(fill);

  const lampLight = new T.PointLight(0xffb648, 3.2, 24, 2);
  lampLight.position.set(0, 3.4, 0);
  scene.add(lampLight);

  /* =============================================================== 世界 */
  const hall = FX.buildHall(scene, renderer);
  const world = FX.buildFactory(scene);

  /* 统一压低环境反射，保持深蓝夜景的对比度 */
  scene.traverse((o) => {
    if (o.isMesh && o.material && o.material.isMeshStandardMaterial) {
      o.material.envMapIntensity = 0.34;
    }
  });

  /* 每道工序一盏冷光 */
  const stationLights = [];
  world.stations.forEach((s) => {
    const p = new T.PointLight(0x4fb8ff, 1.5, 24, 2);
    p.position.set(s.x, 8.2, 3.5);
    scene.add(p);
    stationLights.push(p);
  });

  /* =============================================================== 特效层 */
  // 选中光环
  const ring = new T.Mesh(
    new T.TorusGeometry(6.2, 0.045, 8, 96),
    new T.MeshBasicMaterial({ color: 0x4fd6ff, transparent: true, opacity: 0.55, blending: T.AdditiveBlending, depthWrite: false })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.05;
  scene.add(ring);
  const ring2 = new T.Mesh(
    new T.TorusGeometry(7.2, 0.02, 6, 96),
    new T.MeshBasicMaterial({ color: 0x2f7dff, transparent: true, opacity: 0.35, blending: T.AdditiveBlending, depthWrite: false })
  );
  ring2.rotation.x = -Math.PI / 2;
  ring2.position.y = 0.05;
  scene.add(ring2);

  // 扫描波
  const scanPlane = new T.Mesh(
    new T.PlaneGeometry(16, 9),
    new T.MeshBasicMaterial({
      color: 0x6fe0ff,
      transparent: true,
      opacity: 0,
      blending: T.AdditiveBlending,
      side: T.DoubleSide,
      depthWrite: false
    })
  );
  scanPlane.position.set(-60, 4.5, 0);
  scanPlane.rotation.y = Math.PI / 2;
  scene.add(scanPlane);

  // 点阵层：按包围盒表面均匀撒点，形成可辨识的全息点云
  const dotGeo = new T.BufferGeometry();
  const dotGroups = [];
  (function buildDots() {
    const arr = [];
    const groups = world.stations.map((s) => s.group).concat([world.robot.group, world.agv.group]);
    dotGroups.push(...groups);
    const cap = 60000;
    const box = new T.Box3();
    const size = new T.Vector3();
    const step = 0.42;
    let count = 0;
    groups.forEach((root) => {
      root.updateMatrixWorld(true);
      root.traverse((o) => {
        if (!o.isMesh || !o.geometry) return;
        box.setFromObject(o);
        if (!isFinite(box.min.x) || box.isEmpty()) return;
        box.getSize(size);
        if (size.x * size.y * size.z < 0.02) return;
        if (Math.max(size.x, size.y, size.z) > 40) return;
        const c = box.getCenter(new T.Vector3());
        // 六个面，用世界坐标轴对齐（近似）
        for (const [ax, sign] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) {
          if (count >= cap) break;
          if (ax === 1) {
            // 顶/底面
            const y = sign > 0 ? box.max.y : box.min.y;
            for (let x = box.min.x; x <= box.max.x; x += step) {
              for (let z = box.min.z; z <= box.max.z; z += step) {
                if (count >= cap) break;
                arr.push(x, y, z); count++;
              }
            }
          } else if (ax === 0) {
            const x = sign > 0 ? box.max.x : box.min.x;
            for (let y = box.min.y; y <= box.max.y; y += step) {
              for (let z = box.min.z; z <= box.max.z; z += step) {
                if (count >= cap) break;
                arr.push(x, y, z); count++;
              }
            }
          } else {
            const z = sign > 0 ? box.max.z : box.min.z;
            for (let x = box.min.x; x <= box.max.x; x += step) {
              for (let y = box.min.y; y <= box.max.y; y += step) {
                if (count >= cap) break;
                arr.push(x, y, z); count++;
              }
            }
          }
        }
      });
    });
    dotGeo.setAttribute('position', new T.Float32BufferAttribute(arr, 3));
    console.log('[photon] point cloud points:', arr.length / 3);
  })();
  const dots = new T.Points(
    dotGeo,
    new T.PointsMaterial({
      color: 0x6fdcff,
      size: 0.075,
      transparent: true,
      opacity: 0.3,
      blending: T.AdditiveBlending,
      depthWrite: false,
      sizeAttenuation: true
    })
  );
  dots.visible = false;
  scene.add(dots);

  // X 光材质
  const xrayMat = new T.MeshBasicMaterial({
    color: 0x3f9fff,
    transparent: true,
    opacity: 0.09,
    depthWrite: false,
    side: T.DoubleSide
  });
  const xrayStore = [];
  world.stations.forEach((s) => {
    s.group.traverse((o) => {
      if (!o.isMesh || o.userData.isStrip || !o.geometry) return;
      o.geometry.computeBoundingBox();
      const bb = o.geometry.boundingBox;
      const v = bb
        ? (bb.max.x - bb.min.x) * (bb.max.y - bb.min.y) * (bb.max.z - bb.min.z) * o.scale.x * o.scale.y * o.scale.z
        : 0;
      if (v > 9) xrayStore.push({ mesh: o, mat: o.material });
    });
  });
  const edgeLines = [];
  world.stations.forEach((s) => {
    s.group.traverse((o) => {
      if (o.isLineSegments) edgeLines.push({ line: o, op: o.material.opacity });
    });
  });

  /* 全息线框层（点阵视效） */
  const wireStore = [];
  world.stations.forEach((s) => {
    s.group.updateMatrixWorld(true);
    s.group.traverse((o) => {
      if (!o.isMesh || !o.geometry || o.userData.isStrip) return;
      const ls = FX.edges(o, 0x5fd8ff, 0.0, 32);
      if (!ls) return;
      ls.visible = false;
      ls.material.depthWrite = false;
      ls.material.blending = T.AdditiveBlending;
      wireStore.push(ls);
    });
  });

  /* =============================================================== 相机控制 */
  const ctrl = {
    target: new T.Vector3(0, 2, 0),
    theta: 0.9,
    phi: 1.15,
    radius: 60,
    damping: 0.08,
    dragging: false,
    pan: false
  };

  function syncFromCamera() {
    const off = camera.position.clone().sub(ctrl.target);
    ctrl.radius = Math.max(4, off.length());
    ctrl.theta = Math.atan2(off.x, off.z);
    ctrl.phi = Math.acos(FX.clamp(off.y / ctrl.radius, -1, 1));
  }

  let pointer = { x: 0, y: 0, lx: 0, ly: 0 };

  canvas.addEventListener('pointerdown', (e) => {
    ctrl.dragging = true;
    ctrl.pan = e.button === 2 || e.shiftKey;
    pointer.lx = e.clientX;
    pointer.ly = e.clientY;
    canvas.setPointerCapture(e.pointerId);
    stopTour();
  });
  canvas.addEventListener('pointermove', (e) => {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    if (!ctrl.dragging) {
      hoverTest(e.clientX, e.clientY);
      return;
    }
    const dx = e.clientX - pointer.lx;
    const dy = e.clientY - pointer.ly;
    pointer.lx = e.clientX;
    pointer.ly = e.clientY;
    if (ctrl.pan) {
      const right = new T.Vector3().setFromMatrixColumn(camera.matrix, 0);
      const up = new T.Vector3().setFromMatrixColumn(camera.matrix, 1);
      const k = ctrl.radius * 0.0016;
      ctrl.target.addScaledVector(right, -dx * k).addScaledVector(up, dy * k);
    } else {
      ctrl.theta -= dx * 0.0042;
      ctrl.phi = FX.clamp(ctrl.phi - dy * 0.0034, 0.12, 1.52);
    }
    applyOrbit();
  });
  window.addEventListener('pointerup', () => (ctrl.dragging = false));
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      ctrl.radius = FX.clamp(ctrl.radius * (1 + Math.sign(e.deltaY) * 0.09), 5, 150);
      applyOrbit();
      stopTour();
    },
    { passive: false }
  );

  function applyOrbit() {
    const r = ctrl.radius;
    camera.position.set(
      ctrl.target.x + r * Math.sin(ctrl.phi) * Math.sin(ctrl.theta),
      ctrl.target.y + r * Math.cos(ctrl.phi),
      ctrl.target.z + r * Math.sin(ctrl.phi) * Math.cos(ctrl.theta)
    );
    camera.lookAt(ctrl.target);
  }

  /* =============================================================== 巡航 */
  const KEY = [
    { t: 0, pos: [-56, 9, 20], look: [-26, 2.2, 0] },
    { t: 6.5, pos: [-55, 6.6, 14], look: [-38, 2.6, 0] },
    { t: 11.5, pos: [-47, 4.4, 10.5], look: [-37, 2.4, 0] },
    { t: 17, pos: [-28.5, 5.2, 12], look: [-19, 2.6, 0] },
    { t: 22.5, pos: [-11, 5.0, 13], look: [0, 2.9, 0] },
    { t: 28, pos: [8.5, 4.8, 11], look: [19, 2.6, 0] },
    { t: 33, pos: [26.5, 4.6, 10], look: [38, 2.4, 0] },
    { t: 38, pos: [43, 9.5, 19], look: [14, 2.6, 0] },
    { t: 44, pos: [52, 14, 34], look: [0, 3, 0] }
  ];
  const TOUR_END = KEY[KEY.length - 1].t;
  let tourTime = 0;
  let tween = null;
  let tourStation = -1;

  function stopTour() {
    if (STATE.tour) {
      STATE.tour = false;
      log('自动巡航已暂停 · 可自由旋转查看');
      syncFromCamera();
      updateCamBadge();
    }
    tween = null;
  }
  function startTour() {
    STATE.tour = true;
    tourTime = 0;
    tween = null;
    log('自动巡航已恢复 · 电影级巡检视角');
    updateCamBadge();
  }

  function updateTour(dt) {
    if (tween) {
      tween.t += dt / tween.dur;
      const p = FX.easeInOut(Math.min(1, tween.t));
      camera.position.lerpVectors(tween.fromPos, tween.toPos, p);
      ctrl.target.lerpVectors(tween.fromLook, tween.toLook, p);
      camera.lookAt(ctrl.target);
      if (tween.t >= 1) {
        tween = null;
        syncFromCamera();
      }
      return;
    }
    if (!STATE.tour) return;
    tourTime += dt;
    if (tourTime > TOUR_END) tourTime -= TOUR_END;
    let i = 0;
    while (i < KEY.length - 2 && KEY[i + 1].t < tourTime) i++;
    const a = KEY[i], b = KEY[i + 1];
    const u = FX.easeInOut(FX.clamp((tourTime - a.t) / (b.t - a.t), 0, 1));
    const pos = new T.Vector3().fromArray(a.pos).lerp(new T.Vector3().fromArray(b.pos), u);
    const look = new T.Vector3().fromArray(a.look).lerp(new T.Vector3().fromArray(b.look), u);
    // 手持感微抖
    pos.x += Math.sin(tourTime * 0.53) * 0.22;
    pos.y += Math.sin(tourTime * 0.71 + 1.2) * 0.14;
    camera.position.copy(pos);
    ctrl.target.copy(look);
    camera.lookAt(look);

    /* 巡航经过的工位自动同步右侧详情面板 */
    const near = world.stationAt(look.x);
    if (near && near.index !== tourStation) {
      tourStation = near.index;
      STATE.selected = near.index;
      renderStation(near.index);
    }
  }

  function focusStation(i, dur) {
    const s = world.stations[i];
    if (!s) return;
    stopTour();
    tween = {
      t: 0,
      dur: dur || 1.6,
      fromPos: camera.position.clone(),
      toPos: s.focus.pos.clone(),
      fromLook: ctrl.target.clone(),
      toLook: s.focus.look.clone()
    };
    STATE.tour = false;
    updateCamBadge();
  }

  function resetView() {
    tween = {
      t: 0,
      dur: 1.8,
      fromPos: camera.position.clone(),
      toPos: new T.Vector3(-56, 9, 20),
      fromLook: ctrl.target.clone(),
      toLook: new T.Vector3(-26, 2.2, 0)
    };
    STATE.tour = false;
    setTimeout(() => startTour(), 2100);
    log('视角已复位');
  }

  /* =============================================================== HUD */
  const el = {
    oee: $('#kpiOee'),
    out: $('#kpiOut'),
    takt: $('#kpiTakt'),
    clock: $('#kpiClock'),
    status: $('#lineStatus'),
    stepList: $('#stepList'),
    eqId: $('#eqId'),
    eqState: $('#eqState'),
    eqName: $('#eqName'),
    eqEn: $('#eqEn'),
    eqDesc: $('#eqDesc'),
    metrics: $('#eqMetrics'),
    parts: $('#eqParts'),
    labels: $('#labels'),
    toast: $('#toast'),
    log: $('#logList'),
    camBadge: $('#camBadge')
  };

  const STATUS_TEXT = {
    running: ['运行中', 'RUNNING'],
    standby: ['待机', 'STANDBY'],
    inspection: ['待检', 'INSPECTION'],
    fault: ['故障', 'FAULT']
  };

  /* 工序清单 */
  world.stations.forEach((s, i) => {
    const li = document.createElement('li');
    li.className = 'step' + (i === 0 ? ' active' : '');
    li.dataset.i = i;
    li.innerHTML = `
      <span class="idx">${String(i + 1).padStart(2, '0')}</span>
      <span class="txt"><b>${s.name}</b><em>${s.en}</em></span>
      <span class="dot ${s.status}"></span>`;
    li.addEventListener('click', () => selectStation(i, true));
    el.stepList.appendChild(li);
  });

  /* 设备面板 */
  function renderStation(i) {
    const s = world.stations[i];
    s.status = s.removed ? 'fault' : s.status;
    const st = STATUS_TEXT[s.status] || STATUS_TEXT.running;
    el.eqId.textContent = `${s.id} / ${s.code}`;
    el.eqState.textContent = `${st[0]} ${st[1]}`;
    el.eqState.className = 'pill ' + s.status;
    el.eqName.textContent = s.removed ? s.name + '（已拆除）' : s.name;
    el.eqEn.textContent = s.en;
    el.eqDesc.textContent = s.desc;
    el.metrics.innerHTML = s.metrics
      .map(
        (m, k) => `
      <div class="metric">
        <div class="mk"><span>${m.k}</span><i>${m.k2}</i></div>
        <div class="mv"><b id="mv${k}">${fmt(m)}</b><span>${m.u}</span></div>
        <div class="bar"><i id="mb${k}" style="width:${(m.v / (m.u === '%' ? 100 : m.u === 's' ? 120 : m.u === '℃' ? 200 : m.u === '片' ? 1500 : 6)) * 100}%"></i></div>
      </div>`
      )
      .join('');
    el.parts.innerHTML = Object.keys(s.parts)
      .map((p) => `<button class="part" data-part="${p}">${p}</button>`)
      .join('');
    $$('.part', el.parts).forEach((b) =>
      b.addEventListener('click', () => {
        $$('.part', el.parts).forEach((x) => x.classList.remove('on'));
        b.classList.add('on');
        highlightPart(s, b.dataset.part);
      })
    );
    $$('#stepList .step').forEach((li) => {
      li.classList.toggle('active', Number(li.dataset.i) === i);
      const st2 = world.stations[Number(li.dataset.i)];
      const dot = li.querySelector('.dot');
      dot.className = 'dot ' + (st2.removed ? 'fault' : st2.status);
    });
    ring.position.x = s.x;
    ring2.position.x = s.x;
  }

  function fmt(m) {
    return m.fix !== undefined ? Number(m.v).toFixed(m.fix) : Math.round(m.v).toLocaleString('en-US');
  }

  function selectStation(i, fly) {
    STATE.selected = i;
    renderStation(i);
    if (fly) focusStation(i, 1.6);
    log(`已锁定 ${world.stations[i].id} · ${world.stations[i].name}`);
  }

  let partHelper = null;
  function highlightPart(station, partName) {
    const obj = station.parts[partName];
    if (!obj) return;
    if (partHelper) {
      scene.remove(partHelper);
      partHelper.geometry.dispose();
      partHelper = null;
    }
    const box = new T.Box3().setFromObject(obj);
    const size = box.getSize(new T.Vector3());
    const center = box.getCenter(new T.Vector3());
    const geo = new T.BoxGeometry(size.x + 0.5, size.y + 0.5, size.z + 0.5);
    partHelper = new T.LineSegments(
      new T.EdgesGeometry(geo),
      new T.LineBasicMaterial({ color: 0xffd166, transparent: true, opacity: 0.9 })
    );
    partHelper.position.copy(center);
    scene.add(partHelper);
    log(`部件定位：${partName}`);
  }

  /* 3D 标签 */
  const labelObjs = [];
  world.stations.forEach((s, i) => {
    const d = document.createElement('div');
    d.className = 'tag';
    d.innerHTML = `<i></i><b>${s.name}</b><span>${s.id} · ${STATUS_TEXT[s.status][1]}</span>`;
    d.addEventListener('click', () => selectStation(i, true));
    el.labels.appendChild(d);
    labelObjs.push({ el: d, pos: new T.Vector3(s.x, 6.4, 0), i });
  });
  const auxLabels = [
    { t: '六轴机器人', s: 'ROBOT-02 · 上下料', pos: new T.Vector3(-13.6, 4.6, 9.4) },
    { t: 'AGV 运输车', s: 'AGV-03 · 物料转运', pos: new T.Vector3(-30, 2.6, -11.5) }
  ];
  auxLabels.forEach((a) => {
    const d = document.createElement('div');
    d.className = 'tag aux';
    d.innerHTML = `<i></i><b>${a.t}</b><span>${a.s}</span>`;
    el.labels.appendChild(d);
    labelObjs.push({ el: d, pos: a.pos, i: -1 });
  });

  function updateLabels() {
    const w = window.innerWidth, h = window.innerHeight;
    labelObjs.forEach((l) => {
      if (l.i === 0) {
        // AGV 标签跟随
      }
      const v = l.pos.clone().project(camera);
      const inFront = v.z < 1;
      const x = (v.x * 0.5 + 0.5) * w;
      const y = (-v.y * 0.5 + 0.5) * h;
      const dist = camera.position.distanceTo(l.pos);
      const near = l.i >= 0 && l.i === STATE.selected;
      /* 避免标签压在左右 HUD 面板上 */
      const blocked = x < 330 || x > w - 350;
      l.el.style.transform = `translate(-50%,-100%) translate(${x}px,${y}px)`;
      l.el.style.opacity = inFront && !STATE.hiddenUI && !blocked ? (near ? 1 : dist > 46 ? 0.42 : 0.78) : 0;
      l.el.style.pointerEvents = inFront && !STATE.hiddenUI && !blocked ? 'auto' : 'none';
      l.el.classList.toggle('on', near);
    });
    // AGV 标签
  }

  /* 日志 */
  function log(msg) {
    const d = document.createElement('div');
    const now = new Date();
    const ts = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}:${String(now.getSeconds()).padStart(2, '0')}`;
    d.className = 'logline';
    d.innerHTML = `<span>${ts}</span>${msg}`;
    el.log.prepend(d);
    while (el.log.children.length > 5) el.log.lastChild.remove();
  }

  let toastTimer = null;
  function toast(msg) {
    el.toast.textContent = msg;
    el.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.toast.classList.remove('show'), 1900);
  }

  function updateCamBadge() {
    el.camBadge.textContent = STATE.tour ? '巡航中 AUTO' : '手动 MANUAL';
    el.camBadge.className = 'cam-badge ' + (STATE.tour ? 'auto' : 'manual');
  }

  /* =============================================================== 悬浮拾取 */
  const ray = new T.Raycaster();
  const mouse = new T.Vector2();
  let hoverStation = -1;
  const tip = $('#hoverTip');

  function pick(cx, cy) {
    mouse.x = (cx / window.innerWidth) * 2 - 1;
    mouse.y = -(cy / window.innerHeight) * 2 + 1;
    ray.setFromCamera(mouse, camera);
    const hits = ray.intersectObjects(world.stations.map((s) => s.group), true);
    for (const h of hits) {
      let o = h.object;
      while (o && o.userData.station === undefined) o = o.parent;
      if (o && o.userData.station !== undefined) return o.userData.station;
    }
    return -1;
  }

  function hoverTest(cx, cy) {
    const i = pick(cx, cy);
    hoverStation = i;
    canvas.style.cursor = i >= 0 ? 'pointer' : 'default';
    if (i >= 0) {
      const s = world.stations[i];
      tip.innerHTML = `<b>${s.name}</b><span>${s.id} / ${s.code}</span><em>单击查看设备详情</em>`;
      tip.style.opacity = 1;
      tip.style.transform = `translate(${cx + 16}px, ${cy + 14}px)`;
    } else {
      tip.style.opacity = 0;
    }
  }

  canvas.addEventListener('click', (e) => {
    if (ctrl.dragging) return;
    const i = pick(e.clientX, e.clientY);
    if (i >= 0) {
      selectStation(i, true);
      toast(`已进入 ${world.stations[i].name} 数字孪生观察模式`);
    }
  });

  /* =============================================================== 数据心跳 */
  function updateKPI() {
    STATE.oee = FX.clamp(STATE.oee + FX.rnd(-0.22, 0.24), 93.9, 95.4);
    STATE.takt = FX.clamp(STATE.takt + FX.rnd(-0.16, 0.16), 18.1, 18.9);
    el.oee.textContent = STATE.oee.toFixed(1) + '%';
    el.takt.textContent = STATE.takt.toFixed(1);

    const s = world.stations[STATE.selected];
    s.metrics.forEach((m, k) => {
      m.v = Math.max(0.01, m.v + FX.rnd(-m.d, m.d));
      const b = $('#mv' + k), bar = $('#mb' + k);
      if (b) b.textContent = fmt(m);
      if (bar) {
        const denom = m.u === '%' ? 100 : m.u === 's' ? 120 : m.u === '℃' ? 200 : m.u === '片' ? 1500 : 6;
        bar.style.width = FX.clamp((Math.abs(m.v) / denom) * 100, 2, 100) + '%';
      }
    });

    if (STATE.running) {
      STATE.output += Math.round(FX.rnd(1, 4));
      el.out.textContent = STATE.output.toLocaleString('en-US');
    }
  }
  window.PHOTON_updateKPI = updateKPI;
  setInterval(() => {
    if (!window.__PHOTON_PAUSED) updateKPI();
  }, 1400);

  setInterval(() => {
    if (window.__PHOTON_PAUSED) return;
    const d = new Date();
    const p = (n) => String(n).padStart(2, '0');
    el.clock.textContent = `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
  }, 1000);

  /* =============================================================== 按钮 */
  function setLineRunning(v) {
    STATE.running = v;
    world.running = v;
    el.status.className = 'status-pill ' + (v ? 'run' : 'pause');
    el.status.innerHTML = v ? '<i></i>运行中 <em>RUNNING</em>' : '<i></i>已暂停 <em>PAUSED</em>';
    $('#btnRun').innerHTML = v ? '<i class="ico pause"></i>暂停运行' : '<i class="ico play"></i>启动产线';
    toast(v ? '产线已启动 · 全自动节拍运行' : '产线已暂停 · 设备保持待机');
    log(v ? '产线启动，节拍 18.5s/片' : '产线暂停，等待人工介入');
  }

  $('#btnRun').addEventListener('click', () => setLineRunning(!STATE.running));

  $('#btnHide').addEventListener('click', () => {
    STATE.hiddenUI = !STATE.hiddenUI;
    document.body.classList.toggle('hide-ui', STATE.hiddenUI);
    toast(STATE.hiddenUI ? 'HUD 已隐藏 · 按 H 恢复' : 'HUD 已恢复');
  });

  $('#btnXray').addEventListener('click', (e) => {
    STATE.xray = !STATE.xray;
    e.currentTarget.classList.toggle('on', STATE.xray);
    xrayStore.forEach(({ mesh, mat }) => {
      mesh.material = STATE.xray ? xrayMat : mat;
    });
    edgeLines.forEach(({ line, op }) => (line.material.opacity = STATE.xray ? 0.95 : op));
    toast(STATE.xray ? 'X 光透视已开启 · 查看设备内部结构' : 'X 光透视已关闭');
    log(STATE.xray ? '开启 X 光透视模式' : '关闭 X 光透视模式');
  });

  $('#btnDots').addEventListener('click', (e) => {
    STATE.dots = !STATE.dots;
    if (STATE.dots && STATE.xray) $('#btnXray').click();
    e.currentTarget.classList.toggle('on', STATE.dots);
    dots.visible = STATE.dots;
    stationLights.forEach((l) => (l.intensity = STATE.dots ? 0.35 : 1.5));
    dotGroups.forEach((g) => {
      g.traverse((o) => {
        if (o.isMesh) o.visible = !STATE.dots;
      });
      g.visible = true;
    });
    world.stations.forEach((s) => (s.group.visible = !s.removed));
    wireStore.forEach((w) => {
      w.visible = STATE.dots;
      w.material.opacity = 0.42;
    });
    world.modules.forEach((m) => (m.visible = !STATE.dots));
    toast(STATE.dots ? '点阵视效已开启' : '点阵视效已关闭');
  });

  $('#btnScan').addEventListener('click', () => {
    if (STATE.scanning) return;
    STATE.scanning = true;
    STATE.scanT = 0;
    log('一键探测启动 · 正在扫描全线设备健康度');
    toast('正在扫描全线 5 道工序设备…');
    world.stations.forEach((s, i) => (s.status = 'inspection'));
    renderStation(STATE.selected);
  });

  function updateScan(dt) {
    if (!STATE.scanning) return;
    STATE.scanT += dt;
    const dur = 3.4;
    const p = STATE.scanT / dur;
    if (p >= 1) {
      scanPlane.material.opacity = 0;
      STATE.scanning = false;
      world.stations.forEach((s, i) => (s.status = i === 2 ? 'standby' : 'running'));
      renderStation(STATE.selected);
      toast('探测完成 · 5/5 设备在线，健康度 96.4%');
      log('探测完成：5 台设备在线，OEE 94.8%');
      return;
    }
    const x = -64 + p * 128;
    scanPlane.position.x = x;
    scanPlane.material.opacity = 0.55 * Math.sin(p * Math.PI);
    world.stations.forEach((s) => {
      if (Math.abs(s.x - x) < 7) ring.position.x = s.x;
    });
  }

  $('#btnRemove').addEventListener('click', () => {
    const s = world.stations[STATE.selected];
    if (s.removed) {
      s.removed = false;
      s.group.visible = true;
      s.status = 'running';
      log(`${s.id} 已重新装配上线`);
      toast('设备已恢复');
    } else {
      s.removed = true;
      s.group.visible = false;
      s.status = 'fault';
      log(`${s.id} ${s.name} 已拆除下线`);
      toast('设备已拆除 · 可从面板恢复');
    }
    renderStation(STATE.selected);
  });

  $('#btnReset').addEventListener('click', () => {
    world.restoreAll();
    world.stations.forEach((s) => (s.removed = false));
    dots.visible = false;
    STATE.dots = false;
    dotGroups.forEach((g) => (g.visible = true));
    wireStore.forEach((w) => (w.visible = false));
    $('#btnDots').classList.remove('on');
    world.stations.forEach((s) => s.group.traverse((o) => {
      if (o.isMesh) o.visible = true;
      if (o.isLineSegments) o.visible = true;
    }));
    world.modules.forEach((m) => (m.visible = true));
    if (STATE.xray) $('#btnXray').click();
    STATE.output = 12734;
    el.out.textContent = '12,734';
    renderStation(STATE.selected);
    setLineRunning(true);
    toast('场景已重置 · 产线恢复初始状态');
  });

  $('#btnCam').addEventListener('click', resetView);

  $('#btnGuide').addEventListener('click', () => $('#guide').classList.add('show'));
  $('#guideClose').addEventListener('click', () => $('#guide').classList.remove('show'));
  $('#guide').addEventListener('click', (e) => {
    if (e.target.id === 'guide') e.target.classList.remove('show');
  });

  /* 录屏 */
  let recorder = null, chunks = [];
  $('#btnRec').addEventListener('click', () => {
    if (STATE.recording) {
      recorder.stop();
      return;
    }
    try {
      const stream = canvas.captureStream(30);
      const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm';
      recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 8000000 });
      chunks = [];
      recorder.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      recorder.onstop = () => {
        STATE.recording = false;
        $('#btnRec').classList.remove('on');
        $('#btnRec').innerHTML = '<i class="ico rec"></i>巡检录屏';
        const blob = new Blob(chunks, { type: 'video/webm' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `photon-twin-${Date.now()}.webm`;
        a.click();
        toast('录屏已保存到下载目录');
        log('巡检录屏已导出');
      };
      recorder.start();
      STATE.recording = true;
      $('#btnRec').classList.add('on');
      $('#btnRec').innerHTML = '<i class="ico stop"></i>停止录屏';
      toast('开始录制当前视角');
      log('巡检录屏开始');
      setTimeout(() => {
        if (STATE.recording) recorder.stop();
      }, 15000);
    } catch (err) {
      toast('当前浏览器不支持录屏');
    }
  });

  /* 键盘 */
  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
      e.preventDefault();
      setLineRunning(!STATE.running);
    } else if (e.key === 'h' || e.key === 'H') {
      $('#btnHide').click();
    } else if (e.key === 'r' || e.key === 'R') {
      resetView();
    } else if (e.key === 'ArrowRight') {
      selectStation((STATE.selected + 1) % 5, true);
    } else if (e.key === 'ArrowLeft') {
      selectStation((STATE.selected + 4) % 5, true);
    }
  });

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  /* =============================================================== 主循环 */
  const clockObj = new T.Clock();
  let elapsed = 0;
  let frame = 0;

  function tick(dt) {
    world.update(dt, elapsed);
    updateScan(dt);
    hall.update(elapsed, dt);
    updateTour(dt);
    updateLabels();

    ring.scale.setScalar(1 + Math.sin(elapsed * 1.8) * 0.02);
    ring.material.opacity = 0.35 + 0.2 * Math.sin(elapsed * 2.4);
    ring2.rotation.z = elapsed * 0.3;
    ring.visible = ring2.visible = !STATE.hiddenUI;

    dots.visible = STATE.dots;
    if (partHelper) {
      const s = 1 + Math.sin(elapsed * 4) * 0.02;
      partHelper.scale.setScalar(s);
    }

    // 天光呼吸
    key.intensity = 1.05 + 0.08 * Math.sin(elapsed * 0.5);
    lampLight.intensity = 6 + 2 * Math.sin(elapsed * 1.4);

    renderer.render(scene, camera);
    frame++;
    if (frame === 2) {
      const ld = $('#loading');
      ld.classList.add('done');
      ld.style.opacity = '0';
      ld.style.pointerEvents = 'none';
      setTimeout(() => (ld.style.display = 'none'), 1400);
      document.body.classList.add('ready');
      updateCamBadge();
      log('数字孪生场景加载完成 · 5 道工序在线');
    }
  }

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clockObj.getDelta(), 0.05);
    if (window.__PHOTON_PAUSED) return;
    elapsed += dt;
    tick(dt);
  }

  /* 调试：手动步进（无头环境 rAF 会被节流） */
  window.PHOTON_STEP = function (steps, dt) {
    dt = dt || 0.033;
    for (let i = 0; i < (steps || 1); i++) {
      elapsed += dt;
      tick(dt);
    }
  };

  /* =============================================================== 初始化 */
  renderStation(0);
  setLineRunning(true);
  syncFromCamera();
  updateCamBadge();
  animate();

  /* 录屏模式：延迟 5 秒再启动巡航，方便外部录屏对齐 */
  const params = new URLSearchParams(location.search);
  if (params.get('record')) {
    STATE.tour = false;
    camera.position.set(-56, 9, 20);
    ctrl.target.set(-26, 2.2, 0);
    camera.lookAt(ctrl.target);
    updateCamBadge();
    document.body.classList.add('rec-mode');
    setTimeout(() => startTour(), 10000);
  }

  // 调试用
  window.PHOTON = { scene, camera, renderer, world, STATE, selectStation, startTour };
  window.PHOTON.pause = function (v) {
    window.__PHOTON_PAUSED = !!v;
    clockObj.getDelta();
  };
  window.PHOTON.setTourTime = function (t) {
    STATE.tour = true;
    tourTime = t;
    tick(0.0001);
  };
  window.PHOTON.setCam = function (p, l) {
    STATE.tour = false;
    camera.position.set(p[0], p[1], p[2]);
    ctrl.target.set(l[0], l[1], l[2]);
    camera.lookAt(ctrl.target);
    syncFromCamera();
    tick(0.001);
  };
})();
