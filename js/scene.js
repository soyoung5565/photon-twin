/* =========================================================================
 * PHOTON //TWIN  —  光伏组件无人自动化制造车间
 * scene.js : 材质 / 贴图 / 车间环境 / 通用构件 / 光效工具
 * ========================================================================= */
(function () {
  const T = THREE;
  const FX = (window.FX = window.FX || {});

  /* ---------------------------------------------------------------- 调色板 */
  const C = (FX.C = {
    bg: 0x03060e,
    fog: 0x030812,
    cyan: 0x4fd6ff,
    blue: 0x2f7dff,
    deep: 0x0b5fbe,
    green: 0x35e0a1,
    amber: 0xffb648,
    red: 0xff5470,
    hull: 0x16233a,
    hull2: 0x0e1728,
    steel: 0x384a63,
    ink: 0x03070f
  });

  /* ---------------------------------------------------------------- 小工具 */
  FX.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  FX.lerp = (a, b, t) => a + (b - a) * t;
  FX.easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  FX.easeOut = (t) => 1 - Math.pow(1 - t, 3);
  FX.rnd = (a, b) => a + Math.random() * (b - a);

  FX.track = []; // 参与 X 光 / 点阵 的实体
  FX.glowTex = null;

  /* ---------------------------------------------------------------- 贴图 */
  function canvasTex(w, h, draw, repeat) {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    draw(cv.getContext('2d'), w, h);
    const tex = new T.CanvasTexture(cv);
    tex.encoding = T.sRGBEncoding;
    tex.anisotropy = 8;
    if (repeat) {
      tex.wrapS = tex.wrapT = T.RepeatWrapping;
      tex.repeat.set(repeat[0], repeat[1]);
    }
    return tex;
  }
  FX.canvasTex = canvasTex;

  FX.texCell = function () {
    return canvasTex(512, 340, (g, w, h) => {
      g.fillStyle = '#050a14';
      g.fillRect(0, 0, w, h);
      const cols = 6, rows = 10, pad = 8;
      const cw = (w - pad * (cols + 1)) / cols;
      const ch = (h - pad * (rows + 1)) / rows;
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const px = pad + x * (cw + pad), py = pad + y * (ch + pad);
          const grd = g.createLinearGradient(px, py, px + cw, py + ch);
          grd.addColorStop(0, '#0d2f63');
          grd.addColorStop(0.45, '#123f83');
          grd.addColorStop(1, '#0a2550');
          g.fillStyle = grd;
          g.fillRect(px, py, cw, ch);
          g.strokeStyle = 'rgba(150,205,255,.28)';
          g.lineWidth = 1;
          g.strokeRect(px + 0.5, py + 0.5, cw - 1, ch - 1);
          g.strokeStyle = 'rgba(190,225,255,.16)';
          for (let k = 1; k < 5; k++) {
            const bx = px + (cw * k) / 5;
            g.beginPath(); g.moveTo(bx, py + 2); g.lineTo(bx, py + ch - 2); g.stroke();
          }
          g.strokeStyle = 'rgba(225,240,255,.32)';
          g.beginPath();
          g.moveTo(px + 2, py + ch * 0.5);
          g.lineTo(px + cw - 2, py + ch * 0.5);
          g.stroke();
        }
      }
    });
  };

  FX.texPanel = function (base, line) {
    return canvasTex(256, 256, (g, w, h) => {
      g.fillStyle = base;
      g.fillRect(0, 0, w, h);
      g.strokeStyle = line;
      g.lineWidth = 2;
      for (let i = 0; i <= 4; i++) {
        const p = (w / 4) * i;
        g.beginPath(); g.moveTo(p, 0); g.lineTo(p, h); g.stroke();
        g.beginPath(); g.moveTo(0, p); g.lineTo(w, p); g.stroke();
      }
      g.fillStyle = 'rgba(0,0,0,.25)';
      g.fillRect(0, 0, w, 3);
    }, [6, 2]);
  };

  FX.texHazard = function () {
    return canvasTex(256, 64, (g, w, h) => {
      g.fillStyle = '#0b1220';
      g.fillRect(0, 0, w, h);
      g.strokeStyle = '#e0a63c';
      g.lineWidth = 16;
      for (let x = -h; x < w + h; x += 40) {
        g.beginPath();
        g.moveTo(x, h);
        g.lineTo(x + h, 0);
        g.stroke();
      }
    }, [3, 1]);
  };

  FX.texScreen = function (title, sub) {
    return canvasTex(512, 288, (g, w, h) => {
      g.fillStyle = '#04101d'; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(79,214,255,.5)'; g.lineWidth = 2;
      g.strokeRect(4, 4, w - 8, h - 8);
      g.fillStyle = 'rgba(79,214,255,.12)'; g.fillRect(6, 6, w - 12, 34);
      g.fillStyle = '#7fe6ff'; g.font = 'bold 20px "Microsoft YaHei",sans-serif';
      g.fillText(title, 18, 30);
      g.fillStyle = 'rgba(150,210,255,.55)'; g.font = '13px Consolas,monospace';
      g.fillText(sub, 18, 62);
      let y = 88;
      for (let i = 0; i < 7; i++) {
        const bw = 60 + Math.random() * 250;
        g.fillStyle = `rgba(79,214,255,${0.1 + Math.random() * 0.28})`;
        g.fillRect(22, y, bw, 10);
        g.fillStyle = 'rgba(120,190,255,.35)';
        g.fillRect(290, y, 180, 10);
        y += 24;
      }
      g.strokeStyle = 'rgba(53,224,161,.65)'; g.lineWidth = 2;
      g.beginPath();
      for (let x = 22; x < w - 22; x += 12) {
        const yy = 240 - Math.sin(x * 0.03) * 16 - Math.random() * 8;
        x === 22 ? g.moveTo(x, yy) : g.lineTo(x, yy);
      }
      g.stroke();
    });
  };

  FX.glowSprite = function (color, scale) {
    if (!FX.glowTex) {
      FX.glowTex = canvasTex(256, 256, (g, w, h) => {
        const grd = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
        grd.addColorStop(0, 'rgba(255,255,255,1)');
        grd.addColorStop(0.25, 'rgba(255,255,255,.55)');
        grd.addColorStop(0.6, 'rgba(255,255,255,.12)');
        grd.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = grd;
        g.fillRect(0, 0, w, h);
      });
    }
    const m = new T.SpriteMaterial({
      map: FX.glowTex,
      color,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      opacity: 0.85
    });
    const s = new T.Sprite(m);
    s.scale.set(scale, scale, 1);
    return s;
  };

  /* ---------------------------------------------------------------- 材质 */
  FX.M = {
    hull: (color) => {
      const c = new T.Color(color === undefined ? 0x6f8cb0 : color);
      return new T.MeshStandardMaterial({
        color: c,
        metalness: 0.38,
        roughness: 0.42,
        emissive: c.clone().multiplyScalar(0.07),
        emissiveIntensity: 0.9
      });
    },
    hull2: (color) => {
      const c = new T.Color(color === undefined ? 0x3a5573 : color);
      return new T.MeshStandardMaterial({
        color: c,
        metalness: 0.55,
        roughness: 0.38,
        emissive: c.clone().multiplyScalar(0.06),
        emissiveIntensity: 0.8
      });
    },
    steel: (color) => new T.MeshStandardMaterial({ color: color || C.steel, metalness: 0.92, roughness: 0.28 }),
    rubber: () => new T.MeshStandardMaterial({ color: 0x0a0d14, metalness: 0.1, roughness: 0.9 }),
    glow: (color, opacity) =>
      new T.MeshBasicMaterial({
        color,
        transparent: opacity !== undefined,
        opacity: opacity === undefined ? 1 : opacity,
        blending: T.AdditiveBlending,
        depthWrite: false
      }),
    solidGlow: (color) => new T.MeshBasicMaterial({ color }),
    glass: () =>
      new T.MeshPhysicalMaterial({
        color: 0x9fd8ff,
        metalness: 0,
        roughness: 0.08,
        transparent: true,
        opacity: 0.13,
        side: T.DoubleSide,
        depthWrite: false
      }),
    screen: (tex) => new T.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false })
  };

  /* ---------------------------------------------------------------- 几何 */
  FX.roundedBox = function (w, h, d, r) {
    r = Math.min(r, w / 2, h / 2, d / 2);
    const shape = new T.Shape();
    const x = -w / 2, y = -h / 2;
    shape.moveTo(x + r, y);
    shape.lineTo(x + w - r, y);
    shape.quadraticCurveTo(x + w, y, x + w, y + r);
    shape.lineTo(x + w, y + h - r);
    shape.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    shape.lineTo(x + r, y + h);
    shape.quadraticCurveTo(x, y + h, x, y + h - r);
    shape.lineTo(x, y + r);
    shape.quadraticCurveTo(x, y, x + r, y);
    const g = new T.ExtrudeGeometry(shape, {
      depth: d - r * 2,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: r,
      bevelThickness: r,
      curveSegments: 4
    });
    g.translate(0, 0, -(d - r * 2) / 2);
    g.computeVertexNormals();
    return g;
  };

  FX.box = function (w, h, d, mat, x, y, z) {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
    m.position.set(x || 0, y || 0, z || 0);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  };

  FX.cyl = function (rt, rb, h, mat, seg) {
    const m = new T.Mesh(new T.CylinderGeometry(rt, rb, h, seg || 16), mat);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  };

  /* 发光描边：让机台呈现全息轮廓感 */
  FX.edges = function (mesh, color, opacity, threshold) {
    const eg = new T.EdgesGeometry(mesh.geometry, threshold === undefined ? 28 : threshold);
    const ls = new T.LineSegments(
      eg,
      new T.LineBasicMaterial({
        color: color === undefined ? C.cyan : color,
        transparent: true,
        opacity: opacity === undefined ? 0.42 : opacity,
        depthWrite: false
      })
    );
    ls.position.copy(mesh.position);
    ls.rotation.copy(mesh.rotation);
    ls.scale.copy(mesh.scale);
    mesh.parent && mesh.parent.add(ls);
    return ls;
  };

  /* 带描边的箱体 */
  FX.panelBox = function (w, h, d, mat, color, op) {
    const m = FX.box(w, h, d, mat);
    FX.edges(m, color || C.cyan, op === undefined ? 0.34 : op);
    return m;
  };

  /* 灯带 */
  FX.strip = function (w, h, d, color, opacity) {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), FX.M.glow(color, opacity === undefined ? 0.9 : opacity));
    m.userData.isStrip = true;
    return m;
  };

  /* 地面光池 */
  FX.pool = function (r, color, opacity) {
    const m = new T.Mesh(
      new T.CircleGeometry(r, 48),
      new T.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: opacity === undefined ? 0.14 : opacity,
        blending: T.AdditiveBlending,
        depthWrite: false
      })
    );
    m.rotation.x = -Math.PI / 2;
    return m;
  };

  /* ================================================================ 车间 */
  FX.buildHall = function (scene, renderer) {
    const hall = new T.Group();
    scene.add(hall);

    /* ---- 地面：深色抛光 + 双层网格 shader ---- */
    const floorBase = new T.Mesh(
      new T.PlaneGeometry(240, 120),
      new T.MeshStandardMaterial({ color: 0x071022, metalness: 0.72, roughness: 0.3 })
    );
    floorBase.rotation.x = -Math.PI / 2;
    floorBase.receiveShadow = true;
    hall.add(floorBase);

    const gridMat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: {
        uColor: { value: new T.Color(0x1d63b8) },
        uColor2: { value: new T.Color(0x4fd6ff) },
        uTime: { value: 0 }
      },
      vertexShader: `
        varying vec3 vW;
        void main(){
          vec4 wp = modelMatrix * vec4(position,1.0);
          vW = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }`,
      fragmentShader: `
        varying vec3 vW;
        uniform vec3 uColor; uniform vec3 uColor2; uniform float uTime;
        float lineGrid(vec2 p, float s, float wdt){
          vec2 q = p / s;
          vec2 f = abs(fract(q - 0.5) - 0.5) / fwidth(q);
          float l = min(f.x, f.y);
          return 1.0 - min(l / wdt, 1.0);
        }
        void main(){
          float big  = lineGrid(vW.xz, 8.0, 1.2);
          float mid  = lineGrid(vW.xz, 2.0, 1.0);
          float dist = length(vW.xz - vec2(0.0, 0.0));
          float fade = 1.0 - smoothstep(30.0, 95.0, dist);
          vec3 col = uColor * mid * 0.20 + uColor2 * big * 0.42;
          float pulse = 0.55 + 0.45 * sin(uTime * 0.6 - vW.x * 0.06);
          col *= (0.7 + 0.3 * pulse);
          gl_FragColor = vec4(col * fade, (mid * 0.22 + big * 0.5) * fade);
        }`
    });
    const grid = new T.Mesh(new T.PlaneGeometry(240, 120), gridMat);
    grid.rotation.x = -Math.PI / 2;
    grid.position.y = 0.012;
    hall.add(grid);

    /* ---- 地面导向线（产线两侧 + 人行道）---- */
    const mkLine = (x, z, w, d, color, op) => {
      const m = new T.Mesh(
        new T.PlaneGeometry(w, d),
        new T.MeshBasicMaterial({
          color,
          transparent: true,
          opacity: op,
          blending: T.AdditiveBlending,
          depthWrite: false
        })
      );
      m.rotation.x = -Math.PI / 2;
      m.position.set(x, 0.02, z);
      hall.add(m);
      return m;
    };
    mkLine(0, -13.5, 150, 0.16, 0x2f7dff, 0.5);
    mkLine(0, 13.5, 150, 0.16, 0x2f7dff, 0.5);
    for (let x = -70; x <= 70; x += 6) {
      mkLine(x, -13.5, 1.6, 0.1, 0x4fd6ff, 0.25);
      mkLine(x, 13.5, 1.6, 0.1, 0x4fd6ff, 0.25);
    }

    /* ---- 后墙 / 前墙 ---- */
    function wall(z, rotY) {
      const g = new T.Group();
      const body = new T.Mesh(
        new T.PlaneGeometry(220, 18),
        new T.MeshStandardMaterial({ color: 0x080f1c, metalness: 0.5, roughness: 0.65 })
      );
      body.position.set(0, 9, 0);
      g.add(body);
      const ribs = new T.InstancedMesh(
        new T.BoxGeometry(0.5, 18, 0.7),
        new T.MeshStandardMaterial({ color: 0x0d1826, metalness: 0.25, roughness: 0.75 }),
        38
      );
      const d = new T.Object3D();
      for (let i = 0; i < 38; i++) {
        d.position.set(-111 + i * 6, 9, 0.35);
        d.updateMatrix();
        ribs.setMatrixAt(i, d.matrix);
      }
      g.add(ribs);
      const l1 = FX.strip(220, 0.09, 0.09, 0x2f7dff, 0.55);
      l1.position.set(0, 11.4, 0.5);
      g.add(l1);
      const l2 = FX.strip(220, 0.05, 0.05, 0x4fd6ff, 0.3);
      l2.position.set(0, 5.2, 0.5);
      g.add(l2);
      g.position.z = z;
      g.rotation.y = rotY || 0;
      hall.add(g);
      return g;
    }
    wall(-31);
    wall(31, Math.PI);

    /* ---- 天花：桁架 + 灯带 ---- */
    const trussMat = new T.MeshStandardMaterial({ color: 0x0c1626, metalness: 0.3, roughness: 0.7 });
    const beam = new T.InstancedMesh(new T.BoxGeometry(200, 0.45, 0.45), trussMat, 26);
    const beam2 = new T.InstancedMesh(new T.BoxGeometry(200, 0.28, 0.28), trussMat, 26);
    const dm = new T.Object3D();
    for (let i = 0; i < 26; i++) {
      dm.position.set(0, 12.6, -28 + i * 2.2);
      dm.updateMatrix();
      beam.setMatrixAt(i, dm.matrix);
      dm.position.set(0, 12.05, -28 + i * 2.2);
      dm.updateMatrix();
      beam2.setMatrixAt(i, dm.matrix);
    }
    hall.add(beam, beam2);

    /* 短灯排：沿产线方向均匀布置，避免长条拉出刺眼亮线 */
    const lampMat = FX.M.glow(0x4fa8e8, 0.5);
    for (let iz = 0; iz < 5; iz++) {
      for (let ix = -5; ix <= 5; ix++) {
        const bar = new T.Mesh(new T.BoxGeometry(6.4, 0.08, 0.18), lampMat);
        bar.position.set(ix * 12.4, 11.55, -20 + iz * 10);
        hall.add(bar);
      }
    }
    for (let ix = -3; ix <= 3; ix++) {
      const sp = FX.glowSprite(0x5fb4ff, 9);
      sp.position.set(ix * 20, 11.2, -6);
      sp.material.opacity = 0.05;
      hall.add(sp);
    }

    /* ---- 立柱 ---- */
    for (let i = -2; i <= 2; i++) {
      for (const z of [-27.5, 27.5]) {
        const col = FX.panelBox(1.1, 17, 1.1, FX.M.hull2(0x152740), 0x2f7dff, 0.22);
        col.position.set(i * 32, 8.5, z);
        hall.add(col);
        const s = FX.strip(0.14, 12, 0.14, 0x4fd6ff, 0.5);
        s.position.set(i * 30 + 0.6, 8.5, z + 0.6);
        hall.add(s);
      }
    }

    /* ---- 安全围栏（两侧） ---- */
    function fence(z) {
      const g = new T.Group();
      const postMat = new T.MeshStandardMaterial({ color: 0xa8b6c8, metalness: 0.8, roughness: 0.35 });
      const railMat = new T.MeshStandardMaterial({ color: 0xdfe9f5, metalness: 0.6, roughness: 0.4, transparent: true, opacity: 0.25 });
      for (let x = -62; x <= 62; x += 3.1) {
        const p = FX.cyl(0.045, 0.045, 2.1, postMat, 8);
        p.position.set(x, 1.05, z);
        g.add(p);
      }
      const r1 = new T.Mesh(new T.BoxGeometry(124, 0.06, 0.06), railMat);
      r1.position.set(0, 2.05, z);
      g.add(r1);
      const r2 = r1.clone();
      r2.position.y = 1.15;
      g.add(r2);
      const base = new T.Mesh(new T.BoxGeometry(124, 0.02, 0.26), new T.MeshBasicMaterial({ color: 0xe0a63c, transparent: true, opacity: 0.18 }));
      base.position.set(0, 0.03, z);
      g.add(base);
      hall.add(g);
    }
    fence(-15.6);
    fence(15.6);

    /* ---- 天窗光柱 ---- */
    const shaftTex = canvasTex(128, 512, (g, w, h) => {
      const grd = g.createLinearGradient(0, 0, 0, h);
      grd.addColorStop(0, 'rgba(120,190,255,.20)');
      grd.addColorStop(1, 'rgba(120,190,255,0)');
      g.fillStyle = grd;
      g.fillRect(0, 0, w, h);
    });
    for (let i = 0; i < 3; i++) {
      const shaft = new T.Mesh(
        new T.PlaneGeometry(10, 13),
        new T.MeshBasicMaterial({
          map: shaftTex,
          transparent: true,
          opacity: 0.045,
          blending: T.AdditiveBlending,
          depthWrite: false,
          side: T.DoubleSide
        })
      );
      shaft.position.set(-30 + i * 30, 6.2, -6);
      hall.add(shaft);
    }

    /* ---- 后墙大屏 ---- */
    const bigScreen = new T.Mesh(new T.PlaneGeometry(26, 10), FX.M.screen(FX.texScreen('光伏组件良率看板', 'YIELD MONITOR  /  LINE-01')));
    bigScreen.position.set(-30, 8.4, -30.2);
    hall.add(bigScreen);
    const scrGlow = FX.glowSprite(0x2f7dff, 22);
    scrGlow.position.set(-30, 8.4, -29.5);
    scrGlow.material.opacity = 0.12;
    hall.add(scrGlow);
    const screenFrame = FX.panelBox(27.4, 11.2, 0.3, FX.M.hull2(), 0x4fd6ff, 0.4);
    screenFrame.position.set(-30, 8.4, -30.4);
    hall.add(screenFrame);

    /* ---- 环境贴图（PMREM 自建）---- */
    const envScene = new T.Scene();
    const envGeo = new T.SphereGeometry(60, 24, 16);
    const envMat = new T.ShaderMaterial({
      side: T.BackSide,
      uniforms: {},
      vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
      fragmentShader: `varying vec3 vP;
        void main(){
          float h = normalize(vP).y*0.5+0.5;
          vec3 top = vec3(0.10,0.22,0.42);
          vec3 bot = vec3(0.008,0.014,0.03);
          vec3 c = mix(bot, top, pow(h,1.6));
          gl_FragColor = vec4(c,1.0);
        }`
    });
    envScene.add(new T.Mesh(envGeo, envMat));
    for (let i = 0; i < 4; i++) {
      const p = new T.Mesh(new T.PlaneGeometry(26, 2.4), new T.MeshBasicMaterial({ color: new T.Color(0xbfe4ff).multiplyScalar(1.4) }));
      p.position.set(0, 18, -18 + i * 12);
      p.rotation.x = Math.PI / 2;
      envScene.add(p);
    }
    const pmrem = new T.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    const envRT = pmrem.fromScene(envScene, 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.55;
    pmrem.dispose();

    /* ---- 雾 ---- */
    scene.fog = new T.FogExp2(C.fog, 0.0078);
    scene.background = new T.Color(C.bg);

    return {
      hall,
      gridMat,
      update(t) {
        gridMat.uniforms.uTime.value = t;
        bigScreen.material.map.needsUpdate = false;
      }
    };
  };

  /* ================================================================ 传送带 */
  FX.buildConveyor = function (len, z) {
    const g = new T.Group();
    const y = 0.98;
    const railMat = FX.M.steel(0x2a3f58);
    const body = FX.panelBox(len, 0.34, 3.9, FX.M.hull2(0x122033), 0x2f7dff, 0.22);
    body.position.set(0, y, 0);
    g.add(body);

    const belt = new T.Mesh(
      new T.BoxGeometry(len - 0.6, 0.05, 3.4),
      new T.MeshStandardMaterial({ color: 0x070f1c, metalness: 0.4, roughness: 0.75 })
    );
    belt.position.set(0, y + 0.2, 0);
    belt.receiveShadow = true;
    g.add(belt);

    // 滚轮
    const rollerGeo = new T.CylinderGeometry(0.12, 0.12, 3.3, 12);
    const rollers = new T.InstancedMesh(rollerGeo, FX.M.steel(0x445c79), Math.floor(len / 0.9));
    const d = new T.Object3D();
    for (let i = 0; i < Math.floor(len / 0.9); i++) {
      d.position.set(-len / 2 + 0.6 + i * 0.9, y + 0.2, 0);
      d.rotation.set(0, 0, Math.PI / 2);
      d.updateMatrix();
      rollers.setMatrixAt(i, d.matrix);
    }
    rollers.castShadow = false;
    g.add(rollers);

    // 侧边发光条 + 支腿
    for (const s of [-1, 1]) {
      const st = FX.strip(len, 0.06, 0.07, 0x6fe0ff, 0.75);
      st.position.set(0, y + 0.16, s * 1.98);
      g.add(st);
      for (let x = -len / 2 + 1; x < len / 2; x += 4) {
        const leg = FX.box(0.16, 0.95, 0.16, railMat, x, 0.48, s * 1.7);
        g.add(leg);
      }
    }
    g.position.z = z || 0;
    return g;
  };
})();
