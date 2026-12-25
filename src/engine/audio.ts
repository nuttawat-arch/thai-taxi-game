// @ts-nocheck
import { CAR_ENGINE_SET, ENGINE_SETS, LOCK_ACTIVE, LOCK_OPTIONS, getSample, hasSample, loadSamples, playSample } from './samples';
import { SAMPLE_IMPORTS } from './samples.generated';
  // ใช้ไฟล์เครื่องยนต์ของผู้ใช้เป็นเสียงหลักไปก่อน ถ้าเขาส่งชุดหลายชั้นมาทีหลังค่อยเปลี่ยนไปใช้ชั้นนั้น
  const engineFor = (_id) => {
    const url = SAMPLE_IMPORTS["engine-base"];
    return url ? { url, label: "เสียงเครื่องยนต์จากไฟล์" } : null;
  };
  // กติกาถาวรของผู้ใช้: ช่องไหนมีไฟล์ของเขาแล้ว ห้ามเล่นเสียงสังเคราะห์ซ้ำอีก
  // ใช้รายการไฟล์ตอนบิลด์ ไม่ใช่สถานะตอนโหลด เพื่อให้ตัดสินได้ตั้งแต่ก่อนไฟล์โหลดเสร็จ
  const hasFile = (slot) => !!(SAMPLE_IMPORTS && SAMPLE_IMPORTS[slot]);
  var ctx = null;
  var master = null;
  var engineGain = null;
  var engineFilter = null;
  var engineOsc = null;
  var engineSub = null;
  var tyreGain = null;
  var tyreFilter = null;
  var noiseBuffer = null;
  var running = false;
  var ducked = false;
  var enabled = true;
  var engineSample = null;
  var engineSampleTask = null;
  var engineSampleSrc = null;
  var engineStartSrc = null;
  var engineSampleGain = null;
  var engineFileFailed = false;
  var engineUrl = null;
  var engineName = "";
  var engineCache = /* @__PURE__ */ new Map();
  var revOsc = null;
  var revFilter = null;
  var revGain = null;
  var lastRate = 0.7;
  var ENGINE_LEVEL = 0.32;
  var ENGINE_DUCK = 0.32;
  var ENGINE_SCALE = ENGINE_LEVEL / 0.5;
  var currentLevel = ENGINE_LEVEL * 1.32;
  /** ปุ่มทดสอบ สลับชุดเสียงเครื่องยนต์โดยไม่ต้องซื้อรถ */
export function testEngineSet(setId) {
    if (!ENGINE_SETS[setId]) return false;
    engineSet = setId;
    stopEngineLayers();
    if (typeof document !== "undefined") document.documentElement.dataset.engineSet = engineSet;
    return true;
}
export function engineSetList() {
    return Object.keys(ENGINE_SETS);
}

export function setEngine(carId) {
    const nextSet = CAR_ENGINE_SET[carId] || 'a';
    if (nextSet !== engineSet) {
      engineSet = nextSet;
      stopEngineLayers();
    }
    if (typeof document !== "undefined") document.documentElement.dataset.engineSet = engineSet;
    const track = engineFor(carId);
    engineUrl = track ? track.url : null;
    engineName = track ? track.label : "เสียงสังเคราะห์";
    if (engineUrl !== null && engineSample && engineCache.get(engineUrl) === engineSample) return;
    engineSample = null;
    engineSampleTask = null;
    engineFileFailed = false;
    if (typeof document !== "undefined") document.documentElement.dataset.engine = engineName;
  }
  // เหมือนเกมตัวอย่าง: ทุกการกดหรือพิมพ์คือจังหวะปลดล็อกเสียง
  // และคอยปลุกบริบทเสียงกลับมาถ้าเบราว์เซอร์พักมันไปตอนสลับแท็บ
  var keepAliveOn = false;
  export function audioKeepAlive() {
    if (typeof window === "undefined" || keepAliveOn) return;
    keepAliveOn = true;
    const resume = () => {
      try {
        if (ctx && ctx.state !== "running" && ctx.state !== "closed" && !document.hidden) safeResume(ctx);
      } catch { /* ปลุกไม่ได้ก็ปล่อยไว้ */ }
    };
    for (const name of ["pointerup", "touchend", "click", "keydown"]) {
      window.addEventListener(name, resume, { capture: true, passive: true });
    }
    window.addEventListener("focus", resume);
    document.addEventListener("visibilitychange", () => {
      try {
        if (!ctx) return;
        if (document.hidden) void ctx.suspend();
        else safeResume(ctx);
      } catch { /* ทำไม่ได้ก็ปล่อยไว้ */ }
    });
    var lastTime = -1;
    var stuck = 0;
    window.setInterval(() => {
      try {
        if (!ctx || document.hidden) { lastTime = -1; stuck = 0; return; }
        if (ctx.state !== "running") { resume(); return; }
        if (ctx.currentTime === lastTime) {
          stuck += 1;
          if (stuck >= 2) { stuck = 0; const dying = ctx.suspend(); if (dying && dying.catch) dying.catch((error) => logTrace(`suspend failed ${error && error.name}`)); window.setTimeout(() => { if (ctx) safeResume(ctx); }, 60); }
        } else {
          stuck = 0;
        }
        lastTime = ctx.currentTime;
      } catch { /* ไม่เป็นไร */ }
    }, 1000);
  }
  /** คืนบัฟเฟอร์เสียงของช่องหนึ่ง ถ้ายังไม่โหลดก็คืน null */
  export function sampleBuffer(slot) {
    const sample = getSample(slot);
    return sample ? sample.buffer : null;
  }

  /** คืนช่องเสียงหลักให้โมดูลอื่นต่อเสียงที่จัดตำแหน่งแล้วเข้ามา */
  export function spatialSink() {
    let c = ensure();
    // ถ้าบริบทถูกปิดไปแล้ว ให้สร้างใหม่แล้วค่อยคืนช่องเสียง
    if (c && c.state === "closed") c = rebuildAudio();
    if (!c || !master) return null;
    return { context: c, master };
  }

  /** เล่นไฟล์เสียงช่องหนึ่งเข้าปลายทางที่กำหนด คืนจริงเมื่อได้เล่น */
  export function playSampleInto(context, destination, slot, gain = 1) {
    return playSample(context, destination, slot, gain);
  }

  export function ensure() {
    const ready = ensureContext();
    if (ready) {
      try { const loading = loadSamples(ready); if (loading && typeof loading.catch === 'function') loading.catch(() => { /* โหลดไม่ได้ก็เล่นเงียบ */ }); } catch { /* โหลดไฟล์ไม่ได้ก็เล่นเงียบ */ }
    }
    return ready;
  }

  // ---- ร่องรอยของบริบทเสียง: บันทึกทุกการสร้าง หยุด ปลุก ปิด และสร้างใหม่ พร้อมจุดที่เรียก ----
  const traceLines = [];
  function site() {
    try {
      const stack = String(new Error().stack || "").split("\n").slice(2, 5).join(" < ");
      return stack.replace(/https?:\/\/[^ )]+\//g, "").slice(0, 220);
    } catch { return "ไม่ทราบจุดเรียก"; }
  }
  export function logTrace(line) {
    traceLines.push(`${new Date().toISOString()} ${line}`);
    if (traceLines.length > 300) traceLines.shift();
    if (typeof document !== "undefined") {
      try { document.documentElement.dataset.audioTrace = traceLines.slice(-25).join(" | ").slice(0, 4000); } catch { /* ไม่เป็นไร */ }
    }
  }
  export function audioTrace() { return traceLines.slice(); }

  /** ปลุกบริบทเสียง และบันทึกไว้ถ้าปลุกไม่สำเร็จ (ไม่ปล่อยให้เป็น promise ที่ไม่มีใครจับ) */
  export function safeResume(context) {
    if (!context || context.state === "closed") return;
    try {
      const result = context.resume();
      if (result && typeof result.catch === "function") {
        result.catch((error) => logTrace(`resume failed ${error && error.name} @ ${site()}`));
      }
    } catch (error) {
      logTrace(`resume threw ${error && error.name} @ ${site()}`);
    }
  }

  function instrument(context) {
    try {
      context.addEventListener("statechange", () => logTrace(`statechange -> ${context.state} @ ${site()}`));
      const originalClose = context.close.bind(context);
      context.close = () => { logTrace(`close() @ ${site()}`); return originalClose(); };
      const originalSuspend = context.suspend.bind(context);
      context.suspend = () => { logTrace(`suspend() @ ${site()}`); return originalSuspend(); };
      const originalResume = context.resume.bind(context);
      context.resume = () => { logTrace(`resume() @ ${site()}`); return originalResume(); };
      const originalCreateSource = context.createBufferSource.bind(context);
      let live = 0;
      context.createBufferSource = () => {
        const node = originalCreateSource();
        live += 1;
        const originalStart = node.start.bind(node);
        node.start = (...args) => { logTrace(`source.start live=${live} @ ${site()}`); return originalStart(...args); };
        const originalStop = node.stop.bind(node);
        node.stop = (...args) => { live = Math.max(0, live - 1); return originalStop(...args); };
        return node;
      };
      logTrace(`instrumented, state=${context.state}`);
    } catch { /* ติดตั้งไม่ได้ก็ยังเล่นได้ */ }
  }

  function ensureContext() {
    if (typeof window === "undefined") return null;
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    // ถ้าบริบทเสียงถูกปิดไปแล้ว (เช่นแท็บถูกพัก) ต้องสร้างใหม่ ไม่ใช่ใช้ของที่ปิดแล้ว
    if (ctx && ctx.state === "closed") {
      try { ctx = null; master = null; } catch { /* ไม่เป็นไร */ }
    }
    if (!ctx) {
      try {
        ctx = new Ctor();
        logTrace(`create @ ${site()}`);
        instrument(ctx);
        master = ctx.createGain();
        master.gain.value = enabled ? 0.9 : 0;
        master.connect(ctx.destination);
      } catch {
        return null;
      }
    }
    if (ctx.state === "suspended") {
      // การปลุกบริบทอาจล้มเหลวได้ ต้องไม่ทำให้เกิด promise ที่ไม่มีใครจับ
      try {
        const resumed = ctx.resume();
        if (resumed && typeof resumed.catch === "function") resumed.catch(() => { /* ปลุกไม่ได้ก็เล่นเงียบ */ });
      } catch { /* ปลุกไม่ได้ก็เล่นเงียบ */ }
    }
    return ctx;
  }

  /** สถานะของบริบทเสียง ใช้รายงานและใช้ตัดสินว่าต้องสร้างใหม่หรือไม่ */
  export function audioState() {
    if (!ctx) return "none";
    return ctx.state;
  }

  /** สร้างกราฟเสียงใหม่ทั้งชุด ใช้เมื่อบริบทถูกปิดหรือค้าง */
  export function rebuildAudio() {
    logTrace(`rebuildAudio requested @ ${site()}`);
    try { if (ctx) { const old = ctx; ctx = null; master = null; void old.close().catch(() => { /* ปิดไม่ได้ก็ช่าง */ }); } } catch { /* ไม่เป็นไร */ }
    const ready = ensureContext();
    if (ready) {
      try { const result = loadSamples(ready); if (result && typeof result.catch === "function") result.catch(() => { /* โหลดไม่ได้ก็เล่นเงียบ */ }); } catch { /* ไม่เป็นไร */ }
    }
    if (typeof document !== "undefined") {
      document.documentElement.dataset.audioState = ready ? ready.state : "none";
      document.documentElement.dataset.audioRebuild = String(Date.now());
    }
    return ready;
  }
  export function unlock() {
    ensure();
  }
  function noise(c) {
    if (noiseBuffer && noiseBuffer.sampleRate === c.sampleRate) return noiseBuffer;
    const length = Math.floor(c.sampleRate * 1.5);
    const buffer = c.createBuffer(1, length, c.sampleRate);
    const data2 = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = last * 0.6 + white * 0.4;
      data2[i] = last;
    }
    noiseBuffer = buffer;
    return buffer;
  }
  function loadEngineSample(c) {
    const url = engineUrl;
    if (!url) return;
    const cached = engineCache.get(url);
    if (cached) {
      engineSample = cached;
      return;
    }
    if (engineSampleTask || engineFileFailed) return;
    engineSampleTask = fetch(url).then((res) => res.arrayBuffer()).then((bytes) => c.decodeAudioData(bytes)).then((buffer) => {
      engineCache.set(url, buffer);
      engineSample = buffer;
      if (running && ctx && !engineSampleSrc) startEngineFile(ctx);
    }).catch(() => {
      engineFileFailed = true;
      // ไฟล์ใช้ไม่ได้จริง ๆ ค่อยใช้เสียงสังเคราะห์แทน ไม่งั้นเครื่องจะเงียบ
      // A missing real recording must not trigger synthesised engine audio.
    });
  }
  function startEngineFile(c) {
    if (!engineSample || !master) return;
    const src = c.createBufferSource();
    src.buffer = engineSample;
    src.loop = true;
    const gain = c.createGain();
    gain.gain.value = 1e-4;
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -20;
    comp.knee.value = 8;
    comp.ratio.value = 5;
    comp.attack.value = 4e-3;
    comp.release.value = 0.18;
    const makeup = c.createGain();
    makeup.gain.value = 2.2;
    src.connect(gain);
    gain.connect(comp);
    comp.connect(makeup);
    makeup.connect(master);
    src.start();
    engineSampleSrc = src;
    engineSampleGain = gain;
    // ปิดเสียงเครื่องยนต์ที่สังเคราะห์ไว้ ไม่งั้นจะดังซ้อนกับไฟล์ของผู้ใช้
    if (engineGain) {
      try { engineGain.gain.setTargetAtTime(1e-4, c.currentTime, 0.08); } catch { /* ปรับไม่ได้ก็ปล่อยไว้ */ }
    }
    const killOsc = engineOsc;
    const killSub = engineSub;
    window.setTimeout(() => {
      try { killOsc?.stop(); } catch { /* หยุดไม่ได้ก็ปล่อยไว้ */ }
      try { killSub?.stop(); } catch { /* หยุดไม่ได้ก็ปล่อยไว้ */ }
    }, 300);
    engineOsc = null;
    engineSub = null;
    if (typeof document !== "undefined") document.documentElement.dataset.engineSource = "file";
  }
  function startRevLayer(c) {
    if (revOsc || !master) return;
    revOsc = c.createOscillator();
    revOsc.type = "sawtooth";
    revOsc.frequency.value = 130;
    revFilter = c.createBiquadFilter();
    revFilter.type = "bandpass";
    revFilter.frequency.value = 620;
    revFilter.Q.value = 1.1;
    revGain = c.createGain();
    revGain.gain.value = 1e-4;
    revOsc.connect(revFilter);
    revFilter.connect(revGain);
    revGain.connect(master);
    revOsc.start();
  }
  function stopRevLayer() {
    try {
      revOsc?.stop();
    } catch {
    }
    revOsc = null;
    revFilter = null;
    revGain = null;
  }
  export function startEngine(playStart = true) {
    const c = ensure();
    if (!c || !master || running) return;
    running = true;
    if (typeof document !== "undefined") document.documentElement.dataset.engine = engineName;
    // ถ้าไฟล์เครื่องยนต์โหลดไว้แล้วตั้งแต่ตอนเปิดเกม ใช้ไฟล์เลยตั้งแต่ติดเครื่อง
    const loaded = getSample('engine-base' as any);
    if (loaded && loaded.buffer) engineSample = loaded.buffer;
    loadEngineSample(c);

    // มีชุดเสียงเครื่องยนต์แบบหลายชั้นแล้ว ใช้ชุดนั้น ไม่ใช้ไฟล์ลูปเดี่ยวเดิม
    if (typeof document !== "undefined") document.documentElement.dataset.engineSet = engineSet;
    if (hasSample(engineSlotName('start')) || hasSample(engineSlotName('idle'))) {
      if (playStart) playEngineStart(c);
      startEngineRig(c);
      if (typeof document !== "undefined") document.documentElement.dataset.engineSource = "file";
      return;
    }
    if (engineSample) {
      startEngineFile(c);
      return;
    }
    // มีไฟล์ของเขาในชุดบิลด์แล้ว รอไฟล์นั้นอย่างเดียว ไม่เริ่มเสียงสังเคราะห์เลย
    if (hasFile('engine-base') && !engineFileFailed) return;

  }
  function startSynthEngine(c) {
    if (!c || !master || engineOsc || engineSampleSrc) return;
    engineGain = c.createGain();
    engineGain.gain.value = 1e-4;
    engineFilter = c.createBiquadFilter();
    engineFilter.type = "lowpass";
    engineFilter.frequency.value = 420;
    engineFilter.Q.value = 1.2;
    engineOsc = c.createOscillator();
    engineOsc.type = "sawtooth";
    engineOsc.frequency.value = 58;
    engineSub = c.createOscillator();
    engineSub.type = "triangle";
    engineSub.frequency.value = 29;
    const subGain = c.createGain();
    subGain.gain.value = 0.5;
    engineOsc.connect(engineFilter);
    engineSub.connect(subGain);
    subGain.connect(engineFilter);
    engineFilter.connect(engineGain);
    engineGain.connect(master);
    tyreGain = c.createGain();
    tyreGain.gain.value = 1e-4;
    tyreFilter = c.createBiquadFilter();
    tyreFilter.type = "bandpass";
    tyreFilter.frequency.value = 900;
    tyreFilter.Q.value = 0.7;
    const tyreSrc = c.createBufferSource();
    tyreSrc.buffer = noise(c);
    tyreSrc.loop = true;
    tyreSrc.connect(tyreFilter);
    tyreFilter.connect(tyreGain);
    tyreGain.connect(master);
    engineOsc.start();
    engineSub.start();
    tyreSrc.start();
    if (typeof document !== "undefined") document.documentElement.dataset.engineSource = "synth";
    engineGain.gain.setTargetAtTime(ENGINE_LEVEL * 1.32, c.currentTime, 0.2);
  }
  export function stopEngine() {
    const c = ctx;
    if (!c || !running) return;
    running = false;
    stopRevLayer();
    stopStarter();
    stopEngineLayers();
    if (engineSampleSrc) {
      try {
        engineSampleSrc.stop();
      } catch {
      }
      engineSampleSrc = null;
    }
    if (engineSampleGain) {
      engineSampleGain.disconnect();
      engineSampleGain = null;
    }
    if (typeof document !== "undefined") document.documentElement.dataset.engineSource = "off";
    if (engineGain) engineGain.gain.setTargetAtTime(1e-4, c.currentTime, 0.12);
    if (tyreGain) tyreGain.gain.setTargetAtTime(1e-4, c.currentTime, 0.12);
    const osc = engineOsc;
    const sub = engineSub;
    window.setTimeout(() => {
      try {
        osc?.stop();
        sub?.stop();
      } catch {
      }
    }, 400);
    engineOsc = null;
    engineSub = null;
    engineGain = null;
    tyreGain = null;
  }
  export function engineSpeed(kmh, throttle = 0) {
    const c = ctx;
    if (!c) return;
    const v = Number.isFinite(kmh) ? Math.max(0, Math.min(120, kmh)) : 0;
    const th = Number.isFinite(throttle) ? Math.max(0, Math.min(1, throttle)) : 0;
    const t = c.currentTime;
    const raw = 0.7 + v / 120 * 1 + th * 0.6;
    const rate = Number.isFinite(raw) ? raw : 0.7;
    const rising = rate > lastRate;
    const tau = rising ? 0.035 : 0.18;
    lastRate = rate;
    if (typeof document !== "undefined") {
      document.documentElement.dataset.engineRate = rate.toFixed(2);
      document.documentElement.dataset.engineThrottle = th.toFixed(2);
    }
    if (revOsc && revFilter && revGain) {
      revOsc.frequency.setTargetAtTime(90 + rate * 85, t, tau);
      revFilter.frequency.setTargetAtTime(480 + rate * 260, t, tau);
      const rev = (1e-4 + (th * 0.1 + v / 120 * 0.025) * ENGINE_SCALE) * (ducked ? ENGINE_DUCK : 1);
      revGain.gain.setTargetAtTime(rev, t, ducked ? 0.04 : tau);
    }
    if (engineSampleSrc && engineSampleGain) {
      engineSampleSrc.playbackRate.setTargetAtTime(rate, t, tau);
      const comp = 1 + Math.max(0, 1.1 - rate) * 0.8;
      const base = ENGINE_LEVEL * comp;
      currentLevel = base;
      const level = base * (ducked ? ENGINE_DUCK : 1);
      engineSampleGain.gain.setTargetAtTime(level, t, ducked ? 0.04 : tau);
      if (typeof document !== "undefined") document.documentElement.dataset.engineGain = level.toFixed(3);
      return;
    }
    if (!engineGain || !engineFilter || !engineOsc || !engineSub) return;
    engineOsc.frequency.setTargetAtTime(58 * (rate / 0.7), t, tau);
    engineSub.frequency.setTargetAtTime(29 * (rate / 0.7), t, tau);
    engineFilter.frequency.setTargetAtTime(360 + v * 16 + th * 180, t, tau);
    currentLevel = (0.2 + v / 120 * 0.26) * ENGINE_SCALE;
    engineGain.gain.setTargetAtTime(currentLevel * (ducked ? ENGINE_DUCK : 1), t, ducked ? 0.04 : tau);
    if (tyreGain && tyreFilter) {
      tyreGain.gain.setTargetAtTime(0.03 + v / 120 * 0.2, t, 0.12);
      tyreFilter.frequency.setTargetAtTime(700 + v * 26, t, 0.12);
    }
  }
  var duckTimer = 0;
  export function duck(on2) {
    const c = ctx;
    if (!c || !master) return;
    if (on2) {
      ducked = true;
      if (engineSampleGain) engineSampleGain.gain.setTargetAtTime(currentLevel * ENGINE_DUCK, c.currentTime, 0.04);
      if (engineGain) engineGain.gain.setTargetAtTime(currentLevel * ENGINE_DUCK, c.currentTime, 0.04);
      if (revGain) revGain.gain.setTargetAtTime(1e-4, c.currentTime, 0.04);
      if (typeof document !== "undefined") document.documentElement.dataset.ducked = "1";
      window.clearTimeout(duckTimer);
      duckTimer = window.setTimeout(() => duck(false), 7e3);
      return;
    }
    window.clearTimeout(duckTimer);
    if (!ducked) return;
    ducked = false;
    if (typeof document !== "undefined") document.documentElement.dataset.ducked = "0";
    if (engineSampleGain) engineSampleGain.gain.setTargetAtTime(currentLevel, c.currentTime, 0.05);
    if (engineGain) engineGain.gain.setTargetAtTime(currentLevel, c.currentTime, 0.05);
  }
  function blip(freq, dur, type, gain, at3 = 0) {
    const c = ensure();
    if (!c || !master) return;
    const t = c.currentTime + at3;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(1e-4, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
    g.gain.exponentialRampToValueAtTime(1e-4, t + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }
  export function tick(urgency) {
    const u = Math.max(0, Math.min(1, urgency));
    blip(760 + u * 520, 0.045, "sine", 0.07 + u * 0.07);
  }
  export function indicator() {
    blip(1500, 0.05, "sine", 0.09);
    blip(1500, 0.05, "sine", 0.09, 0.13);
  }
  export function newJob() {
    const c = ensure();
    if (c && master && playSample(c, master, 'new-job', 1)) return;
    if (hasFile('new-job')) return;
    blip(880, 0.12, "sine", 0.11);
    blip(1180, 0.16, "sine", 0.1, 0.14);
  }
  export function accept() {
    blip(620, 0.1, "triangle", 0.12);
    blip(930, 0.18, "triangle", 0.12, 0.1);
  }
  export function decline() {
    blip(420, 0.12, "triangle", 0.1);
    blip(300, 0.16, "triangle", 0.09, 0.1);
  }
  export function cash() {
    blip(1046, 0.12, "sine", 0.12);
    blip(1318, 0.12, "sine", 0.12, 0.11);
    blip(1568, 0.24, "sine", 0.12, 0.22);
  }
  export function horn(pan = 0) {
    const c = ensure();
    if (!c || !master) return;
    if (playSample(c, master, 'horn', 1)) return;
    if (hasFile('horn')) return;
    const t = c.currentTime;
    // แตรรถสองเสียงแบบไทย เสียงสูงกับเสียงต่ำดังพร้อมกัน
    const tones = [
      { freq: 415, gain: 0.14, type: 'sawtooth' },
      { freq: 523, gain: 0.11, type: 'square' },
    ];
    const panner = c.createStereoPanner ? c.createStereoPanner() : null;
    if (panner) panner.pan.value = Math.max(-1, Math.min(1, pan));
    const bus = c.createGain();
    bus.gain.value = 1;
    if (panner) {
      bus.connect(panner);
      panner.connect(master);
    } else {
      bus.connect(master);
    }
    for (const tone of tones) {
      const osc = c.createOscillator();
      const g = c.createGain();
      const filter = c.createBiquadFilter();
      osc.type = tone.type;
      osc.frequency.setValueAtTime(tone.freq, t);
      osc.frequency.setValueAtTime(tone.freq * 1.01, t + 0.12);
      filter.type = 'lowpass';
      filter.frequency.value = 2600;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(tone.gain, t + 0.02);
      g.gain.setValueAtTime(tone.gain, t + 0.32);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.46);
      osc.connect(filter);
      filter.connect(g);
      g.connect(bus);
      osc.start(t);
      osc.stop(t + 0.5);
    }
  }

  /** เสียงกระจกเลื่อนขึ้นหรือลง */
  export function windowSlide(opening: boolean) {
    const c = ensure();
    if (!c || !master) return;
    const t = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = noise(c);
    src.loop = true;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.Q.value = 1.2;
    filter.frequency.setValueAtTime(opening ? 900 : 2200, t);
    filter.frequency.linearRampToValueAtTime(opening ? 2200 : 900, t + 0.55);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.07, t + 0.06);
    g.gain.setValueAtTime(0.07, t + 0.45);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(t);
    src.stop(t + 0.65);
  }

  /** เสียงล็อกหรือปลดล็อกประตู */
  export function doorLock(locked: boolean) {
    const c = ensure();
    if (!c || !master) return;
    const pair = LOCK_OPTIONS[lockActive] || LOCK_OPTIONS.pack;
    const lockSlot = locked ? pair.lock : pair.unlock;
    if (playSample(c, master, lockSlot, 1)) return;
    if (hasFile(lockSlot)) return;
    const t = c.currentTime;
    const clicks = locked ? [0, 0.07] : [0, 0.09];
    for (const offset of clicks) {
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(locked ? 180 : 320, t + offset);
      osc.frequency.exponentialRampToValueAtTime(locked ? 90 : 160, t + offset + 0.05);
      g.gain.setValueAtTime(0.0001, t + offset);
      g.gain.exponentialRampToValueAtTime(0.09, t + offset + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t + offset + 0.06);
      osc.connect(g);
      g.connect(master);
      osc.start(t + offset);
      osc.stop(t + offset + 0.07);
    }
  }

  /** เสียงประตูรถเปิดหรือปิด */
  export function doorMove(opening: boolean, side = 'left') {
    const c = ensure();
    if (!c || !master) return;
    // ประตูซ้ายกับขวาแยกไฟล์กัน ประตูผู้โดยสารอยู่ซ้าย ประตูคนขับอยู่ขวา
    const specific = `door-${side}-${opening ? 'open' : 'close'}`;
    if (playSample(c, master, specific, 1)) return;
    if (playSample(c, master, opening ? 'door-open' : 'door-close', 1)) return;
    if (hasFile(specific) || hasFile(opening ? 'door-open' : 'door-close')) return;
    const t = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = noise(c);
    src.loop = true;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(opening ? 600 : 1400, t);
    filter.frequency.linearRampToValueAtTime(opening ? 1400 : 500, t + 0.4);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.06, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(t);
    src.stop(t + 0.5);
    blip(opening ? 150 : 120, 0.08, 'sine', 0.06, 0.4);
  }
  export function previewEngine(carId) {
    const c = ensure();
    if (!c || !master) return;
    const track = engineFor(carId);
    if (!track) return;
    if (typeof document !== "undefined") document.documentElement.dataset.enginePreview = carId;
    const play = (buffer) => {
      const src = c.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      const g = c.createGain();
      g.gain.setValueAtTime(1e-4, c.currentTime);
      g.gain.exponentialRampToValueAtTime(0.4, c.currentTime + 0.15);
      g.gain.setValueAtTime(0.4, c.currentTime + 2.6);
      g.gain.exponentialRampToValueAtTime(1e-4, c.currentTime + 3);
      src.connect(g);
      g.connect(master);
      src.start();
      src.stop(c.currentTime + 3.1);
    };
    const cached = engineCache.get(track.url);
    if (cached) {
      play(cached);
      return;
    }
    fetch(track.url).then((res) => res.arrayBuffer()).then((bytes) => c.decodeAudioData(bytes)).then((buffer) => {
      engineCache.set(track.url, buffer);
      play(buffer);
    }).catch(() => void 0);
  }
  export function screech() {
    const c = ensure();
    if (!c || !master) return;
    // เสียงชนจากไฟล์ของผู้ใช้ ถ้ามีก็ใช้เลย ไม่ต้องสังเคราะห์
    if (playSample(c, master, 'sfx-crash', 1)) return;
    if (hasFile('sfx-crash')) return;
    const src = c.createBufferSource();
    src.buffer = noise(c);
    const filter = c.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 1800;
    const g = c.createGain();
    g.gain.setValueAtTime(1e-4, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.09, c.currentTime + 0.05);
    g.gain.exponentialRampToValueAtTime(1e-4, c.currentTime + 0.7);
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start();
    src.stop(c.currentTime + 0.75);
  }
  export function traffic(pan) {
    const c = ensure();
    if (!c || !master) return;
    const panner = c.createStereoPanner();
    panner.pan.value = Math.max(-1, Math.min(1, pan));
    panner.connect(master);
    const src = c.createBufferSource();
    src.buffer = noise(c);
    src.loop = true;
    const filter = c.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(500, c.currentTime);
    filter.frequency.exponentialRampToValueAtTime(1400, c.currentTime + 0.7);
    filter.Q.value = 0.9;
    const g = c.createGain();
    g.gain.setValueAtTime(1e-4, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.5, c.currentTime + 0.12);
    g.gain.exponentialRampToValueAtTime(1e-4, c.currentTime + 0.95);
    src.connect(filter);
    filter.connect(g);
    g.connect(panner);
    src.start();
    src.stop(c.currentTime + 1);
  }
  export function drowsyPulse() {
    blip(72, 0.28, "sine", 0.15);
    blip(56, 0.34, "sine", 0.12, 0.3);
  }
  export function light(state2) {
    if (state2 === "red") {
      blip(300, 0.22, "triangle", 0.13);
      blip(300, 0.22, "triangle", 0.13, 0.34);
    } else {
      blip(680, 0.16, "sine", 0.12);
      blip(900, 0.22, "sine", 0.1, 0.15);
    }
  }

// เสียงเมนูสั้น ๆ ใช้แทนเสียงของเกมร้านกาแฟ สี่แบบเหมือนกัน
export function menuMove() {
    const c = ensure();
    if (c && master && playSample(c, master, 'ui-move', 1)) return;
    blip(880, 0.03, 'sine', 0.05);
}
export function menuEdge() {
    const c = ensure();
    if (c && master && playSample(c, master, 'ui-error', 1)) return;
    blip(300, 0.05, 'triangle', 0.07);
}
export function menuEnter() {
    const c = ensure();
    if (c && master && playSample(c, master, 'ui-select', 1)) return;
    blip(760, 0.06, 'sine', 0.08);
    blip(1040, 0.09, 'sine', 0.08, 0.07);
}
export function menuBack() {
    const c = ensure();
    if (c && master && playSample(c, master, 'ui-close', 1)) return;
    blip(420, 0.07, 'triangle', 0.08);
}

// เสียงมอเตอร์ไซค์รับจ้าง เสียงเติมน้ำมัน เสียงอู่ และเสียงเครื่องดับ
export function moto() {
    const c = ensure();
    if (!c || !master) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    const filter = c.createBiquadFilter();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(120, t);
    osc.frequency.linearRampToValueAtTime(180, t + 0.25);
    osc.frequency.linearRampToValueAtTime(140, t + 1.1);
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.16, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);
    osc.connect(filter);
    filter.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + 1.4);
}

export function refuel() {
    const c = ensure();
    if (!c || !master) return;
    if (playSample(c, master, 'refuel', 1)) return;
    if (hasFile('refuel')) return;
    const src = c.createBufferSource();
    src.buffer = noise(c);
    src.loop = true;
    const filter = c.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(400, c.currentTime);
    filter.frequency.linearRampToValueAtTime(900, c.currentTime + 1.2);
    filter.Q.value = 2;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.09, c.currentTime + 0.2);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 1.6);
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start();
    src.stop(c.currentTime + 1.7);
}

export function garage() {
    blip(220, 0.09, 'square', 0.12);
    blip(180, 0.12, 'square', 0.1, 0.12);
    blip(300, 0.16, 'triangle', 0.1, 0.3);
}

export function engineOff() {
    const c = ensure();
    if (!c || !master) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(90, t);
    osc.frequency.exponentialRampToValueAtTime(28, t + 0.9);
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + 1.05);
}

let rainNode: { src: AudioBufferSourceNode; gain: GainNode } | null = null;

/** เปิดหรือปิดเสียงฝนตกหนัก เป็นเสียงรบกวนที่กรองแล้ว วนไปเรื่อย ๆ */
export function rain(on: boolean) {
    const c = ensure();
    if (!c || !master) return;
    if (on && !rainNode) {
        const src = c.createBufferSource();
        src.buffer = noise(c);
        src.loop = true;
        const filter = c.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = 2400;
        filter.Q.value = 0.6;
        const gain = c.createGain();
        gain.gain.value = 0.05;
        src.connect(filter);
        filter.connect(gain);
        gain.connect(master);
        src.start();
        rainNode = { src, gain };
        return;
    }
    if (!on && rainNode) {
        const node = rainNode;
        rainNode = null;
        try {
            node.gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + 0.6);
            node.src.stop(c.currentTime + 0.7);
        } catch {
            /* หยุดไม่ได้ก็ปล่อยไว้ */
        }
    }
}

/** เสียงเข็มขัดนิรภัยดังคลิก */
export function seatbelt() {
    const c = ensure();
    if (!c || !master) return;
    const t = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = noise(c);
    const filter = c.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1800;
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.12, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(t);
    src.stop(t + 0.14);
    blip(720, 0.05, 'square', 0.05, 0.13);
}

/** เสียงเบรกมือ ดังเป็นขั้น ๆ เหมือนสลัก */
export function handbrake(up: boolean) {
    const c = ensure();
    if (!c || !master) return;
    const t = c.currentTime;
    const clicks = up ? 7 : 3;
    for (let i = 0; i < clicks; i += 1) {
        const at = t + i * (up ? 0.055 : 0.05);
        const osc = c.createOscillator();
        const g = c.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(up ? 260 : 200, at);
        osc.frequency.exponentialRampToValueAtTime(up ? 140 : 110, at + 0.03);
        g.gain.setValueAtTime(0.0001, at);
        g.gain.exponentialRampToValueAtTime(0.05, at + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, at + 0.04);
        osc.connect(g);
        g.connect(master);
        osc.start(at);
        osc.stop(at + 0.05);
    }
}

/** ตั้งระดับเสียงรวม 0 ถึง 1 */
export function setVolume(level: number) {
    const c = ensure();
    if (!c || !master) return;
    const safe = Math.max(0, Math.min(1, level));
    try {
        master.gain.setTargetAtTime(safe, c.currentTime, 0.05);
    } catch {
        master.gain.value = safe;
    }
}

/** เร่งเครื่องตอนเกียร์ว่าง ไม่ทำให้รถวิ่ง */
export function rev() {
    const c = ensure();
    if (!c || !master) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(120, t);
    osc.frequency.linearRampToValueAtTime(320, t + 0.5);
    osc.frequency.linearRampToValueAtTime(150, t + 1.1);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.12, t + 0.1);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + 1.25);
}

/** เสียงเข้าเกียร์ ใช้ไฟล์จริงถ้ามี */
export function gearShift() {
    const c = ensure();
    if (!c || !master) return;
    if (playSample(c, master, 'gear-shift', 1)) return;
    if (hasFile('gear-shift')) return;
    blip(240, 0.07, 'square', 0.07);
    blip(180, 0.09, 'square', 0.06, 0.08);
}

/** เสียงเตือนตอนถอยหลัง ใช้ไฟล์จริงถ้ามี */
export function reverseBeep() {
    const c = ensure();
    if (!c || !master) return;
    if (playSample(c, master, 'reverse', 1)) return;
    if (hasFile('reverse')) return;
    blip(660, 0.12, 'square', 0.06);
    blip(660, 0.12, 'square', 0.06, 0.2);
}

// ชั้นเสียงเครื่องยนต์จากไฟล์จริง สี่ชั้น ซ้อนกันตามความเร็วและเกียร์
var engineLayers = null;

// เครื่องยนต์แบบหลายชั้น ใช้ชุดเสียง A ซึ่งเป็นรถเก๋งเกียร์อัตโนมัติ
// เปลี่ยนชุดได้ที่ ENGINE_SET ที่เดียว
let engineSet = 'a';
function engineSlotName(kind) {
    const set = ENGINE_SETS[engineSet] || ENGINE_SETS.a;
    return set ? set[kind] : `engine-${engineSet}-${kind}`;
}
let engineRig = null;

function getSampleSafe(slot) {
    try { return getSample(slot); } catch { return null; }
}

function startEngineRig(c) {
    if (engineRig) return engineRig;
    const idle = getSampleSafe(engineSlotName('idle'));
    const rev = getSampleSafe(engineSlotName('rev'));
    // ชุดที่มีไฟล์โหลดแยก ใช้ไฟล์โหลดตอนขับจริง ชุดเก่าที่ไม่มีก็ใช้ไฟล์เร่งแทน
    const load = getSampleSafe(engineSlotName('load')) || rev;
    if (!idle && !rev) return null;
    const rig = { idle: null, rev: null, load: null, road: null };
    const make = (buffer) => {
        const src = c.createBufferSource();
        src.buffer = buffer;
        src.loop = true;
        const gain = c.createGain();
        gain.gain.value = 1e-4;
        src.connect(gain);
        gain.connect(master);
        try { src.start(); } catch { /* เริ่มไม่ได้ก็ข้าม */ }
        return { src, gain };
    };
    if (idle) rig.idle = make(idle.buffer);
    if (rev) rig.rev = make(rev.buffer);
    if (load) rig.load = make(load.buffer);
    // ชั้นถนนกับยาง เปิดเฉพาะตอนรถวิ่งจริง
    const road = c.createGain();
    road.gain.value = 1e-4;
    const roadFilter = c.createBiquadFilter();
    roadFilter.type = 'bandpass';
    roadFilter.frequency.value = 800;
    roadFilter.Q.value = 0.7;
    const roadSrc = c.createBufferSource();
    roadSrc.buffer = noise(c);
    roadSrc.loop = true;
    roadSrc.connect(roadFilter);
    roadFilter.connect(road);
    road.connect(master);
    try { roadSrc.start(); } catch { /* เริ่มไม่ได้ก็ข้าม */ }
    rig.road = { gain: road, src: roadSrc, filter: roadFilter };
    engineRig = rig;
    return rig;
}

/** ติดเครื่อง: เล่นเสียงสตาร์ทครั้งเดียว แล้วส่งต่อให้รอบเดินเบา */
export function stopStarter() {
    if (!engineStartSrc) return;
    try { engineStartSrc.stop(); } catch { /* already ended */ }
    engineStartSrc = null;
}

export function beginStarter() {
    const c = ensure();
    if (!c || !master) return;
    stopStarter();
    const sample = getSampleSafe('starter-failed');
    if (!sample) return;
    const source = c.createBufferSource();
    source.buffer = sample.buffer;
    source.connect(master);
    source.onended = () => { source.disconnect(); if (engineStartSrc === source) engineStartSrc = null; };
    source.start(0, 0, Math.min(0.85, sample.buffer.duration));
    engineStartSrc = source;
}

export function ignitionKey(inserted: boolean) {
    const c = ensure();
    if (c && master) playSample(c, master, inserted ? 'ignition-key-in' : 'ignition-key-out', 0.8);
}

function playEngineStart(c) {
    const startSample = getSampleSafe(engineSlotName('start'));
    if (!startSample) return false;
    const src = c.createBufferSource();
    src.buffer = startSample.buffer;
    src.loop = false;
    const gain = c.createGain();
    gain.gain.value = 0.9;
    src.connect(gain);
    gain.connect(master);
    try { src.start(); } catch { return false; }
    engineStartSrc = src;
    if (typeof document !== "undefined") document.documentElement.dataset.engineStart = "file";
    return true;
}

export function stopEngineLayers() {
    if (!engineRig) return;
    for (const part of [engineRig.idle, engineRig.rev, engineRig.load]) {
        if (!part) continue;
        try { part.src.stop(); } catch { /* หยุดไม่ได้ก็ปล่อย */ }
        try { part.gain.disconnect(); } catch { /* ไม่เป็นไร */ }
    }
    if (engineRig.road) {
        try { engineRig.road.src.stop(); } catch { /* ไม่เป็นไร */ }
    }
    engineRig = null;
}

/**
 * สถานะเครื่องยนต์ตามของจริง
 * ดับ = เงียบ, ติดเครื่อง = เสียงสตาร์ทครั้งเดียว, เดินเบา = idle
 * เกียร์ว่างเร่ง = idle + rev (ไม่มีชั้นถนนเลย)  เกียร์ขับและวิ่ง = idle + rev ตามความเร็ว + ชั้นถนน
 * จอดแต่ยังเข้าเกียร์ = idle เท่านั้น ไม่มีชั้นถนน
 */
export function engineLayersTick(kmh, throttle, gear) {
    const c = ctx;
    if (!c || !master) return;
    const rig = startEngineRig(c);
    if (!rig) return;
    const v = Number.isFinite(kmh) ? Math.max(0, Math.min(140, kmh)) : 0;
    const th = Number.isFinite(throttle) ? Math.max(0, Math.min(1, throttle)) : 0;
    const t = c.currentTime;
    const moving = v > 3;
    const inGear = gear === 'D' || gear === 'R';
    const neutralRev = !inGear && th > 0.05;
    let layer = 'idle';
    if (rig.idle) {
        const level = inGear && moving ? 0.34 : 0.6;
        rig.idle.gain.gain.setTargetAtTime(Math.max(0.0001, level), t, 0.12);
        rig.idle.src.playbackRate.setTargetAtTime(0.92 + v / 500, t, 0.15);
    }
    const driving = inGear && moving;
    // ตอนขับใช้ไฟล์โหลด ถ้าไม่มีไฟล์โหลดก็ใช้ไฟล์เร่งตัวเดียวกับตอนเกียร์ว่าง
    const loadNode = rig.load || rig.rev;
    if (rig.rev) {
        const level = neutralRev ? 0.2 + th * 0.7 : 0.0001;
        rig.rev.gain.gain.setTargetAtTime(level, t, 0.1);
        if (neutralRev) {
            rig.rev.src.playbackRate.setTargetAtTime(0.8 + th * 0.9, t, 0.1);
            layer = 'idle+rev-neutral';
        }
    }
    if (loadNode) {
        const level = driving ? 0.22 + th * 0.5 : 0.0001;
        loadNode.gain.gain.setTargetAtTime(level, t, 0.1);
        if (driving) {
            loadNode.src.playbackRate.setTargetAtTime(0.75 + v / 140 + th * 0.25, t, 0.12);
            layer = 'idle+load+road';
        }
    }
    if (rig.road) {
        const roadLevel = inGear && moving ? 0.04 + (v / 140) * 0.18 : 0.0001;
        rig.road.gain.gain.setTargetAtTime(roadLevel, t, 0.15);
        rig.road.filter.frequency.setTargetAtTime(600 + v * 22, t, 0.2);
        if (inGear && moving) layer += '+road';
    }
    if (typeof document !== "undefined") {
        document.documentElement.dataset.engineLayer = layer;
        document.documentElement.dataset.engineSource = 'file';
        document.documentElement.dataset.engineSet = engineSet;
    }
}

/** เสียงตอนเลเวลอัป ใช้ไฟล์ของผู้ใช้ถ้ามี */
export function levelUp() {
    const c = ensure();
    if (!c || !master) return;
    if (hasFile('level-up') && !hasSample('level-up')) return;
    if (playSample(c, master, 'level-up', 1)) {
        if (typeof document !== "undefined") document.documentElement.dataset.levelUp = "file";
        return;
    }
    if (typeof document !== "undefined") document.documentElement.dataset.levelUp = "synth";
    blip(523, 0.14, 'triangle', 0.1);
    blip(659, 0.14, 'triangle', 0.1, 0.14);
    blip(784, 0.2, 'triangle', 0.1, 0.28);
}

/** เสียงตอนปลดล็อกภารกิจชนิดใหม่ ใช้ไฟล์ของผู้ใช้ถ้ามี */
export function missionUnlock() {
    const c = ensure();
    if (!c || !master) return;
    if (playSample(c, master, 'mission-unlock', 1)) return;
    if (hasFile('mission-unlock')) return;
    blip(784, 0.12, 'sine', 0.09);
    blip(1046, 0.16, 'sine', 0.09, 0.12);
}

/** เสียงตอนปลดล็อกความสำเร็จ ใช้ไฟล์ของผู้ใช้ถ้ามี */
export function achievement() {
    const c = ensure();
    if (!c || !master) return;
    if (playSample(c, master, 'achievement-complete', 1)) return;
    if (hasFile('achievement-complete')) return;
    blip(659, 0.12, 'triangle', 0.1);
    blip(880, 0.12, 'triangle', 0.1, 0.12);
    blip(1318, 0.22, 'triangle', 0.1, 0.24);
}

/** เสียงของเมนู จากชุดเสียงที่ให้มา ใช้ทั้งโหมดอ่านหน้าจอและโหมดเสียงพูด */
function menuSound(slot) {
    const c = ensure();
    if (!c || !master) return;
    playSample(c, master, slot, 1);
}
export function uiMove() { menuSound('ui-move'); }
export function uiSelect() { menuSound('ui-select'); }
export function uiOpen() { menuSound('ui-open'); }
export function uiClose() { menuSound('ui-close'); }
export function uiError() { menuSound('ui-error'); }

/** เสียงเครื่องคิดเงินหน้าร้านกาแฟ ใช้ตอนคีย์ออเดอร์เข้าตู้ */
export function posKey() {
    const c = ensure();
    if (!c || !master) return;
    playSample(c, master, 'amb-cafe-pos', 0.85);
}

/** เสียงหยอดเหรียญ ใช้กับตู้กาแฟหยอดเหรียญ */
export function coinInsert() {
    const c = ensure();
    if (!c || !master) return;
    // ไฟล์ของผู้ใช้มาก่อน ถ้าไม่มีค่อยใช้เหรียญจากชุดเสียงที่ให้มา
    if (playSample(c, master, 'coin-insert', 1)) return;
    playSample(c, master, 'vending-coin', 1);
}

/** เสียงกระป๋องหล่นจากตู้ ใช้หลังเครื่องชงจ่ายของออกมา */
export function vendingCan() {
    const c = ensure();
    if (!c || !master) return;
    playSample(c, master, 'vending-can', 0.9);
}

/** เสียงบรรยากาศในอู่ เปิดเฉพาะตอนอยู่ในเมนูอู่ */
var garageLayer = null;
let lockActive = LOCK_ACTIVE;
/** รายชื่อชุดเสียงล็อกที่มีให้เลือก */
export function lockOptionList(): string[] {
    return Object.keys(LOCK_OPTIONS);
}
/** สลับชุดเสียงล็อกไปชุดถัดไป คืนชื่อชุดที่ใช้อยู่ */
export function cycleLockOption(): string {
    const list = lockOptionList();
    const at = list.indexOf(lockActive);
    lockActive = list[(at + 1) % list.length];
    if (typeof document !== 'undefined') document.documentElement.dataset.lockOption = lockActive;
    return lockActive;
}

let restLayer: any = null;
/** เสียงห้องพักรอ เปิดค้างไว้ตอนเปิดเมนูพักผ่อน ปิดเมื่อออกจากเมนู */
export function restBed(on: boolean) {
    const c = ensure();
    if (!c || !master) return;
    if (on) {
        if (restLayer) return;
        const sample = getSampleSafe('amb-rest');
        if (!sample) return;
        const src = c.createBufferSource();
        src.buffer = sample.buffer;
        src.loop = true;
        const gain = c.createGain();
        gain.gain.value = 0.4;
        src.connect(gain);
        gain.connect(master);
        try { src.start(); } catch { /* เริ่มไม่ได้ก็ข้าม */ }
        restLayer = { src, gain };
        if (typeof document !== 'undefined') document.documentElement.dataset.restBed = 'file';
        return;
    }
    if (!restLayer) return;
    try { restLayer.src.stop(); } catch { /* ไม่เป็นไร */ }
    restLayer = null;
    if (typeof document !== 'undefined') document.documentElement.dataset.restBed = 'off';
}

export function garageBed(on) {
    const c = ensure();
    if (!c || !master) return;
    if (on) {
        if (garageLayer) return;
        const tools = getSampleSafe('amb-garage');
        const weld = getSampleSafe('amb-welding');
        if (!tools && !weld) return;
        const layer = {};
        const make = (sample, level) => {
            const src = c.createBufferSource();
            src.buffer = sample.buffer;
            src.loop = true;
            const gain = c.createGain();
            gain.gain.value = level;
            src.connect(gain);
            gain.connect(master);
            try { src.start(); } catch { /* เริ่มไม่ได้ก็ข้าม */ }
            return { src, gain };
        };
        if (tools) layer.tools = make(tools, 0.5);
        if (weld) layer.weld = make(weld, 0.22);
        garageLayer = layer;
        if (typeof document !== "undefined") document.documentElement.dataset.garageBed = "file";
        return;
    }
    if (!garageLayer) return;
    for (const key of Object.keys(garageLayer)) {
        try { garageLayer[key].src.stop(); } catch { /* ไม่เป็นไร */ }
    }
    garageLayer = null;
    if (typeof document !== "undefined") document.documentElement.dataset.garageBed = "off";
}

/** เสียงเครื่องชงกาแฟ ใช้ตอนสั่งกาแฟที่ร้านกาแฟ ก่อนได้แก้ว */
export function coffeeMachine() {
    const c = ensure();
    if (!c || !master) return;
    playSample(c, master, 'coffee-machine', 0.9);
}

/** เสียงตอนจ่ายเงินซื้อของ ใช้ทุกครั้งที่ยืนยันการซื้อ */
export function purchase() {
    const c = ensure();
    if (!c || !master) return;
    if (playSample(c, master, 'ui-purchase', 1)) return;
    if (hasFile('ui-purchase')) return;
    cash();
}

/** เสียงกดตัวเลข ใช้ทุกครั้งที่พิมพ์เลขในช่องตัวเลขหรือเลือกรายการด้วยตัวเลข */
export function numberKey() {
    const c = ensure();
    if (!c || !master) return;
    if (playSample(c, master, 'ui-key-number', 0.8)) return;
    // Never substitute a synthesised tone for a missing recording.
}

/** เสียงยืนยันและเสียงยกเลิก เตรียมไว้ให้ช่องที่ใช้ภายหลัง */
export function uiConfirm() {
    const c = ensure();
    if (!c || !master) return;
    if (playSample(c, master, 'ui-confirm', 0.9)) return;
    if (hasFile('ui-confirm')) return;
    blip(880, 0.08, 'sine', 0.07);
}

export function uiCancel() {
    const c = ensure();
    if (!c || !master) return;
    if (playSample(c, master, 'ui-cancel', 0.9)) return;
    if (hasFile('ui-cancel')) return;
    blip(420, 0.1, 'sine', 0.07);
}

/** เสียงตอนกินหรือดื่มของจากกระเป๋า ใช้ไฟล์ของผู้ใช้ถ้ามี */
export function consume(kind: 'water' | 'coffee' | 'food') {
    const c = ensure();
    if (!c || !master) return;
    if (kind === 'coffee') {
        // ยกแก้วก่อน แล้วค่อยได้ยินเสียงดื่ม
        playSample(c, master, 'drink-cup', 1);
        window.setTimeout(() => {
            try { playSample(c, master, 'drink-coffee', 1); } catch { /* ไม่มีเสียงก็ไม่เป็นไร */ }
        }, 400);
        return;
    }
    const slot = kind === 'water' ? 'drink-water' : 'eat-food';
    playSample(c, master, slot as any, 1);
}

/** เล่นไฟล์เสียงช่องหนึ่งครั้ง ใช้กับเสียงบรรยากาศเฉพาะจุด เช่น ถึงสนามบิน */
export function playSampleAt(context, slot, gain = 1) {
    if (!master) return false;
    return playSample(context, master, slot, gain);
}
