import * as THREE from 'three';
import {
  LAB_CONSTANTS,
  clamp,
  lerp,
  makeAnodizedMat,
  makeMetalMat,
  makeBrassMat,
  makeEmissiveMat,
  createDynamicWaveRibbon,
  createDynamicLine,
  createDragHandle,
  createTextSprite,
  setDynamicLabel,
  disposeObject3D,
} from '../utils/waveMath.js';

const RIBBON_PTS = 180;
const WAVE_X0 = -1.1;
const WAVE_X1 = 6.7;
const COLLAR_Y_MIN = 1.55; // bottom of prong => highest f2 (520 Hz)
const COLLAR_Y_MAX = 3.05; // top of prong => lowest f2 (240 Hz)

function f2ToCollarY(f2) {
  // Higher collar mass = larger moment of inertia = lower frequency
  const u = clamp((520 - f2) / (520 - 240), 0, 1);
  return lerp(COLLAR_Y_MIN, COLLAR_Y_MAX, u);
}

function collarYToF2(worldY) {
  const u = clamp((worldY - COLLAR_Y_MIN) / (COLLAR_Y_MAX - COLLAR_Y_MIN), 0, 1);
  return Math.round(520 - u * (520 - 240));
}

export default {
  id: 'acousticBeats',
  title: 'Acoustic Beats & Frequency Tuning',
  shortTitle: 'Acoustic Beats',
  formulaPreview: 'f_beat = |f₁ − f₂|',
  description:
    'Strike two tuning forks of slightly different frequencies to hear and visualize periodic loudness pulses (beats), and drag the brass tuning collar on Fork 2 to tune them into unison.',
  benchChip: 'Acoustics Bench · Tuning Forks & Beats',
  hideLabTable: false,
  hasAudio: true,
  iconSvg: `<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.5 9c1.5-5 3.5-5 5 0s3.5 5 5 0 3.5-5 5 0"/><path d="M1.5 9c2.5-3.2 5-3.2 7.5 0s5 3.2 7.5 0" stroke-dasharray="2 1.8" stroke-opacity="0.65"/></svg>`,
  cameraPreset: {
    pos3D: [0.4, 5.8, 15.6],
    target3D: [0.0, 2.0, 0.0],
    view2D: 'side',
    orthoHeight: 9.0,
    target2D: [0.0, 2.0, 0.0],
  },
  defaultParams: {
    f1: 440,
    f2: 444,
    showEnvelope: true,
    paused: false,
  },
  controls: [
    {
      type: 'range',
      key: 'f1',
      label: 'Fork 1 Frequency f₁',
      min: 240,
      max: 520,
      step: 1,
      unit: 'Hz',
      decimals: 0,
      hint: 'Reference steel tuning fork on back resonance box',
    },
    {
      type: 'range',
      key: 'f2',
      label: 'Fork 2 Frequency f₂',
      min: 240,
      max: 520,
      step: 1,
      unit: 'Hz',
      decimals: 0,
      hint: 'Drag the brass collar UP on Fork 2 to lower f₂ (or down to raise f₂)',
    },
    {
      type: 'toggle',
      key: 'showEnvelope',
      label: 'Show Beat Envelope',
      hint: 'Highlights slow amplitude modulation ±2A cos(π f_beat t)',
    },
    {
      type: 'button',
      key: 'strikeForks',
      label: 'Strike Both Forks',
      hint: 'Tap both tuning forks with the rubber mallet',
    },
    {
      type: 'toggle',
      key: 'paused',
      label: 'Pause Wave Animation',
    },
  ],

  _state: null,

  init(parentGroup, ui) {
    const root = new THREE.Group();
    root.name = 'acousticBeatsRoot';
    parentGroup.add(root);

    const labels = new Map();
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x9b6b43, roughness: 0.58, metalness: 0.06 });
    const woodDarkMat = new THREE.MeshStandardMaterial({ color: 0x3b2313, roughness: 0.88, metalness: 0.04 });
    const steelMat = makeMetalMat(0xdbeafe, 0.16, 0.94);
    const darkMat = makeAnodizedMat(0x182234, 0.42, 0.72);
    const chromeMat = makeMetalMat(0xcbd5e1, 0.22, 0.9);
    const brassMat = makeBrassMat(0xd4a950);
    const rubberMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85, metalness: 0.08 });

    // ─── Helper: Tuning Fork on Hollow Wooden Resonance Box ──────────
    function buildTuningForkUnit(accentHex) {
      const unit = new THREE.Group();

      // Hollow resonance box (open port facing +X toward mic)
      const boxW = 2.05;
      const boxH = 0.82;
      const boxD = 1.08;
      const boxMesh = new THREE.Mesh(new THREE.BoxGeometry(boxW, boxH, boxD), woodMat);
      boxMesh.position.set(0, boxH / 2 + 0.04, 0);
      boxMesh.castShadow = true;
      boxMesh.receiveShadow = true;
      unit.add(boxMesh);

      // Dark hollow acoustic sound port on +X face
      const port = new THREE.Mesh(new THREE.BoxGeometry(0.06, boxH - 0.18, boxD - 0.18), woodDarkMat);
      port.position.set(boxW / 2 - 0.01, boxH / 2 + 0.04, 0);
      unit.add(port);

      // Accent LED indicator strip on front face
      const badge = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 0.09, 0.04),
        makeEmissiveMat(accentHex, 0.9, 0.25)
      );
      badge.position.set(0, 0.26, boxD / 2 + 0.02);
      unit.add(badge);

      // Tuning Fork stem + U-bend + two vibrating prongs (hinged at y = 1.32)
      const forkBase = new THREE.Group();
      forkBase.position.set(0.15, boxH + 0.04, 0);
      unit.add(forkBase);

      const collarMount = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.14, 18), brassMat);
      collarMount.position.y = 0.07;
      forkBase.add(collarMount);

      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.075, 0.44, 16), steelMat);
      stem.position.y = 0.3;
      forkBase.add(stem);

      // Curved U-shoulder (Torus arc)
      const uBend = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.062, 12, 24, Math.PI), steelMat);
      uBend.rotation.z = Math.PI;
      uBend.position.y = 0.72;
      forkBase.add(uBend);

      // Twin prongs pivoting from shoulder (local y = 0.72 => world y ≈ 1.58)
      const prongLen = 1.72;
      const prongGeom = new THREE.BoxGeometry(0.11, prongLen, 0.12);

      const leftPivot = new THREE.Group();
      leftPivot.position.set(-0.28, 0.72, 0);
      const leftProng = new THREE.Mesh(prongGeom, steelMat);
      leftProng.position.y = prongLen / 2;
      leftProng.castShadow = true;
      leftPivot.add(leftProng);
      forkBase.add(leftPivot);

      const rightPivot = new THREE.Group();
      rightPivot.position.set(0.28, 0.72, 0);
      const rightProng = new THREE.Mesh(prongGeom, steelMat);
      rightProng.position.y = prongLen / 2;
      rightProng.castShadow = true;
      rightPivot.add(rightProng);
      forkBase.add(rightPivot);

      return { unit, leftPivot, rightPivot };
    }

    // Fork 1 (Back-Left, reference cyan)
    const fork1 = buildTuningForkUnit(0x38bdf8);
    fork1.unit.position.set(-5.0, LAB_CONSTANTS.TABLE_Y, -1.25);
    root.add(fork1.unit);

    // Fork 2 (Front-Left, tunable amber)
    const fork2 = buildTuningForkUnit(0xfbbf24);
    fork2.unit.position.set(-5.0, LAB_CONSTANTS.TABLE_Y, 1.25);
    root.add(fork2.unit);

    // Draggable Brass/Wax Tuning Collar on Fork 2's right prong!
    const collarGroup = new THREE.Group();
    collarGroup.position.set(-5.0 + 0.15 + 0.28, f2ToCollarY(444), 1.25);
    root.add(collarGroup);

    const collarSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 0.26), brassMat);
    collarGroup.add(collarSleeve);

    const thumbScrew = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.22, 12), brassMat);
    thumbScrew.rotation.z = Math.PI / 2;
    thumbScrew.position.x = 0.2;
    collarGroup.add(thumbScrew);

    const collarHandle = createDragHandle(0xfbbf24, 0.23);
    collarHandle.position.set(0.36, 0, 0.16);
    collarGroup.add(collarHandle);

    // Rubber Striking Mallet (animates a crisp tap on Strike Both Forks!)
    const malletPivot = new THREE.Group();
    malletPivot.position.set(-3.7, 2.2, 0.0);
    root.add(malletPivot);
    const malletStick = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 1.55, 10), woodMat);
    malletStick.position.set(0.45, 0.45, 0);
    malletStick.rotation.z = 0.65;
    const malletHead = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), rubberMat);
    malletHead.position.set(-0.02, 1.02, 0);
    malletPivot.add(malletStick, malletHead);
    malletPivot.visible = false;

    // ─── Central Condenser Microphone (x = -2.25) ────────────────────
    const micGroup = new THREE.Group();
    micGroup.position.set(-2.25, LAB_CONSTANTS.TABLE_Y, 0);
    root.add(micGroup);

    const micBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 0.14, 22), darkMat);
    micBase.position.y = 0.07;
    micGroup.add(micBase);

    const micPole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 1.62, 14), chromeMat);
    micPole.position.y = 0.9;
    micGroup.add(micPole);

    const micBody = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.11, 0.56, 16), makeAnodizedMat(0x334155, 0.3, 0.8));
    micBody.rotation.z = Math.PI / 2;
    micBody.position.set(0.05, 1.85, 0);
    micGroup.add(micBody);

    const micCap = new THREE.Mesh(new THREE.SphereGeometry(0.135, 16, 16), chromeMat);
    micCap.position.set(-0.26, 1.85, 0);
    micGroup.add(micCap);

    // Pulsing Beat Amplitude Halo Ring around Mic
    const beatHaloMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.75,
      toneMapped: false,
    });
    const beatHalo = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.036, 12, 32), beatHaloMat);
    beatHalo.rotation.y = Math.PI / 2;
    beatHalo.position.set(-0.22, 1.85, 0);
    micGroup.add(beatHalo);

    // ─── Glowing 3-Tier 3D Wave Ribbons (Zero GC!) ───────────────────
    // Subtle dark backdrop frame behind wave ribbons for clarity
    const scopeFrame = new THREE.Mesh(
      new THREE.PlaneGeometry(WAVE_X1 - WAVE_X0 + 0.5, 4.1),
      new THREE.MeshBasicMaterial({
        color: 0x091325,
        transparent: true,
        opacity: 0.52,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    scopeFrame.position.set((WAVE_X0 + WAVE_X1) * 0.5, 2.22, -0.18);
    root.add(scopeFrame);

    // Baseline equilibrium axes for the 3 wave ribbons
    const axisY1 = 3.55;
    const axisY2 = 2.45;
    const axisSum = 1.05;
    for (const ay of [axisY1, axisY2, axisSum]) {
      const axisPts = [new THREE.Vector3(WAVE_X0, ay, -0.05), new THREE.Vector3(WAVE_X1, ay, -0.05)];
      const axLine = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(axisPts),
        new THREE.LineBasicMaterial({ color: 0x475569, transparent: true, opacity: 0.45 })
      );
      root.add(axLine);
    }

    const ribbonY1 = createDynamicWaveRibbon(RIBBON_PTS, 0.042, 0x38bdf8, { opacity: 0.92, plane: 'xy' });
    const ribbonY2 = createDynamicWaveRibbon(RIBBON_PTS, 0.042, 0xfbbf24, { opacity: 0.92, plane: 'xy' });
    const ribbonSum = createDynamicWaveRibbon(RIBBON_PTS, 0.052, 0x34d399, { opacity: 0.96, plane: 'xy' });
    const envTopLine = createDynamicLine(RIBBON_PTS, 0xf472b6, 0.88);
    const envBotLine = createDynamicLine(RIBBON_PTS, 0xf472b6, 0.88);
    root.add(ribbonY1, ribbonY2, ribbonSum, envTopLine, envBotLine);

    // Pre-allocated point arrays (zero allocations in tick!)
    const ptsY1 = Array.from({ length: RIBBON_PTS }, () => ({ x: 0, y: axisY1, z: 0 }));
    const ptsY2 = Array.from({ length: RIBBON_PTS }, () => ({ x: 0, y: axisY2, z: 0 }));
    const ptsSum = Array.from({ length: RIBBON_PTS }, () => ({ x: 0, y: axisSum, z: 0 }));
    const ptsEnvTop = Array.from({ length: RIBBON_PTS }, () => ({ x: 0, y: axisSum, z: 0.04 }));
    const ptsEnvBot = Array.from({ length: RIBBON_PTS }, () => ({ x: 0, y: axisSum, z: 0.04 }));

    // Static tier tags on right margin
    const tag1 = createTextSprite('y₁', { fontSize: 24, color: '#7dd3fc', scale: 0.0085 });
    tag1.position.set(WAVE_X1 + 0.38, axisY1, 0);
    const tag2 = createTextSprite('y₂', { fontSize: 24, color: '#fde68a', scale: 0.0085 });
    tag2.position.set(WAVE_X1 + 0.38, axisY2, 0);
    const tagSum = createTextSprite('y₁ + y₂', { fontSize: 24, color: '#6ee7b7', scale: 0.0085 });
    tagSum.position.set(WAVE_X1 + 0.56, axisSum, 0);
    root.add(tag1, tag2, tagSum);

    this._state = {
      root,
      ui,
      labels,
      params: { ...this.defaultParams },
      fork1,
      fork2,
      collarGroup,
      collarHandle,
      malletPivot,
      beatHalo,
      beatHaloMat,
      ribbonY1,
      ribbonY2,
      ribbonSum,
      envTopLine,
      envBotLine,
      ptsY1,
      ptsY2,
      ptsSum,
      ptsEnvTop,
      ptsEnvBot,
      axisY1,
      axisY2,
      axisSum,
      simTime: 0,
      strikeAnim: 0,
      strikeBoost: 0,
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
    if (actionKey === 'strikeForks') {
      st.strikeAnim = 1.0;
      st.strikeBoost = 0.35;
      st.suppressNextAudioEnable = true;
      try {
        st.ui.audio.enableFromUserGesture();
      } finally {
        st.suppressNextAudioEnable = false;
      }
      st.ui.audio.playForkStrike({ f1: params.f1, f2: params.f2, gain: 0.35 });
      st.ui.audio.setDualTone({ f1: params.f1, f2: params.f2, gain1: 0.30, gain2: 0.30 });
    }
  },

  getDragHandles() {
    const st = this._state;
    if (!st) return [];
    return [{ id: 'tuningCollar', object: st.collarHandle, plane: 'xy', cursor: 'ns-resize' }];
  },

  onDrag(handleId, worldPos) {
    const st = this._state;
    if (!st || handleId !== 'tuningCollar') return;
    const nextF2 = collarYToF2(worldPos.y);
    st.ui.setParams({ f2: nextF2 });
  },

  update(params) {
    const st = this._state;
    if (!st) return;
    st.params = { ...params };

    const f1 = clamp(Number(params.f1) || 440, 240, 520);
    const f2 = clamp(Number(params.f2) || 444, 240, 520);
    const fBeat = Math.abs(f1 - f2);
    const fAvg = 0.5 * (f1 + f2);
    const tBeat = fBeat > 0 ? 1 / fBeat : Infinity;

    // Position tuning collar on Fork 2 prong
    st.collarGroup.position.y = f2ToCollarY(f2);

    // Show/hide envelope curves
    st.envTopLine.visible = Boolean(params.showEnvelope);
    st.envBotLine.visible = Boolean(params.showEnvelope);

    // Dynamic 3D labels
    setDynamicLabel(st.labels, st.root, 'f1', `Fork 1: ${f1} Hz`, new THREE.Vector3(-4.85, 3.85, -1.25), {
      color: '#7dd3fc',
      borderColor: 'rgba(56,189,248,0.5)',
      scale: 0.0088,
    });
    setDynamicLabel(
      st.labels,
      st.root,
      'f2',
      `Fork 2: ${f2} Hz (Drag Collar)`,
      new THREE.Vector3(-4.85, 3.85, 1.25),
      {
        color: '#fde68a',
        borderColor: 'rgba(251,191,36,0.55)',
        scale: 0.0088,
      }
    );
    setDynamicLabel(
      st.labels,
      st.root,
      'beatHdr',
      fBeat === 0 ? 'Unison (Zero Beats)' : `Beats: ${fBeat} Hz (T = ${tBeat.toFixed(2)} s)`,
      new THREE.Vector3(2.8, 4.35, 0),
      {
        color: fBeat === 0 ? '#6ee7b7' : '#f9a8d4',
        borderColor: fBeat === 0 ? 'rgba(52,211,153,0.6)' : 'rgba(244,114,182,0.5)',
        scale: 0.0094,
      }
    );

    // Real Dual-Tone Web Audio Beats!
    if (params.paused) {
      st.ui.audio.silence();
    } else {
      st.ui.audio.setDualTone({ f1, f2, gain1: 0.3, gain2: 0.3 });
    }

    // HUD
    let badge;
    if (fBeat === 0) {
      badge = { text: 'In Tune! Zero Beats (f₁ = f₂)', tone: 'good' };
    } else if (fBeat <= 10) {
      badge = { text: `Audible Beats · ${fBeat} pulses/s`, tone: 'info' };
    } else {
      badge = { text: 'Rapid Beat Roughness (> 10 Hz)', tone: 'warn' };
    }

    st.ui.setHUD({
      formulaLatex: 'f_{\\text{beat}} = |f_1 - f_2|,\\quad T_{\\text{beat}} = \\frac{1}{f_{\\text{beat}}}',
      formulaText: 'f_beat = |f₁ − f₂|, T_beat = 1 / f_beat',
      badge,
      metrics: [
        { label: 'Fork 1 (f₁)', value: `${f1} Hz`, tone: 'accent' },
        { label: 'Fork 2 (f₂)', value: `${f2} Hz`, tone: 'amber' },
        { label: 'Beat Freq f_beat', value: `${fBeat} Hz`, tone: fBeat === 0 ? 'emerald' : 'rose' },
        { label: 'Beat Period T_beat', value: Number.isFinite(tBeat) ? `${tBeat.toFixed(3)} s` : '∞ (Unison)', tone: 'emerald' },
        { label: 'Carrier f_avg', value: `${fAvg.toFixed(1)} Hz`, tone: '' },
      ],
      note:
        fBeat === 0
          ? 'Perfect unison! Both tuning forks vibrate in sync with constant loudness and zero beats.'
          : 'Turn Audio ON (M) to hear real acoustic beats! Drag the brass collar on Fork 2 until beats slow and stop.',
    });

    // Update ribbons immediately even if paused
    this._updateWaveGeometry(st.simTime);
    this._updatePreview(params, st.simTime);
    this._updateGraph(params);
  },

  _updateWaveGeometry(simTime) {
    const st = this._state;
    if (!st) return;
    const { params } = st;
    const f1 = clamp(Number(params.f1) || 440, 240, 520);
    const f2 = clamp(Number(params.f2) || 444, 240, 520);
    const fBeat = Math.abs(f1 - f2);
    const ampScale = 1.0 + st.strikeBoost;

    // Choose a clean time window across the ribbon showing ~2.5 beat packets
    const tWin = fBeat > 0 ? clamp(2.5 / fBeat, 0.14, 1.8) : 1.0;
    const fCarVis = Math.max(16 / tWin, fBeat * 3.5);
    const sign = f1 >= f2 ? 1 : -1;
    const f1Vis = fCarVis + 0.5 * sign * fBeat;
    const f2Vis = fCarVis - 0.5 * sign * fBeat;

    // Time scaling: 1x real time for fBeat <= 10 Hz so pulsing matches Web Audio!
    const scrollT = simTime * (fBeat > 10 ? 10 / fBeat : 1.0);

    const aSingle = 0.34 * ampScale;
    const aSum = 0.34 * ampScale;

    for (let i = 0; i < RIBBON_PTS; i += 1) {
      const u = i / (RIBBON_PTS - 1);
      const x = lerp(WAVE_X0, WAVE_X1, u);
      const tau = u * tWin - scrollT;

      const s1 = Math.sin(2 * Math.PI * f1Vis * tau);
      const s2 = Math.sin(2 * Math.PI * f2Vis * tau);
      const sSum = s1 + s2;
      const env = 2 * Math.abs(Math.cos(Math.PI * fBeat * tau));

      st.ptsY1[i].x = x;
      st.ptsY1[i].y = st.axisY1 + aSingle * s1;
      st.ptsY1[i].z = 0;

      st.ptsY2[i].x = x;
      st.ptsY2[i].y = st.axisY2 + aSingle * s2;
      st.ptsY2[i].z = 0;

      st.ptsSum[i].x = x;
      st.ptsSum[i].y = st.axisSum + aSum * sSum;
      st.ptsSum[i].z = 0;

      st.ptsEnvTop[i].x = x;
      st.ptsEnvTop[i].y = st.axisSum + aSum * env;
      st.ptsEnvTop[i].z = 0.05;

      st.ptsEnvBot[i].x = x;
      st.ptsEnvBot[i].y = st.axisSum - aSum * env;
      st.ptsEnvBot[i].z = 0.05;
    }

    st.ribbonY1.setPoints(st.ptsY1, 1.0);
    st.ribbonY2.setPoints(st.ptsY2, 1.0);
    st.ribbonSum.setPoints(st.ptsSum, 1.0);
    st.envTopLine.setPoints(st.ptsEnvTop);
    st.envBotLine.setPoints(st.ptsEnvBot);

    // Pulse microphone acoustic halo at exact beat rate
    const envNow = Math.abs(Math.cos(Math.PI * fBeat * scrollT));
    const haloScale = 0.72 + 0.62 * envNow * ampScale;
    st.beatHalo.scale.set(haloScale, haloScale, 1);
    st.beatHaloMat.opacity = clamp(0.18 + 0.75 * envNow, 0.12, 0.95);
  },

  _updatePreview(params, simTime) {
    const st = this._state;
    if (!st) return;
    const f1 = clamp(Number(params.f1) || 440, 240, 520);
    const f2 = clamp(Number(params.f2) || 444, 240, 520);
    const fBeat = Math.abs(f1 - f2);
    const scrollT = simTime * (fBeat > 10 ? 10 / fBeat : 1.0);

    st.ui.setImagePreview({
      title: 'Live Beat Oscilloscope',
      badge: fBeat === 0 ? 'UNISON (0 Hz)' : `f_beat = ${fBeat} Hz`,
      badgeTone: fBeat === 0 ? 'real' : 'virtual',
      caption: fBeat === 0 ? 'Constant amplitude · zero interference beating' : 'Emerald: Carrier wave · Pink dashed: Beat envelope',
      draw: (ctx, w, h) => drawBeatOscPip(ctx, w, h, fBeat, scrollT, Boolean(params.showEnvelope)),
    });
  },

  _updateGraph(params) {
    const st = this._state;
    if (!st) return;
    const f1 = clamp(Number(params.f1) || 440, 240, 520);
    const f2 = clamp(Number(params.f2) || 444, 240, 520);
    const fBeat = Math.abs(f1 - f2);

    // Mode 1: Beat Waveform & Envelope vs. Time (s)
    const tMax = fBeat > 0 ? clamp(2.5 / fBeat, 0.12, 1.5) : 0.04;
    const wavePts = [];
    const envPos = [];
    const envNeg = [];
    const samples = 240;
    const fCarPlot = fBeat > 0 ? Math.max(18 / tMax, fBeat * 4) : f1;

    for (let i = 0; i <= samples; i += 1) {
      const t = (i / samples) * tMax;
      const env = 2 * Math.abs(Math.cos(Math.PI * fBeat * t));
      const y = 2 * Math.cos(Math.PI * fBeat * t) * Math.sin(2 * Math.PI * fCarPlot * t);
      wavePts.push({ x: t, y });
      envPos.push({ x: t, y: env });
      envNeg.push({ x: t, y: -env });
    }

    const mode1Series = [{ points: wavePts, color: '#34d399', width: 1.6 }];
    if (params.showEnvelope) {
      mode1Series.push(
        { points: envPos, color: '#f472b6', width: 1.5, dash: [4, 3] },
        { points: envNeg, color: '#f472b6', width: 1.5, dash: [4, 3] }
      );
    }

    const mode1 = {
      tabLabel: 'Beat Wave vs Time',
      title: 'Beat Superposition & Envelope vs. Time',
      subtitle: `y₁ + y₂ = 2A cos(π f_beat t) sin(2π f_avg t) · f_beat = ${fBeat} Hz`,
      xLabel: 'Time t (s)',
      yLabel: 'Normalized Amplitude',
      xMin: 0,
      xMax: tMax,
      yMin: -2.3,
      yMax: 2.3,
      xTicks: 5,
      yTicks: 4,
      formatX: (v) => (tMax < 0.2 ? v.toFixed(3) : v.toFixed(2)),
      formatY: (v) => v.toFixed(1),
      series: mode1Series,
      guides: fBeat > 0 && 1 / fBeat <= tMax ? [{ x: 1 / fBeat, label: `T_beat=${(1 / fBeat).toFixed(2)}s`, color: 'rgba(251, 191, 36, 0.8)' }] : [],
      badgeText: fBeat === 0 ? 'Unison (no beats)' : `T_beat = ${(1 / fBeat).toFixed(3)} s`,
    };

    // Mode 2: V-shaped curve of f_beat = |f1 - f2| vs f2
    const vPts = [];
    for (let x = 240; x <= 520; x += 2) {
      vPts.push({ x, y: Math.abs(f1 - x) });
    }
    const maxY = Math.max(40, Math.abs(f1 - 240), Math.abs(520 - f1));

    const mode2 = {
      tabLabel: 'f_beat vs f₂ (V-Curve)',
      title: 'Beat Frequency f_beat vs. Fork 2 Frequency f₂',
      subtitle: `V-shaped curve reaches 0 Hz at resonance unison f₂ = f₁ = ${f1} Hz`,
      xLabel: 'Fork 2 Frequency f₂ (Hz)',
      yLabel: 'Beat Frequency f_beat (Hz)',
      xMin: 240,
      xMax: 520,
      yMin: 0,
      yMax: maxY * 1.08,
      xTicks: 7,
      yTicks: 4,
      formatX: (v) => Math.round(v),
      formatY: (v) => Math.round(v),
      series: [{ points: vPts, color: '#38bdf8', width: 2.0 }],
      guides: [{ x: f1, label: `Unison f₁=${f1} Hz`, color: 'rgba(52, 211, 153, 0.85)' }],
      currentPoint: { x: f2, y: fBeat, color: '#fbbf24' },
      badgeText: `|${f1} − ${f2}| = ${fBeat} Hz`,
    };

    st.ui.setGraph({ modes: [mode1, mode2] });
  },

  tick(elapsed, dt) {
    const st = this._state;
    if (!st) return;
    const safeDt = Number.isFinite(dt) ? Math.min(dt, 0.05) : 0;
    const { params } = st;

    // Rubber mallet strike animation
    if (st.strikeAnim > 0) {
      st.strikeAnim = Math.max(0, st.strikeAnim - safeDt * 2.8);
      st.malletPivot.visible = st.strikeAnim > 0.02;
      st.malletPivot.rotation.z = Math.sin(st.strikeAnim * Math.PI) * 0.95;
    } else {
      st.malletPivot.visible = false;
    }
    if (st.strikeBoost > 0) {
      st.strikeBoost = Math.max(0, st.strikeBoost - safeDt * 0.25);
    }

    if (!params.paused) {
      st.simTime += safeDt;

      // Subtle high-frequency symmetric prong flex on both tuning forks!
      const flex1 = (0.018 + 0.025 * st.strikeBoost) * Math.sin(elapsed * 42);
      const flex2 = (0.018 + 0.025 * st.strikeBoost) * Math.sin(elapsed * 44.5);
      st.fork1.leftPivot.rotation.z = flex1;
      st.fork1.rightPivot.rotation.z = -flex1;
      st.fork2.leftPivot.rotation.z = flex2;
      st.fork2.rightPivot.rotation.z = -flex2;

      this._updateWaveGeometry(st.simTime);
      this._updatePreview(params, st.simTime);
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

function drawBeatOscPip(ctx, w, h, fBeat, scrollT, showEnvelope) {
  ctx.fillStyle = '#04101a';
  ctx.fillRect(0, 0, w, h);

  const scopeW = w - 34;
  const mid = h * 0.52;
  const amp = h * 0.2;

  // Grid line
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(4, mid);
  ctx.lineTo(scopeW, mid);
  ctx.stroke();

  const tWin = fBeat > 0 ? clamp(2.4 / fBeat, 0.14, 1.8) : 1.0;
  const fCar = Math.max(18 / tWin, fBeat * 3.5);

  // Carrier superposition trace
  ctx.strokeStyle = '#34d399';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  for (let px = 4; px <= scopeW; px += 1.5) {
    const u = (px - 4) / (scopeW - 4);
    const tau = u * tWin - scrollT;
    const y = mid - amp * 2 * Math.cos(Math.PI * fBeat * tau) * Math.sin(2 * Math.PI * fCar * tau);
    if (px === 4) ctx.moveTo(px, y);
    else ctx.lineTo(px, y);
  }
  ctx.stroke();

  if (showEnvelope) {
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = '#f472b6';
    ctx.lineWidth = 1.3;
    for (const sgn of [-1, 1]) {
      ctx.beginPath();
      for (let px = 4; px <= scopeW; px += 2) {
        const u = (px - 4) / (scopeW - 4);
        const tau = u * tWin - scrollT;
        const env = 2 * Math.abs(Math.cos(Math.PI * fBeat * tau));
        const y = mid - sgn * amp * env;
        if (px === 4) ctx.moveTo(px, y);
        else ctx.lineTo(px, y);
      }
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  // Right-side live pulsing Beat VU Bar
  const envNow = Math.abs(Math.cos(Math.PI * fBeat * scrollT));
  const bx = scopeW + 8;
  const bw = 18;
  const by = 18;
  const bh = h - 36;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.strokeRect(bx, by, bw, bh);

  const fillH = bh * envNow;
  ctx.fillStyle = envNow > 0.7 ? '#34d399' : envNow > 0.3 ? '#fbbf24' : '#64748b';
  ctx.fillRect(bx + 2, by + bh - fillH, bw - 4, fillH);

  ctx.fillStyle = '#94a3b8';
  ctx.font = "600 8.5px 'JetBrains Mono', monospace";
  ctx.textAlign = 'center';
  ctx.fillText('VU', bx + bw / 2, h - 6);
}
