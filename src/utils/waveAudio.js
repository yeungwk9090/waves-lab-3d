/**
 * Classroom-safe Web Audio API synthesizer & procedural sound effects engine
 * for the Interactive 3D Waves Lab.
 *
 * - Muted by default until user clicks Audio toggle, Sound Effect button, or M key.
 * - Supports continuous tones, dual-tone beats, additive harmonics, sirens,
 *   cabin noise with ANC cancellation, brass horns, claps/echoes, bells, tuning fork
 *   strikes, sonic booms, tactile CRO clicks, and ear-safe audible range tests (10 Hz–24 kHz).
 */

export function createWaveAudio() {
  let ctx = null;
  let masterGain = null;
  let noiseBuffer = null;
  let enabled = false;
  let activeVoices = []; // Array<{ stop(now) }>
  let currentSpec = null;
  let currentKindKey = '';
  let activeRefs = null; // Reusable live nodes for smooth updates
  const listeners = new Set();

  function ensureContext() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    ctx = new AudioCtx();
    masterGain = ctx.createGain();
    masterGain.gain.value = 0;
    masterGain.connect(ctx.destination);
    return ctx;
  }

  function getNoiseBuffer(audioCtx) {
    if (noiseBuffer && noiseBuffer.sampleRate === audioCtx.sampleRate) return noiseBuffer;
    const len = audioCtx.sampleRate * 2;
    const buf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    noiseBuffer = buf;
    return buf;
  }

  function clearVoices() {
    if (!ctx) {
      activeVoices = [];
      activeRefs = null;
      currentKindKey = '';
      return;
    }
    const now = ctx.currentTime;
    for (const v of activeVoices) {
      try {
        v.stop(now);
      } catch {}
    }
    activeVoices = [];
    activeRefs = null;
    currentKindKey = '';
  }

  function safeFreqGain(freq, requestedGain) {
    // Ear-safe psychoacoustic roll-off above 3 kHz so high-frequency sweeps are never harsh
    let cap = 0.65;
    if (freq > 3000) cap = 0.35;
    if (freq > 8000) cap = 0.25;
    if (freq > 14000) cap = 0.22;
    return Math.max(0, Math.min(cap, requestedGain));
  }

  function applySpec(spec) {
    currentSpec = spec;
    if (!enabled || !spec) {
      clearVoices();
      return;
    }
    const audioCtx = ensureContext();
    if (!audioCtx || !masterGain) return;
    const now = audioCtx.currentTime;
    masterGain.gain.setTargetAtTime(0.24, now, 0.03);

    // ─── Special continuous procedural engines ───────────────────────
    if (spec.kind === 'siren') {
      const fBase = Math.max(120, Math.min(2400, (spec.baseFreq || 580) * (spec.dopplerRatio || 1)));
      const gVal = Math.max(0.0001, Math.min(0.55, spec.gain ?? 0.34));
      const mode = spec.mode || 'ambulance';
      const key = `siren:${mode}`;

      if (currentKindKey === key && activeRefs) {
        if (mode === 'jet') {
          activeRefs.filter.frequency.setTargetAtTime(Math.max(180, Math.min(4800, 750 * (spec.dopplerRatio || 1))), now, 0.04);
          activeRefs.osc.frequency.setTargetAtTime(Math.max(70, Math.min(1200, 140 * (spec.dopplerRatio || 1))), now, 0.04);
          activeRefs.gain.gain.setTargetAtTime(gVal, now, 0.04);
        } else {
          activeRefs.osc.frequency.setTargetAtTime(fBase, now, 0.035);
          activeRefs.lfoGain.gain.setTargetAtTime(fBase * 0.16, now, 0.04);
          activeRefs.gain.gain.setTargetAtTime(gVal, now, 0.035);
        }
        return;
      }

      clearVoices();
      const gain = audioCtx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.setTargetAtTime(gVal, now, 0.04);
      gain.connect(masterGain);

      if (mode === 'jet') {
        const src = audioCtx.createBufferSource();
        src.buffer = getNoiseBuffer(audioCtx);
        src.loop = true;
        const filter = audioCtx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(750 * (spec.dopplerRatio || 1), now);
        filter.Q.setValueAtTime(1.4, now);
        const osc = audioCtx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(140 * (spec.dopplerRatio || 1), now);
        const oscGain = audioCtx.createGain();
        oscGain.gain.value = 0.22;
        src.connect(filter);
        filter.connect(gain);
        osc.connect(oscGain);
        oscGain.connect(filter);
        src.start(now);
        osc.start(now);
        activeRefs = { filter, osc, gain };
        activeVoices.push({
          stop: (t) => {
            gain.gain.cancelScheduledValues(t);
            gain.gain.setTargetAtTime(0.0001, t, 0.025);
            src.stop(t + 0.09);
            osc.stop(t + 0.09);
          },
        });
      } else {
        const osc = audioCtx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(fBase, now);
        const lfo = audioCtx.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(1.4, now);
        const lfoGain = audioCtx.createGain();
        lfoGain.gain.setValueAtTime(fBase * 0.16, now);
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);
        osc.connect(gain);
        osc.start(now);
        lfo.start(now);
        activeRefs = { osc, lfo, lfoGain, gain };
        activeVoices.push({
          stop: (t) => {
            gain.gain.cancelScheduledValues(t);
            gain.gain.setTargetAtTime(0.0001, t, 0.025);
            osc.stop(t + 0.09);
            lfo.stop(t + 0.09);
          },
        });
      }
      currentKindKey = key;
      return;
    }

    if (spec.kind === 'cabinNoise') {
      const freq = Math.max(55, Math.min(2400, spec.freq || 120));
      const residual = Math.max(0.001, Math.min(2.0, spec.ancResidual ?? 1.0));
      const baseGain = Math.max(0.001, Math.min(0.6, (spec.gain ?? 0.36) * residual));
      const key = 'cabinNoise';

      if (currentKindKey === key && activeRefs) {
        activeRefs.hum1.frequency.setTargetAtTime(freq, now, 0.03);
        activeRefs.hum2.frequency.setTargetAtTime(freq * 2, now, 0.03);
        activeRefs.noiseFilter.frequency.setTargetAtTime(Math.min(3000, freq * 2.2), now, 0.04);
        activeRefs.gain.gain.setTargetAtTime(baseGain, now, 0.035);
        return;
      }

      clearVoices();
      const gain = audioCtx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.setTargetAtTime(baseGain, now, 0.04);
      gain.connect(masterGain);

      const hum1 = audioCtx.createOscillator();
      hum1.type = 'sine';
      hum1.frequency.setValueAtTime(freq, now);
      const hum1G = audioCtx.createGain();
      hum1G.gain.value = 0.65;

      const hum2 = audioCtx.createOscillator();
      hum2.type = 'triangle';
      hum2.frequency.setValueAtTime(freq * 2, now);
      const hum2G = audioCtx.createGain();
      hum2G.gain.value = 0.22;

      const noiseSrc = audioCtx.createBufferSource();
      noiseSrc.buffer = getNoiseBuffer(audioCtx);
      noiseSrc.loop = true;
      const noiseFilter = audioCtx.createBiquadFilter();
      noiseFilter.type = 'bandpass';
      noiseFilter.frequency.setValueAtTime(Math.min(3000, freq * 2.2), now);
      noiseFilter.Q.setValueAtTime(1.8, now);
      const noiseG = audioCtx.createGain();
      noiseG.gain.value = 0.38;

      hum1.connect(hum1G);
      hum1G.connect(gain);
      hum2.connect(hum2G);
      hum2G.connect(gain);
      noiseSrc.connect(noiseFilter);
      noiseFilter.connect(noiseG);
      noiseG.connect(gain);

      hum1.start(now);
      hum2.start(now);
      noiseSrc.start(now);

      activeRefs = { hum1, hum2, noiseFilter, gain };
      activeVoices.push({
        stop: (t) => {
          gain.gain.cancelScheduledValues(t);
          gain.gain.setTargetAtTime(0.0001, t, 0.025);
          hum1.stop(t + 0.09);
          hum2.stop(t + 0.09);
          noiseSrc.stop(t + 0.09);
        },
      });
      currentKindKey = key;
      return;
    }

    if (spec.kind === 'horn') {
      const freq = Math.max(80, Math.min(1200, spec.freq || 220));
      const gVal = Math.max(0.0001, Math.min(0.55, spec.gain ?? 0.32));
      const lpHz = Math.max(220, Math.min(5000, spec.lowpassHz ?? 1400));
      const key = 'horn';

      if (currentKindKey === key && activeRefs) {
        activeRefs.osc1.frequency.setTargetAtTime(freq, now, 0.04);
        activeRefs.osc2.frequency.setTargetAtTime(freq * 1.5, now, 0.04);
        activeRefs.lp.frequency.setTargetAtTime(lpHz, now, 0.05);
        activeRefs.gain.gain.setTargetAtTime(gVal, now, 0.04);
        return;
      }

      clearVoices();
      const gain = audioCtx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.setTargetAtTime(gVal, now, 0.04);
      gain.connect(masterGain);

      const lp = audioCtx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(lpHz, now);
      lp.connect(gain);

      const osc1 = audioCtx.createOscillator();
      osc1.type = 'sawtooth';
      osc1.frequency.setValueAtTime(freq, now);
      const g1 = audioCtx.createGain();
      g1.gain.value = 0.55;

      const osc2 = audioCtx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 1.5, now);
      const g2 = audioCtx.createGain();
      g2.gain.value = 0.35;

      osc1.connect(g1);
      g1.connect(lp);
      osc2.connect(g2);
      g2.connect(lp);
      osc1.start(now);
      osc2.start(now);

      activeRefs = { osc1, osc2, lp, gain };
      activeVoices.push({
        stop: (t) => {
          gain.gain.cancelScheduledValues(t);
          gain.gain.setTargetAtTime(0.0001, t, 0.025);
          osc1.stop(t + 0.09);
          osc2.stop(t + 0.09);
        },
      });
      currentKindKey = key;
      return;
    }

    // ─── Standard oscillator bank (tone / dual / harmonics) ──────────
    const target = [];
    if (spec.kind === 'tone') {
      const f = Math.max(10, Math.min(24000, spec.freq || 440));
      target.push({
        freq: f,
        gain: safeFreqGain(f, spec.gain ?? 0.4),
        type: spec.type || 'sine',
      });
    } else if (spec.kind === 'dual') {
      const f1 = Math.max(40, Math.min(6000, spec.f1 || 440));
      const f2 = Math.max(40, Math.min(6000, spec.f2 || 444));
      target.push(
        { freq: f1, gain: safeFreqGain(f1, spec.gain1 ?? 0.32), type: 'sine' },
        { freq: f2, gain: safeFreqGain(f2, spec.gain2 ?? 0.32), type: 'sine' }
      );
    } else if (spec.kind === 'harmonics') {
      const f0 = Math.max(55, Math.min(2400, spec.f0 || 220));
      const amps = Array.isArray(spec.amps) ? spec.amps : [1];
      const norm = amps.reduce((a, b) => a + Math.abs(b), 0) || 1;
      const baseGain = Math.max(0, Math.min(0.75, spec.gain ?? 0.48));
      amps.slice(0, 8).forEach((amp, i) => {
        const freq = f0 * (i + 1);
        if (freq <= 8000 && Math.abs(amp) > 0.005) {
          target.push({
            freq,
            gain: safeFreqGain(freq, (Math.abs(amp) / norm) * baseGain),
            type: 'sine',
          });
        }
      });
    }

    const bankKey = `bank:${target.map((t) => t.type).join(',')}`;
    if (currentKindKey === bankKey && activeRefs && activeRefs.length === target.length) {
      activeRefs.forEach((v, i) => {
        v.osc.frequency.setTargetAtTime(target[i].freq, now, 0.025);
        v.gain.gain.setTargetAtTime(Math.max(0.0001, target[i].gain), now, 0.025);
      });
      return;
    }

    clearVoices();
    const refs = [];
    for (const t of target) {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = t.type;
      osc.frequency.setValueAtTime(t.freq, now);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.setTargetAtTime(Math.max(0.0001, t.gain), now, 0.025);
      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(now);
      refs.push({ osc, gain });
      activeVoices.push({
        stop: (stopNow) => {
          gain.gain.cancelScheduledValues(stopNow);
          gain.gain.setTargetAtTime(0.0001, stopNow, 0.022);
          osc.stop(stopNow + 0.08);
        },
      });
    }
    activeRefs = refs;
    currentKindKey = bankKey;
  }

  function setEnabled(next) {
    enabled = Boolean(next);
    if (enabled) {
      ensureContext();
      if (currentSpec) applySpec(currentSpec);
    } else {
      if (ctx && masterGain) {
        masterGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.02);
      }
      clearVoices();
    }
    for (const cb of listeners) cb(enabled);
  }

  function enableFromUserGesture() {
    if (!enabled) setEnabled(true);
    else ensureContext();
  }

  // ─── Procedural One-Shot Sound Effects ─────────────────────────────

  function playPing({ freq = 880, duration = 0.14, gain = 0.35, type = 'sine', delay = 0 } = {}) {
    if (!enabled) return;
    const audioCtx = ensureContext();
    if (!audioCtx || !masterGain) return;
    const t0 = audioCtx.currentTime + Math.max(0, delay);
    masterGain.gain.setTargetAtTime(0.25, audioCtx.currentTime, 0.01);
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, Math.min(12000, freq)), t0);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(safeFreqGain(freq, gain), t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + Math.max(0.03, duration));
    osc.connect(g);
    g.connect(masterGain);
    osc.start(t0);
    osc.stop(t0 + duration + 0.03);
  }

  function playClap({ gain = 0.52, delay = 0, brightness = 1.0 } = {}) {
    if (!enabled) return;
    const audioCtx = ensureContext();
    if (!audioCtx || !masterGain) return;
    const t0 = audioCtx.currentTime + Math.max(0, delay);
    masterGain.gain.setTargetAtTime(0.26, audioCtx.currentTime, 0.01);

    // Bandpass noise burst (crisp wooden clap snap)
    const src = audioCtx.createBufferSource();
    src.buffer = getNoiseBuffer(audioCtx);
    const bp = audioCtx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1350 * brightness, t0);
    bp.Q.setValueAtTime(1.1, t0);
    const g = audioCtx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.075);
    src.connect(bp);
    bp.connect(g);
    g.connect(masterGain);
    src.start(t0);
    src.stop(t0 + 0.09);

    // Subtle woody low body thump
    const thump = audioCtx.createOscillator();
    const tg = audioCtx.createGain();
    thump.type = 'triangle';
    thump.frequency.setValueAtTime(240, t0);
    thump.frequency.exponentialRampToValueAtTime(95, t0 + 0.045);
    tg.gain.setValueAtTime(0.0001, t0);
    tg.gain.linearRampToValueAtTime(gain * 0.4, t0 + 0.003);
    tg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.055);
    thump.connect(tg);
    tg.connect(masterGain);
    thump.start(t0);
    thump.stop(t0 + 0.065);
  }

  function playEchoClap({ delaySec = 0.35, gain = 0.52 } = {}) {
    playClap({ gain, delay: 0, brightness: 1.05 });
    const d = Math.max(0.07, Math.min(1.8, delaySec));
    playClap({ gain: gain * 0.56, delay: d, brightness: 0.72 });
  }

  function playBellStrike({ gain = 0.36, freq = 920 } = {}) {
    if (!enabled || gain <= 0.004) return;
    const partials = [
      { ratio: 1.0, amp: 0.55, dur: 0.55 },
      { ratio: 2.02, amp: 0.32, dur: 0.36 },
      { ratio: 3.04, amp: 0.18, dur: 0.24 },
      { ratio: 4.18, amp: 0.10, dur: 0.15 },
    ];
    for (const p of partials) {
      playPing({ freq: freq * p.ratio, duration: p.dur, gain: gain * p.amp, type: 'sine' });
    }
  }

  function playForkStrike({ f1 = 440, f2 = 444, gain = 0.35 } = {}) {
    if (!enabled) return;
    // Brief metallic strike overtone before settling into the two fundamentals
    playPing({ freq: f1 * 6.27, duration: 0.06, gain: gain * 0.28, type: 'sine' });
    playPing({ freq: f2 * 6.27, duration: 0.06, gain: gain * 0.22, type: 'sine', delay: 0.015 });
  }

  function playSonicBoom({ gain = 0.65 } = {}) {
    if (!enabled) return;
    const audioCtx = ensureContext();
    if (!audioCtx || !masterGain) return;
    const t0 = audioCtx.currentTime;
    masterGain.gain.setTargetAtTime(0.28, t0, 0.01);

    // Double N-wave boom crack
    for (const offset of [0, 0.065]) {
      const src = audioCtx.createBufferSource();
      src.buffer = getNoiseBuffer(audioCtx);
      const lp = audioCtx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(420, t0 + offset);
      lp.frequency.exponentialRampToValueAtTime(70, t0 + offset + 0.26);
      const g = audioCtx.createGain();
      g.gain.setValueAtTime(0.0001, t0 + offset);
      g.gain.linearRampToValueAtTime(gain * (offset === 0 ? 1.0 : 0.72), t0 + offset + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + offset + 0.28);
      src.connect(lp);
      lp.connect(g);
      g.connect(masterGain);
      src.start(t0 + offset);
      src.stop(t0 + offset + 0.3);
    }
  }

  function playClick({ freq = 1400 } = {}) {
    if (!enabled) return;
    playPing({ freq, duration: 0.025, gain: 0.22, type: 'triangle' });
  }

  return {
    isEnabled: () => enabled,
    setEnabled,
    enableFromUserGesture,
    toggle: () => setEnabled(!enabled),
    onChange: (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    setTone: ({ freq = 440, gain = 0.4, type = 'sine' } = {}) =>
      applySpec({ kind: 'tone', freq, gain, type }),
    setDualTone: ({ f1 = 440, f2 = 444, gain1 = 0.32, gain2 = 0.32 } = {}) =>
      applySpec({ kind: 'dual', f1, f2, gain1, gain2 }),
    setHarmonics: ({ f0 = 220, amps = [1], gain = 0.48 } = {}) =>
      applySpec({ kind: 'harmonics', f0, amps, gain }),
    setSiren: ({ baseFreq = 580, dopplerRatio = 1, gain = 0.34, mode = 'ambulance' } = {}) =>
      applySpec({ kind: 'siren', baseFreq, dopplerRatio, gain, mode }),
    setCabinNoise: ({ freq = 120, gain = 0.36, ancResidual = 1.0 } = {}) =>
      applySpec({ kind: 'cabinNoise', freq, gain, ancResidual }),
    setHorn: ({ freq = 220, gain = 0.32, lowpassHz = 1400 } = {}) =>
      applySpec({ kind: 'horn', freq, gain, lowpassHz }),
    playPing,
    playClap,
    playEchoClap,
    playBellStrike,
    playForkStrike,
    playSonicBoom,
    playClick,
    silence: () => {
      currentSpec = null;
      clearVoices();
    },
  };
}
