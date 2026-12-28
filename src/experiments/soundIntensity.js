import * as THREE from 'three';
import {
  LAB_CONSTANTS,
  clamp,
  lerp,
  dbFromIntensity,
  makeAnodizedMat,
  makeMetalMat,
  makeBrassMat,
  makeEmissiveMat,
  createDashedLine,
  createDragHandle,
  setDynamicLabel,
  disposeObject3D,
} from '../utils/waveMath.js';

const SRC_X = -5.6;
const AXIS_Y = 2.15;
const RAIL_MIN_X = -4.2; // r = 1.0 m
const RAIL_MAX_X = 6.2;  // r = 20.0 m
const SHELL_COUNT = 6;
const MAX_SOURCES = 10;
const LED_COUNT = 10;

const SUPERSCRIPTS = {
  '-': '⁻',
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
};

function toSuperscript(n) {
  return String(n)
    .split('')
    .map((ch) => SUPERSCRIPTS[ch] || ch)
    .join('');
}

function formatIntensity(I) {
  if (!Number.isFinite(I) || I <= 0) return '0 W/m²';
  const exp = Math.floor(Math.log10(I));
  const mant = I / Math.pow(10, exp);
  return `${mant.toFixed(2)}×10${toSuperscript(exp)} W/m²`;
}

function classifyEnvironment(L) {
  if (L < 30) return 'Whisper / Studio';
  if (L < 45) return 'Quiet Library';
  if (L < 65) return 'Conversation';
  if (L < 80) return 'Busy Traffic';
  if (L < 95) return 'Heavy Machinery';
  if (L < 115) return 'Rock Concert';
  return 'Pain Threshold!';
}

function rToWorldX(r) {
  const u = clamp((r - 1.0) / 19.0, 0, 1);
  return lerp(RAIL_MIN_X, RAIL_MAX_X, u);
}

function worldXToR(wx) {
  const u = clamp((wx - RAIL_MIN_X) / (RAIL_MAX_X - RAIL_MIN_X), 0, 1);
  return Math.round((1.0 + u * 19.0) * 5) / 5; // 0.2 m increments
}

function dbToAudioGain(db) {
  // Perceptually realistic dB-scaled loudness: every +10 dB clearly boosts gain
  return clamp(0.012 * Math.pow(10, (db - 45) / 42), 0.008, 0.62);
}

// Build a clean NxN subdivided wireframe grid + translucent fill centered in YZ plane (normal +X)
function buildAreaPatchMesh(subdiv, borderColor, fillColor) {
  const group = new THREE.Group();
  const fillMat = new THREE.MeshBasicMaterial({
    color: fillColor,
    transparent: true,
    opacity: 0.2,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), fillMat);
  quad.rotation.y = Math.PI / 2;
  group.add(quad);

  const verts = [];
  for (let i = 0; i <= subdiv; i += 1) {
    const t = -0.5 + i / subdiv;
    // Horizontal line across Z
    verts.push(0, t, -0.5, 0, t, 0.5);
    // Vertical line across Y
    verts.push(0, -0.5, t, 0, 0.5, t);
  }
  const gridGeom = new THREE.BufferGeometry();
  gridGeom.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  const gridMat = new THREE.LineBasicMaterial({ color: borderColor, transparent: true, opacity: 0.92 });
  const gridLines = new THREE.LineSegments(gridGeom, gridMat);
  group.add(gridLines);
  return { group, fillMat, gridMat };
}

export default {
  id: 'soundIntensity',
  title: 'Sound Intensity, Decibel Scale & Inverse-Square Law',
  shortTitle: 'Sound Intensity & dB',
  formulaPreview: 'I = P / 4πr², L = 10 log(I/I₀)',
  description:
    'Explore how acoustic power spreads spherically over area 4πr² so doubling distance drops sound level by 6 dB, while doubling identical sound sources adds only 3 dB.',
  benchChip: 'Acoustic Rail: r = 1.0 to 20.0 m',
  hideLabTable: false,
  hasAudio: true,
  iconSvg: `<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="4" cy="9" r="1.6" fill="currentColor"/><path d="M7.5 6a4.5 4.5 0 0 1 0 6"/><path d="M10.5 3.8a7.8 7.8 0 0 1 0 10.4"/><path d="M13.8 2a11 11 0 0 1 0 14"/></svg>`,
  cameraPreset: {
    pos3D: [1.2, 5.6, 13.6],
    target3D: [0.3, 2.0, 0.0],
    view2D: 'side',
    orthoHeight: 8.4,
    target2D: [0.3, 2.0, 0.0],
  },
  defaultParams: {
    sourcePowerMw: 100,
    numSources: 1,
    distanceR: 4.0,
    showAreaPatch: true,
  },
  controls: [
    {
      type: 'range',
      key: 'sourcePowerMw',
      label: 'Power per Source P',
      min: 1,
      max: 2000,
      step: 1,
      unit: 'mW',
      decimals: 0,
      hint: '10× power → +10 dB; 100× power → +20 dB',
    },
    {
      type: 'range',
      key: 'numSources',
      label: 'Identical Sources N',
      min: 1,
      max: 10,
      step: 1,
      decimals: 0,
      hint: 'Doubling N adds +3.0 dB (not double the decibels!)',
    },
    {
      type: 'range',
      key: 'distanceR',
      label: 'Meter Distance r',
      min: 1.0,
      max: 20.0,
      step: 0.2,
      unit: 'm',
      decimals: 1,
      hint: 'Drag the amber dB meter handle · Doubling r drops −6.0 dB',
    },
    {
      type: 'toggle',
      key: 'showAreaPatch',
      label: 'Show 1/r² Area Grid',
      hint: 'Visualizes how acoustic energy spreads over an area ∝ r²',
    },
    {
      type: 'button',
      key: 'playBeep',
      label: '🔊 Play Test Pulse',
      hint: 'Emit a calibrated 1 kHz test ping scaled to the measured dB level',
    },
  ],

  _state: null,

  init(parentGroup, ui) {
    const root = new THREE.Group();
    root.name = 'soundIntensityRoot';
    parentGroup.add(root);

    const labels = new Map();
    const darkMat = makeAnodizedMat(0x182234, 0.42, 0.72);
    const slateMat = makeAnodizedMat(0x27354c, 0.36, 0.65);
    const chromeMat = makeMetalMat(0xcbd5e1, 0.24, 0.9);
    const brassMat = makeBrassMat(0xd4a950);
    const rubberMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85, metalness: 0.08 });

    // ─── 1. Omnidirectional Point Speaker Cluster (x = -5.6) ─────────
    const sourceStand = new THREE.Group();
    sourceStand.position.set(SRC_X, LAB_CONSTANTS.TABLE_Y, 0);
    root.add(sourceStand);

    const basePlate = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.78, 0.16, 24), darkMat);
    basePlate.position.y = 0.08;
    basePlate.castShadow = true;
    sourceStand.add(basePlate);

    const standPole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.085, AXIS_Y - 0.25, 16), chromeMat);
    standPole.position.y = (AXIS_Y - 0.1) * 0.5;
    sourceStand.add(standPole);

    // Central glowing omnidirectional speaker hub
    const clusterHub = new THREE.Group();
    clusterHub.position.set(0, AXIS_Y, 0);
    sourceStand.add(clusterHub);

    const hubCoreMat = makeEmissiveMat(0x38bdf8, 1.1, 0.25);
    const hubCore = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 1), hubCoreMat);
    clusterHub.add(hubCore);

    // Up to 10 satellite glowing speaker pods arranged in a symmetric cluster
    const sourcePods = [];
    const podGeom = new THREE.DodecahedronGeometry(0.18, 0);
    for (let i = 0; i < MAX_SOURCES; i += 1) {
      const podMat = makeEmissiveMat(0x38bdf8, 1.0, 0.25);
      const pod = new THREE.Mesh(podGeom, podMat);
      if (i === 0) {
        pod.position.set(0, 0, 0);
      } else {
        // Golden-angle Fibonacci ring around hub
        const idx = i - 1;
        const ang = (idx / 9) * Math.PI * 2;
        const elev = ((idx % 3) - 1) * 0.42;
        const rad = 0.56;
        pod.position.set(Math.cos(ang) * rad * 0.45, Math.sin(ang) * rad, Math.cos(elev) * Math.sin(ang + 1.1) * rad * 0.72);
      }
      clusterHub.add(pod);
      sourcePods.push({ mesh: pod, mat: podMat });
    }

    // ─── 2. Expanding Translucent Spherical Energy Shells ────────────
    const shellGeom = new THREE.SphereGeometry(1.0, 28, 20, -Math.PI * 0.44, Math.PI * 0.88, Math.PI * 0.16, Math.PI * 0.68);
    const waveShells = [];
    for (let i = 0; i < SHELL_COUNT; i += 1) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
        toneMapped: false,
      });
      const mesh = new THREE.Mesh(shellGeom, mat);
      mesh.position.set(SRC_X, AXIS_Y, 0);
      root.add(mesh);
      waveShells.push({ mesh, mat });
    }

    // ─── 3. 1/r² Solid-Angle Pyramid & Scaling Area Patch ────────────
    const areaGroup = new THREE.Group();
    root.add(areaGroup);

    const coneRays = [];
    const rayCornerSigns = [
      [1, 1],
      [1, -1],
      [-1, 1],
      [-1, -1],
    ];
    for (let i = 0; i < 4; i += 1) {
      const ray = createDashedLine(
        new THREE.Vector3(SRC_X, AXIS_Y, 0),
        new THREE.Vector3(RAIL_MAX_X, AXIS_Y, 0),
        0xfbbf24,
        0.22,
        0.14,
        0.62
      );
      areaGroup.add(ray);
      coneRays.push({ ray, sy: rayCornerSigns[i][0], sz: rayCornerSigns[i][1] });
    }

    // Fixed Unit Reference Area Patch (1×1 grid near r = 1 m)
    const refPatch = buildAreaPatchMesh(1, 0x38bdf8, 0x38bdf8);
    refPatch.group.position.set(SRC_X + 1.4, AXIS_Y, 0);
    refPatch.group.scale.set(1, 0.36, 0.36);
    areaGroup.add(refPatch.group);

    // Dynamic Scaled Area Patch at Meter position (4×4 grid showing area growth ∝ r²!)
    const meterPatch = buildAreaPatchMesh(4, 0xfbbf24, 0xfbbf24);
    meterPatch.group.position.set(rToWorldX(4.0), AXIS_Y, 0);
    areaGroup.add(meterPatch.group);

    // ─── 4. Graduated Acoustic Measurement Rail ──────────────────────
    const railLen = RAIL_MAX_X - RAIL_MIN_X + 1.2;
    const railBar = new THREE.Mesh(new THREE.BoxGeometry(railLen, 0.14, 0.56), slateMat);
    railBar.position.set((RAIL_MIN_X + RAIL_MAX_X) * 0.5, 0.07, 0);
    railBar.receiveShadow = true;
    root.add(railBar);

    // Rail distance graduation ticks (1, 5, 10, 15, 20 m)
    const tickGeom = new THREE.BoxGeometry(0.04, 0.16, 0.64);
    for (const rm of [1, 5, 10, 15, 20]) {
      const tk = new THREE.Mesh(tickGeom, brassMat);
      tk.position.set(rToWorldX(rm), 0.08, 0);
      root.add(tk);
    }

    // ─── 5. Draggable Digital Sound Level (dB) Meter ─────────────────
    const meterGroup = new THREE.Group();
    meterGroup.position.set(rToWorldX(4.0), LAB_CONSTANTS.TABLE_Y, 0);
    root.add(meterGroup);

    const carriage = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.22, 0.88), darkMat);
    carriage.position.y = 0.18;
    carriage.castShadow = true;
    meterGroup.add(carriage);

    const meterPost = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1.12, 14), chromeMat);
    meterPost.position.y = 0.82;
    meterGroup.add(meterPost);

    // Digital SPL meter body (angled subtly toward viewer while mic points straight at speaker)
    const meterChassis = new THREE.Mesh(new THREE.BoxGeometry(0.84, 1.56, 0.58), darkMat);
    meterChassis.position.set(0.24, 1.92, 0);
    meterChassis.castShadow = true;
    meterGroup.add(meterChassis);

    // Acoustic microphone probe + dark foam windscreen pointing left toward source (-X)
    const micNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.42, 14), chromeMat);
    micNeck.rotation.z = Math.PI / 2;
    micNeck.position.set(-0.34, AXIS_Y, 0);
    meterGroup.add(micNeck);

    const windscreen = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), rubberMat);
    windscreen.scale.set(1.25, 1, 1);
    windscreen.position.set(-0.56, AXIS_Y, 0);
    meterGroup.add(windscreen);

    // Live LCD Screen on Front Face (+Z) of SPL Meter
    const lcdCanvas = document.createElement('canvas');
    lcdCanvas.width = 256;
    lcdCanvas.height = 160;
    const lcdCtx = lcdCanvas.getContext('2d');
    const lcdTex = new THREE.CanvasTexture(lcdCanvas);
    lcdTex.colorSpace = THREE.SRGBColorSpace;

    const lcdPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.68, 0.44),
      new THREE.MeshBasicMaterial({ map: lcdTex, toneMapped: false })
    );
    lcdPlane.position.set(0.24, 2.32, 0.298);
    meterGroup.add(lcdPlane);

    // 10-Segment Glowing LED Bar Indicator on SPL Meter Front (+Z)
    const ledSegments = [];
    const ledGeom = new THREE.BoxGeometry(0.56, 0.06, 0.04);
    for (let i = 0; i < LED_COUNT; i += 1) {
      const segColor = i < 6 ? 0x22c55e : i < 8 ? 0xf59e0b : 0xef4444;
      const segMat = new THREE.MeshStandardMaterial({
        color: segColor,
        emissive: segColor,
        emissiveIntensity: 0.1,
        roughness: 0.3,
      });
      const seg = new THREE.Mesh(ledGeom, segMat);
      seg.position.set(0.24, 1.24 + i * 0.082, 0.295);
      meterGroup.add(seg);
      ledSegments.push({ mesh: seg, mat: segMat, color: segColor });
    }

    const meterHandle = createDragHandle(0xfbbf24, 0.26);
    meterHandle.position.set(0.24, 3.08, 0);
    meterGroup.add(meterHandle);

    this._state = {
      root,
      ui,
      labels,
      params: { ...this.defaultParams },
      clusterHub,
      hubCoreMat,
      sourcePods,
      waveShells,
      areaGroup,
      coneRays,
      refPatch,
      meterPatch,
      meterGroup,
      meterHandle,
      lcdCanvas,
      lcdCtx,
      lcdTex,
      ledSegments,
      shellScroll: 0,
      lastDb: 80,
      pingPulse: 0,
      suppressNextAudioEnable: false,
    };
  },

  onAudioEnabled(params) {
    if (this._state?.suppressNextAudioEnable) return;
    this.update(params);
  },

  onAction(actionKey, params) {
    const st = this._state;
    if (!st) return;
    if (actionKey === 'playBeep') {
      st.pingPulse = 1.0;
      st.suppressNextAudioEnable = true;
      try {
        st.ui.audio.enableFromUserGesture();
      } finally {
        st.suppressNextAudioEnable = false;
      }
      const gain = clamp(dbToAudioGain(st.lastDb) * 1.15, 0.015, 0.62);
      st.ui.audio.playPing({ freq: 1000, duration: 0.24, gain, type: 'sine' });
      this.update(params);
    }
  },

  getDragHandles() {
    const st = this._state;
    if (!st) return [];
    return [{ id: 'dbMeter', object: st.meterHandle, plane: 'xy', cursor: 'ew-resize' }];
  },

  onDrag(handleId, worldPos) {
    const st = this._state;
    if (!st || handleId !== 'dbMeter') return;
    const nextR = worldXToR(worldPos.x);
    st.ui.setParams({ distanceR: nextR });
  },

  update(params) {
    const st = this._state;
    if (!st) return;
    st.params = { ...params };

    const pMw = clamp(Number(params.sourcePowerMw) || 100, 1, 2000);
    const nSrc = clamp(Math.round(Number(params.numSources) || 1), 1, MAX_SOURCES);
    const r = clamp(Number(params.distanceR) || 4.0, 1.0, 20.0);

    const pTotW = nSrc * pMw * 1e-3;
    const area4PiR2 = 4 * Math.PI * r * r;
    const intensity = pTotW / area4PiR2;
    const db = dbFromIntensity(intensity);
    st.lastDb = db;

    // Position meter on rail
    const meterX = rToWorldX(r);
    st.meterGroup.position.x = meterX;

    // Update active speaker cluster pods & emissive brightness
    const powerNorm = clamp(Math.log10(pMw) / Math.log10(2000), 0.12, 1.0);
    const srcColor = db > 85 ? 0xf97316 : db >= 70 ? 0xfbbf24 : 0x38bdf8;
    st.hubCoreMat.color.setHex(srcColor);
    st.hubCoreMat.emissive.setHex(srcColor);
    st.hubCoreMat.emissiveIntensity = 0.65 + 1.0 * powerNorm;

    for (let i = 0; i < MAX_SOURCES; i += 1) {
      const pod = st.sourcePods[i];
      pod.mesh.visible = i < nSrc;
      pod.mat.color.setHex(srcColor);
      pod.mat.emissive.setHex(srcColor);
      pod.mat.emissiveIntensity = 0.7 + 0.9 * powerNorm;
    }

    // Update 1/r² Solid-Angle Area Patch visualization
    st.areaGroup.visible = Boolean(params.showAreaPatch);
    const patchX = meterX - 0.56; // aligned with meter windscreen!
    const dxRef = 1.4;
    const halfRef = 0.18;
    const slope = halfRef / dxRef;
    const dxCur = Math.max(0.8, patchX - SRC_X);
    const halfCur = clamp(slope * dxCur, 0.18, 1.75);

    st.meterPatch.group.position.set(patchX, AXIS_Y, 0);
    st.meterPatch.group.scale.set(1, halfCur * 2, halfCur * 2);

    const endX = Math.max(patchX + 0.35, RAIL_MAX_X - 0.2);
    const dxEnd = endX - SRC_X;
    const halfEnd = clamp(slope * dxEnd, 0.25, 1.85);
    for (const c of st.coneRays) {
      c.ray.setEndpoints(
        new THREE.Vector3(SRC_X, AXIS_Y, 0),
        new THREE.Vector3(endX, AXIS_Y + c.sy * halfEnd, c.sz * halfEnd)
      );
    }

    // Update 10-segment glowing LED bar & LCD screen on SPL Meter
    const litCount = clamp(Math.round(((db - 20) / 100) * LED_COUNT), 0, LED_COUNT);
    for (let i = 0; i < LED_COUNT; i += 1) {
      const seg = st.ledSegments[i];
      const on = i < litCount;
      seg.mat.emissiveIntensity = on ? 1.65 : 0.08;
      seg.mat.color.setHex(on ? seg.color : 0x1e293b);
    }
    drawSplMeterLcd(st.lcdCtx, 256, 160, db, r);
    st.lcdTex.needsUpdate = true;

    // 3D floating labels
    setDynamicLabel(
      st.labels,
      st.root,
      'src',
      `${nSrc}× Source · ${(pTotW * 1000).toFixed(0)} mW`,
      new THREE.Vector3(SRC_X, 3.55, 0),
      { color: '#7dd3fc', borderColor: 'rgba(56,189,248,0.5)', scale: 0.0092 }
    );
    setDynamicLabel(
      st.labels,
      st.root,
      'meter',
      `dB Meter · r = ${r.toFixed(1)} m · ${db.toFixed(1)} dB`,
      new THREE.Vector3(meterX + 0.24, 3.68, 0),
      {
        color: db > 85 ? '#fda4af' : db >= 70 ? '#fde68a' : '#6ee7b7',
        borderColor: db > 85 ? 'rgba(244,63,94,0.65)' : db >= 70 ? 'rgba(251,191,36,0.55)' : 'rgba(52,211,153,0.55)',
        scale: 0.0094,
      }
    );

    if (params.showAreaPatch) {
      setDynamicLabel(
        st.labels,
        st.root,
        'area',
        `Area ∝ r² (${(r * r).toFixed(0)}× at ${r.toFixed(1)} m)`,
        new THREE.Vector3(patchX, AXIS_Y - halfCur - 0.38, 0),
        { color: '#fde68a', scale: 0.0082 }
      );
    } else {
      const al = st.labels.get('area');
      if (al) al.visible = false;
    }

    // Perceptually scaled Web Audio reference tone tracking measured dB level L
    st.ui.audio.setTone({
      freq: 440,
      gain: dbToAudioGain(db),
      type: 'sine',
    });

    // HUD
    const envName = classifyEnvironment(db);
    let badge;
    if (db > 85) {
      badge = { text: `Hazardous Exposure (> 85 dB · ${envName})`, tone: 'alert' };
    } else if (db >= 70) {
      badge = { text: `Caution Level (70–85 dB · ${envName})`, tone: 'warn' };
    } else {
      badge = { text: `Safe Listening (< 70 dB · ${envName})`, tone: 'good' };
    }

    st.ui.setHUD({
      formulaLatex: 'I = \\frac{NP}{4\\pi r^2},\\quad L = 10\\log_{10}\\!\\left(\\frac{I}{I_0}\\right)',
      formulaText: 'I = NP / (4πr²), L = 10 log₁₀(I / I₀)',
      badge,
      metrics: [
        { label: 'Intensity I', value: formatIntensity(intensity), tone: 'accent' },
        { label: 'Sound Level L', value: `${db.toFixed(1)} dB`, tone: db > 85 ? 'rose' : db >= 70 ? 'amber' : 'emerald' },
        { label: 'Distance r', value: `${r.toFixed(1)} m`, tone: 'amber' },
        { label: 'Reference Env', value: envName, tone: db > 85 ? 'rose' : 'emerald' },
        { label: 'Log Rule Check', value: '2r → −6.0 dB · 2N → +3.0 dB', tone: '' },
      ],
      note: 'Try doubling r (e.g. 4 m → 8 m) to verify −6.0 dB, or doubling N (1 → 2 sources) to verify +3.0 dB!',
    });

    // PiP Preview: Decibel Scale Reference Bar & Live Safety Gauge
    st.ui.setImagePreview({
      title: 'Decibel Scale & Safety Meter',
      badge: `${db.toFixed(1)} dB`,
      badgeTone: db > 85 ? 'infinity' : db >= 70 ? 'virtual' : 'real',
      caption: `${envName} · I = ${formatIntensity(intensity)}`,
      draw: (ctx, w, h) => drawDecibelScalePip(ctx, w, h, db, r),
    });

    // Lab Graph (2 modes)
    // Mode 1: Decibel Level L (dB) vs Distance r (1–20 m)
    const dbPts = [];
    let minDbPlot = 130;
    let maxDbPlot = 0;
    for (let i = 0; i <= 95; i += 1) {
      const rx = lerp(1.0, 20.0, i / 95);
      const lx = dbFromIntensity(pTotW / (4 * Math.PI * rx * rx));
      dbPts.push({ x: rx, y: lx });
      if (lx < minDbPlot) minDbPlot = lx;
      if (lx > maxDbPlot) maxDbPlot = lx;
    }
    const yLo = Math.max(0, Math.floor((minDbPlot - 10) / 10) * 10);
    const yHi = Math.min(140, Math.ceil((maxDbPlot + 10) / 10) * 10);

    const mode1 = {
      tabLabel: 'L (dB) vs r',
      title: 'Sound Level L (dB) vs. Distance r',
      subtitle: `Total power NP = ${(pTotW * 1000).toFixed(0)} mW · Doubling r drops −6.0 dB`,
      xLabel: 'Distance r (m)',
      yLabel: 'Sound Level L (dB)',
      xMin: 1,
      xMax: 20,
      yMin: yLo,
      yMax: Math.max(yLo + 30, yHi),
      xTicks: 5,
      yTicks: 5,
      formatX: (v) => v.toFixed(0),
      formatY: (v) => v.toFixed(0),
      series: [{ points: dbPts, color: '#38bdf8', width: 2.1 }],
      guides: [{ y: 85, label: '85 dB Hazard', color: 'rgba(244, 63, 94, 0.8)' }],
      currentPoint: { x: r, y: db, color: '#fbbf24' },
      badgeText: `L(${r.toFixed(1)}m) = ${db.toFixed(1)} dB`,
    };

    // Mode 2: Linearised Intensity I (mW/m²) vs 1/r² (m⁻²)
    const invR2Max = 1.0; // at r = 1 m
    const iMaxMw = (pTotW / (4 * Math.PI)) * 1000; // mW/m² at 1/r² = 1
    const linPts = [
      { x: 0, y: 0 },
      { x: invR2Max, y: iMaxMw },
    ];
    const invR2Cur = 1 / (r * r);
    const iCurMw = intensity * 1000;

    const mode2 = {
      tabLabel: 'I vs 1/r² (Linear)',
      title: 'Inverse-Square Verification: I vs. 1/r²',
      subtitle: `Straight line through origin · Slope = NP / 4π = ${iMaxMw.toFixed(2)} mW`,
      xLabel: 'Inverse Squared Distance 1/r² (m⁻²)',
      yLabel: 'Intensity I (mW/m²)',
      xMin: 0,
      xMax: 1.05,
      yMin: 0,
      yMax: Math.max(0.1, iMaxMw * 1.08),
      xTicks: 5,
      yTicks: 4,
      formatX: (v) => v.toFixed(2),
      formatY: (v) => (iMaxMw >= 10 ? v.toFixed(1) : v.toFixed(3)),
      series: [{ points: linPts, color: '#34d399', width: 2.1 }],
      currentPoint: { x: invR2Cur, y: iCurMw, color: '#fbbf24' },
      badgeText: `Slope = NP/4π = ${iMaxMw.toFixed(2)} mW`,
      table: {
        title: 'Decibel Reference Landmarks',
        headers: ['Level (dB)', 'Intensity (W/m²)', 'Environment'],
        rows: [
          ['0 dB', '10⁻¹²', 'Threshold of hearing (I₀)'],
          ['40 dB', '10⁻⁸', 'Quiet library'],
          ['60 dB', '10⁻⁶', 'Normal conversation'],
          ['85 dB', '3.2×10⁻⁴', 'Hearing protection limit'],
          ['120 dB', '1.0', 'Threshold of pain / jet'],
        ],
      },
    };

    st.ui.setGraph({ modes: [mode1, mode2] });
  },

  tick(elapsed, dt) {
    const st = this._state;
    if (!st) return;
    const safeDt = Number.isFinite(dt) ? Math.min(dt, 0.05) : 0;
    const { params } = st;
    const pMw = clamp(Number(params.sourcePowerMw) || 100, 1, 2000);
    const nSrc = clamp(Math.round(Number(params.numSources) || 1), 1, MAX_SOURCES);
    const powerFactor = clamp(Math.log10(pMw * nSrc) / Math.log10(20000), 0.25, 1.0);

    // Gentle rotation & acoustic breathing of omnidirectional speaker cluster
    if (st.pingPulse > 0) {
      st.pingPulse = Math.max(0, st.pingPulse - safeDt * 3.5);
    }
    st.clusterHub.rotation.y = elapsed * 0.45;
    const pulse = 1.0 + 0.055 * powerFactor * Math.sin(elapsed * 16) + 0.16 * st.pingPulse;
    st.clusterHub.scale.setScalar(pulse);

    // Expand spherical energy shells outward from SRC_X, fading as ~1/r²!
    st.shellScroll = (st.shellScroll + safeDt * 0.24) % 1;
    const maxRadius = 11.8;
    const shellColor = st.lastDb > 85 ? 0xf97316 : st.lastDb >= 70 ? 0xfbbf24 : 0x38bdf8;

    for (let i = 0; i < SHELL_COUNT; i += 1) {
      const sh = st.waveShells[i];
      const u = (st.shellScroll + i / SHELL_COUNT) % 1;
      const rad = 0.55 + u * maxRadius;
      sh.mesh.scale.setScalar(rad);
      sh.mat.color.setHex(shellColor);
      // Physical 1/r^2 visual attenuation envelope
      const invSqFade = 1 / (1 + 4.8 * u * u);
      const edgeFade = Math.sin(u * Math.PI);
      sh.mat.opacity = clamp(0.42 * powerFactor * invSqFade * edgeFade, 0.015, 0.42);
    }
  },

  dispose(parentGroup) {
    const st = this._state;
    if (!st) return;
    st.ui.audio.silence();
    parentGroup.remove(st.root);
    disposeObject3D(st.root);
    this._state = null;
  },
};

function drawSplMeterLcd(ctx, w, h, db, r) {
  ctx.fillStyle = '#07171a';
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = db > 85 ? '#ef4444' : db >= 70 ? '#f59e0b' : '#22c55e';
  ctx.lineWidth = 5;
  ctx.strokeRect(4, 4, w - 8, h - 8);

  ctx.fillStyle = '#94a3b8';
  ctx.font = "600 19px 'JetBrains Mono', monospace";
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('SPL METER', 16, 14);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#7dd3fc';
  ctx.fillText(`r=${r.toFixed(1)}m`, w - 16, 14);

  ctx.fillStyle = db > 85 ? '#fda4af' : db >= 70 ? '#fde68a' : '#6ee7b7';
  ctx.font = "700 54px 'JetBrains Mono', monospace";
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`${db.toFixed(1)}`, w * 0.44, h * 0.58);

  ctx.font = "700 24px 'JetBrains Mono', monospace";
  ctx.textAlign = 'left';
  ctx.fillText('dB', w * 0.74, h * 0.62);
}

function drawDecibelScalePip(ctx, w, h, db, r) {
  ctx.fillStyle = '#050d1a';
  ctx.fillRect(0, 0, w, h);

  const padX = 12;
  const barY = 34;
  const barW = w - padX * 2;
  const barH = 20;

  // Color-coded hearing safety gradient bar (0 to 130 dB)
  const grad = ctx.createLinearGradient(padX, 0, padX + barW, 0);
  grad.addColorStop(0.0, '#10b981');
  grad.addColorStop(0.54, '#22c55e'); // 70 dB
  grad.addColorStop(0.66, '#f59e0b'); // 85 dB
  grad.addColorStop(0.85, '#ef4444'); // 110 dB
  grad.addColorStop(1.0, '#be123c');  // 130 dB
  ctx.fillStyle = grad;
  ctx.fillRect(padX, barY, barW, barH);

  ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
  ctx.strokeRect(padX, barY, barW, barH);

  // Current dB marker needle
  const u = clamp(db / 130, 0, 1);
  const mx = padX + u * barW;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(mx, barY - 2);
  ctx.lineTo(mx - 5, barY - 10);
  ctx.lineTo(mx + 5, barY - 10);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(mx, barY);
  ctx.lineTo(mx, barY + barH);
  ctx.stroke();

  // Scale labels
  ctx.font = "600 8.5px 'JetBrains Mono', monospace";
  ctx.fillStyle = '#94a3b8';
  ctx.textAlign = 'center';
  const marks = [
    { v: 0, t: '0' },
    { v: 40, t: '40' },
    { v: 70, t: '70' },
    { v: 85, t: '85' },
    { v: 120, t: '120' },
  ];
  for (const m of marks) {
    const x = padX + (m.v / 130) * barW;
    ctx.fillText(m.t, x, barY + barH + 11);
  }

  // Bottom inverse-square area comparison schematic
  const boxY = 82;
  ctx.fillStyle = '#cbd5e1';
  ctx.font = "600 9.5px 'JetBrains Mono', monospace";
  ctx.textAlign = 'left';
  ctx.fillText('Inverse-Square Spread:', padX, boxY);

  // Draw 1x1 box (r) vs 2x2 box (2r)
  const sq1 = 16;
  const x1 = padX + 12;
  const y1 = boxY + 24;
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x1, y1, sq1, sq1);
  ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
  ctx.fillRect(x1, y1, sq1, sq1);

  const sq2 = 32;
  const x2 = padX + 86;
  const y2 = boxY + 16;
  ctx.strokeStyle = '#fbbf24';
  ctx.strokeRect(x2, y2, sq2, sq2);
  ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
  ctx.fillRect(x2, y2, sq2, sq2);
  ctx.beginPath();
  ctx.moveTo(x2 + sq2 / 2, y2);
  ctx.lineTo(x2 + sq2 / 2, y2 + sq2);
  ctx.moveTo(x2, y2 + sq2 / 2);
  ctx.lineTo(x2 + sq2, y2 + sq2 / 2);
  ctx.stroke();

  ctx.fillStyle = '#7dd3fc';
  ctx.font = "600 9px 'JetBrains Mono', monospace";
  ctx.fillText('r → I', x1 - 4, y1 + sq1 + 13);
  ctx.fillStyle = '#fde68a';
  ctx.fillText('2r → I/4 (−6 dB)', x2 - 8, y2 + sq2 + 13);

  ctx.fillStyle = '#6ee7b7';
  ctx.textAlign = 'right';
  ctx.fillText(`Now: r=${r.toFixed(1)}m`, w - padX, h - 12);
}
