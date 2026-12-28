import * as THREE from 'three';
import {
  clamp,
  makeAnodizedMat,
  makeMetalMat,
  makeBrassMat,
  makeEmissiveMat,
  createDashedLine,
  createDynamicWaveRibbon,
  createDynamicLine,
  setDynamicLabel,
  disposeObject3D,
} from '../utils/waveMath.js';

// ─── Constants ───────────────────────────────────────────────────────
const X_LEFT = -5.4;
const X_RIGHT = 5.4;
const SPAN = X_RIGHT - X_LEFT; // 10.8 world units
const STRING_Y = 1.62;
const STRING_Z = 0.56;
const PTS_COUNT = 150;
const NUM_HARMONICS = 6;

const HARMONIC_HEX = [0x38bdf8, 0x34d399, 0xfbbf24, 0xa78bfa, 0xfb7185, 0x2dd4bf];
const HARMONIC_CSS = ['#38bdf8', '#34d399', '#fbbf24', '#a78bfa', '#fb7185', '#2dd4bf'];
const NOTE_NAMES = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'A♭', 'A', 'B♭', 'B'];

const ICON_SVG = `<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d="M2 12.5C4 5.5 6 15.5 9 8.5S13.5 14 16 6.5" stroke="#38bdf8" />
  <line x1="3.5" y1="15.5" x2="3.5" y2="11.5" stroke="#34d399" stroke-width="1.8" />
  <line x1="7.2" y1="15.5" x2="7.2" y2="12.6" stroke="#fbbf24" stroke-width="1.8" />
  <line x1="10.8" y1="15.5" x2="10.8" y2="13.2" stroke="#a78bfa" stroke-width="1.8" />
  <line x1="14.5" y1="15.5" x2="14.5" y2="14.0" stroke="#fb7185" stroke-width="1.8" />
</svg>`;

// ─── Module State ────────────────────────────────────────────────────
let state = null;
const _tmpA = new THREE.Vector3();
const _tmpB = new THREE.Vector3();

function freqToNoteName(freq) {
  const midi = Math.round(69 + 12 * Math.log2(Math.max(20, freq) / 440));
  const note = NOTE_NAMES[((midi % 12) + 12) % 12];
  const octave = Math.floor(midi / 12) - 1;
  const exactFreq = 440 * Math.pow(2, (midi - 69) / 12);
  const cents = Math.round(1200 * Math.log2(freq / exactFreq));
  const prefix = Math.abs(cents) <= 10 ? '' : '≈';
  return `${prefix}${note}${octave}`;
}

function computeHarmonicAmps(params) {
  const preset = params.preset || 'plucked';
  const pluckPos = clamp(Number(params.pluckPos) ?? 0.25, 0.08, 0.50);

  if (preset === 'tuningFork') {
    return [1.0, 0.0, 0.0, 0.0, 0.0, 0.0];
  }
  if (preset === 'flute') {
    return [1.0, 0.44, 0.16, 0.06, 0.02, 0.0];
  }
  if (preset === 'clarinet') {
    // Closed cylindrical bore suppresses even harmonics strongly!
    return [1.0, 0.03, 0.74, 0.02, 0.44, 0.02];
  }
  if (preset === 'violin') {
    // Bowed string rich sawtooth-like overtone series
    return [1.0, 0.76, 0.56, 0.42, 0.30, 0.20];
  }
  if (preset === 'custom') {
    const h2 = clamp(Number(params.h2) ?? 0.5, 0, 1);
    const h3 = clamp(Number(params.h3) ?? 0.35, 0, 1);
    const h4 = clamp(Number(params.h4) ?? 0.2, 0, 1);
    return [1.0, h2, h3, h4, 0.08, 0.04];
  }

  // 'plucked': Acoustic harmonic spectrum proportional to sin(n π p) / (n sin(π p))
  const sinP = Math.max(0.05, Math.sin(Math.PI * pluckPos));
  const amps = [];
  for (let n = 1; n <= NUM_HARMONICS; n += 1) {
    let val = Math.sin(n * Math.PI * pluckPos) / (n * sinP);
    if (Math.abs(val) < 0.025) val = 0;
    amps.push(val);
  }
  // Normalize so max |A_n| = 1.0
  const maxAbs = Math.max(...amps.map((a) => Math.abs(a)), 1e-4);
  return amps.map((a) => a / maxAbs);
}

function computePhysics(params) {
  const preset = params.preset || 'plucked';
  const f0 = clamp(Number(params.f0) || 220, 110, 440);
  const pluckPos = clamp(Number(params.pluckPos) ?? 0.25, 0.08, 0.50);
  const showLayers = Boolean(params.showLayers);
  const paused = Boolean(params.paused);

  const signedAmps = computeHarmonicAmps(params);
  const absAmps = signedAmps.map((a) => Math.abs(a));
  const sumAbs = absAmps.reduce((acc, v) => acc + v, 0) || 1;
  const noteName = freqToNoteName(f0);

  const dominant = [];
  const suppressed = [];
  for (let n = 1; n <= NUM_HARMONICS; n += 1) {
    if (absAmps[n - 1] >= 0.32) dominant.push(`n=${n}`);
    if (absAmps[n - 1] < 0.05) suppressed.push(`n=${n}`);
  }

  const presetNames = {
    plucked: 'Plucked String',
    tuningFork: 'Tuning Fork (Pure Sine)',
    flute: 'Concert Flute',
    clarinet: 'Clarinet (Odd Harmonics)',
    violin: 'Bowed Violin',
    custom: 'Custom Synthesizer',
  };

  return {
    preset,
    presetLabel: presetNames[preset] || 'Plucked String',
    f0,
    noteName,
    pluckPos,
    showLayers,
    paused,
    signedAmps,
    absAmps,
    sumAbs,
    dominantText: dominant.length > 0 ? dominant.join(', ') : 'n=1',
    suppressedText: suppressed.length > 0 ? suppressed.join(', ') : 'None',
  };
}

function buildMonochordHardware() {
  const group = new THREE.Group();

  const spruceMat = new THREE.MeshStandardMaterial({ color: 0xb67b43, roughness: 0.48, metalness: 0.06 });
  const mahoganyMat = new THREE.MeshStandardMaterial({ color: 0x5c2c16, roughness: 0.52, metalness: 0.08 });
  const ebonyMat = makeAnodizedMat(0x141820, 0.42, 0.25);
  const brassMat = makeBrassMat(0xd4a950);
  const metalMat = makeMetalMat(0xcbd5e1, 0.24, 0.88);

  // Wooden acoustic resonance sounding box resting cleanly on table top y = 0
  const bodyW = 12.2;
  const bodyH = 0.88;
  const bodyD = 2.85;
  const soundBox = new THREE.Mesh(
    new THREE.BoxGeometry(bodyW, bodyH, bodyD),
    [mahoganyMat, mahoganyMat, spruceMat, mahoganyMat, mahoganyMat, mahoganyMat]
  );
  soundBox.position.set(0, bodyH * 0.5, STRING_Z - 0.10);
  soundBox.receiveShadow = true;
  soundBox.castShadow = true;
  group.add(soundBox);

  // Dark circular acoustic sound hole + inlaid brass rosette ring on top spruce face
  const holeMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.76, 0.76, 0.04, 32),
    new THREE.MeshBasicMaterial({ color: 0x090d14 })
  );
  holeMesh.position.set(0, bodyH + 0.01, STRING_Z - 0.10);
  const rosette = new THREE.Mesh(new THREE.TorusGeometry(0.84, 0.045, 10, 36), brassMat);
  rosette.rotation.x = Math.PI / 2;
  rosette.position.set(0, bodyH + 0.02, STRING_Z - 0.10);
  group.add(holeMesh, rosette);

  // Left Nut Bridge (x = X_LEFT) & Right Saddle Bridge (x = X_RIGHT) lifting string to STRING_Y
  const bridgeH = STRING_Y - bodyH;
  const makeBridge = (xPos) => {
    const bGroup = new THREE.Group();
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.38, bridgeH, 1.35), ebonyMat);
    base.position.set(0, bodyH + bridgeH * 0.5, STRING_Z);
    const fret = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.28, 12), brassMat);
    fret.rotation.x = Math.PI / 2;
    fret.position.set(0, STRING_Y - 0.02, STRING_Z);
    bGroup.add(base, fret);
    bGroup.position.x = xPos;
    return bGroup;
  };
  group.add(makeBridge(X_LEFT), makeBridge(X_RIGHT));

  // Brass tuning peg & tailpiece anchors beyond bridges
  const pegPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.72, 14), brassMat);
  pegPost.position.set(X_LEFT - 0.56, bodyH + 0.34, STRING_Z);
  const pegKey = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.32, 0.42), brassMat);
  pegKey.position.set(X_LEFT - 0.56, bodyH + 0.52, STRING_Z + 0.24);
  const tailPin = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.46, 14), metalMat);
  tailPin.position.set(X_RIGHT + 0.50, bodyH + 0.22, STRING_Z);
  group.add(pegPost, pegKey, tailPin);

  // Angled end string tails from bridges down to tuning peg & tailpiece
  const tailMat = new THREE.MeshBasicMaterial({ color: 0x94a3b8 });
  const leftTail = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.72, 8), tailMat);
  leftTail.position.set(X_LEFT - 0.28, bodyH + 0.55, STRING_Z);
  leftTail.rotation.z = 0.72;
  const rightTail = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.72, 8), tailMat);
  rightTail.position.set(X_RIGHT + 0.26, bodyH + 0.52, STRING_Z);
  rightTail.rotation.z = -0.78;
  group.add(leftTail, rightTail);

  // Draggable Brass Plectrum / Guitar Pick
  const pickGroup = new THREE.Group();
  const pickShape = new THREE.Shape();
  pickShape.moveTo(0, -0.34);
  pickShape.quadraticCurveTo(0.26, 0.02, 0.20, 0.26);
  pickShape.quadraticCurveTo(0, 0.34, -0.20, 0.26);
  pickShape.quadraticCurveTo(-0.26, 0.02, 0, -0.34);
  const pickGeom = new THREE.ExtrudeGeometry(pickShape, {
    depth: 0.05,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
  });
  pickGeom.translate(0, 0, -0.025);
  const pickMesh = new THREE.Mesh(pickGeom, brassMat);
  const pickHalo = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.035, 10, 24),
    new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.78, toneMapped: false })
  );
  pickHalo.position.y = 0.04;
  const pickHit = new THREE.Mesh(
    new THREE.SphereGeometry(0.62, 10, 10),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false })
  );
  pickGroup.add(pickMesh, pickHalo, pickHit);
  pickGroup.position.set(X_LEFT + 0.25 * SPAN, STRING_Y + 0.52, STRING_Z + 0.06);
  group.add(pickGroup);

  return { group, pickGroup };
}

function drawFourierSpectrumPiP(ctx, w, h, phys) {
  const isProjector =
    typeof document !== 'undefined' && document.documentElement?.dataset?.theme === 'projector';

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = isProjector ? '#f8fafc' : '#080e1a';
  ctx.fillRect(0, 0, w, h);

  const pad = { top: 20, right: 12, bottom: 32, left: 30 };
  const pw = w - pad.left - pad.right;
  const ph = h - pad.top - pad.bottom;

  // Grid lines
  ctx.strokeStyle = isProjector ? 'rgba(15, 23, 42, 0.10)' : 'rgba(148, 163, 184, 0.14)';
  ctx.lineWidth = 1;
  ctx.font = "600 9px 'JetBrains Mono', monospace";
  ctx.fillStyle = isProjector ? '#475569' : '#64748b';
  ctx.textAlign = 'right';
  ctx.textBaseline = 'middle';

  for (let i = 0; i <= 4; i += 1) {
    const val = i * 0.25;
    const py = pad.top + ph - val * ph;
    ctx.beginPath();
    ctx.moveTo(pad.left, py);
    ctx.lineTo(pad.left + pw, py);
    ctx.stroke();
    if (i % 2 === 0) ctx.fillText(`${Math.round(val * 100)}%`, pad.left - 4, py);
  }

  // Baseline axis
  ctx.strokeStyle = isProjector ? 'rgba(15, 23, 42, 0.35)' : 'rgba(148, 163, 184, 0.45)';
  ctx.beginPath();
  ctx.moveTo(pad.left, pad.top + ph);
  ctx.lineTo(pad.left + pw, pad.top + ph);
  ctx.stroke();

  // Draw harmonic bars A₁..A₆
  const slotW = pw / NUM_HARMONICS;
  const barW = Math.max(12, slotW * 0.56);

  for (let i = 0; i < NUM_HARMONICS; i += 1) {
    const amp = phys.absAmps[i];
    const cx = pad.left + (i + 0.5) * slotW;
    const bh = Math.max(amp > 0.01 ? 2 : 0, amp * ph);
    const by = pad.top + ph - bh;

    ctx.fillStyle = HARMONIC_CSS[i];
    if (amp >= 0.02) {
      ctx.globalAlpha = 0.92;
      ctx.fillRect(cx - barW * 0.5, by, barW, bh);
      ctx.globalAlpha = 1.0;

      // Amplitude percent tag above bar
      ctx.fillStyle = isProjector ? '#0f172a' : '#e2e8f0';
      ctx.font = "600 8.5px 'JetBrains Mono', monospace";
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(`${Math.round(amp * 100)}`, cx, Math.max(pad.top + 8, by - 2));
    } else {
      // Mark suppressed harmonic cleanly with a rose dash
      ctx.fillStyle = '#fb7185';
      ctx.font = "700 8.5px 'JetBrains Mono', monospace";
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText('0', cx, pad.top + ph - 3);
    }

    // Harmonic index & frequency labels below axis
    ctx.fillStyle = HARMONIC_CSS[i];
    ctx.font = "700 9px 'JetBrains Mono', monospace";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(`f${i + 1}`, cx, pad.top + ph + 4);

    ctx.fillStyle = isProjector ? '#475569' : '#94a3b8';
    ctx.font = "500 8px 'JetBrains Mono', monospace";
    ctx.fillText(`${Math.round(phys.f0 * (i + 1))}`, cx, pad.top + ph + 16);
  }
}

function updateHUD(ui, phys) {
  if (!ui?.setHUD) return;
  const { preset, presetLabel, f0, noteName, pluckPos, dominantText, suppressedText, paused } = phys;

  let badge = { text: presetLabel, tone: 'info' };
  let note = `Same fundamental f₀ = ${f0} Hz (${noteName}) sounds completely different across instruments because of each timbre’s harmonic amplitude ratios A₁–A₆! Toggle Audio (M) to listen.`;

  if (preset === 'plucked') {
    if (Math.abs(pluckPos - 0.5) < 0.02) {
      badge = { text: 'Midpoint Pluck (x = L/2): All Even Harmonics Vanish!', tone: 'good' };
    } else if (Math.abs(pluckPos - 1 / 3) < 0.02) {
      badge = { text: 'One-Third Pluck (x = L/3): n = 3 & 6 Suppressed!', tone: 'good' };
    } else if (pluckPos <= 0.14) {
      badge = { text: 'Near Bridge: Bright, Treble-Rich Overtones!', tone: 'warn' };
    } else {
      badge = { text: `Plucked at xₚ = ${(pluckPos * 100).toFixed(0)}% of L`, tone: 'info' };
    }
    note = `Any harmonic with a node at the pluck point xₚ = ${pluckPos.toFixed(2)}L cannot be excited (sin(nπ xₚ/L) = 0). Drag the brass pick to L/2 (0.50) to kill n = 2, 4, 6!`;
  } else if (preset === 'clarinet') {
    badge = { text: 'Clarinet: Odd Harmonics Dominate (Closed Bore)', tone: 'good' };
  } else if (preset === 'tuningFork') {
    badge = { text: 'Pure Fundamental Sine Wave (No Overtones)', tone: 'info' };
  }

  if (paused) note += ' [Paused]';

  ui.setHUD({
    formulaLatex: 'y(x,t) = \\sum_{n=1}^{6} A_n \\sin\\!\\left(\\frac{n\\pi x}{L}\\right)\\cos(2\\pi n f_0 t)',
    formulaText: 'y(x,t) = Σ Aₙ sin(nπx/L) cos(2π n f₀ t)',
    badge,
    metrics: [
      { label: 'Fundamental f₀', value: `${f0} Hz (${noteName})`, tone: 'accent' },
      { label: 'Timbre Preset', value: presetLabel, tone: 'emerald' },
      { label: 'Dominant Modes', value: dominantText, tone: 'amber' },
      { label: 'Pluck Pos xₚ/L', value: preset === 'plucked' ? `${pluckPos.toFixed(2)} L` : '—' },
      { label: 'Suppressed Modes', value: suppressedText, tone: suppressedText !== 'None' ? 'rose' : '' },
    ],
    note,
  });
}

function updateGraph(ui, phys) {
  if (!ui?.setGraph) return;
  const { signedAmps, absAmps, f0, noteName } = phys;

  // Mode 1: Composite acoustic waveform over 2 fundamental periods (t / T ∈ [0, 2])
  const compPts = [];
  const fundPts = [];
  let maxVal = 0.001;
  const rawVals = [];
  for (let i = 0; i <= 160; i += 1) {
    const cyc = (i / 160) * 2.0;
    let y = 0;
    for (let n = 1; n <= NUM_HARMONICS; n += 1) {
      y += signedAmps[n - 1] * Math.sin(2 * Math.PI * n * cyc);
    }
    rawVals.push({ x: cyc, y });
    if (Math.abs(y) > maxVal) maxVal = Math.abs(y);
  }
  const scale = 1.0 / maxVal;
  for (let i = 0; i < rawVals.length; i += 1) {
    const cyc = rawVals[i].x;
    compPts.push({ x: cyc, y: rawVals[i].y * scale });
    fundPts.push({ x: cyc, y: Math.sin(2 * Math.PI * cyc) * 0.85 });
  }

  // Mode 2: Normalized Fourier Spectrum scatter + impulse stems
  const specScatter = [];
  const specSeries = [];
  for (let n = 1; n <= NUM_HARMONICS; n += 1) {
    const a = absAmps[n - 1];
    specScatter.push({ x: n, y: a, r: 4.8, color: HARMONIC_CSS[n - 1] });
    specSeries.push({
      points: [
        { x: n, y: 0 },
        { x: n, y: a },
      ],
      color: HARMONIC_CSS[n - 1],
      width: 3.0,
    });
  }

  ui.setGraph({
    modes: [
      {
        tabLabel: 'Composite Waveform',
        title: `Acoustic Pressure Waveform (${f0} Hz · ${noteName})`,
        subtitle: 'Solid cyan = Composite timbre; Dashed slate = Pure fundamental f₀',
        xLabel: 'Time in Fundamental Periods (t / T₀)',
        yLabel: 'Normalized Pressure p(t)',
        xMin: 0,
        xMax: 2.0,
        yMin: -1.18,
        yMax: 1.18,
        xTicks: 4,
        yTicks: 4,
        formatX: (v) => `${v.toFixed(1)}T`,
        formatY: (v) => v.toFixed(1),
        series: [
          { points: fundPts, color: 'rgba(148, 163, 184, 0.55)', width: 1.3, dash: [4, 3] },
          { points: compPts, color: '#38bdf8', width: 2.2 },
        ],
        badgeText: `Same Period T₀ = ${(1000 / f0).toFixed(2)} ms`,
      },
      {
        tabLabel: 'Harmonic Spectrum',
        title: 'Fourier Harmonic Amplitude Spectrum |Aₙ|',
        subtitle: `Harmonic frequencies fₙ = n × ${f0} Hz`,
        xLabel: 'Harmonic Number n',
        yLabel: 'Relative Amplitude |Aₙ|',
        xMin: 0.4,
        xMax: 6.6,
        yMin: 0,
        yMax: 1.15,
        xTicks: 6,
        yTicks: 4,
        formatX: (v) => `n=${Math.round(v)}`,
        formatY: (v) => v.toFixed(2),
        series: specSeries,
        scatter: specScatter,
        badgeText: `Dominant: ${phys.dominantText}`,
      },
    ],
  });
}

function updatePiP(ui, phys) {
  if (!ui?.setImagePreview) return;
  ui.setImagePreview({
    title: 'Fourier Spectrum (A₁–A₆)',
    badge: `${phys.f0} Hz · ${phys.noteName}`,
    badgeTone: 'info',
    caption: `Harmonics fₙ = n·f₀ (${phys.presetLabel})`,
    draw: (ctx, w, h) => drawFourierSpectrumPiP(ctx, w, h, phys),
  });
}

function updateAudio(ui, phys) {
  if (!ui?.audio) return;
  ui.audio.setHarmonics({
    f0: phys.f0,
    amps: phys.absAmps,
    gain: phys.paused ? 0.0 : 0.45,
  });
}

// ─── Experiment Module Export ────────────────────────────────────────
export default {
  id: 'musicalHarmonics',
  title: 'Musical Harmonics & Fourier Timbre',
  shortTitle: 'Harmonics & Timbre',
  formulaPreview: 'y = Σ Aₙ sin(nπx/L) cos(ωₙt)',
  description: 'Synthesize musical instrument timbres from harmonic standing waves, drag the brass plectrum along a monochord string, and inspect the live Fourier spectrum.',
  benchChip: 'Monochord Acoustic Bench: L = 0.65 m',
  hideLabTable: false,
  iconSvg: ICON_SVG,
  cameraPreset: {
    pos3D: [0.6, 5.4, 14.4],
    target3D: [0, 2.5, -0.2],
    view2D: 'side',
    orthoHeight: 7.8,
    target2D: [0, 2.5, 0],
  },
  defaultParams: {
    preset: 'plucked',
    f0: 220,
    pluckPos: 0.25,
    h2: 0.50,
    h3: 0.35,
    h4: 0.20,
    showLayers: true,
    paused: false,
  },
  controls: [
    {
      type: 'segmented',
      key: 'preset',
      label: 'Instrument / Timbre',
      options: [
        { value: 'plucked', label: 'Plucked' },
        { value: 'tuningFork', label: 'Fork' },
        { value: 'flute', label: 'Flute' },
        { value: 'clarinet', label: 'Clarinet' },
        { value: 'violin', label: 'Violin' },
        { value: 'custom', label: 'Custom' },
      ],
    },
    {
      type: 'range',
      key: 'f0',
      label: 'Fundamental Pitch f₀',
      min: 110,
      max: 440,
      step: 1,
      unit: 'Hz',
      decimals: 0,
      hint: 'Toggle Audio (M) in the top bar to hear every instrument & pluck position!',
    },
    {
      type: 'range',
      key: 'pluckPos',
      label: 'Pluck Position xₚ / L',
      min: 0.08,
      max: 0.50,
      step: 0.01,
      decimals: 2,
      hint: 'Drag the golden brass pick along the string (0.50 kills even harmonics!)',
      enabledWhen: (p) => p.preset === 'plucked',
    },
    {
      type: 'range',
      key: 'h2',
      label: '2nd Harmonic A₂ (2f₀)',
      min: 0.0,
      max: 1.0,
      step: 0.05,
      decimals: 2,
      enabledWhen: (p) => p.preset === 'custom',
    },
    {
      type: 'range',
      key: 'h3',
      label: '3rd Harmonic A₃ (3f₀)',
      min: 0.0,
      max: 1.0,
      step: 0.05,
      decimals: 2,
      enabledWhen: (p) => p.preset === 'custom',
    },
    {
      type: 'range',
      key: 'h4',
      label: '4th Harmonic A₄ (4f₀)',
      min: 0.0,
      max: 1.0,
      step: 0.05,
      decimals: 2,
      enabledWhen: (p) => p.preset === 'custom',
    },
    {
      type: 'toggle',
      key: 'showLayers',
      label: 'Show Individual Harmonics (n=1..6)',
    },
    {
      type: 'toggle',
      key: 'paused',
      label: 'Pause Oscillation',
    },
  ],

  init(parentGroup, ui) {
    const root = new THREE.Group();
    root.name = 'musicalHarmonicsRoot';
    parentGroup.add(root);

    const hw = buildMonochordHardware();
    root.add(hw.group);

    // Composite luminous vibrating string over soundboard
    const mainAxis = createDashedLine(
      new THREE.Vector3(X_LEFT, STRING_Y, STRING_Z),
      new THREE.Vector3(X_RIGHT, STRING_Y, STRING_Z),
      0x94a3b8,
      0.20,
      0.16,
      0.38
    );
    const compositeRibbon = createDynamicWaveRibbon(PTS_COUNT, 0.055, 0xf8fafc, { opacity: 0.98, plane: 'xy' });
    const compositeGlow = createDynamicWaveRibbon(PTS_COUNT, 0.115, 0x38bdf8, { opacity: 0.30, plane: 'xy' });
    // Faint triangular initial pluck outline (visible in plucked preset)
    const pluckOutline = createDynamicLine(3, 0xfbbf24, 0.55);
    const pluckGuide = createDashedLine(new THREE.Vector3(), new THREE.Vector3(), 0xfbbf24, 0.14, 0.10, 0.80);
    root.add(mainAxis, compositeGlow, compositeRibbon, pluckOutline, pluckGuide);

    // Stacked translucent 3D individual harmonic ribbon layers (n = 1..6) behind composite string
    const layersGroup = new THREE.Group();
    const harmonicLayers = [];
    for (let i = 0; i < NUM_HARMONICS; i += 1) {
      const ly = 2.48 + i * 0.52;
      const lz = -0.35 - i * 0.36;
      const baseLine = createDashedLine(
        new THREE.Vector3(X_LEFT, ly, lz),
        new THREE.Vector3(X_RIGHT, ly, lz),
        HARMONIC_HEX[i],
        0.18,
        0.18,
        0.26
      );
      const ribbon = createDynamicWaveRibbon(PTS_COUNT, 0.036, HARMONIC_HEX[i], { opacity: 0.84, plane: 'xy' });
      layersGroup.add(baseLine, ribbon);
      harmonicLayers.push({
        n: i + 1,
        y: ly,
        z: lz,
        baseLine,
        ribbon,
        pts: Array.from({ length: PTS_COUNT }, () => ({ x: 0, y: ly, z: lz })),
      });
    }
    root.add(layersGroup);

    const makePts = () => Array.from({ length: PTS_COUNT }, () => ({ x: 0, y: STRING_Y, z: STRING_Z }));
    const labels = new Map();

    state = {
      root,
      ui,
      hw,
      compositeRibbon,
      compositeGlow,
      pluckOutline,
      pluckGuide,
      layersGroup,
      harmonicLayers,
      ptsComp: makePts(),
      cosArr: new Float32Array(NUM_HARMONICS),
      ptsPluck: [
        { x: X_LEFT, y: STRING_Y, z: STRING_Z + 0.02 },
        { x: 0, y: STRING_Y + 0.65, z: STRING_Z + 0.02 },
        { x: X_RIGHT, y: STRING_Y, z: STRING_Z + 0.02 },
      ],
      labels,
      phys: computePhysics(this.defaultParams),
      phase: 0,
    };
  },

  update(params) {
    if (!state) return;
    const phys = computePhysics(params);
    state.phys = phys;

    const { preset, pluckPos, showLayers, absAmps, f0 } = phys;
    const isPlucked = preset === 'plucked';

    state.hw.pickGroup.visible = isPlucked;
    state.pluckOutline.visible = isPlucked;
    state.pluckGuide.visible = isPlucked;

    if (isPlucked) {
      const xp = X_LEFT + pluckPos * SPAN;
      state.hw.pickGroup.position.set(xp, STRING_Y + 0.72, STRING_Z + 0.05);
      _tmpA.set(xp, STRING_Y, STRING_Z + 0.03);
      _tmpB.set(xp, STRING_Y + 0.44, STRING_Z + 0.03);
      state.pluckGuide.setEndpoints(_tmpA, _tmpB);

      state.ptsPluck[1].x = xp;
      state.ptsPluck[1].y = STRING_Y + 0.56;
      state.pluckOutline.setPoints(state.ptsPluck);
    }

    state.layersGroup.visible = showLayers;

    for (const spr of state.labels.values()) spr.visible = false;

    setDynamicLabel(
      state.labels,
      state.root,
      'compLbl',
      `Composite String: ${phys.presetLabel}`,
      new THREE.Vector3(0, STRING_Y - 0.58, STRING_Z + 0.75),
      { color: '#f8fafc', scale: 0.009 }
    );

    if (isPlucked) {
      const xp = X_LEFT + pluckPos * SPAN;
      setDynamicLabel(
        state.labels,
        state.root,
        'pickLbl',
        `Pluck xₚ = ${pluckPos.toFixed(2)}L`,
        new THREE.Vector3(xp, STRING_Y + 1.18, STRING_Z + 0.15),
        { color: '#fde68a', scale: 0.0086 }
      );
    }

    if (showLayers) {
      for (let i = 0; i < NUM_HARMONICS; i += 1) {
        const layer = state.harmonicLayers[i];
        const amp = absAmps[i];
        const isZero = amp < 0.03;
        layer.ribbon.material.opacity = isZero ? 0.16 : 0.88;
        layer.baseLine.material.opacity = isZero ? 0.14 : 0.34;
        setDynamicLabel(
          state.labels,
          state.layersGroup,
          `h_${i}`,
          `n=${i + 1} (${Math.round(f0 * (i + 1))} Hz · ${Math.round(amp * 100)}%)`,
          new THREE.Vector3(X_RIGHT + 1.55, layer.y, layer.z),
          { color: isZero ? '#64748b' : HARMONIC_CSS[i], scale: 0.0076 }
        );
      }
    }

    updateHUD(state.ui, phys);
    updateGraph(state.ui, phys);
    updatePiP(state.ui, phys);
    updateAudio(state.ui, phys);
  },

  tick(elapsed, dt) {
    if (!state) return;
    const safeDt = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 0.05) : 0;
    const { paused, f0, signedAmps, sumAbs, showLayers } = state.phys;

    // Readable slow-motion visual fundamental speed scaling monotonically with f₀
    const visF0 = 0.65 + (f0 - 110) * 0.0022;
    if (!paused) {
      state.phase += safeDt * 2 * Math.PI * visF0;
    }

    // Precompute cos(n * phase) for harmonics 1..6 into pooled Float32Array (zero-GC!)
    const cosArr = state.cosArr;
    for (let h = 0; h < NUM_HARMONICS; h += 1) {
      cosArr[h] = Math.cos((h + 1) * state.phase);
    }

    const compNorm = 0.68 / Math.max(1.0, sumAbs * 0.72);
    const layerAmp = 0.24;

    for (let i = 0; i < PTS_COUNT; i += 1) {
      const u = i / (PTS_COUNT - 1);
      const x = X_LEFT + u * SPAN;
      const piU = Math.PI * u;
      let ySum = 0;

      for (let h = 0; h < NUM_HARMONICS; h += 1) {
        const n = h + 1;
        const term = signedAmps[h] * Math.sin(n * piU) * cosArr[h];
        ySum += term;

        if (showLayers) {
          const layer = state.harmonicLayers[h];
          layer.pts[i].x = x;
          layer.pts[i].y = layer.y + term * layerAmp;
          layer.pts[i].z = layer.z;
        }
      }

      state.ptsComp[i].x = x;
      state.ptsComp[i].y = STRING_Y + ySum * compNorm;
      state.ptsComp[i].z = STRING_Z;
    }

    state.compositeRibbon.setPoints(state.ptsComp);
    state.compositeGlow.setPoints(state.ptsComp);

    if (showLayers) {
      for (let h = 0; h < NUM_HARMONICS; h += 1) {
        state.harmonicLayers[h].ribbon.setPoints(state.harmonicLayers[h].pts);
      }
    }

    // Subtle shimmer on brass pick when plucked preset is active
    if (state.hw.pickGroup.visible) {
      state.hw.pickGroup.rotation.z = 0.05 * Math.sin(elapsed * 3.6);
    }
  },

  getDragHandles() {
    if (!state || state.phys.preset !== 'plucked') return [];
    return [
      {
        id: 'pickHandle',
        object: state.hw.pickGroup,
        plane: 'xy',
        cursor: 'ew-resize',
      },
    ];
  },

  onDrag(handleId, worldPos) {
    if (!state || handleId !== 'pickHandle') return;
    const p = clamp((worldPos.x - X_LEFT) / SPAN, 0.08, 0.50);
    const snapped = Math.round(p * 100) / 100;
    state.ui.setParams({ pluckPos: snapped });
  },

  dispose(parentGroup) {
    if (!state) return;
    state.ui?.audio?.silence();
    parentGroup.remove(state.root);
    disposeObject3D(state.root);
    state = null;
  },
};
