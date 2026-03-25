import { useEffect, useRef } from "react";

function SoundEngine({ pointer, mood, location, enabled, triggerPulse }) {
  const audioContextRef = useRef(null);
  const masterGainRef = useRef(null);
  const osc1Ref = useRef(null);
  const osc2Ref = useRef(null);
  const filterRef = useRef(null);
  const lfoRef = useRef(null);
  const lfoGainRef = useRef(null);
  const waveNoiseRef = useRef(null);
  const waveFilterRef = useRef(null);
  const waveGainRef = useRef(null);
  const waveLfoRef = useRef(null);
  const waveLfoGainRef = useRef(null);
  const lastDingTimeRef = useRef(0);

  useEffect(() => {
    if (!enabled) return;

    if (audioContextRef.current) {
      try {
        audioContextRef.current.resume?.();
      } catch {
        // ignore
      }
      return;
    }

    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    const ctx = new AudioContextClass();

    const masterGain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();

    const waveNoise = ctx.createBufferSource();
    const waveFilter = ctx.createBiquadFilter();
    const waveGain = ctx.createGain();
    const waveLfo = ctx.createOscillator();
    const waveLfoGain = ctx.createGain();

    const noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const noiseData = noiseBuffer.getChannelData(0);

    for (let i = 0; i < noiseData.length; i += 1) {
      noiseData[i] = Math.random() * 2 - 1;
    }

    osc1.type = "sine";
    osc2.type = "triangle";
    filter.type = "lowpass";
    lfo.type = "sine";

    waveFilter.type = "bandpass";
    waveLfo.type = "sine";
    waveNoise.buffer = noiseBuffer;
    waveNoise.loop = true;

    // Баштапкы үндү угуларлык кылдык
masterGain.gain.value = 0.028;
    filter.frequency.value = 1000;
    filter.Q.value = 1;

    lfo.frequency.value = 0.16;
    lfoGain.gain.value = 10;

    waveFilter.frequency.value = 420;
    waveFilter.Q.value = 0.7;
    waveGain.gain.value = 0.02;

    waveLfo.frequency.value = 0.11;
    waveLfoGain.gain.value = 160;

    osc1.connect(filter);
    osc2.connect(filter);
    filter.connect(masterGain);
    masterGain.connect(ctx.destination);

    lfo.connect(lfoGain);
    lfoGain.connect(osc1.frequency);
    lfoGain.connect(osc2.frequency);

    waveNoise.connect(waveFilter);
    waveFilter.connect(waveGain);
    waveGain.connect(ctx.destination);

    waveLfo.connect(waveLfoGain);
    waveLfoGain.connect(waveFilter.frequency);

    osc1.start();
    osc2.start();
    lfo.start();
    waveNoise.start();
    waveLfo.start();

    audioContextRef.current = ctx;
    masterGainRef.current = masterGain;
    filterRef.current = filter;
    osc1Ref.current = osc1;
    osc2Ref.current = osc2;
    lfoRef.current = lfo;
    lfoGainRef.current = lfoGain;
    waveNoiseRef.current = waveNoise;
    waveFilterRef.current = waveFilter;
    waveGainRef.current = waveGain;
    waveLfoRef.current = waveLfo;
    waveLfoGainRef.current = waveLfoGain;

    const unlock = async () => {
      try {
        if (ctx.state === "suspended") {
          await ctx.resume();
        }
      } catch {
        // ignore
      }
    };

    window.addEventListener("click", unlock, { passive: true });
    window.addEventListener("touchstart", unlock, { passive: true });

    unlock();

    return () => {
      window.removeEventListener("click", unlock);
      window.removeEventListener("touchstart", unlock);

      try {
        osc1.stop();
        osc2.stop();
        lfo.stop();
        waveNoise.stop();
        waveLfo.stop();
        ctx.close();
      } catch {
        // ignore
      }

      audioContextRef.current = null;
      masterGainRef.current = null;
      filterRef.current = null;
      osc1Ref.current = null;
      osc2Ref.current = null;
      lfoRef.current = null;
      lfoGainRef.current = null;
      waveNoiseRef.current = null;
      waveFilterRef.current = null;
      waveGainRef.current = null;
      waveLfoRef.current = null;
      waveLfoGainRef.current = null;
    };
  }, [enabled]);

  useEffect(() => {
    if (!enabled || !audioContextRef.current) return;
    if (!mood || !location?.theme) return;

    const ctx = audioContextRef.current;
    const now = ctx.currentTime;

    if (
      !osc1Ref.current ||
      !osc2Ref.current ||
      !filterRef.current ||
      !masterGainRef.current ||
      !lfoRef.current ||
      !waveFilterRef.current ||
      !waveGainRef.current ||
      !waveLfoRef.current
    ) {
      return;
    }

    try {
      ctx.resume();
    } catch {
      // ignore
    }

    const x = (pointer?.x ?? 50) / 100;
    const y = (pointer?.y ?? 50) / 100;

    const ambient = location.theme.ambient || [220, 330];
    const base1 = ambient[0] ?? 220;
    const base2 = ambient[1] ?? 330;

    const filterBase = location.theme.filter ?? 900;

    const freq1 = base1 + x * 120 - y * 25;
    const freq2 = base2 + x * 150 + y * 20;

    osc1Ref.current.frequency.cancelScheduledValues(now);
    osc2Ref.current.frequency.cancelScheduledValues(now);
    filterRef.current.frequency.cancelScheduledValues(now);
    masterGainRef.current.gain.cancelScheduledValues(now);
    lfoRef.current.frequency.cancelScheduledValues(now);
    waveFilterRef.current.frequency.cancelScheduledValues(now);
    waveGainRef.current.gain.cancelScheduledValues(now);
    waveLfoRef.current.frequency.cancelScheduledValues(now);

    osc1Ref.current.frequency.linearRampToValueAtTime(freq1, now + 0.15);
    osc2Ref.current.frequency.linearRampToValueAtTime(freq2, now + 0.15);
    filterRef.current.frequency.linearRampToValueAtTime(
      filterBase + y * 800,
      now + 0.15,
    );
    masterGainRef.current.gain.linearRampToValueAtTime(
      (mood.gain ?? 0.035) + x * 0.01,
      now + 0.15,
    );
    lfoRef.current.frequency.linearRampToValueAtTime(
      0.08 + (mood.speed ?? 1) * 0.12,
      now + 0.15,
    );

    const locationWaveGain = {
      sea: 0.055,
      forest: 0.028,
      desert: 0.018,
      space: 0.012,
    };

    const waveBase = locationWaveGain[location.id] ?? 0.02;
    const waveDynamic = waveBase + (1 - y) * 0.01 + x * 0.005;
    const waveFilterBase = location.id === "sea" ? 460 : 360;

    waveFilterRef.current.frequency.linearRampToValueAtTime(
      waveFilterBase + x * 240 + (1 - y) * 180,
      now + 0.2,
    );
    waveGainRef.current.gain.linearRampToValueAtTime(waveDynamic, now + 0.2);
    waveLfoRef.current.frequency.linearRampToValueAtTime(
      0.08 + (mood.speed ?? 1) * 0.06,
      now + 0.2,
    );
  }, [pointer, mood, location, enabled]);

useEffect(() => {
  if (!enabled || !audioContextRef.current || !triggerPulse || !location || !mood) {
    return;
  }

  const nowMs = performance.now();
  if (nowMs - lastDingTimeRef.current < 180) return;
  lastDingTimeRef.current = nowMs;

  const ctx = audioContextRef.current;
  const now = ctx.currentTime;
  const x = (pointer?.x ?? 50) / 100;
  const y = (pointer?.y ?? 50) / 100;

  const moodSpeed = mood.speed ?? 1;
  const moodGain = mood.gain ?? 0.03;

  const locationProfiles = {
    sea: {
      oscType: "sine",
      startFreq: location.theme.ding ?? 860,
      midRatio: 0.42,
      endRatio: 0.2,
      dropPeak: 0.2,
      splashPeak: 0.05,
      duration: 0.22,
      noiseFilter: 1400,
      filterType: "lowpass",
    },
    forest: {
      oscType: "triangle",
      startFreq: location.theme.ding ?? 720,
      midRatio: 0.5,
      endRatio: 0.26,
      dropPeak: 0.12,
      splashPeak: 0.025,
      duration: 0.18,
      noiseFilter: 1800,
      filterType: "bandpass",
    },
    desert: {
      oscType: "triangle",
      startFreq: location.theme.ding ?? 640,
      midRatio: 0.46,
      endRatio: 0.22,
      dropPeak: 0.08,
      splashPeak: 0.012,
      duration: 0.12,
      noiseFilter: 2400,
      filterType: "highpass",
    },
    space: {
      oscType: "sine",
      startFreq: location.theme.ding ?? 980,
      midRatio: 0.58,
      endRatio: 0.3,
      dropPeak: 0.1,
      splashPeak: 0.018,
      duration: 0.26,
      noiseFilter: 2000,
      filterType: "bandpass",
    },
  };

  const profile = locationProfiles[location.id] ?? locationProfiles.sea;

  const dropOsc = ctx.createOscillator();
  const dropGain = ctx.createGain();
  const dropFilter = ctx.createBiquadFilter();
  const dropPan = ctx.createStereoPanner();

  dropOsc.type = profile.oscType;
  dropFilter.type = profile.filterType;
  dropPan.pan.value = x * 2 - 1;

  const startFreq = profile.startFreq + (1 - y) * 120 + x * 40 + moodSpeed * 30;
  const midFreq = startFreq * profile.midRatio;
  const endFreq = startFreq * profile.endRatio;

  const duration = Math.max(0.1, profile.duration + (moodSpeed - 1) * 0.06);
  const peakGain = Math.min(0.26, profile.dropPeak + moodGain * 0.8);

  dropFilter.frequency.value = (location.theme.filter ?? 1000) + (1 - y) * 300;

  dropOsc.frequency.setValueAtTime(startFreq, now);
  dropOsc.frequency.exponentialRampToValueAtTime(midFreq, now + 0.04);
  dropOsc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);

  dropGain.gain.setValueAtTime(0.0001, now);
  dropGain.gain.exponentialRampToValueAtTime(peakGain, now + 0.01);
  dropGain.gain.exponentialRampToValueAtTime(peakGain * 0.25, now + 0.05);
  dropGain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  dropOsc.connect(dropFilter);
  dropFilter.connect(dropPan);
  dropPan.connect(dropGain);
  dropGain.connect(ctx.destination);

  const splash = ctx.createBufferSource();
  const splashBuffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.12), ctx.sampleRate);
  const splashData = splashBuffer.getChannelData(0);

  for (let i = 0; i < splashData.length; i += 1) {
    const fade = 1 - i / splashData.length;
    splashData[i] = (Math.random() * 2 - 1) * fade * 0.35;
  }

  const splashFilter = ctx.createBiquadFilter();
  const splashGain = ctx.createGain();

  splash.buffer = splashBuffer;
  splashFilter.type = "bandpass";
  splashFilter.frequency.value = profile.noiseFilter + x * 300;

  const splashPeak = Math.min(0.08, profile.splashPeak + moodGain * 0.2);

  splashGain.gain.setValueAtTime(0.0001, now);
  splashGain.gain.exponentialRampToValueAtTime(splashPeak, now + 0.008);
  splashGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);

  splash.connect(splashFilter);
  splashFilter.connect(splashGain);
  splashGain.connect(ctx.destination);

  if (location.id === "space") {
    const shimmerOsc = ctx.createOscillator();
    const shimmerGain = ctx.createGain();

    shimmerOsc.type = "sine";
    shimmerOsc.frequency.setValueAtTime((location.theme.ding ?? 980) * 1.5, now);
    shimmerOsc.frequency.exponentialRampToValueAtTime((location.theme.ding ?? 980) * 0.9, now + 0.12);

    shimmerGain.gain.setValueAtTime(0.0001, now);
    shimmerGain.gain.exponentialRampToValueAtTime(0.02 + moodGain * 0.2, now + 0.02);
    shimmerGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);

    shimmerOsc.connect(shimmerGain);
    shimmerGain.connect(ctx.destination);

    shimmerOsc.start(now);
    shimmerOsc.stop(now + 0.2);
  }

  dropOsc.start(now);
  dropOsc.stop(now + duration + 0.03);

  splash.start(now);
  splash.stop(now + 0.1);
}, [triggerPulse, pointer, enabled, location, mood]);

  useEffect(() => {
    if (!audioContextRef.current || !masterGainRef.current) return;

    const now = audioContextRef.current.currentTime;

    if (!enabled) {
      masterGainRef.current.gain.linearRampToValueAtTime(0.0001, now + 0.2);
      waveGainRef.current?.gain.linearRampToValueAtTime(0.0001, now + 0.2);
    }
  }, [enabled]);

  return null;
}

export default SoundEngine;