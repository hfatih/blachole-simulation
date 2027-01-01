/*
 * Kerr kara deliği: gerçek zamanlı genel görelilik ışın izleyici
 * Ana uygulama: WebGL2 hattı, kamera tetradı, serbest düşüş, astrofizik telemetri ve GW Chirp Lab.
 */
(function () {
  'use strict';
  const P = window.KerrPhysics;
  const GW = window.GWLab;
  const I18N = window.BHI18n;
  const SH = window.BHShaders;
  const $ = (s) => document.querySelector(s);
  const qs = new URLSearchParams(location.search);
  const DEG = Math.PI / 180;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => t * t * (3 - 2 * t);

  let curLang = I18N ? I18N.detectLang() : 'tr';
  const L = () => (I18N ? I18N.t(curLang) : null);
  const fmt = (v, d) => (curLang === 'en' ? v.toFixed(d) : v.toFixed(d).replace('.', ','));

  function fmtSci(v, unit = '') {
    if (!Number.isFinite(v) || v === 0) return '0' + (unit ? ' ' + unit : '');
    const av = Math.abs(v);
    if (av >= 0.01 && av < 1e4) {
      const dec = av >= 100 ? 1 : (av >= 1 ? 2 : 4);
      return fmt(v, dec) + (unit ? ' ' + unit : '');
    }
    const exp = Math.floor(Math.log10(av));
    const mant = v / Math.pow(10, exp);
    return `${fmt(mant, 2)}×10^${exp}${unit ? ' ' + unit : ''}`;
  }

  function fmtFreqHz(hz) {
    if (!Number.isFinite(hz) || hz === 0) return '0 Hz';
    const a = Math.abs(hz);
    if (a >= 1e3) return fmt(hz / 1e3, 2) + ' kHz';
    if (a >= 1) return fmt(hz, 2) + ' Hz';
    if (a >= 1e-3) return fmt(hz * 1e3, 2) + ' mHz';
    if (a >= 1e-6) return fmt(hz * 1e6, 2) + ' µHz';
    return fmtSci(hz, 'Hz');
  }

  function fail(msg) {
    console.error(msg);
    const e = $('#error');
    if (e) {
      e.style.display = 'flex';
      e.textContent = msg;
    }
    const ld = $('#loader') || $('#loading');
    if (ld) ld.style.display = 'none';
  }

  const Loader = {
    el: $('#loader') || $('#loading'),
    bar: $('#loadProgressFill'),
    pct: $('#loadPercent'),
    msg: $('#loadStatus'),
    set(percent, text) {
      const p = Math.min(100, Math.max(0, percent));
      if (this.bar) {
        this.bar.style.transform = 'scaleX(' + (p / 100) + ')';
        this.bar.style.width = p + '%';
      }
      if (this.pct) this.pct.textContent = String(Math.round(p)).padStart(3, '0');
      if (this.msg && text) this.msg.textContent = text;
    },
    done() {
      const t = L();
      this.set(100, t ? t.loaderReady : 'Uzay-zaman hazır');
      if (this.el) {
        this.el.classList.add('is-leaving');
        this.el.classList.add('loaded');
        setTimeout(() => {
          if (this.el) this.el.style.display = 'none';
        }, 1100);
      }
    }
  };

  const yieldFrame = () => new Promise((resolve) => {
    requestAnimationFrame(() => setTimeout(resolve, 0));
  });

  /* ------------------------------------------------------------------ */
  /* Parametreler                                                         */
  /* ------------------------------------------------------------------ */
  const params = {
    spin: 0.9,
    mass: 'sgra',
    massOverride: 0,
    massOverrideDistKpc: 0,
    incl: 82,
    dist: 28,
    fov: 50,
    roll: 0,
    disk: true,
    temp: 4500,
    rout: 22,
    density: 1.35,
    turb: 1.0,
    bright: 1.0,
    haze: 0.35,
    timeScale: 9,
    paused: false,
    beaming: 1.0,
    bolo: true,
    interstellar: false,
    stars: true,
    starBright: 1.0,
    skyBright: 1.0,
    grid: false,
    jet: false,
    exposure: 1.4,
    bloom: 1.0,
    quality: 'yuksek',
    autoRes: true,
    eht: false,
    plungeSpeed: 1.0,
  };
  const QUALITY = {
    dusuk: { stepK: 0.11, maxSteps: 220, maxScale: 0.5, labelKey: 'qLow' },
    orta: { stepK: 0.085, maxSteps: 320, maxScale: 0.7, labelKey: 'qMed' },
    yuksek: { stepK: 0.065, maxSteps: 460, maxScale: 0.85, labelKey: 'qHigh' },
    ultra: { stepK: 0.042, maxSteps: 800, maxScale: 1.0, labelKey: 'qUltra' },
  };
  const MASSES = {
    sgra: { m: 4.297e6, distKpc: 8.277 },
    m87: { m: 6.5e9, distKpc: 16800 },
    ton618: { m: 6.6e10, distKpc: 3.18e6 },
    garg: { m: 1e8, distKpc: 0 },
    gw150914: { m: 63.1, distKpc: 440000 },
    cygx1: { m: 21.2, distKpc: 2.22 },
    stellar: { m: 10, distKpc: 0.5 },
  };
  if (!MASSES[params.mass]) params.mass = 'sgra';

  function activeMassInfo() {
    if (params.massOverride > 0) return { m: params.massOverride, distKpc: params.massOverrideDistKpc || 0 };
    return MASSES[params.mass] || MASSES.sgra;
  }

  const PRESETS = {
    fiziksel: { set: { roll: 0, spin: 0.9, incl: 82, dist: 28, fov: 50, temp: 4500, beaming: 1, bolo: true, interstellar: false, density: 1.35, haze: 0.35, rout: 22, disk: true, grid: false, eht: false, jet: false, exposure: 1.4 } },
    gargantua: { set: { roll: 0, spin: 0.99, incl: 87, dist: 22, fov: 46, temp: 4200, beaming: 0, bolo: true, interstellar: true, density: 1.8, haze: 0.6, rout: 18, disk: true, grid: false, eht: false, jet: false, exposure: 1.2 } },
    kutup: { set: { roll: 0, incl: 6, dist: 30, fov: 46, disk: true, grid: false, eht: false } },
    kenar: { set: { roll: 0, incl: 89.5, dist: 17, fov: 55, disk: true, grid: false, eht: false } },
    yakin: { set: { roll: 0, incl: 84, dist: 7.5, fov: 75, disk: true, grid: false, eht: false } },
    lens: { set: { roll: 0, disk: false, grid: true, incl: 90, dist: 16, fov: 70, eht: false, jet: false } },
    m87: { set: { spin: 0.9, mass: 'm87', massOverride: 0, incl: 17, dist: 70, fov: 22, roll: 90, rout: 10, eht: true, disk: true, grid: false, beaming: 1, bolo: true, interstellar: false, temp: 6000, jet: false } },
    jet: { set: { roll: 0, jet: true, incl: 64, dist: 48, fov: 56, disk: true, grid: false, eht: false } },
  };

  // URL ile başlangıç ayarları (test ve paylaşım için)
  if (qs.has('preset') && PRESETS[qs.get('preset')]) Object.assign(params, PRESETS[qs.get('preset')].set);
  for (const k of Object.keys(params)) {
    if (!qs.has(k)) continue;
    const v = qs.get(k);
    if (typeof params[k] === 'number') {
      const n = parseFloat(v);
      if (Number.isFinite(n)) params[k] = n;
    } else if (typeof params[k] === 'boolean') params[k] = v === '1' || v === 'true';
    else params[k] = v;
  }
  if (!MASSES[params.mass]) params.mass = 'sgra';
  if (!QUALITY[params.quality]) params.quality = 'yuksek';
  params.spin = clamp(params.spin, 0, 0.998);
  params.incl = clamp(params.incl, 1.5, 178.5);
  params.dist = clamp(params.dist, 3.5, 400);
  params.fov = clamp(params.fov, 15, 120);

  /* ------------------------------------------------------------------ */
  /* WebGL2                                                               */
  /* ------------------------------------------------------------------ */
  const canvas = $('#gl');
  const gl = canvas.getContext('webgl2', {
    antialias: false, alpha: false, depth: false, stencil: false,
    premultipliedAlpha: false, preserveDrawingBuffer: qs.has('preserve'), powerPreference: 'high-performance',
  });
  if (!gl) { fail(L().errWebgl); return; }
  if (!gl.getExtension('EXT_color_buffer_float')) { fail(L().errFloat); return; }
  gl.getExtension('OES_texture_float_linear');

  const tq = gl.getExtension('EXT_disjoint_timer_query_webgl2');
  const gpuQ = { pending: [], avg: 0 };
  const gpuPost = { pending: [], avg: 0 };
  function gpuBegin() {
    if (!tq) return null;
    const q = gl.createQuery();
    gl.beginQuery(tq.TIME_ELAPSED_EXT, q);
    return q;
  }
  function gpuEnd(q, acc) {
    if (!q) return;
    acc = acc || gpuQ;
    gl.endQuery(tq.TIME_ELAPSED_EXT);
    acc.pending.push(q);
    while (acc.pending.length) {
      const f = acc.pending[0];
      if (!gl.getQueryParameter(f, gl.QUERY_RESULT_AVAILABLE)) break;
      const disjoint = gl.getParameter(tq.GPU_DISJOINT_EXT);
      const ns = gl.getQueryParameter(f, gl.QUERY_RESULT);
      if (!disjoint) acc.avg = acc.avg ? acc.avg * 0.9 + ns / 1e6 * 0.1 : ns / 1e6;
      gl.deleteQuery(f);
      acc.pending.shift();
    }
  }

  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);

  function compile(type, src, name) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
      const log = gl.getShaderInfoLog(s);
      console.error(name, log);
      throw new Error(name + ': ' + log);
    }
    return s;
  }
  const vs = compile(gl.VERTEX_SHADER, SH.VERT, 'vert');
  function makeProg(fsSrc, name) {
    const p = gl.createProgram();
    gl.attachShader(p, vs);
    gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fsSrc, name));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(name + ' link: ' + gl.getProgramInfoLog(p));
    const info = {};
    const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const au = gl.getActiveUniform(p, i);
      const nm = au.name.replace(/\[0\]$/, '');
      info[nm] = { loc: gl.getUniformLocation(p, nm), type: au.type };
    }
    return {
      p,
      use() { gl.useProgram(p); return this; },
      set(nm, v) {
        const e = info[nm];
        if (!e) return this;
        switch (e.type) {
          case gl.FLOAT: gl.uniform1f(e.loc, v); break;
          case gl.FLOAT_VEC2: gl.uniform2f(e.loc, v[0], v[1]); break;
          case gl.FLOAT_VEC3: gl.uniform3f(e.loc, v[0], v[1], v[2]); break;
          case gl.FLOAT_VEC4: gl.uniform4f(e.loc, v[0], v[1], v[2], v[3]); break;
          default: gl.uniform1i(e.loc, v); break;
        }
        return this;
      },
    };
  }

  const progs = {};

  function createTex(w, h, internal, format, type, data, filter) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, type, data || null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter || gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter || gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  function createTarget(w, h) {
    const tex = createTex(w, h, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, null);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { tex, fb, w, h };
  }
  function freeTarget(t) { if (!t) return; gl.deleteTexture(t.tex); gl.deleteFramebuffer(t.fb); }
  function draw() { gl.drawArrays(gl.TRIANGLES, 0, 3); }

  /* --- Kara cisim tablosu --- */
  const BB_N = 1024, BB_TMIN = 700, BB_TMAX = 150000;
  const bb = P.blackbodyTable(BB_N, BB_TMIN, BB_TMAX);
  const bbTex = createTex(BB_N, 1, gl.RGBA16F, gl.RGBA, gl.FLOAT, bb.data);
  function bbLum(T) {
    const u = clamp(Math.log(T / BB_TMIN) / Math.log(BB_TMAX / BB_TMIN), 0, 1) * (BB_N - 1);
    const i = Math.min(BB_N - 2, Math.floor(u)), f = u - i;
    return Math.pow(2, bb.data[i * 4 + 3] * (1 - f) + bb.data[(i + 1) * 4 + 3] * f);
  }

  /* --- Disk sıcaklık profili (Novikov–Thorne) --- */
  const PROF_N = 512, PROF_RMAX = 64;
  let profTex = null, prof = null;
  function updateProfile() {
    prof = P.diskTemperatureProfile(params.spin, PROF_RMAX, PROF_N);
    if (profTex) gl.deleteTexture(profTex);
    profTex = createTex(PROF_N, 1, gl.R16F, gl.RED, gl.FLOAT, prof.table);
  }
  updateProfile();

  /* --- Gökyüzü küp haritası --- */
  const SKY_SIZE = qs.has('skysize') ? parseInt(qs.get('skysize'), 10) : 1024;
  const skyTex = gl.createTexture();
  async function buildSkyProgressive(onProgress) {
    const levels = Math.floor(Math.log2(SKY_SIZE)) + 1;
    gl.bindTexture(gl.TEXTURE_CUBE_MAP, skyTex);
    gl.texStorage2D(gl.TEXTURE_CUBE_MAP, levels, gl.RGBA16F, SKY_SIZE, SKY_SIZE);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    progs.skygen.use().set('uSize', SKY_SIZE);
    gl.viewport(0, 0, SKY_SIZE, SKY_SIZE);
    gl.enable(gl.SCISSOR_TEST);
    const tiles = 4, ts = SKY_SIZE / tiles;
    for (let f = 0; f < 6; f++) {
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + f, skyTex, 0);
      progs.skygen.set('uFace', f);
      for (let ty = 0; ty < tiles; ty++) for (let tx = 0; tx < tiles; tx++) {
        gl.scissor(tx * ts, ty * ts, ts, ts);
        draw();
      }
      if (onProgress) onProgress((f + 1) / 6);
      await yieldFrame();
    }
    gl.disable(gl.SCISSOR_TEST);
    gl.bindTexture(gl.TEXTURE_CUBE_MAP, skyTex);
    gl.generateMipmap(gl.TEXTURE_CUBE_MAP);
    gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.deleteFramebuffer(fb);
  }

  /* ------------------------------------------------------------------ */
  /* Render hedefleri ve dinamik çözünürlük                               */
  /* ------------------------------------------------------------------ */
  let cw = 0, ch = 0, rw = 0, rhgt = 0, ow = 0, oh = 0;
  let scale = qs.has('scale') ? parseFloat(qs.get('scale')) : 0.6;
  let scaleInit = !qs.has('scale');
  const fixedScale = qs.has('scale');
  let traceRT = null, histRT = [null, null], histIdx = 0, bloomRT = [];
  let neighRT = null;
  let histValid = false, histFrames = 0;
  let maxRT = null, aeRT = null, aeIdx = 0, aeReset = true;

  function allocOutput() {
    freeTarget(histRT[0]); freeTarget(histRT[1]);
    bloomRT.forEach(freeTarget); bloomRT = [];
    const cap = Math.min(1, Math.sqrt(3.0e6 / (cw * ch)));
    ow = Math.max(32, Math.round(cw * cap));
    oh = Math.max(32, Math.round(ch * cap));
    histRT = [createTarget(ow, oh), createTarget(ow, oh)];
    let w = ow >> 1, h = oh >> 1;
    while (bloomRT.length < 8 && w >= 6 && h >= 6) { bloomRT.push(createTarget(w, h)); w >>= 1; h >>= 1; }
    histValid = false;
  }
  function allocTargets() {
    freeTarget(traceRT);
    if (neighRT) { gl.deleteTexture(neighRT.mu); gl.deleteTexture(neighRT.sig); gl.deleteFramebuffer(neighRT.fb); }
    rw = Math.max(32, Math.round(cw * scale));
    rhgt = Math.max(32, Math.round(ch * scale));
    traceRT = createTarget(rw, rhgt);
    const mu = createTex(rw, rhgt, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, null, gl.NEAREST);
    const sig = createTex(rw, rhgt, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT, null, gl.NEAREST);
    const nfb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, nfb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, mu, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, sig, 0);
    gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    neighRT = { mu, sig, fb: nfb };
  }
  function checkSize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(64, Math.floor(window.innerWidth * dpr));
    const h = Math.max(64, Math.floor(window.innerHeight * dpr));
    if (w !== cw || h !== ch) {
      cw = w; ch = h;
      if (scaleInit) { scale = Math.round(clamp(Math.sqrt(0.8e6 / (cw * ch)), 0.3, QUALITY[params.quality].maxScale) * 20) / 20; scaleInit = false; }
      canvas.width = cw; canvas.height = ch;
      allocTargets();
      allocOutput();
    }
  }
  function setScale(s) {
    s = Math.round(clamp(s, 0.3, 1.0) * 20) / 20;
    if (Math.abs(s - scale) < 0.01) return;
    scale = s;
    allocTargets();
  }

  /* ------------------------------------------------------------------ */
  /* Kamera                                                               */
  /* ------------------------------------------------------------------ */
  const cam = {
    mode: qs.get('mode') || (qs.has('cine') && qs.get('cine') === '0' ? 'orbit' : 'cinematic'),
    az: qs.has('az') ? parseFloat(qs.get('az')) * DEG : 38 * DEG,
    incl: params.incl * DEG,
    dist: params.dist,
    tAz: 0, tIncl: 0, tDist: 0,
    fov: params.fov,
    cineT: qs.has('cinet') ? parseFloat(qs.get('cinet')) : 0,
    cineBlend: 1,
    cineFrom: null,
    yaw: 0, pitch: 0, tYaw: 0, tPitch: 0,
    cBaseIncl: params.incl * DEG, cBaseDist: params.dist,
  };
  if (cam.mode === 'plunge') cam.mode = 'orbit';
  cam.tAz = cam.az; cam.tIncl = cam.incl; cam.tDist = cam.dist;

  function cinePath(t) {
    const bi = cam.cBaseIncl / DEG;
    const amp = Math.min(6.5, 0.6 * Math.min(bi, 180 - bi));
    return {
      az: 38 * DEG + t * 0.042,
      incl: clamp(bi + amp * (0.75 * Math.sin(t * 0.057 + 0.3) + 0.25 * Math.sin(t * 0.13)), 1.5, 178.5) * DEG,
      dist: cam.cBaseDist * (1 + 0.16 * Math.sin(t * 0.041 + 1.9)),
    };
  }
  function setMode(m) {
    if (m === 'tour') { if (tour.active) stopTour(); else startTour(); return; }
    stopTour();
    if (m === 'plunge') { startPlunge(); return; }
    if (plunge.active) endPlunge(true);
    if (m === 'cinematic' && cam.mode !== 'cinematic') {
      cam.cineFrom = { az: cam.az, incl: cam.incl, dist: cam.dist };
      cam.cineBlend = 0;
    }
    if (m === 'orbit') { cam.tAz = cam.az; cam.tIncl = cam.incl; cam.tDist = cam.dist; }
    cam.mode = m;
    updateModeButtons();
  }

  /* --- Serbest düşüş (zamansı jeodezik) --- */
  const plunge = {
    active: false, s: new Float64Array(7), Pt: -1, tau: 0, a: 0,
    ending: 0, endMsg: '', crossed: false, rEnd: 0.2, startR: 0, u: null,
  };
  function startPlunge(quiet) {
    const a = params.spin;
    const X = camPosition(cam.dist, cam.incl, cam.az, a);
    const u = P.staticObserver(X, a);
    if (!u) return;
    const g = P.metric(X, a).g;
    const Pl = P.lower(g, u);
    plunge.s.set([X[0], X[1], X[2], Pl[1], Pl[2], Pl[3], 0]);
    plunge.Pt = Pl[0];
    plunge.tau = 0;
    plunge.a = a;
    plunge.active = true;
    plunge.ending = 0;
    plunge.crossed = false;
    plunge.startR = cam.dist;
    plunge.rEnd = a < 0.05 ? 0.12 : Math.max(0.12, P.innerHorizon(a) * 1.04 + 0.01);
    plunge.u = u;
    cam.yaw = cam.pitch = cam.tYaw = cam.tPitch = 0;
    cam.prevMode = cam.mode === 'plunge' ? 'orbit' : cam.mode;
    cam.mode = 'plunge';
    document.body.classList.add('plunging');
    if (!quiet) { const t = L(); toast(t.toastPlungeTitle, t.toastPlungeSub); }
    updateModeButtons();
    histValid = false;
  }
  function endPlunge(silent) {
    plunge.active = false;
    plunge.ending = 0;
    document.body.classList.remove('plunging');
    cam.mode = cam.prevMode || 'orbit';
    cam.dist = cam.tDist = clamp(plunge.startR, 6, 60);
    cam.yaw = cam.pitch = cam.tYaw = cam.tPitch = 0;
    if (cam.mode === 'cinematic') { cam.cineFrom = null; cam.cineBlend = 1; }
    fade = silent ? 1 : 0;
    updateModeButtons();
    histValid = false;
  }
  function stepPlunge(dtWall) {
    const a = plunge.a;
    const s = plunge.s;
    let r = P.kerrR(s[0], s[1], s[2], a);
    if (plunge.ending || r < plunge.rEnd) return r;
    const rate = clamp(7 * Math.pow(r / 10, 1.5), 0.14, 24) * params.plungeSpeed;
    let rem = Math.min(dtWall, 0.1) * rate;
    let guard = 0;
    while (rem > 1e-9 && guard++ < 400) {
      const h = Math.min(rem, 0.01 * Math.max(r, 0.08));
      P.rk4(s, plunge.Pt, a, h);
      plunge.tau += h;
      rem -= h;
      r = P.kerrR(s[0], s[1], s[2], a);
      if (r < plunge.rEnd) break;
    }
    const rh = P.horizon(a);
    const t = L();
    if (!plunge.crossed && r < rh) {
      plunge.crossed = true;
      toast(t.toastHorTitle, t.toastHorSub);
    }
    if (r < plunge.rEnd && !plunge.ending) {
      plunge.ending = performance.now();
      if (a < 0.05) toast(t.toastSingTitle, t.toastSingSub);
      else toast(t.toastCauchyTitle, t.toastCauchySub);
    }
    return r;
  }

  function camPosition(r, th, ph, a) {
    const rr = Math.sqrt(r * r + a * a);
    return [rr * Math.sin(th) * Math.cos(ph), rr * Math.sin(th) * Math.sin(ph), r * Math.cos(th)];
  }
  function rotateAxis(v, axis, ang) {
    const c = Math.cos(ang), s = Math.sin(ang);
    const d = v[0] * axis[0] + v[1] * axis[1] + v[2] * axis[2];
    const cr = [axis[1] * v[2] - axis[2] * v[1], axis[2] * v[0] - axis[0] * v[2], axis[0] * v[1] - axis[1] * v[0]];
    return [v[0] * c + cr[0] * s + axis[0] * d * (1 - c), v[1] * c + cr[1] * s + axis[1] * d * (1 - c), v[2] * c + cr[2] * s + axis[2] * d * (1 - c)];
  }
  const norm3 = (v) => { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; };
  const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

  function updateCamera(dt) {
    const k = 1 - Math.exp(-dt * 6);
    if (cam.mode === 'cinematic') {
      cam.cineT += dt;
      const kb = 1 - Math.exp(-dt * 1.2);
      cam.cBaseIncl += (params.incl * DEG - cam.cBaseIncl) * kb;
      cam.cBaseDist *= Math.exp((Math.log(Math.max(params.dist, minDist())) - Math.log(cam.cBaseDist)) * kb);
      const p = cinePath(cam.cineT);
      if (cam.cineBlend < 1 && cam.cineFrom) {
        cam.cineBlend = Math.min(1, cam.cineBlend + dt / 3.5);
        const b = smooth(cam.cineBlend);
        let daz = p.az - cam.cineFrom.az;
        daz = Math.atan2(Math.sin(daz), Math.cos(daz));
        cam.az = cam.cineFrom.az + daz * b;
        cam.incl = lerp(cam.cineFrom.incl, p.incl, b);
        cam.dist = lerp(cam.cineFrom.dist, p.dist, b);
      } else {
        cam.az = p.az; cam.incl = p.incl; cam.dist = p.dist;
      }
    } else if (cam.mode === 'orbit') {
      cam.az += (cam.tAz - cam.az) * k;
      cam.incl += (cam.tIncl - cam.incl) * k;
      cam.dist *= Math.exp((Math.log(cam.tDist) - Math.log(cam.dist)) * k);
    }
    cam.fov += (params.fov - cam.fov) * k;
    cam.yaw += (cam.tYaw - cam.yaw) * k;
    cam.pitch += (cam.tPitch - cam.pitch) * k;

    const a = params.spin;
    let X, u, inside = false;
    if (plunge.active) {
      const s = plunge.s;
      X = [s[0], s[1], s[2]];
      u = P.raise(X, [plunge.Pt, s[3], s[4], s[5]], plunge.a);
      inside = P.kerrR(X[0], X[1], X[2], plunge.a) < P.horizon(plunge.a);
    } else {
      X = camPosition(cam.dist, cam.incl, cam.az, a);
      u = P.staticObserver(X, a);
      if (!u) { cam.dist = cam.tDist = 3.2; X = camPosition(cam.dist, cam.incl, cam.az, a); u = P.staticObserver(X, a); }
    }
    const ρ = Math.hypot(X[0], X[1]);
    const ph = Math.atan2(X[1], X[0]);
    const th = Math.atan2(ρ, X[2]);
    let fwd = norm3([-X[0], -X[1], -X[2]]);
    let up = [-Math.cos(th) * Math.cos(ph), -Math.cos(th) * Math.sin(ph), Math.sin(th)];
    const dfu = fwd[0] * up[0] + fwd[1] * up[1] + fwd[2] * up[2];
    up = norm3([up[0] - dfu * fwd[0], up[1] - dfu * fwd[1], up[2] - dfu * fwd[2]]);
    if (params.roll) up = rotateAxis(up, fwd, params.roll * DEG);
    if (cam.yaw || cam.pitch) {
      fwd = rotateAxis(fwd, up, -cam.yaw);
      const right = norm3(cross3(fwd, up));
      fwd = rotateAxis(fwd, right, cam.pitch);
      up = norm3(cross3(right, fwd));
    }
    const T = P.cameraTetrad(X, u, fwd, up, plunge.active ? plunge.a : a);
    return { X, u, T, inside, a: plunge.active ? plunge.a : a };
  }

  /* ------------------------------------------------------------------ */
  /* Etkileşim                                                            */
  /* ------------------------------------------------------------------ */
  const pointers = new Map();
  let pinchD = 0;
  canvas.addEventListener('pointerdown', (e) => {
    stopTour();
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    canvas.classList.add('drag');
    if (cam.mode === 'cinematic') setMode('orbit');
    if (pointers.size === 2) {
      const [p1, p2] = [...pointers.values()];
      pinchD = Math.hypot(p1.x - p2.x, p1.y - p2.y);
    }
  });
  canvas.addEventListener('pointermove', (e) => {
    const p = pointers.get(e.pointerId);
    if (!p) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (pointers.size === 2) {
      const [p1, p2] = [...pointers.values()];
      const d = Math.hypot(p1.x - p2.x, p1.y - p2.y);
      if (pinchD > 0) zoomBy(pinchD / d);
      pinchD = d;
      return;
    }
    const sens = 0.0045 * (cam.fov / 50);
    if (plunge.active || e.shiftKey) {
      cam.tYaw = clamp(cam.tYaw + dx * sens, -Math.PI, Math.PI);
      cam.tPitch = clamp(cam.tPitch - dy * sens, -1.4, 1.4);
    } else {
      cam.tAz -= dx * sens * 1.4;
      cam.tIncl = clamp(cam.tIncl - dy * sens * 1.4, 1.5 * DEG, 178.5 * DEG);
      params.incl = cam.tIncl / DEG;
      syncControl('incl');
    }
  });
  const endPtr = (e) => {
    pointers.delete(e.pointerId);
    if (!pointers.size) canvas.classList.remove('drag');
    pinchD = 0;
  };
  canvas.addEventListener('pointerup', endPtr);
  canvas.addEventListener('pointercancel', endPtr);
  canvas.addEventListener('dblclick', () => { cam.tYaw = cam.tPitch = 0; });
  function zoomBy(f) {
    if (plunge.active) { params.fov = clamp(params.fov * f, 15, 120); syncControl('fov'); return; }
    if (cam.mode === 'cinematic') setMode('orbit');
    cam.tDist = clamp(cam.tDist * f, minDist(), 400);
    params.dist = cam.tDist;
    syncControl('dist');
  }
  function minDist() { return 2.6 + params.spin * 0.4 + 0.6; }
  canvas.addEventListener('wheel', (e) => {
    e.preventDefault();
    stopTour();
    zoomBy(Math.exp(e.deltaY * 0.0012));
  }, { passive: false });

  window.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
    const k = e.key.toLowerCase();
    if (k === 't') { setMode('tour'); return; }
    if (k === 'g') { toggleGw(); return; }
    if (!['h', 'f', 'i', '?', 'p', 's'].includes(k)) stopTour();
    if (k === 'h') document.body.classList.toggle('hide-ui');
    else if (k === 'f') toggleFullscreen();
    else if (k === ' ') { e.preventDefault(); params.paused = !params.paused; syncControl('paused'); }
    else if (k === 's') shotRequested = true;
    else if (k === 'c') setMode('cinematic');
    else if (k === 'o') setMode('orbit');
    else if (k === 'd') setMode('plunge');
    else if (k === 'p') document.body.classList.toggle('panel-closed');
    else if (k === 'i' || k === '?') document.body.classList.toggle('show-info');
    else if (k === 'escape' && document.body.classList.contains('show-info')) document.body.classList.remove('show-info');
    else if (k === 'escape' && document.body.classList.contains('show-gw')) toggleGw(false);
    else if (k === 'escape' && plunge.active) endPlunge(false);
    else if (/^[1-8]$/.test(k)) applyPreset(Object.keys(PRESETS)[parseInt(k, 10) - 1]);
  });
  function toggleFullscreen() {
    if (!document.fullscreenElement) document.documentElement.requestFullscreen?.();
    else document.exitFullscreen?.();
  }

  /* ------------------------------------------------------------------ */
  /* Paylaşılabilir URL                                                   */
  /* ------------------------------------------------------------------ */
  function buildShareUrl() {
    const sp = new URLSearchParams();
    sp.set('spin', params.spin.toFixed(3));
    sp.set('mass', params.mass);
    if (params.massOverride > 0) sp.set('massOverride', String(params.massOverride));
    sp.set('incl', params.incl.toFixed(1));
    sp.set('dist', params.dist.toFixed(1));
    sp.set('fov', params.fov.toFixed(0));
    if (!params.disk) sp.set('disk', '0');
    if (params.jet) sp.set('jet', '1');
    if (params.eht) sp.set('eht', '1');
    if (curLang === 'en') sp.set('lang', 'en');
    return location.origin + location.pathname + '?' + sp.toString();
  }
  function shareState() {
    const url = buildShareUrl();
    const t = L();
    try { history.replaceState(null, '', url); } catch (_) {}
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(
        () => toast(t.toastShareOk, t.toastShareSub),
        () => toast(t.toastShareFallback, t.toastShareFallbackSub)
      );
    } else {
      toast(t.toastShareFallback, t.toastShareFallbackSub);
    }
  }

  /* ------------------------------------------------------------------ */
  /* Arayüz paneli & Astrofizik Telemetri                                 */
  /* ------------------------------------------------------------------ */
  const controls = {};
  const openState = new Map();
  let lastCamInfo = null;

  function buildPanelSpec() {
    const t = L();
    const localeNum = curLang === 'en' ? 'en-US' : 'tr-TR';
    return [
      { id: 'bh', title: t.secBh, open: true, items: [
        { t: 'range', k: 'spin', label: t.lblSpin, min: 0, max: 0.998, step: 0.001, f: (v) => fmt(v, 3) },
        { t: 'select', k: 'mass', label: t.lblMass, options: Object.keys(MASSES).map((k) => [k, t.masses[k]]) },
        { t: 'note', text: t.noteMass },
      ] },
      { id: 'telemetry', title: t.secTelemetry, open: true, items: [
        { t: 'telemetry' },
      ] },
      { id: 'cam', title: t.secCam, open: true, items: [
        { t: 'range', k: 'dist', label: t.lblDist, min: 3.5, max: 120, step: 0.1, log: true, f: (v) => fmt(v, 1) + ' M' },
        { t: 'range', k: 'incl', label: t.lblIncl, min: 1.5, max: 178.5, step: 0.1, f: (v) => fmt(v, 1) + '°' },
        { t: 'range', k: 'fov', label: t.lblFov, min: 15, max: 110, step: 0.5, f: (v) => fmt(v, 0) + '°' },
        { t: 'range', k: 'roll', label: t.lblRoll, min: -180, max: 180, step: 0.5, f: (v) => fmt(v, 0) + '°' },
        { t: 'range', k: 'plungeSpeed', label: t.lblPlungeSpeed, min: 0.25, max: 3, step: 0.05, f: (v) => fmt(v, 2) + '×' },
      ] },
      { id: 'disk', title: t.secDisk, open: true, items: [
        { t: 'toggle', k: 'disk', label: t.lblDiskOn },
        { t: 'range', k: 'temp', label: t.lblTemp, min: 2500, max: 30000, step: 50, log: true, f: (v) => Math.round(v).toLocaleString(localeNum) + ' K' },
        { t: 'range', k: 'rout', label: t.lblRout, min: 6, max: 60, step: 0.5, f: (v) => fmt(v, 1) + ' M' },
        { t: 'range', k: 'density', label: t.lblDensity, min: 0.1, max: 5, step: 0.01, log: true, f: (v) => fmt(v, 2) },
        { t: 'range', k: 'turb', label: t.lblTurb, min: 0, max: 1, step: 0.01, f: (v) => fmt(v * 100, 0) + '%' },
        { t: 'range', k: 'haze', label: t.lblHaze, min: 0, max: 2, step: 0.01, f: (v) => fmt(v, 2) },
        { t: 'range', k: 'bright', label: t.lblBright, min: 0.1, max: 6, step: 0.01, log: true, f: (v) => fmt(v, 2) + '×' },
        { t: 'range', k: 'timeScale', label: t.lblTimeScale, min: 0, max: 60, step: 0.1, f: (v) => fmt(v, 1) + (curLang === 'en' ? ' M/s' : ' M/sn') },
        { t: 'toggle', k: 'paused', label: t.lblPaused },
      ] },
      { id: 'rel', title: t.secRel, open: true, items: [
        { t: 'range', k: 'beaming', label: t.lblBeaming, min: 0, max: 1, step: 0.01, f: (v) => fmt(v * 100, 0) + '%' },
        { t: 'toggle', k: 'bolo', label: t.lblBolo },
        { t: 'toggle', k: 'interstellar', label: t.lblInterstellar },
        { t: 'note', text: t.noteRel },
      ] },
      { id: 'sky', title: t.secSky, open: false, items: [
        { t: 'toggle', k: 'stars', label: t.lblStars },
        { t: 'range', k: 'starBright', label: t.lblStarBright, min: 0, max: 4, step: 0.01, f: (v) => fmt(v, 2) + '×' },
        { t: 'range', k: 'skyBright', label: t.lblSkyBright, min: 0, max: 4, step: 0.01, f: (v) => fmt(v, 2) + '×' },
        { t: 'toggle', k: 'grid', label: t.lblGrid },
        { t: 'toggle', k: 'jet', label: t.lblJet },
      ] },
      { id: 'img', title: t.secImg, open: false, items: [
        { t: 'range', k: 'exposure', label: t.lblExposure, min: 0.1, max: 6, step: 0.01, log: true, f: (v) => fmt(v, 2) },
        { t: 'range', k: 'bloom', label: t.lblBloom, min: 0, max: 3, step: 0.01, f: (v) => fmt(v, 2) },
        { t: 'select', k: 'quality', label: t.lblQuality, options: Object.entries(QUALITY).map(([k, v]) => [k, t[v.labelKey] + ' · ' + v.maxSteps + ' ' + t.qSteps]) },
        { t: 'toggle', k: 'autoRes', label: t.lblAutoRes },
        { t: 'toggle', k: 'eht', label: t.lblEht },
      ] },
      { id: 'presets', title: t.secPresets, open: true, items: [{ t: 'presets' }] },
      { id: 'actions', title: t.secActions, open: true, items: [{ t: 'actions' }] },
      { id: 'eco', title: t.secEco, open: true, items: [{ t: 'eco' }] },
    ];
  }

  function toSlider(it, v) { return it.log ? Math.log(v / it.min) / Math.log(it.max / it.min) : (v - it.min) / (it.max - it.min); }
  function fromSlider(it, s) { return it.log ? it.min * Math.pow(it.max / it.min, s) : it.min + s * (it.max - it.min); }

  function buildPanel() {
    const panel = $('#panel');
    panel.querySelectorAll('details[data-sec]').forEach((el) => openState.set(el.dataset.sec, el.open));
    panel.innerHTML = '';
    for (const k of Object.keys(controls)) delete controls[k];
    const t = L();
    const spec = buildPanelSpec();
    for (const sec of spec) {
      const det = document.createElement('details');
      det.dataset.sec = sec.id;
      det.open = openState.has(sec.id) ? openState.get(sec.id) : sec.open;
      det.addEventListener('toggle', () => openState.set(sec.id, det.open));
      const sum = document.createElement('summary');
      sum.textContent = sec.title;
      det.appendChild(sum);
      for (const it of sec.items) {
        if (it.t === 'range') {
          const row = document.createElement('div');
          row.className = 'row';
          const lab = document.createElement('label'); lab.textContent = it.label;
          const val = document.createElement('span'); val.className = 'val';
          const inp = document.createElement('input');
          inp.type = 'range'; inp.min = 0; inp.max = 1000; inp.step = 1;
          row.append(lab, val, inp);
          det.appendChild(row);
          const sync = () => {
            const s = clamp(toSlider(it, params[it.k]), 0, 1);
            inp.value = Math.round(s * 1000);
            inp.style.setProperty('--p', (s * 100).toFixed(1) + '%');
            val.textContent = it.f(params[it.k]);
          };
          inp.addEventListener('input', () => {
            let v = fromSlider(it, inp.value / 1000);
            if (it.step) v = Math.round(v / it.step) * it.step;
            params[it.k] = v;
            inp.style.setProperty('--p', (inp.value / 10).toFixed(1) + '%');
            val.textContent = it.f(v);
            onParam(it.k);
          });
          controls[it.k] = sync;
          sync();
        } else if (it.t === 'toggle') {
          const lab = document.createElement('label');
          lab.className = 'toggle';
          const span = document.createElement('span'); span.textContent = it.label;
          const inp = document.createElement('input'); inp.type = 'checkbox';
          const sw = document.createElement('span'); sw.className = 'sw';
          lab.append(span, inp, sw);
          det.appendChild(lab);
          inp.addEventListener('change', () => { params[it.k] = inp.checked; onParam(it.k); });
          controls[it.k] = () => { inp.checked = !!params[it.k]; };
          controls[it.k]();
        } else if (it.t === 'select') {
          const row = document.createElement('div');
          row.style.margin = '8px 0';
          const lab = document.createElement('label'); lab.textContent = it.label; lab.style.color = 'rgba(233,236,243,.82)';
          const sel = document.createElement('select');
          for (const [v, l] of it.options) { const o = document.createElement('option'); o.value = v; o.textContent = l; sel.appendChild(o); }
          row.append(lab, sel);
          det.appendChild(row);
          sel.addEventListener('change', () => {
            params[it.k] = sel.value;
            if (it.k === 'mass') { params.massOverride = 0; params.massOverrideDistKpc = 0; }
            onParam(it.k);
          });
          controls[it.k] = () => { sel.value = params[it.k]; };
          controls[it.k]();
        } else if (it.t === 'note') {
          const n = document.createElement('div'); n.className = 'note'; n.textContent = it.text;
          det.appendChild(n);
        } else if (it.t === 'telemetry') {
          const dl = document.createElement('dl');
          dl.id = 'astroStats';
          dl.className = 'telemetry-grid';
          det.appendChild(dl);
        } else if (it.t === 'presets') {
          const g = document.createElement('div'); g.className = 'btns';
          Object.keys(PRESETS).forEach((k, i) => {
            const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = t.presets[k];
            b.title = t.shortcutTip + (i + 1);
            b.addEventListener('click', () => applyPreset(k));
            g.appendChild(b);
          });
          det.appendChild(g);
        } else if (it.t === 'actions') {
          const g = document.createElement('div'); g.className = 'btns';
          const mk = (label, fn, cls) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn ' + (cls || ''); b.textContent = label; b.addEventListener('click', fn); g.appendChild(b); };
          mk(t.actPlunge, () => setMode('plunge'), 'warm wide');
          mk(t.actTour, () => setMode('tour'), 'wide');
          mk(t.actGw, () => toggleGw(), 'wide');
          mk(t.actShot, () => { shotRequested = true; });
          mk(t.actFull, toggleFullscreen);
          mk(t.actShare, shareState);
          mk(t.actHideUi, () => document.body.classList.add('hide-ui'));
          mk(t.actClosePanel, () => document.body.classList.add('panel-closed'));
          mk(t.actDiagram, () => { document.body.classList.toggle('no-diagram'); diagDirty = true; }, 'wide');
          det.appendChild(g);
        } else if (it.t === 'eco') {
          const wrap = document.createElement('div');
          wrap.className = 'eco-links';
          for (const [href, label] of t.ecoLinks) {
            const a = document.createElement('a');
            a.className = 'btn';
            a.href = href;
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
            a.textContent = label;
            wrap.appendChild(a);
          }
          det.appendChild(wrap);
        }
      }
      panel.appendChild(det);
    }
    if (lastCamInfo) updateTelemetry(lastCamInfo);
  }
  function syncControl(k) { if (controls[k]) controls[k](); }

  function updateTelemetry(camInfo) {
    const dl = $('#astroStats');
    if (!dl || !camInfo) return;
    const t = L();
    const a = camInfo.a;
    const mi = activeMassInfo();
    const M = mi.m;
    const X = camInfo.X;
    const r = P.kerrR(X[0], X[1], X[2], a);
    const theta = Math.acos(clamp(X[2] / Math.max(r, 1e-6), -1, 1));
    const ergo = P.ergosphere(a, theta);
    const omegaHz = (P.horizonOmega(a) / (M * P.TG_SOLAR_S)) / (2 * Math.PI);
    const effPct = P.radiativeEfficiency(a) * 100;
    const sm = P.shadowMetrics(a, M, mi.distKpc);
    const th = P.hawkingTemp(M, a);
    const tidal = camInfo.inside ? t.tHorizon : fmtSci(P.tidalAccelG(r, M, 1.8), 'g');
    const shText = `${fmt(sm.widthM, 2)} M (${fmt(sm.asymmetry * 100, 1)}% D)` + (sm.angularUas > 0.05 ? ` · ${fmt(sm.angularUas, 1)} µas` : '');

    dl.innerHTML =
      `<dt>${t.tErgo}</dt><dd>${fmt(ergo, 3)} M</dd>` +
      `<dt>${t.tOmega}</dt><dd class="cool">${fmtFreqHz(omegaHz)}</dd>` +
      `<dt>${t.tEff}</dt><dd class="gold">%${fmt(effPct, 1)}</dd>` +
      `<dt>${t.tShadow}</dt><dd>${shText}</dd>` +
      `<dt>${t.tHawking}</dt><dd>${fmtSci(th, 'K')}</dd>` +
      `<dt>${t.tTidal}</dt><dd>${tidal}</dd>`;
  }

  function onParam(k) {
    stopTour();
    if (k === 'spin') { updateProfile(); diagDirty = true; if (plunge.active) endPlunge(true); }
    if (k === 'dist') { cam.tDist = clamp(params.dist, minDist(), 400); diagDirty = true; }
    if (k === 'incl') { cam.tIncl = params.incl * DEG; }
    if (k === 'quality') { if (!fixedScale) setScale(Math.min(scale, QUALITY[params.quality].maxScale)); }
    if (k === 'eht') document.body.classList.toggle('eht', params.eht);
    if (k === 'rout' && params.rout < 6) params.rout = 6;
    histValid = false;
  }

  function applyPreset(key, quiet) {
    const pr = PRESETS[key];
    if (!pr) return;
    if (!quiet) stopTour();
    if (plunge.active) endPlunge(true);
    const prevSpin = params.spin;
    Object.assign(params, pr.set);
    for (const k of Object.keys(controls)) syncControl(k);
    if (params.spin !== prevSpin) updateProfile();
    document.body.classList.toggle('eht', params.eht);
    cam.tDist = clamp(params.dist, minDist(), 400);
    cam.tIncl = params.incl * DEG;
    updateModeButtons();
    diagDirty = true;
    histValid = false;
    if (!quiet) toast(L().presets[key], '');
  }

  /* ------------------------------------------------------------------ */
  /* GW Chirp Lab (LIGO / Virgo / KAGRA)                                  */
  /* ------------------------------------------------------------------ */
  let selectedGwId = 'gw150914';
  let lastGwShift = 1;

  function drawGwWaveform(playU) {
    const c = $('#gwCanvas');
    if (!c || !GW) return;
    const ev = GW.EVENTS[selectedGwId];
    const wf = GW.synthesizeWaveform(ev, 460);
    const ctx = c.getContext('2d');
    const W = c.width, Hh = c.height;
    ctx.clearRect(0, 0, W, Hh);

    // Arka plan ızgara ve sıfır ekseni
    ctx.strokeStyle = 'rgba(240, 171, 197, 0.10)';
    ctx.lineWidth = 1;
    for (let x = 1; x < 6; x++) {
      const px = (x / 6) * W;
      ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, Hh); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(0, Hh / 2); ctx.lineTo(W, Hh / 2); ctx.stroke();

    // Birleşme (merger) dikey çizgisi
    const xm = wf.tMerger * (W - 20) + 10;
    ctx.save();
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = 'rgba(232, 184, 109, 0.45)';
    ctx.beginPath(); ctx.moveTo(xm, 8); ctx.lineTo(xm, Hh - 8); ctx.stroke();
    ctx.restore();

    // Dalga biçimi eğrisi
    const grad = ctx.createLinearGradient(0, 0, W, 0);
    grad.addColorStop(0, '#8fb7ff');
    grad.addColorStop(0.7, '#f0abc5');
    grad.addColorStop(0.78, '#ffe1ea');
    grad.addColorStop(1, '#e8b86d');
    ctx.beginPath();
    for (let i = 0; i < wf.samples.length; i++) {
      const px = 10 + (i / (wf.samples.length - 1)) * (W - 20);
      const py = Hh * 0.5 - wf.samples[i] * (Hh * 0.39);
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.strokeStyle = grad;
    ctx.lineWidth = 2;
    ctx.stroke();

    if (typeof playU === 'number') {
      const cx = 10 + clamp(playU, 0, 1) * (W - 20);
      ctx.strokeStyle = '#ffe1ea';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(cx, 4); ctx.lineTo(cx, Hh - 4); ctx.stroke();
    }
  }

  function syncGwUi() {
    if (!GW) return;
    const t = L();
    const ev = GW.EVENTS[selectedGwId];
    const wf = GW.synthesizeWaveform(ev, 120);
    const evBox = $('#gwEvents');
    if (evBox) {
      evBox.innerHTML = '';
      for (const id of Object.keys(GW.EVENTS)) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'btn' + (id === selectedGwId ? ' warm' : '');
        b.textContent = GW.EVENTS[id].name;
        b.dataset.gwId = id;
        b.addEventListener('click', () => {
          GW.stopAudio();
          lastGwShift = 1;
          selectedGwId = id;
          syncGwUi();
        });
        evBox.appendChild(b);
      }
    }
    const stats = $('#gwStats');
    if (stats) {
      const s = (k, v) => `<div class="gw-stat"><span>${k}</span><b>${v}</b></div>`;
      stats.innerHTML =
        s(t.gwMc, `${fmt(wf.mc, 2)} M☉`) +
        s(t.gwFisco, `${fmt(wf.fIsco, 1)} Hz`) +
        s(t.gwFrd, `${fmt(wf.qnm.fDetector, 1)} Hz`) +
        s(t.gwTau, `${fmt(wf.qnm.tauDetectorMs, 2)} ms`) +
        s(t.gwSpin, `${fmt(ev.af, 2)}`) +
        s(t.gwRad, `${fmt(ev.dE, 2)} M☉c²`);
    }
    const note = $('#gwShiftNote');
    if (note) note.textContent = lastGwShift > 1 ? t.gwShiftNote.replace('{s}', String(lastGwShift)) : `${ev.name} · ${curLang === 'en' ? ev.labelEn : ev.labelTr} (${fmt(ev.m1, 1)} + ${fmt(ev.m2, 1)} → ${fmt(ev.mf, 1)} M☉)`;
    const pb = $('#gwPlayBtn');
    if (pb) {
      const playing = GW.isPlaying();
      pb.innerHTML = playing
        ? `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="1.5"/></svg><span>${t.gwStop}</span>`
        : `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"/></svg><span>${t.gwPlay}</span>`;
    }
    const ab = $('#gwApplyBtn');
    if (ab) {
      const sp = ab.querySelector('span');
      if (sp) sp.textContent = t.gwApply;
    }
    drawGwWaveform(null);
  }

  function toggleGw(force) {
    const show = typeof force === 'boolean' ? force : !document.body.classList.contains('show-gw');
    document.body.classList.toggle('show-gw', show);
    const btn = $('#gwToggleBtn');
    if (btn) btn.classList.toggle('warm', show);
    if (!show && GW) GW.stopAudio();
    if (show) syncGwUi();
  }

  if (GW) {
    $('#gwToggleBtn')?.addEventListener('click', () => toggleGw());
    $('#gwClose')?.addEventListener('click', () => toggleGw(false));
    $('#gwPlayBtn')?.addEventListener('click', () => {
      if (GW.isPlaying()) {
        GW.stopAudio();
        lastGwShift = 1;
        syncGwUi();
        return;
      }
      const ev = GW.EVENTS[selectedGwId];
      const res = GW.playAudio(ev, (u) => drawGwWaveform(u), () => syncGwUi());
      lastGwShift = res.shifted || 1;
      syncGwUi();
    });
    $('#gwApplyBtn')?.addEventListener('click', () => {
      const ev = GW.EVENTS[selectedGwId];
      const t = L();
      stopTour();
      if (plunge.active) endPlunge(true);
      params.spin = clamp(ev.af, 0, 0.998);
      params.massOverride = ev.mf;
      params.massOverrideDistKpc = ev.dlMpc * 1000;
      if (selectedGwId === 'gw150914') { params.mass = 'gw150914'; params.massOverride = 0; }
      params.incl = 78;
      params.dist = 18;
      params.fov = 52;
      cam.tDist = params.dist;
      cam.tIncl = params.incl * DEG;
      for (const k of Object.keys(controls)) syncControl(k);
      updateProfile();
      diagDirty = true;
      histValid = false;
      toast(t.gwAppliedTitle, t.gwAppliedSub.replace('{name}', ev.name).replace('{mf}', fmt(ev.mf, 1)).replace('{af}', fmt(ev.af, 2)));
    });
  }

  /* ------------------------------------------------------------------ */
  /* Otomatik tur                                                         */
  /* ------------------------------------------------------------------ */
  const TOUR = [
    { p: ['fiziksel'], dur: 15 },
    { p: ['gargantua'], dur: 13 },
    { p: ['fiziksel', 'kutup'], dur: 11 },
    { p: ['fiziksel', 'yakin'], dur: 11 },
    { p: ['lens'], dur: 11 },
    { p: ['m87'], dur: 9 },
    { p: ['fiziksel', 'jet'], dur: 11 },
    { p: ['fiziksel'], plunge: true },
  ];
  const tour = { active: false, i: -1, t0: 0, fade: 1 };
  function startTour() { tour.active = true; tour.i = -1; nextScene(); }
  function stopTour() {
    if (!tour.active) return;
    tour.active = false;
    tour.fade = 1;
    updateModeButtons();
  }
  function nextScene() {
    tour.i = (tour.i + 1) % TOUR.length;
    const sc = TOUR[tour.i];
    if (plunge.active) endPlunge(true);
    sc.p.forEach((k) => applyPreset(k, true));
    cam.mode = 'cinematic';
    cam.cineFrom = null; cam.cineBlend = 1;
    cam.cBaseIncl = params.incl * DEG; cam.cBaseDist = params.dist;
    cam.yaw = cam.pitch = cam.tYaw = cam.tPitch = 0;
    if (sc.plunge) {
      cam.dist = params.dist; cam.incl = params.incl * DEG;
      startPlunge(true);
    }
    tour.t0 = performance.now();
    tour.fade = 0;
    const pair = L().tour[tour.i];
    toast(pair[0], pair[1], 4200);
    updateModeButtons();
    histValid = false;
  }
  function updateTour(now) {
    if (!tour.active) { tour.fade = 1; return; }
    const e = (now - tour.t0) / 1000;
    const sc = TOUR[tour.i];
    if (sc.plunge) {
      tour.fade = clamp(e / 0.9, 0, 1);
      if (!plunge.active && e > 1.5) nextScene();
    } else {
      tour.fade = Math.min(clamp(e / 0.9, 0, 1), clamp((sc.dur - e) / 0.7, 0, 1));
      if (e > sc.dur) nextScene();
    }
  }

  function updateModeButtons() {
    document.querySelectorAll('#modes button').forEach((b) => {
      b.classList.toggle('on', tour.active ? b.dataset.mode === 'tour' : b.dataset.mode === cam.mode);
    });
  }
  document.querySelectorAll('#modes button').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
  $('#panelToggle').addEventListener('click', () => document.body.classList.remove('panel-closed'));
  $('#diagramClose').addEventListener('click', () => document.body.classList.add('no-diagram'));
  $('#infoBtn').addEventListener('click', () => document.body.classList.add('show-info'));
  $('#infoClose').addEventListener('click', () => document.body.classList.remove('show-info'));
  $('#info').addEventListener('click', (e) => { if (e.target.id === 'info') document.body.classList.remove('show-info'); });
  $('#shareBtn')?.addEventListener('click', shareState);
  $('#langBtn')?.addEventListener('click', () => applyLanguage(curLang === 'tr' ? 'en' : 'tr'));

  let toastTimer = 0;
  function toast(big, small, ms) {
    const t = $('#toast');
    t.querySelector('.big').textContent = big;
    t.querySelector('.small').textContent = small;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), ms || 2600);
  }

  /* ------------------------------------------------------------------ */
  /* Çift Dil (TR / EN) Uygulayıcısı                                       */
  /* ------------------------------------------------------------------ */
  function applyLanguage(nextLang, skipPanel) {
    curLang = nextLang === 'en' ? 'en' : 'tr';
    const t = L();
    document.documentElement.lang = curLang;
    document.title = t.pageTitle;

    const lTitle = $('#loaderTitle');
    if (lTitle) {
      lTitle.textContent = '';
      for (const ch of t.loaderTitle) {
        if (ch === ' ') lTitle.appendChild(document.createTextNode(' '));
        else { const sp = document.createElement('span'); sp.textContent = ch; lTitle.appendChild(sp); }
      }
    }
    const lSub = $('#loaderSub'); if (lSub) lSub.textContent = t.loaderSub;
    const lMeta = $('#loaderMeta');
    if (lMeta) lMeta.innerHTML = t.loaderMeta.map((x) => `<span>${x}</span>`).join('<span class="dot">·</span>');

    $('#titleText').textContent = t.title;
    $('#subtitleText').textContent = t.subtitle;
    $('#infoBtn').textContent = t.btnInfo;
    const gwSpan = $('#gwToggleBtn span'); if (gwSpan) gwSpan.textContent = t.btnGw;
    $('#langBtn').textContent = t.btnLang;
    const shSpan = $('#shareBtn span'); if (shSpan) shSpan.textContent = t.btnShare;
    const ghSpan = $('#ghLink span'); if (ghSpan) ghSpan.textContent = t.btnGithub;

    const modeMap = { cinematic: t.modeCin, orbit: t.modeOrbit, plunge: t.modePlunge, tour: t.modeTour };
    document.querySelectorAll('#modes button').forEach((b) => { if (modeMap[b.dataset.mode]) b.textContent = modeMap[b.dataset.mode]; });

    $('#panelToggle').textContent = t.panelToggle;
    $('#diagTitle').textContent = t.diagTitle;
    $('#diagramClose').title = t.diagHide;
    $('#hint').textContent = t.hint;
    $('#ehtLabel').textContent = t.ehtLabel;

    $('#gwTitle').textContent = t.gwTitle;
    $('#gwSub').textContent = t.gwSub;
    $('#gwClose').setAttribute('aria-label', t.infoClose);

    $('#infoTitle').textContent = t.infoTitle;
    $('#infoSub').textContent = t.infoSub;
    $('#infoClose').textContent = t.infoClose;
    $('#infoBody').innerHTML = t.infoSections.map(([h, p]) => `<h4>${h}</h4><p>${p}</p>`).join('');
    $('#infoKeys').textContent = t.infoKeys;

    if (!skipPanel) buildPanel();
    syncGwUi();
    diagDirty = true;

    try {
      const sp = new URLSearchParams(location.search);
      if (curLang === 'en') sp.set('lang', 'en');
      else sp.delete('lang');
      const q = sp.toString();
      history.replaceState(null, '', location.pathname + (q ? '?' + q : ''));
    } catch (_) {}
  }

  /* ------------------------------------------------------------------ */
  /* Işık yolları diyagramı                                               */
  /* ------------------------------------------------------------------ */
  const dg = $('#diagram');
  const dctx = dg.getContext('2d');
  let diagDirty = true, diagPaths = [], diagKey = '', diagView = 20, diagCam = [0, 0], diagRot = 0;
  function computeDiagram() {
    const a = params.spin;
    const R = clamp(plunge.active ? plunge.startR : cam.dist, 6, 40);
    const ph = cam.az;
    const rr = Math.sqrt(R * R + a * a);
    const X = [rr * Math.cos(ph), rr * Math.sin(ph), 0];
    const u = P.staticObserver(X, a);
    if (!u) return;
    const T = P.cameraTetrad(X, u, [-Math.cos(ph), -Math.sin(ph), 0], [0, 0, 1], a);
    const shadow = Math.asin(Math.min(1, 5.4 / R));
    const amax = Math.min(1.35, shadow * 2.4);
    const N = 41;
    const rh = P.horizon(a);
    diagView = R * 1.08;
    diagCam = [X[0], X[1]];
    diagRot = -Math.PI / 2 - ph;
    diagPaths = [];
    const dv = new Float64Array(7);
    for (let i = 0; i < N; i++) {
      const al = -amax + 2 * amax * i / (N - 1);
      const q = [0, 1, 2, 3].map((k) => T.Q0[k] + Math.sin(al) * T.Q1[k] + Math.cos(al) * T.Q3[k]);
      const sc = 1 / q[0];
      const st = new Float64Array([X[0], X[1], X[2], q[1] * sc, q[2] * sc, q[3] * sc, 0]);
      const pts = [[X[0], X[1]]];
      let fate = 'escape';
      for (let k = 0; k < 4000; k++) {
        const r = P.kerrR(st[0], st[1], st[2], a);
        if (r < rh * 1.01 + 0.004 || Math.hypot(st[3], st[4], st[5]) > 60) { fate = 'capture'; break; }
        if (r > diagView * 1.5) break;
        P.deriv([st[0], st[1], st[2]], [st[3], st[4], st[5]], 1, a, dv);
        const v = Math.hypot(dv[0], dv[1], dv[2]);
        const qq = Math.hypot(st[3], st[4], st[5]), dqq = Math.hypot(dv[3], dv[4], dv[5]);
        P.rk4(st, 1, a, Math.min(0.025 * Math.max(r, 1) / v, 0.1 * qq / Math.max(dqq, 1e-9)));
        pts.push([st[0], st[1]]);
      }
      const len = [0];
      for (let k = 1; k < pts.length; k++) len.push(len[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
      diagPaths.push({ pts, len, fate, al });
    }
    const t = L();
    $('#diagramLegend').innerHTML =
      `<i style="background:#8fc3ff"></i>${t.diagEscape} &nbsp; <i style="background:#c0503a"></i>${t.diagCapture}<br>` +
      `<i style="background:#ffd28a;height:1px"></i>${t.diagPhoton} ${fmt(P.photonOrbit(a, true), 2)} / ${fmt(P.photonOrbit(a, false), 2)} M<br>` +
      `<i style="background:#f0abc5;height:1px"></i>${t.diagIsco} ${fmt(P.isco(a), 2)} M &nbsp; <i style="background:rgba(255,255,255,.4);height:1px"></i>${t.diagErgo}`;
  }
  function drawDiagram(time) {
    if (document.body.classList.contains('no-diagram') || document.body.classList.contains('hide-ui')) return;
    const key = [params.spin.toFixed(3), Math.round(cam.dist * 4), Math.round(cam.az * 40), curLang].join('|');
    if (diagDirty || key !== diagKey) { computeDiagram(); diagKey = key; diagDirty = false; }
    const W = dg.width, Hh = dg.height;
    const c = dctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, W, Hh);
    const s = (W * 0.5) / diagView;
    const cr = Math.cos(diagRot), sr = Math.sin(diagRot);
    const map = (x, y) => [W / 2 + s * (x * cr - y * sr), Hh / 2 - s * (x * sr + y * cr)];
    const a = params.spin;
    const circ = (r, style, dash, lw, fill) => {
      c.beginPath();
      c.arc(W / 2, Hh / 2, s * Math.sqrt(r * r + a * a), 0, Math.PI * 2);
      c.setLineDash(dash || []);
      if (fill) { c.fillStyle = fill; c.fill(); }
      if (style) { c.strokeStyle = style; c.lineWidth = lw || 1; c.stroke(); }
    };
    if (params.disk) {
      const rin = P.isco(a), rout = Math.min(params.rout, diagView * 1.4);
      const g = c.createRadialGradient(W / 2, Hh / 2, s * rin, W / 2, Hh / 2, s * rout);
      g.addColorStop(0, 'rgba(255,190,120,0.30)');
      g.addColorStop(0.35, 'rgba(255,140,60,0.16)');
      g.addColorStop(1, 'rgba(255,120,40,0.0)');
      c.beginPath();
      c.arc(W / 2, Hh / 2, s * Math.sqrt(rout * rout + a * a), 0, Math.PI * 2);
      c.arc(W / 2, Hh / 2, s * Math.sqrt(rin * rin + a * a), 0, Math.PI * 2, true);
      c.fillStyle = g; c.fill();
    }
    for (const p of diagPaths) {
      c.beginPath();
      for (let k = 0; k < p.pts.length; k++) {
        const [x, y] = map(p.pts[k][0], p.pts[k][1]);
        if (k === 0) c.moveTo(x, y); else c.lineTo(x, y);
      }
      c.setLineDash([]);
      c.strokeStyle = p.fate === 'capture' ? 'rgba(192,80,58,0.55)' : 'rgba(143,195,255,0.32)';
      c.lineWidth = 1.2;
      c.stroke();
    }
    for (let i = 0; i < diagPaths.length; i++) {
      const p = diagPaths[i];
      if (p.fate === 'capture') continue;
      const Llen = p.len[p.len.length - 1];
      const ph = (time * 0.00045 * 60 / Math.max(Llen, 1) + i * 0.137) % 1;
      const target = Llen * (1 - ph);
      let k = 1;
      while (k < p.len.length - 1 && p.len[k] < target) k++;
      const f = (target - p.len[k - 1]) / Math.max(p.len[k] - p.len[k - 1], 1e-6);
      const x = lerp(p.pts[k - 1][0], p.pts[k][0], f), y = lerp(p.pts[k - 1][1], p.pts[k][1], f);
      const [sx, sy] = map(x, y);
      c.beginPath(); c.arc(sx, sy, 2.2, 0, Math.PI * 2);
      c.fillStyle = 'rgba(210,235,255,0.95)'; c.fill();
    }
    circ(2, 'rgba(255,255,255,0.25)', [3, 4], 1);
    circ(P.photonOrbit(a, true), 'rgba(255,210,138,0.6)', [2, 3], 1);
    circ(P.photonOrbit(a, false), 'rgba(255,210,138,0.6)', [2, 3], 1);
    circ(P.isco(a), 'rgba(240,171,197,0.85)', [1, 3], 1);
    circ(P.horizon(a), 'rgba(255,255,255,0.4)', [], 1, '#000');
    c.setLineDash([]);
    if (a > 0.01) {
      const rA = s * Math.sqrt(P.horizon(a) ** 2 + a * a) * 0.62;
      c.beginPath();
      c.arc(W / 2, Hh / 2, rA, -2.3, 0.6, false);
      c.strokeStyle = 'rgba(240,171,197,0.85)'; c.lineWidth = 1.4; c.stroke();
      const ex = W / 2 + rA * Math.cos(0.6), ey = Hh / 2 + rA * Math.sin(0.6);
      c.beginPath(); c.moveTo(ex, ey); c.lineTo(ex + 5, ey - 5); c.lineTo(ex - 5, ey - 2); c.closePath();
      c.fillStyle = 'rgba(240,171,197,0.85)'; c.fill();
    }
    const [cx, cy] = map(diagCam[0], diagCam[1]);
    c.beginPath(); c.arc(cx, cy, 4, 0, Math.PI * 2); c.fillStyle = '#f0abc5'; c.fill();
    c.font = '18px -apple-system, system-ui, sans-serif';
    c.fillStyle = 'rgba(255,255,255,0.5)';
    c.fillText(L().diagCam, cx + 8, cy - 6);
  }

  /* ------------------------------------------------------------------ */
  /* HUD                                                                  */
  /* ------------------------------------------------------------------ */
  function fmtTime(sec) {
    const a = Math.abs(sec);
    const en = curLang === 'en';
    if (a < 1e-3) return fmt(sec * 1e6, 1) + ' µs';
    if (a < 1) return fmt(sec * 1e3, 1) + ' ms';
    if (a < 60) return fmt(sec, 1) + (en ? ' s' : ' sn');
    if (a < 3600) return Math.floor(a / 60) + (en ? ' min ' : ' dk ') + Math.round(a % 60) + (en ? ' s' : ' sn');
    if (a < 86400 * 2) return Math.floor(a / 3600) + (en ? ' h ' : ' sa ') + Math.round((a % 3600) / 60) + (en ? ' m' : ' dk');
    if (a < 86400 * 365 * 2) return fmt(a / 86400, 1) + (en ? ' d' : ' gün');
    return fmt(a / (86400 * 365.25), 1) + (en ? ' yr' : ' yıl');
  }
  function fmtLen(km) {
    const en = curLang === 'en';
    if (km < 1000) return fmt(km, 1) + ' km';
    if (km < 1e6) return fmt(km / 1000, 1) + (en ? 'k km' : ' bin km');
    if (km < 1.5e8) return fmt(km / 1e6, 1) + (en ? 'M km' : ' milyon km');
    return fmt(km / 1.495978707e8, 2) + ' AU';
  }
  let fpsAvg = 60, frameMsAvg = 16.7;
  function updateHud(camInfo) {
    const t = L();
    const en = curLang === 'en';
    const a = camInfo.a;
    const M = activeMassInfo().m;
    const tg = M * P.TG_SOLAR_S;
    const rg = M * P.RG_SOLAR_KM;
    const rh = P.horizon(a), rin = P.isco(a);
    const X = camInfo.X;
    const r = P.kerrR(X[0], X[1], X[2], a);
    const dtau = 1 / camInfo.u[0];
    const Tisco = 2 * Math.PI * (Math.pow(rin, 1.5) + a);
    const q = QUALITY[params.quality];
    const lines = [];
    lines.push(`<b>a/M</b> ${fmt(a, 3)}   <b>r<sub>+</sub></b> ${fmt(rh, 3)} M   <b>r<sub>−</sub></b> ${fmt(P.innerHorizon(a), 3)} M`);
    lines.push(`<b>ISCO</b> ${fmt(rin, 3)} M   <b>${en ? 'photon orbit' : 'foton küresi'}</b> ${fmt(P.photonOrbit(a, true), 2)} / ${fmt(P.photonOrbit(a, false), 2)} M`);
    lines.push(`<b>${en ? 'horizon radius' : 'ufuk yarıçapı'}</b> <span class="hot">${fmtLen(Math.sqrt(rh * rh + a * a) * rg)}</span>   <b>${en ? 'ISCO orbit' : 'ISCO turu'}</b> <span class="hot">${fmtTime(Tisco * tg)}</span>`);
    lines.push(`<b>${en ? 'camera' : 'kamera'}</b> r = ${fmt(r, 2)} M · θ = ${fmt(Math.acos(clamp(X[2] / Math.max(r, 1e-6), -1, 1)) / DEG, 1)}°   <b>${en ? 'clock rate' : 'saat hızı'}</b> <span class="cool">dτ/dt = ${camInfo.inside ? t.hudClockIn : fmt(dtau, 4)}</span>`);
    lines.push(`<b>${en ? 'simulation' : 'simülasyon'}</b> ${params.paused ? t.hudStopped : fmt(params.timeScale, 1) + (en ? ' M/s = ' : ' M/sn = ') + fmtTime(params.timeScale * tg) + (en ? '/s' : '/sn')}`);
    lines.push(`<b>${en ? 'ray trace' : 'ışın izleme'}</b> ${rw}×${rhgt} → ${ow}×${oh} TAAU · max ${q.maxSteps} · RK4 · ${Math.round(fpsAvg)} fps`);
    $('#hud').innerHTML = lines.join('\n');

    updateTelemetry(camInfo);

    if (plunge.active) {
      const u = camInfo.u;
      let speed = '';
      if (!camInfo.inside) {
        const us = P.staticObserver(X, a);
        if (us) {
          const g = P.metric(X, a).g;
          const gamma = -P.dot4(g, u, us);
          speed = `${t.hudSpeed} ${fmt(Math.sqrt(Math.max(0, 1 - 1 / (gamma * gamma))), 3)} c`;
        }
      }
      const inside = camInfo.inside ? `<div class="inside">${t.hudInside}</div>` : '';
      $('#plungeHud').innerHTML = `<div class="r">r = ${fmt(r, 3)} M</div>` +
        `${en ? 'proper time' : 'özzaman'} τ = ${fmt(plunge.tau, 2)} M (${fmtTime(plunge.tau * tg)}) ${speed ? '· ' + speed : ''}` + inside +
        `<div style="opacity:.55;margin-top:4px">${t.hudEscExit}</div>`;
    }
  }

  /* ------------------------------------------------------------------ */
  /* Render                                                               */
  /* ------------------------------------------------------------------ */
  const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
  let frameIdx = 0;
  let simTime = qs.has('t') ? parseFloat(qs.get('t')) : 0;
  let shotRequested = false;
  let fade = 0;
  let lastCamSig = null;
  let centerShift = 0;
  function targetCenterShift() {
    const dpr = cw / Math.max(1, window.innerWidth);
    const open = !document.body.classList.contains('panel-closed') && !document.body.classList.contains('hide-ui') && window.innerWidth > 900;
    return open ? 170 * dpr : 0;
  }

  function render(camInfo, dt) {
    const q = QUALITY[params.quality];
    const T = camInfo.T;
    const a = camInfo.a;
    const X = camInfo.X;
    const rCam = P.kerrR(X[0], X[1], X[2], a);
    const rh = P.horizon(a);
    const rin = P.isco(a);
    const aspect = cw / ch;
    const tanHalf = Math.tan(cam.fov * DEG / 2) * Math.max(1, Math.min(1 / aspect, 2) * 0.8);

    const sig = [X[0], X[1], X[2], T.eF[1], T.eF[2], T.eF[3], cam.fov];
    let moving = 0;
    if (lastCamSig) {
      let d = 0;
      for (let i = 0; i < 3; i++) d += Math.abs(sig[i] - lastCamSig[i]) / Math.max(rCam, 1);
      for (let i = 3; i < 6; i++) d += Math.abs(sig[i] - lastCamSig[i]);
      d += Math.abs(sig[6] - lastCamSig[6]) * 0.01;
      moving = d;
    }
    lastCamSig = sig;
    const animating = !params.paused && params.timeScale > 0;
    let alpha, clampOn = 1, gamma = 1.25;
    if (!histValid) { alpha = 1; histFrames = 0; }
    else if (moving > 0.003) { alpha = 0.55; gamma = 0.9; histFrames = 0; }
    else if (moving > 2e-5 || plunge.active) { alpha = 0.3; gamma = 1.0; histFrames = 0; }
    else if (animating) { alpha = 0.2; histFrames = 0; }
    else { histFrames++; alpha = Math.max(1 / (histFrames + 1), 1 / 64); clampOn = histFrames < 3 ? 1 : 0; }

    const jit = [halton((frameIdx % 16) + 1, 2) - 0.5, halton((frameIdx % 16) + 1, 3) - 0.5];

    gl.bindFramebuffer(gl.FRAMEBUFFER, traceRT.fb);
    gl.viewport(0, 0, rw, rhgt);
    const tr = progs.trace.use();
    tr.set('uRes', [rw, rhgt]).set('uCenter', [rw * 0.5 - centerShift * scale, rhgt * 0.5]).set('uJitter', jit).set('uTanHalfFov', tanHalf)
      .set('uQ0', T.Q0).set('uQ1', T.Q1).set('uQ2', T.Q2).set('uQ3', T.Q3)
      .set('uCamPos', X).set('uA', a).set('uRh', rh).set('uInside', camInfo.inside ? 1 : 0)
      .set('uMaxSteps', q.maxSteps).set('uStepK', q.stepK).set('uResc', Math.max(2.2 * rCam, 90))
      .set('uTime', simTime)
      .set('uDiskOn', params.disk ? 1 : 0).set('uRin', rin).set('uRout', Math.max(params.rout, rin + 1)).set('uRprofMax', PROF_RMAX)
      .set('uTmax', params.temp).set('uBeaming', params.beaming).set('uDiskDensity', params.density)
      .set('uDiskBright', params.bright).set('uTurb', params.turb).set('uFlowT', 70.0)
      .set('uHaze', params.haze * (params.interstellar ? 1.6 : 1.0)).set('uHazeH', params.interstellar ? 0.07 : 0.045)
      .set('uLumNorm', 1 / bbLum(params.temp)).set('uInterstellar', params.interstellar ? 1 : 0).set('uBolo', params.bolo ? 1 : 0)
      .set('uBBN', BB_N).set('uBBlogMin', Math.log(BB_TMIN)).set('uBBlogRange', Math.log(BB_TMAX / BB_TMIN))
      .set('uProfN', PROF_N)
      .set('uSkyBright', params.skyBright).set('uStarBright', params.starBright).set('uStarsOn', params.stars ? 1 : 0)
      .set('uGrid', params.grid ? 1 : 0).set('uPixAng', 2 * tanHalf / rhgt)
      .set('uJetOn', params.jet ? 1 : 0).set('uJetBright', 1.0);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, bbTex); tr.set('uBB', 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, profTex); tr.set('uProf', 1);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_CUBE_MAP, skyTex); tr.set('uSky', 2);
    const gq = gpuBegin();
    draw();
    gpuEnd(gq);

    const gpq = gpuBegin();
    if (alpha < 0.999) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, neighRT.fb);
      gl.viewport(0, 0, rw, rhgt);
      progs.neigh.use();
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, traceRT.tex); progs.neigh.set('uCur', 0);
      draw();
    }
    const src = histRT[histIdx], dst = histRT[histIdx ^ 1];
    gl.bindFramebuffer(gl.FRAMEBUFFER, dst.fb);
    gl.viewport(0, 0, ow, oh);
    progs.taa.use().set('uAlpha', alpha).set('uClampOn', clampOn).set('uGamma', gamma)
      .set('uCurSize', [rw, rhgt]).set('uOutSize', [ow, oh]).set('uJitter', jit);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, traceRT.tex); progs.taa.set('uCur', 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, src.tex); progs.taa.set('uHist', 1);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, neighRT.mu); progs.taa.set('uMu', 2);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, neighRT.sig); progs.taa.set('uSig', 3);
    draw();
    histIdx ^= 1;
    histValid = true;
    const hdr = histRT[histIdx];

    let prev = hdr;
    const dn = progs.down.use();
    for (let i = 0; i < bloomRT.length; i++) {
      const t = bloomRT[i];
      gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
      gl.viewport(0, 0, t.w, t.h);
      dn.set('uTexel', [1 / prev.w, 1 / prev.h]).set('uFirst', i === 0 ? 1 : 0);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, prev.tex); dn.set('uSrc', 0);
      draw();
      prev = t;
    }
    let ehtLevel = 0;
    if (params.eht) {
      const shadowPx = Math.asin(Math.min(1, 5.2 / Math.max(rCam, 5.3))) / (2 * tanHalf / rhgt);
      const sigmaPx = shadowPx * 0.55 / 2.355;
      ehtLevel = clamp(Math.floor(Math.log2(Math.max(sigmaPx, 1) / 0.9)), 0, bloomRT.length - 1);
    } else {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE);
      const up = progs.up.use();
      for (let i = bloomRT.length - 1; i > 0; i--) {
        const s = bloomRT[i], d = bloomRT[i - 1];
        gl.bindFramebuffer(gl.FRAMEBUFFER, d.fb);
        gl.viewport(0, 0, d.w, d.h);
        up.set('uTexel', [1 / s.w, 1 / s.h]).set('uWeight', 1.0);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, s.tex); up.set('uSrc', 0);
        draw();
      }
      gl.disable(gl.BLEND);
    }

    if (params.eht) {
      if (!maxRT) maxRT = createTarget(1, 1);
      gl.bindFramebuffer(gl.FRAMEBUFFER, maxRT.fb);
      gl.viewport(0, 0, 1, 1);
      progs.maxlum.use();
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, bloomRT[ehtLevel].tex); progs.maxlum.set('uSrc', 0);
      draw();
    }

    const aeOn = plunge.active && !params.eht;
    if (aeOn) {
      if (!aeRT) aeRT = [createTarget(1, 1), createTarget(1, 1)];
      const lvl = bloomRT[Math.min(4, bloomRT.length - 1)];
      gl.bindFramebuffer(gl.FRAMEBUFFER, aeRT[aeIdx ^ 1].fb);
      gl.viewport(0, 0, 1, 1);
      const ae = progs.autoexp.use();
      ae.set('uBlend', 1 - Math.exp(-dt * 3.0)).set('uReset', aeReset ? 1 : 0);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, lvl.tex); ae.set('uSrc', 0);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, aeRT[aeIdx].tex); ae.set('uPrev', 1);
      draw();
      aeIdx ^= 1;
      aeReset = false;
    } else {
      aeReset = true;
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, cw, ch);
    const cp = progs.comp.use();
    const et = bloomRT[ehtLevel];
    cp.set('uHDRSize', [ow, oh]).set('uEHTSize', [et.w, et.h])
      .set('uExposure', params.exposure * (params.eht ? 0.9 : 1)).set('uBloomStr', params.bloom * 0.05 / Math.max(1, bloomRT.length / 6))
      .set('uVignette', 0.32).set('uGrain', 0.006).set('uTime', performance.now() * 0.001).set('uEHT', params.eht ? 1 : 0)
      .set('uFade', fade * tour.fade).set('uSharpen', clamp(0.12 + (1 - scale) * 0.25, 0, 0.3));
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, hdr.tex); cp.set('uHDR', 0);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, bloomRT[0].tex); cp.set('uBloom', 1);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, et.tex); cp.set('uEHTSrc', 2);
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, maxRT ? maxRT.tex : et.tex); cp.set('uEHTMax', 3);
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, aeRT ? aeRT[aeIdx].tex : et.tex); cp.set('uAE', 4);
    cp.set('uAEOn', aeOn ? 1 : 0);
    draw();
    gpuEnd(gpq, gpuPost);

    if (shotRequested) {
      shotRequested = false;
      canvas.toBlob((b) => {
        if (!b) return;
        const aEl = document.createElement('a');
        aEl.href = URL.createObjectURL(b);
        const d = new Date();
        aEl.download = `kara-delik-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}${String(d.getSeconds()).padStart(2, '0')}.png`;
        aEl.click();
        setTimeout(() => URL.revokeObjectURL(aEl.href), 4000);
      }, 'image/png');
      const t = L();
      toast(t.toastShotTitle, t.toastShotSub);
    }
    frameIdx++;
  }

  function renderSkyView() {
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, cw, ch);
    progs.skyview.use();
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_CUBE_MAP, skyTex); progs.skyview.set('uSky', 0);
    draw();
  }

  /* ------------------------------------------------------------------ */
  /* Ana döngü                                                            */
  /* ------------------------------------------------------------------ */
  let lastT = 0, lastResChange = 0, hudT = 0, started = false, startT = 0;
  const debugSky = qs.get('debug') === 'sky';
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden) { lastT = now; return; }
    const dt = lastT ? Math.min((now - lastT) / 1000, 0.1) : 1 / 60;
    const frameMs = lastT ? now - lastT : 16.7;
    lastT = now;
    checkSize();
    if (debugSky) { renderSkyView(); Loader.done(); document.body.classList.add('hide-ui'); return; }

    if (!params.paused) simTime += dt * params.timeScale;
    if (plunge.active) {
      stepPlunge(dt);
      if (plunge.ending) {
        const e = (now - plunge.ending) / 1000;
        fade = clamp(1 - (e - 0.8) / 1.2, 0, 1);
        if (e > 2.4) { endPlunge(false); toast(L().toastOrbitReturn, ''); }
      }
    } else {
      fade = Math.min(1, fade + dt / 1.6);
    }
    updateTour(now);
    const camInfo = updateCamera(dt);
    lastCamInfo = camInfo;
    const cs = targetCenterShift();
    if (Math.abs(cs - centerShift) > 0.5) { centerShift += (cs - centerShift) * (1 - Math.exp(-dt * 5)); histValid = histValid && Math.abs(cs - centerShift) < 2; }
    else centerShift = cs;
    render(camInfo, dt);

    if (started) {
      frameMsAvg = frameMsAvg * 0.92 + frameMs * 0.08;
      fpsAvg = 1000 / frameMsAvg;
      if (params.autoRes && !fixedScale && now - lastResChange > 600 && now - startT > 1500) {
        const maxS = QUALITY[params.quality].maxScale;
        const g = gpuQ.avg;
        const slow = frameMsAvg > 21 || (g > 0 && g > 12);
        const fast = frameMsAvg < 14.5 && (g === 0 || g < 6.5);
        if (slow && scale > 0.34) { setScale(scale * 0.87); lastResChange = now; }
        else if (fast && scale < maxS - 0.01) { setScale(Math.min(maxS, scale * 1.07)); lastResChange = now; }
      }
    }
    if (now - hudT > 250) { hudT = now; updateHud(camInfo); }
    drawDiagram(now);
    if (!started) {
      started = true;
      startT = now;
      Loader.done();
      setTimeout(() => { const h = $('#hint'); if (h) h.style.opacity = 0; }, 9000);
    }
  }

  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); fail(L().errLost); });

  async function init() {
    const t = L();
    try {
      applyLanguage(curLang, true);
      Loader.set(6, t.loaderStageGpu);
      await yieldFrame();

      Loader.set(12, t.loaderStageSky);
      await yieldFrame();
      progs.skygen = makeProg(SH.SKYGEN, 'skygen');

      Loader.set(22, t.loaderStageTrace);
      await yieldFrame();
      progs.trace = makeProg(SH.TRACE, 'trace');

      Loader.set(30, t.loaderStageTaa);
      await yieldFrame();
      progs.taa = makeProg(SH.TAA, 'taa');
      progs.neigh = makeProg(SH.NEIGH, 'neigh');

      Loader.set(38, t.loaderStageBloom);
      await yieldFrame();
      progs.down = makeProg(SH.DOWN, 'down');
      progs.up = makeProg(SH.UP, 'up');

      Loader.set(44, t.loaderStageComp);
      await yieldFrame();
      progs.comp = makeProg(SH.COMPOSITE, 'composite');
      progs.skyview = makeProg(SH.SKYVIEW, 'skyview');
      progs.maxlum = makeProg(SH.MAXLUM, 'maxlum');
      progs.autoexp = makeProg(SH.AUTOEXP, 'autoexp');

      Loader.set(50, t.loaderStagePanel);
      updateProfile();
      buildPanel();
      if (qs.get('ui') === '0') document.body.classList.add('hide-ui');
      if (qs.get('panel') === '0' || window.innerWidth < 1280) document.body.classList.add('panel-closed');
      if (qs.get('diagram') === '0' || window.innerWidth < 1400) document.body.classList.add('no-diagram');
      if (params.eht) document.body.classList.add('eht');
      if (qs.get('gw') === '1') toggleGw(true);
      updateModeButtons();
      checkSize();
      await yieldFrame();

      Loader.set(55, t.loaderSkyProg.replace('{pct}', '0'));
      await buildSkyProgressive((ratio) => {
        const p = Math.round(55 + ratio * 32);
        const pct = Math.round(ratio * 100);
        Loader.set(p, t.loaderSkyProg.replace('{pct}', String(pct)));
      });
      await yieldFrame();

      Loader.set(90, t.loaderStageWarmup);
      await yieldFrame();
      checkSize();
      const camInfo = updateCamera(1 / 60);
      lastCamInfo = camInfo;
      render(camInfo, 1 / 60);
      gl.flush();
      await yieldFrame();
      render(camInfo, 1 / 60);
      gl.flush();
      await yieldFrame();

      Loader.set(100, t.loaderReadyBang);
      fade = 1.0;
      started = true;
      startT = performance.now();
      lastT = performance.now();

      await new Promise((r) => setTimeout(r, 220));
      Loader.done();
      setTimeout(() => { const h = $('#hint'); if (h) h.style.opacity = 0; }, 9000);

      if (qs.get('tour') === '1') startTour();
      requestAnimationFrame(frame);
    } catch (e) {
      console.error(e);
      fail(L().errInit + e.message);
    }
  }

  init();
  async function bench(scales, ms) {
    const out = [];
    const wait = (t) => new Promise((r) => setTimeout(r, t));
    for (const sc of scales) {
      setScale(sc);
      await wait(800);
      gpuQ.avg = 0;
      let n = 0; const t0 = performance.now();
      await new Promise((res) => { const f = () => { n++; if (performance.now() - t0 < (ms || 2000)) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); });
      out.push({ scale: sc, px: rw + 'x' + rhgt, fps: +(n / ((performance.now() - t0) / 1000)).toFixed(1), traceGpuMs: +gpuQ.avg.toFixed(2) });
    }
    return out;
  }
  window.__bh = {
    params, cam, plunge, tour, startTour, stopTour, startPlunge, applyPreset, setMode, P, GW,
    setScale, onParam, bench, setLang: (l) => applyLanguage(l), toggleGw, buildShareUrl,
    hasTimer: !!tq, gpuQ, gpuPost, get scale() { return scale; }, get fps() { return fpsAvg; }
  };
})();
