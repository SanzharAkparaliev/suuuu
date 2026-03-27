import { useEffect, useRef } from "react";

/* ── Pentatonic scales per location ── */
const SCALES = {
  sea: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25],
  forest: [293.66, 349.23, 392.0, 440.0, 523.25, 587.33],
  desert: [220.0, 261.63, 293.66, 329.63, 392.0, 440.0],
  space: [164.81, 196.0, 220.0, 246.94, 293.66, 329.63],
};

const REVERB_PROFILES = {
  sea: { duration: 3.2, decay: 2.0, wet: 0.38 },
  forest: { duration: 2.2, decay: 2.4, wet: 0.26 },
  desert: { duration: 1.4, decay: 3.0, wet: 0.14 },
  space: { duration: 4.5, decay: 1.6, wet: 0.52 },
};

const WAVE_GAIN_MAP = { sea: 0.048, forest: 0.024, desert: 0.014, space: 0.009 };

/* ── Generate algorithmic reverb impulse response ── */
function createReverbIR(ctx, duration = 3, decay = 2) {
  const len = Math.floor(ctx.sampleRate * duration);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
  }
  return buf;
}

/* ── Component ── */
function SoundEngine({
  pointer,
  mood,
  location,
  enabled,
  triggerPulse,
  breathingPhase,
}) {
  const ctxRef = useRef(null);
  const nodesRef = useRef(null);
  const lastDingRef = useRef(0);
  const lastNoteRef = useRef(-1);
  const breathOscRef = useRef(null);

  /* ─── Build audio graph ─── */
  useEffect(() => {
    if (!enabled) return;

    if (ctxRef.current) {
      ctxRef.current.resume?.().catch(() => {});
      return;
    }

    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;

    const ctx = new AC();

    // Master output
    const master = ctx.createGain();
    master.gain.value = 0.04;
    master.connect(ctx.destination);

    // Compressor
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -20;
    comp.knee.value = 10;
    comp.ratio.value = 4;
    comp.attack.value = 0.003;
    comp.release.value = 0.15;
    comp.connect(master);

    // Reverb
    const rp = REVERB_PROFILES[location?.id] || REVERB_PROFILES.sea;
    const reverb = ctx.createConvolver();
    reverb.buffer = createReverbIR(ctx, rp.duration, rp.decay);
    const wetGain = ctx.createGain();
    wetGain.gain.value = rp.wet;
    reverb.connect(wetGain);
    wetGain.connect(comp);

    const dryGain = ctx.createGain();
    dryGain.gain.value = 1 - rp.wet;
    dryGain.connect(comp);

    // ── Pad: 4 detuned oscillators ──
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = "lowpass";
    padFilter.frequency.value = 900;
    padFilter.Q.value = 0.7;
    padFilter.connect(dryGain);
    padFilter.connect(reverb);

    const padGain = ctx.createGain();
    padGain.gain.value = 0.028;
    padGain.connect(padFilter);

    const pads = [];
    const padConfigs = [
      { type: "sine", freq: 220 },
      { type: "sine", freq: 221.8 },
      { type: "triangle", freq: 330 },
      { type: "sine", freq: 440.5 },
    ];

    for (const cfg of padConfigs) {
      const osc = ctx.createOscillator();
      osc.type = cfg.type;
      osc.frequency.value = cfg.freq;
      if (cfg.freq > 400) {
        const g = ctx.createGain();
        g.gain.value = 0.35;
        osc.connect(g);
        g.connect(padGain);
      } else {
        osc.connect(padGain);
      }
      pads.push(osc);
    }

    // Pad LFO → filter cutoff
    const padLfo = ctx.createOscillator();
    padLfo.type = "sine";
    padLfo.frequency.value = 0.1;
    const padLfoGain = ctx.createGain();
    padLfoGain.gain.value = 220;
    padLfo.connect(padLfoGain);
    padLfoGain.connect(padFilter.frequency);

    // ── Wave noise (stereo) ──
    const noiseBuf = ctx.createBuffer(2, ctx.sampleRate * 4, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = noiseBuf.getChannelData(ch);
      for (let i = 0; i < d.length; i++) {
        d[i] = Math.random() * 2 - 1;
      }
    }

    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuf;
    noise.loop = true;

    const waveFilter = ctx.createBiquadFilter();
    waveFilter.type = "bandpass";
    waveFilter.frequency.value = 420;
    waveFilter.Q.value = 0.5;

    const waveFilter2 = ctx.createBiquadFilter();
    waveFilter2.type = "lowpass";
    waveFilter2.frequency.value = 1200;

    const waveGain = ctx.createGain();
    waveGain.gain.value = 0.025;

    noise.connect(waveFilter);
    waveFilter.connect(waveFilter2);
    waveFilter2.connect(waveGain);
    waveGain.connect(dryGain);
    waveGain.connect(reverb);

    const waveLfo = ctx.createOscillator();
    waveLfo.type = "sine";
    waveLfo.frequency.value = 0.07;
    const waveLfoGain = ctx.createGain();
    waveLfoGain.gain.value = 200;
    waveLfo.connect(waveLfoGain);
    waveLfoGain.connect(waveFilter.frequency);

    // Secondary wave LFO for subtle movement
    const waveLfo2 = ctx.createOscillator();
    waveLfo2.type = "triangle";
    waveLfo2.frequency.value = 0.03;
    const waveLfo2Gain = ctx.createGain();
    waveLfo2Gain.gain.value = 300;
    waveLfo2.connect(waveLfo2Gain);
    waveLfo2Gain.connect(waveFilter2.frequency);

    // ── Sub bass ──
    const sub = ctx.createOscillator();
    sub.type = "sine";
    sub.frequency.value = 55;
    const subGain = ctx.createGain();
    subGain.gain.value = 0.007;
    const subFilter = ctx.createBiquadFilter();
    subFilter.type = "lowpass";
    subFilter.frequency.value = 80;
    sub.connect(subFilter);
    subFilter.connect(subGain);
    subGain.connect(dryGain);

    // ── Start everything ──
    pads.forEach((o) => o.start());
    padLfo.start();
    noise.start();
    waveLfo.start();
    waveLfo2.start();
    sub.start();

    ctxRef.current = ctx;
    nodesRef.current = {
      master,
      comp,
      reverb,
      wetGain,
      dryGain,
      padFilter,
      padGain,
      pads,
      padLfo,
      padLfoGain,
      noise,
      waveFilter,
      waveFilter2,
      waveGain,
      waveLfo,
      waveLfoGain,
      waveLfo2,
      waveLfo2Gain,
      sub,
      subGain,
      subFilter,
    };

    // Unlock on first interaction
    const unlock = () => ctx.resume?.().catch(() => {});
    window.addEventListener("click", unlock, { passive: true });
    window.addEventListener("touchstart", unlock, { passive: true });
    unlock();

    return () => {
      window.removeEventListener("click", unlock);
      window.removeEventListener("touchstart", unlock);
      try {
        pads.forEach((o) => o.stop());
        padLfo.stop();
        noise.stop();
        waveLfo.stop();
        waveLfo2.stop();
        sub.stop();
        ctx.close();
      } catch {
        // ignore
      }
      ctxRef.current = null;
      nodesRef.current = null;
    };
  }, [enabled]);

  /* ─── Update reverb when location changes ─── */
  useEffect(() => {
    if (!ctxRef.current || !nodesRef.current || !location) return;
    const n = nodesRef.current;
    const ctx = ctxRef.current;
    const rp = REVERB_PROFILES[location.id] || REVERB_PROFILES.sea;

    try {
      n.reverb.buffer = createReverbIR(ctx, rp.duration, rp.decay);
    } catch {
      // ignore
    }

    const now = ctx.currentTime;
    n.wetGain.gain.cancelScheduledValues(now);
    n.dryGain.gain.cancelScheduledValues(now);
    n.wetGain.gain.linearRampToValueAtTime(rp.wet, now + 0.5);
    n.dryGain.gain.linearRampToValueAtTime(1 - rp.wet, now + 0.5);
  }, [location?.id]);

  /* ─── React to pointer / mood / location ─── */
  useEffect(() => {
    if (!enabled || !ctxRef.current || !nodesRef.current) return;
    if (!mood || !location?.theme) return;

    const ctx = ctxRef.current;
    const n = nodesRef.current;
    const now = ctx.currentTime;

    ctx.resume?.().catch(() => {});

    const x = (pointer?.x ?? 50) / 100;
    const y = (pointer?.y ?? 50) / 100;
    const [base1, base2] = location.theme.ambient || [220, 330];
    const filterBase = location.theme.filter ?? 900;
    const speed = mood.speed ?? 1;
    const gain = mood.gain ?? 0.03;
    const T = 0.18;

    // Pad frequencies – smooth ramp
    const f1 = base1 + x * 80 - y * 20;
    const f3 = base2 + x * 100 + y * 15;

    n.pads[0].frequency.cancelScheduledValues(now);
    n.pads[1].frequency.cancelScheduledValues(now);
    n.pads[2].frequency.cancelScheduledValues(now);
    n.pads[3].frequency.cancelScheduledValues(now);

    n.pads[0].frequency.linearRampToValueAtTime(f1, now + T);
    n.pads[1].frequency.linearRampToValueAtTime(f1 + 1.8, now + T);
    n.pads[2].frequency.linearRampToValueAtTime(f3, now + T);
    n.pads[3].frequency.linearRampToValueAtTime(f3 * 2 + 0.5, now + T);

    // Filter
    n.padFilter.frequency.cancelScheduledValues(now);
    n.padFilter.frequency.linearRampToValueAtTime(
      filterBase + y * 600,
      now + T,
    );

    // Pad gain
    n.padGain.gain.cancelScheduledValues(now);
    n.padGain.gain.linearRampToValueAtTime(gain + x * 0.008, now + T);

    // Pad LFO speed
    n.padLfo.frequency.cancelScheduledValues(now);
    n.padLfo.frequency.linearRampToValueAtTime(0.05 + speed * 0.1, now + T);

    // Sub bass
    n.sub.frequency.cancelScheduledValues(now);
    n.sub.frequency.linearRampToValueAtTime(Math.max(30, f1 / 4), now + T);

    // Wave noise
    const wb = WAVE_GAIN_MAP[location.id] ?? 0.02;
    const wf = location.id === "sea" ? 480 : 380;

    n.waveFilter.frequency.cancelScheduledValues(now);
    n.waveGain.gain.cancelScheduledValues(now);
    n.waveLfo.frequency.cancelScheduledValues(now);

    n.waveFilter.frequency.linearRampToValueAtTime(
      wf + x * 220 + (1 - y) * 160,
      now + 0.25,
    );
    n.waveGain.gain.linearRampToValueAtTime(wb + (1 - y) * 0.008, now + 0.25);
    n.waveLfo.frequency.linearRampToValueAtTime(
      0.05 + speed * 0.06,
      now + 0.25,
    );
  }, [pointer, mood, location, enabled]);

  /* ─── Musical dings on interaction ─── */
  useEffect(() => {
    if (
      !enabled ||
      !ctxRef.current ||
      !nodesRef.current ||
      !triggerPulse ||
      !location ||
      !mood
    )
      return;

    const nowMs = performance.now();
    if (nowMs - lastDingRef.current < 160) return;
    lastDingRef.current = nowMs;

    const ctx = ctxRef.current;
    const n = nodesRef.current;
    const now = ctx.currentTime;
    const x = (pointer?.x ?? 50) / 100;
    const y = (pointer?.y ?? 50) / 100;
    const speed = mood.speed ?? 1;
    const moodGain = mood.gain ?? 0.03;

    const scale = SCALES[location.id] || SCALES.sea;

    // Pick note, avoid repeating same
    let idx = Math.floor(Math.random() * scale.length);
    if (idx === lastNoteRef.current && scale.length > 1) {
      idx = (idx + 1 + Math.floor(Math.random() * (scale.length - 1))) % scale.length;
    }
    lastNoteRef.current = idx;

    const freq = scale[idx] * (y > 0.6 ? 0.5 : 1);
    const peak = Math.min(0.16, 0.06 + moodGain * 0.5);
    const dur = Math.max(0.25, 0.35 + (1 - speed) * 0.12);

    // Pan
    const pan = ctx.createStereoPanner();
    pan.pan.value = Math.max(-1, Math.min(1, x * 2 - 1));

    // Main tone
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.88, now + dur);

    const oscGain = ctx.createGain();
    oscGain.gain.setValueAtTime(0.001, now);
    oscGain.gain.exponentialRampToValueAtTime(peak, now + 0.008);
    oscGain.gain.setTargetAtTime(peak * 0.2, now + 0.06, dur * 0.25);
    oscGain.gain.setTargetAtTime(0.001, now + dur * 0.6, dur * 0.2);

    osc.connect(oscGain);
    oscGain.connect(pan);
    pan.connect(n.dryGain);
    pan.connect(n.reverb);

    // Shimmer (octave + fifth above)
    const shimmer = ctx.createOscillator();
    shimmer.type = "triangle";
    shimmer.frequency.setValueAtTime(freq * 3, now);
    shimmer.frequency.exponentialRampToValueAtTime(freq * 2.5, now + dur * 0.5);

    const shimGain = ctx.createGain();
    shimGain.gain.setValueAtTime(0.001, now);
    shimGain.gain.exponentialRampToValueAtTime(peak * 0.08, now + 0.015);
    shimGain.gain.setTargetAtTime(0.001, now + 0.08, dur * 0.15);

    shimmer.connect(shimGain);
    shimGain.connect(n.reverb);

    // Second harmonic
    const harm = ctx.createOscillator();
    harm.type = "sine";
    harm.frequency.setValueAtTime(freq * 2, now);
    harm.frequency.exponentialRampToValueAtTime(freq * 1.8, now + dur * 0.4);

    const harmGain = ctx.createGain();
    harmGain.gain.setValueAtTime(0.001, now);
    harmGain.gain.exponentialRampToValueAtTime(peak * 0.12, now + 0.01);
    harmGain.gain.setTargetAtTime(0.001, now + 0.1, dur * 0.18);

    harm.connect(harmGain);
    harmGain.connect(pan);

    // Water splash noise
    const splashLen = Math.floor(ctx.sampleRate * 0.06);
    const sBuf = ctx.createBuffer(1, splashLen, ctx.sampleRate);
    const sData = sBuf.getChannelData(0);
    for (let i = 0; i < splashLen; i++) {
      sData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / splashLen, 1.5) * 0.25;
    }

    const splash = ctx.createBufferSource();
    splash.buffer = sBuf;
    const splashF = ctx.createBiquadFilter();
    splashF.type = "bandpass";
    splashF.frequency.value = freq * 2.5 + x * 400;
    splashF.Q.value = 1.2;
    const splashG = ctx.createGain();
    splashG.gain.setValueAtTime(0.001, now);
    splashG.gain.exponentialRampToValueAtTime(peak * 0.2, now + 0.004);
    splashG.gain.setTargetAtTime(0.001, now + 0.02, 0.02);

    splash.connect(splashF);
    splashF.connect(splashG);
    splashG.connect(n.reverb);

    // Space shimmer extra
    if (location.id === "space") {
      const s2 = ctx.createOscillator();
      s2.type = "sine";
      s2.frequency.setValueAtTime(freq * 4, now);
      s2.frequency.exponentialRampToValueAtTime(freq * 3, now + 0.18);
      const s2g = ctx.createGain();
      s2g.gain.setValueAtTime(0.001, now);
      s2g.gain.exponentialRampToValueAtTime(0.015 + moodGain * 0.12, now + 0.02);
      s2g.gain.setTargetAtTime(0.001, now + 0.06, 0.06);
      s2.connect(s2g);
      s2g.connect(n.reverb);
      s2.start(now);
      s2.stop(now + 0.25);
    }

    // Forest chirp
    if (location.id === "forest") {
      const chirp = ctx.createOscillator();
      chirp.type = "sine";
      chirp.frequency.setValueAtTime(freq * 3.2, now + 0.05);
      chirp.frequency.exponentialRampToValueAtTime(freq * 2.6, now + 0.12);
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.001, now + 0.05);
      cg.gain.exponentialRampToValueAtTime(peak * 0.06, now + 0.06);
      cg.gain.setTargetAtTime(0.001, now + 0.1, 0.03);
      chirp.connect(cg);
      cg.connect(n.reverb);
      chirp.start(now + 0.05);
      chirp.stop(now + 0.2);
    }

    osc.start(now);
    osc.stop(now + dur + 0.1);
    shimmer.start(now);
    shimmer.stop(now + dur * 0.6);
    harm.start(now);
    harm.stop(now + dur * 0.5);
    splash.start(now);
    splash.stop(now + 0.07);
  }, [triggerPulse, pointer, enabled, location, mood]);

  /* ─── Breathing audio cues ─── */
  useEffect(() => {
    if (!enabled || !ctxRef.current || !nodesRef.current || !breathingPhase) {
      // Clean up any active breathing oscillator
      if (breathOscRef.current) {
        try {
          breathOscRef.current.osc.stop();
        } catch {
          // ignore
        }
        breathOscRef.current = null;
      }
      return;
    }

    const ctx = ctxRef.current;
    const n = nodesRef.current;
    const now = ctx.currentTime;

    // Stop previous
    if (breathOscRef.current) {
      try {
        const prev = breathOscRef.current;
        prev.gain.gain.setTargetAtTime(0.001, now, 0.1);
        prev.osc.stop(now + 0.5);
      } catch {
        // ignore
      }
    }

    if (breathingPhase === "pause") {
      breathOscRef.current = null;
      return;
    }

    const scale = SCALES[location?.id] || SCALES.sea;
    const rootFreq = scale[0] || 261;

    const osc = ctx.createOscillator();
    osc.type = "sine";
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 600;

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(n.reverb);

    if (breathingPhase === "inhale") {
      osc.frequency.setValueAtTime(rootFreq * 0.5, now);
      osc.frequency.linearRampToValueAtTime(rootFreq, now + 3.8);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.018, now + 2);
      gain.gain.linearRampToValueAtTime(0.015, now + 3.8);
    } else if (breathingPhase === "hold") {
      osc.frequency.setValueAtTime(rootFreq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.012, now + 0.5);
    } else if (breathingPhase === "exhale") {
      osc.frequency.setValueAtTime(rootFreq, now);
      osc.frequency.linearRampToValueAtTime(rootFreq * 0.5, now + 5.5);
      gain.gain.setValueAtTime(0.015, now);
      gain.gain.linearRampToValueAtTime(0.001, now + 5.5);
    }

    osc.start(now);
    osc.stop(now + 8);

    breathOscRef.current = { osc, gain };
  }, [breathingPhase, enabled, location?.id]);

  /* ─── Mute/unmute ─── */
  useEffect(() => {
    if (!ctxRef.current || !nodesRef.current) return;
    const now = ctxRef.current.currentTime;

    if (!enabled) {
      nodesRef.current.master.gain.cancelScheduledValues(now);
      nodesRef.current.master.gain.linearRampToValueAtTime(0.001, now + 0.3);
    } else {
      nodesRef.current.master.gain.cancelScheduledValues(now);
      nodesRef.current.master.gain.linearRampToValueAtTime(0.04, now + 0.3);
    }
  }, [enabled]);

  return null;
}

export default SoundEngine;
