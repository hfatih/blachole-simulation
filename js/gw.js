/*
 * LIGO / Virgo / KAGRA (GWOSC) kütleçekim dalgası chirp & Kerr QNM ringdown laboratuvarı.
 * Formüller:
 *   - Chirp kütlesi: M_c = (m1 m2)^{3/5} / (m1 + m2)^{1/5}
 *   - ISCO GW frekansı: f_ISCO = c³ / (6^{3/2} π G M_tot)
 *   - Kerr (l=m=2, n=0) sönümlü salınım: Berti, Cardoso & Will (2006, Phys. Rev. D 73, 064030)
 */
(function (root) {
  'use strict';

  const TG_SOLAR_S = 4.925490947e-6;

  const EVENTS = {
    gw150914: {
      id: 'gw150914',
      name: 'GW150914',
      dateTr: '14 Eyl 2015',
      dateEn: '14 Sep 2015',
      kind: 'BBH',
      labelTr: 'İkili Kara Delik · İlk Doğrudan Tespit',
      labelEn: 'Binary Black Hole · First Direct Detection',
      m1: 35.6, m2: 30.6, mf: 63.1, af: 0.69, dlMpc: 440, dE: 3.1, z: 0.09,
    },
    gw170817: {
      id: 'gw170817',
      name: 'GW170817',
      dateTr: '17 Ağu 2017',
      dateEn: '17 Aug 2017',
      kind: 'BNS',
      labelTr: 'İkili Nötron Yıldızı + Kilonova',
      labelEn: 'Binary Neutron Star + Kilonova',
      m1: 1.46, m2: 1.27, mf: 2.7, af: 0.80, dlMpc: 40, dE: 0.04, z: 0.0099,
    },
    gw190521: {
      id: 'gw190521',
      name: 'GW190521',
      dateTr: '21 May 2019',
      dateEn: '21 May 2019',
      kind: 'IMBH',
      labelTr: 'Orta Kütleli Kara Delik Doğumu',
      labelEn: 'Intermediate-Mass BH Birth',
      m1: 85.0, m2: 66.0, mf: 142.0, af: 0.72, dlMpc: 5300, dE: 7.6, z: 0.82,
    },
    gw190814: {
      id: 'gw190814',
      name: 'GW190814',
      dateTr: '14 Ağu 2019',
      dateEn: '14 Aug 2019',
      kind: 'BH-MG',
      labelTr: 'Kütle Boşluğu Asimetrik Çift',
      labelEn: 'Mass-Gap Asymmetric Binary',
      m1: 23.2, m2: 2.59, mf: 25.6, af: 0.28, dlMpc: 241, dE: 0.2, z: 0.053,
    },
    gw230529: {
      id: 'gw230529',
      name: 'GW230529',
      dateTr: '29 May 2023',
      dateEn: '29 May 2023',
      kind: 'NSBH',
      labelTr: 'O4a Nötron Yıldızı–Kara Delik',
      labelEn: 'O4a Neutron Star–Black Hole',
      m1: 3.6, m2: 1.4, mf: 4.9, af: 0.64, dlMpc: 201, dE: 0.1, z: 0.045,
    },
  };

  function chirpMass(m1, m2) {
    return Math.pow(m1 * m2, 0.6) / Math.pow(m1 + m2, 0.2);
  }

  function iscoGwFreq(mTot) {
    return 1 / (Math.pow(6, 1.5) * Math.PI * mTot * TG_SOLAR_S);
  }

  function qnmRingdown(mf, af, z = 0) {
    const spinDiff = Math.max(1e-6, 1 - af);
    const w220 = 1.5251 - 1.1568 * Math.pow(spinDiff, 0.1292);
    const Q220 = 0.7000 + 1.4187 * Math.pow(spinDiff, -0.4990);
    const fSource = w220 / (2 * Math.PI * mf * TG_SOLAR_S);
    const fDetector = fSource / (1 + z);
    const tauSourceMs = 1000 * Q220 / (Math.PI * fSource);
    const tauDetectorMs = tauSourceMs * (1 + z);
    return { w220, Q220, fSource, fDetector, tauSourceMs, tauDetectorMs };
  }

  /*
   * Analitik 0PN inspiral -> birleşme -> QNM ringdown dalga biçimi.
   * Çizim tuvali net kalsın diye görsel zaman penceresinde ~12 salınım üretilir;
   * gerçek fiziksel f_ISCO, f_RD ve tau_RD değerleri metadata'da taşınır.
   */
  function synthesizeWaveform(ev, n = 480) {
    const qnm = qnmRingdown(ev.mf, ev.af, ev.z);
    const mc = chirpMass(ev.m1, ev.m2);
    const fIsco = iscoGwFreq(ev.m1 + ev.m2) / (1 + ev.z);
    const samples = new Float32Array(n);
    const tMerger = 0.76;
    const fLow = 3.2;
    const fPeak = Math.max(18, Math.min(28, 12 + qnm.Q220 * 2.4));
    const tauVis = 0.055 * (1 + 0.35 * Math.min(qnm.Q220, 6));

    let phase = 0;
    let maxAbs = 0;
    let mergerPhase = 0;
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1);
      const du = 1 / (n - 1);
      let h = 0;
      if (u <= tMerger) {
        const s = u / tMerger;
        const remain = Math.max(0.018, 1 - s);
        const fInst = fLow + (fPeak - fLow) * Math.pow(1 - remain, 1.85);
        phase += 2 * Math.PI * fInst * du;
        mergerPhase = phase;
        const amp = Math.pow(fInst / fPeak, 0.66) * (0.25 + 0.75 * Math.pow(s, 0.55));
        h = amp * Math.cos(phase);
      } else {
        const dt = u - tMerger;
        const ringPhase = mergerPhase + 2 * Math.PI * fPeak * dt;
        h = Math.exp(-dt / tauVis) * Math.cos(ringPhase);
      }
      samples[i] = Number.isFinite(h) ? h : 0;
      const absH = Math.abs(samples[i]);
      if (absH > maxAbs) maxAbs = absH;
    }
    if (maxAbs > 1e-9) {
      for (let i = 0; i < n; i++) samples[i] /= maxAbs;
    }
    return { samples, tMerger, qnm, mc, fIsco };
  }

  let audioCtx = null;
  let activeSource = null;
  let rafId = 0;

  function stopAudio() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    if (activeSource) {
      try { activeSource.onended = null; activeSource.stop(); } catch (_) {}
      activeSource = null;
    }
  }

  function playAudio(ev, onProgress, onEnd) {
    stopAudio();
    const Ctx = root.AudioContext || root.webkitAudioContext;
    if (!Ctx) return { playing: false, shifted: 1 };
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') audioCtx.resume?.();

    const qnm = qnmRingdown(ev.mf, ev.af, ev.z);
    const fIsco = iscoGwFreq(ev.m1 + ev.m2) / (1 + ev.z);
    const fEnd = qnm.fDetector;
    // Alt ses sınırının altındaki süpermasif/IMBH olayları (ör. GW190521 ~60 Hz) duyulabilsin diye oktav çarpanı uygula
    const shift = fEnd < 110 ? Math.pow(2, Math.ceil(Math.log2(180 / Math.max(fEnd, 10)))) : 1;
    const f0 = Math.max(45, Math.min(260, fIsco * shift * 0.25));
    const f1 = Math.max(95, Math.min(1800, fEnd * shift));

    const dur = 1.6;
    const tMerge = 1.24;
    const sr = audioCtx.sampleRate;
    const len = Math.floor(sr * dur);
    const buf = audioCtx.createBuffer(1, len, sr);
    const ch = buf.getChannelData(0);

    let ph = 0;
    let mergePh = 0;
    const tauSec = Math.max(0.06, Math.min(0.28, (qnm.tauDetectorMs / 1000) * 18));
    for (let i = 0; i < len; i++) {
      const t = i / sr;
      const envIn = Math.min(1, t / 0.04);
      const envOut = Math.min(1, (dur - t) / 0.05);
      let sVal = 0;
      if (t <= tMerge) {
        const p = t / tMerge;
        const f = f0 + (f1 - f0) * Math.pow(p, 2.2);
        ph += (2 * Math.PI * f) / sr;
        mergePh = ph;
        const amp = 0.14 + 0.55 * Math.pow(p, 1.4);
        sVal = amp * Math.sin(ph);
      } else {
        const dt = t - tMerge;
        sVal = 0.69 * Math.exp(-dt / tauSec) * Math.sin(mergePh + 2 * Math.PI * f1 * dt);
      }
      ch[i] = sVal * envIn * envOut;
    }

    const src = audioCtx.createBufferSource();
    src.buffer = buf;
    const gain = audioCtx.createGain();
    gain.gain.value = 0.55;
    src.connect(gain);
    gain.connect(audioCtx.destination);

    const tStart = performance.now();
    activeSource = src;
    const tick = () => {
      if (activeSource !== src) return;
      const u = Math.min(1, (performance.now() - tStart) / (dur * 1000));
      if (onProgress) onProgress(u);
      if (u < 1) rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);

    src.onended = () => {
      if (activeSource === src) {
        activeSource = null;
        if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
        if (onProgress) onProgress(null);
        if (onEnd) onEnd();
      }
    };
    src.start();
    return { playing: true, shifted: shift };
  }

  const api = {
    EVENTS,
    chirpMass,
    iscoGwFreq,
    qnmRingdown,
    synthesizeWaveform,
    playAudio,
    stopAudio,
    isPlaying: () => !!activeSource,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.GWLab = api;
})(typeof window !== 'undefined' ? window : this);
