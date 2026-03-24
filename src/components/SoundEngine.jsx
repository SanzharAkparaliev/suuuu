import { useEffect, useRef, useState } from "react";

function SoundEngine({ pointer, mood, location, enabled, triggerPulse }) {
  const audioContextRef = useRef(null);
  const masterGainRef = useRef(null);
  const osc1Ref = useRef(null);
  const osc2Ref = useRef(null);
  const filterRef = useRef(null);
  const lfoRef = useRef(null);
  const lfoGainRef = useRef(null);
  const lastDingTimeRef = useRef(0);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    if (!enabled || started) return;

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    const ctx = new AudioContextClass();
    const masterGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();

    osc1.type = "sine";
    osc2.type = "triangle";
    filter.type = "lowpass";
    lfo.type = "sine";

    masterGain.gain.value = 0.0001;
    filter.frequency.value = 1000;
    filter.Q.value = 1;
    lfo.frequency.value = 0.16;
    lfoGain.gain.value = 10;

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
    filterRef.current = filter;
    osc1Ref.current = osc1;
    osc2Ref.current = osc2;
    lfoRef.current = lfo;
    lfoGainRef.current = lfoGain;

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
    if (!enabled || !audioContextRef.current) return;

    const ctx = audioContextRef.current;
    const now = ctx.currentTime;

    const x = pointer.x / 100;
    const y = pointer.y / 100;

    const [base1, base2] = location.theme.ambient;
    const freq1 = base1 + x * 120 - y * 25;
    const freq2 = base2 + x * 150 + y * 20;

    osc1Ref.current.frequency.cancelScheduledValues(now);
    osc2Ref.current.frequency.cancelScheduledValues(now);
    filterRef.current.frequency.cancelScheduledValues(now);
    masterGainRef.current.gain.cancelScheduledValues(now);
    lfoRef.current.frequency.cancelScheduledValues(now);

    osc1Ref.current.frequency.linearRampToValueAtTime(freq1, now + 0.15);
    osc2Ref.current.frequency.linearRampToValueAtTime(freq2, now + 0.15);
    filterRef.current.frequency.linearRampToValueAtTime(location.theme.filter + y * 800, now + 0.15);
    masterGainRef.current.gain.linearRampToValueAtTime(mood.gain + x * 0.01, now + 0.15);
    lfoRef.current.frequency.linearRampToValueAtTime(0.08 + mood.speed * 0.12, now + 0.15);
  }, [pointer, mood, location, enabled]);

  useEffect(() => {
    if (!enabled || !audioContextRef.current || !triggerPulse) return;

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
    const pan = ctx.createStereoPanner();

    dingOsc.type = location.id === "space" ? "triangle" : "sine";
    dingFilter.type = "bandpass";
    dingFilter.frequency.value = location.theme.ding + x * 500;
    dingFilter.Q.value = 3;
    pan.pan.value = x * 2 - 1;

    const freq = location.theme.ding + x * 180 - y * 100;

    dingOsc.frequency.setValueAtTime(freq, now);
    dingOsc.frequency.exponentialRampToValueAtTime(freq * 1.4, now + 0.06);

    dingGain.gain.setValueAtTime(0.0001, now);
    dingGain.gain.exponentialRampToValueAtTime(0.12, now + 0.02);
    dingGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);

    dingOsc.connect(dingFilter);
    dingFilter.connect(pan);
    pan.connect(dingGain);
    dingGain.connect(ctx.destination);

    dingOsc.start(now);
    dingOsc.stop(now + 0.35);
  }, [triggerPulse, pointer, enabled, location]);

  useEffect(() => {
    if (!audioContextRef.current || !masterGainRef.current) return;
    const now = audioContextRef.current.currentTime;

    if (!enabled) {
      masterGainRef.current.gain.linearRampToValueAtTime(0.0001, now + 0.2);
    }
  }, [enabled]);

  return null;
}

export default SoundEngine;