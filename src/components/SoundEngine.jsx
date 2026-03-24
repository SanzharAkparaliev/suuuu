import { useEffect, useRef, useState } from "react";

function SoundEngine({ pointer, mood, enabled, triggerPulse }) {
  const audioContextRef = useRef(null);
  const masterGainRef = useRef(null);
  const osc1Ref = useRef(null);
  const osc2Ref = useRef(null);
  const lfoRef = useRef(null);
  const lfoGainRef = useRef(null);
  const filterRef = useRef(null);

  const lastDingTimeRef = useRef(0);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    if (!enabled || started) return;

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    const ctx = new AudioContextClass();

    const masterGain = ctx.createGain();
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();

    osc1.type = "sine";
    osc2.type = "triangle";
    lfo.type = "sine";
    filter.type = "lowpass";

    osc1.frequency.value = 220;
    osc2.frequency.value = 330;
    lfo.frequency.value = 0.18;

    lfoGain.gain.value = 12;
    masterGain.gain.value = 0.03;
    filter.frequency.value = 900;
    filter.Q.value = 1;

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(masterGain);
    masterGain.connect(ctx.destination);

    lfo.connect(lfoGain);
    lfoGain.connect(osc1.frequency);
    lfoGain.connect(osc2.frequency);

    osc1.start();
    osc2.start();
    lfo.start();

    audioContextRef.current = ctx;
    masterGainRef.current = masterGain;
    osc1Ref.current = osc1;
    osc2Ref.current = osc2;
    lfoRef.current = lfo;
    lfoGainRef.current = lfoGain;
    filterRef.current = filter;

    setStarted(true);

    return () => {
      try {
        osc1.stop();
        osc2.stop();
        lfo.stop();
        ctx.close();
      } catch {
        // ignore
      }
    };
  }, [enabled, started]);

  useEffect(() => {
    if (!enabled) return;
    if (!audioContextRef.current || !osc1Ref.current || !osc2Ref.current) return;

    const ctx = audioContextRef.current;
    const now = ctx.currentTime;

    const x = pointer.x / 100;
    const y = pointer.y / 100;

    const moodConfig = {
      calm: { base1: 180, base2: 240, gain: 0.025, filter: 700, lfo: 0.12 },
      anxious: { base1: 150, base2: 210, gain: 0.02, filter: 550, lfo: 0.08 },
      energetic: { base1: 240, base2: 340, gain: 0.04, filter: 1400, lfo: 0.28 },
      dreamy: { base1: 200, base2: 300, gain: 0.03, filter: 1000, lfo: 0.16 },
    };

    const config = moodConfig[mood.id] || moodConfig.dreamy;

    const freq1 = config.base1 + x * 180 - y * 40;
    const freq2 = config.base2 + x * 220 + y * 30;
    const gain = config.gain + x * 0.01;
    const filterFreq = config.filter + y * 1200;

    osc1Ref.current.frequency.cancelScheduledValues(now);
    osc2Ref.current.frequency.cancelScheduledValues(now);
    masterGainRef.current.gain.cancelScheduledValues(now);
    filterRef.current.frequency.cancelScheduledValues(now);
    lfoRef.current.frequency.cancelScheduledValues(now);

    osc1Ref.current.frequency.linearRampToValueAtTime(freq1, now + 0.15);
    osc2Ref.current.frequency.linearRampToValueAtTime(freq2, now + 0.15);
    masterGainRef.current.gain.linearRampToValueAtTime(gain, now + 0.2);
    filterRef.current.frequency.linearRampToValueAtTime(filterFreq, now + 0.2);
    lfoRef.current.frequency.linearRampToValueAtTime(config.lfo, now + 0.2);
  }, [pointer, mood, enabled]);

  useEffect(() => {
    if (!enabled || !audioContextRef.current) return;
    if (!triggerPulse) return;

    const nowMs = performance.now();
    if (nowMs - lastDingTimeRef.current < 140) return;
    lastDingTimeRef.current = nowMs;

    const ctx = audioContextRef.current;
    const now = ctx.currentTime;

    const x = pointer.x / 100;
    const y = pointer.y / 100;

    const dingOsc = ctx.createOscillator();
    const dingGain = ctx.createGain();
    const dingFilter = ctx.createBiquadFilter();

    dingOsc.type = "sine";
    dingFilter.type = "bandpass";
    dingFilter.frequency.value = 1200 + x * 1200;
    dingFilter.Q.value = 3;

    const moodPitch = {
      calm: 740,
      anxious: 620,
      energetic: 920,
      dreamy: 820,
    };

    const base = moodPitch[mood.id] || 820;
    const freq = base + x * 260 - y * 120;

    dingOsc.frequency.setValueAtTime(freq, now);
    dingOsc.frequency.exponentialRampToValueAtTime(freq * 1.6, now + 0.06);

    dingGain.gain.setValueAtTime(0.0001, now);
    dingGain.gain.exponentialRampToValueAtTime(0.12, now + 0.02);
    dingGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);

    dingOsc.connect(dingFilter);
    dingFilter.connect(dingGain);
    dingGain.connect(ctx.destination);

    dingOsc.start(now);
    dingOsc.stop(now + 0.4);
  }, [triggerPulse, pointer, mood, enabled]);

  useEffect(() => {
    if (!audioContextRef.current || !masterGainRef.current) return;

    const ctx = audioContextRef.current;
    const now = ctx.currentTime;

    if (!enabled) {
      masterGainRef.current.gain.linearRampToValueAtTime(0.0001, now + 0.2);
    }
  }, [enabled]);

  return null;
}

export default SoundEngine;