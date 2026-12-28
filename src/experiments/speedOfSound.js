import * as THREE from 'three';
import {
  LAB_CONSTANTS,
  clamp,
  lerp,
  speedOfSoundAir,
  makeAnodizedMat,
  makeMetalMat,
  makeBrassMat,
  makeGlassMat,
  makeEmissiveMat,
  createDynamicWaveRibbon,
  createDashedLine,
  createDragHandle,
  createTextSprite,
  setDynamicLabel,
  disposeObject3D,
} from '../utils/waveMath.js';

const MEDIUMS = {
  air: { label: 'Air', color: 0x38bdf8, sleeveColor: 0x38bdf8, sleeveOpacity: 0.0, speedFn: (T) => speedOfSoundAir(T) },
  helium: { label: 'Helium Gas', color: 0xc084fc, sleeveColor: 0xa855f7, sleeveOpacity: 0.14, speedFn: () => 1007 },
  water: { label: 'Fresh Water', color: 0x06b6d4, sleeveColor: 0x0891b2, sleeveOpacity: 0.26, speedFn: () => 1482 },
  steel: { label: 'Steel Bar', color: 0x94a3b8, sleeveColor: 0x64748b, sleeveOpacity: 0.55, speedFn: () => 5960 },
};

const ECHO_SCALE = 40; // distance (0.5–4.0 m) × 40 => 20–160 m echo wall distance
const EMITTER_X = -5.6;
const WALL_MIN_X = -2.2;
const WALL_MAX_X = 5.6;
const MIC1_X = -3.4;
const MIC2_MIN_X = -2.0;
const MIC2_MAX_X = 5.4;
const BELL_RING_COUNT = 6;
const PHASE_RING_COUNT = 10;
const RIBBON_PTS = 120;

function getSpeed(params) {
  if (params.mode === 'bellJar') return speedOfSoundAir(20);
  const m = MEDIUMS[params.medium] || MEDIUMS.air;
  return m.speedFn(Number(params.tempC) || 20);
}

function mapDistToX(dist, minX, maxX) {
  const u = clamp((dist - 0.5) / 3.5, 0, 1);
  return lerp(minX, maxX, u);
}

function mapXToDist(x, minX, maxX) {
  const u = clamp((x - minX) / (maxX - minX), 0, 1);
  return Math.round((0.5 + u * 3.5) * 20) / 20;
}

export default {
  id: 'speedOfSound',
  title: 'Speed of Sound & Mediums',
  shortTitle: 'Speed of Sound',
  formulaPreview: 'v = 2d / t',
  description:
    'Measure the speed of sound using echo timing, dual microphones, CRO phase alignment, and a vacuum bell jar across air, helium, water, and steel.',
  benchChip: 'Acoustics Bench · Echo Scale 20–160 m',
  hideLabTable: false,
  hasAudio: true,
  iconSvg: `<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 11.5V6.5l3-1.5v8l-3-1.5z"/><path d="M8.5 6.5a3.5 3.5 0 0 1 0 5"/><path d="M11 4.5a6.5 6.5 0 0 1 0 9"/><line x1="15" y1="3.5" x2="15" y2="14.5"/></svg>`,
  cameraPreset: {
    pos3D: [0.8, 5.2, 13.0],
    target3D: [0.0, 1.9, 0.0],
    view2D: 'side',
    orthoHeight: 7.8,
    target2D: [0.0, 1.9, 0.0],
  },
  defaultParams: {
    mode: 'echo',
    medium: 'air',
    tempC: 20,
    distance: 2.0,
    freq: 1000,
    pressureAtm: 1.0,
  },
  controls: [
    {
      type: 'segmented',
      key: 'mode',
      label: 'Experimental Method',
      options: [
        { value: 'echo', label: 'Echo Wall' },
        { value: 'dualMic', label: 'Dual-Mic' },
        { value: 'phaseCRO', label: 'CRO Phase' },
        { value: 'bellJar', label: 'Vacuum Bell Jar' },
      ],
    },
    {
      type: 'segmented',
      key: 'medium',
      label: 'Propagation Medium',
      options: [
        { value: 'air', label: 'Air' },
        { value: 'helium', label: 'Helium' },
        { value: 'water', label: 'Water' },
        { value: 'steel', label: 'Steel' },
      ],
      enabledWhen: (p) => p.mode !== 'bellJar',
      hint: 'Stiffer, less compressible solids transmit sound much faster',
    },
    {
      type: 'range',
      key: 'tempC',
      label: 'Air Temperature T',
      min: 0,
      max: 40,
      step: 1,
      unit: '°C',
      decimals: 0,
      enabledWhen: (p) => p.mode !== 'bellJar' && p.medium === 'air',
      hint: 'v ≈ 331.3 + 0.61 T in dry air',
    },
    {
      type: 'range',
      key: 'distance',
      label: 'Bench Distance (×40 m in Echo)',
      min: 0.5,
      max: 4.0,
      step: 0.05,
      unit: 'm',
      decimals: 2,
      enabledWhen: (p) => p.mode !== 'bellJar',
      hint: 'Drag the amber handle in 3D · Echo mode spans 20–160 m',
    },
    {
      type: 'range',
      key: 'freq',
      label: 'Signal Frequency f',
      min: 500,
      max: 2000,
      step: 10,
      unit: 'Hz',
      decimals: 0,
      enabledWhen: (p) => p.mode === 'phaseCRO',
      hint: 'Slide Mic 2 by one full wavelength λ to realign the two CRO traces',
    },
    {
      type: 'range',
      key: 'pressureAtm',
      label: 'Bell Jar Air Pressure',
      min: 0.0,
      max: 1.0,
      step: 0.02,
      unit: 'atm',
      decimals: 2,
      enabledWhen: (p) => p.mode === 'bellJar',
      hint: 'Evacuate air to 0.00 atm — sound fades while hammer keeps striking!',
    },
    {
      type: 'button',
      key: 'triggerPulse',
      label: 'Clap / Emit Pulse',
      enabledWhen: (p) => p.mode === 'echo' || p.mode === 'dualMic' || p.mode === 'bellJar',
      hint: 'Launch a fresh sound pulse (or strike bell) & hear realistic audio',
    },
  ],

  _state: null,

  init(parentGroup, ui) {
    const root = new THREE.Group();
    root.name = 'speedOfSoundRoot';
    parentGroup.add(root);

    const labels = new Map();
    const darkMat = makeAnodizedMat(0x182234, 0.42, 0.72);
    const slateMat = makeAnodizedMat(0x27354c, 0.38, 0.65);
    const chromeMat = makeMetalMat(0xcbd5e1, 0.22, 0.9);
    const brassMat = makeBrassMat(0xd4a950);
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x92623a, roughness: 0.62, metalness: 0.08 });
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.72, metalness: 0.12 });
    const rubberMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85, metalness: 0.1 });

    // Shared medium visual tube/tank sleeve (visible for Helium/Water/Steel)
    const mediumSleeveMat = new THREE.MeshPhysicalMaterial({
      color: 0x0891b2,
      roughness: 0.18,
      metalness: 0.2,
      transparent: true,
      opacity: 0.25,
      depthWrite: false,
    });
    const mediumSleeve = new THREE.Mesh(new THREE.BoxGeometry(10.8, 1.5, 1.7), mediumSleeveMat);
    mediumSleeve.position.set(0.1, 1.85, 0);
    mediumSleeve.visible = false;
    root.add(mediumSleeve);

    // ─── Helper: Microphone Assembly ─────────────────────────────────
    function buildMicStand(accentHex) {
      const g = new THREE.Group();
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.12, 20), darkMat);
      base.position.y = 0.06;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 1.52, 12), chromeMat);
      pole.position.y = 0.86;
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.45, 16), slateMat);
      head.rotation.z = Math.PI / 2;
      head.position.set(0.04, 1.82, 0);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.115, 14, 14), chromeMat);
      cap.position.set(-0.21, 1.82, 0);
      const ledMat = makeEmissiveMat(accentHex, 1.0, 0.2);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.105, 0.018, 10, 22), ledMat);
      ring.rotation.y = Math.PI / 2;
      ring.position.set(-0.14, 1.82, 0);
      g.add(base, pole, head, cap, ring);
      return { group: g, ledMat };
    }

    // ─── Helper: Digital Timer Canvas Box ────────────────────────────
    function buildTimerBox(titleStr) {
      const g = new THREE.Group();
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.15, 1.05), darkMat);
      chassis.position.y = 0.58;
      chassis.castShadow = true;
      g.add(chassis);

      const canvas = document.createElement('canvas');
      canvas.width = 256;
      canvas.height = 112;
      const ctx = canvas.getContext('2d');
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;

      const lcd = new THREE.Mesh(
        new THREE.PlaneGeometry(1.98, 0.78),
        new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })
      );
      lcd.position.set(0, 0.62, 0.535);
      g.add(lcd);

      const startLedMat = makeEmissiveMat(0x22c55e, 0.2, 0.2);
      const stopLedMat = makeEmissiveMat(0xf59e0b, 0.2, 0.2);
      const led1 = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), startLedMat);
      led1.position.set(-0.78, 1.06, 0.52);
      const led2 = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), stopLedMat);
      led2.position.set(0.78, 1.06, 0.52);
      g.add(led1, led2);

      const setReading = (msVal, statusText) => {
        ctx.fillStyle = '#071618';
        ctx.fillRect(0, 0, 256, 112);
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
        ctx.lineWidth = 3;
        ctx.strokeRect(3, 3, 250, 106);

        ctx.fillStyle = '#7dd3fc';
        ctx.font = "600 15px 'JetBrains Mono', monospace";
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        ctx.fillText(titleStr, 12, 10);

        ctx.fillStyle = '#34d399';
        ctx.font = "700 34px 'JetBrains Mono', monospace";
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const txt = msVal >= 100 ? `${msVal.toFixed(1)} ms` : msVal >= 10 ? `${msVal.toFixed(2)} ms` : `${msVal.toFixed(3)} ms`;
        ctx.fillText(txt, 128, 60);

        ctx.fillStyle = '#fbbf24';
        ctx.font = "500 13px 'JetBrains Mono', monospace";
        ctx.textAlign = 'center';
        ctx.fillText(statusText, 128, 94);
        tex.needsUpdate = true;
      };

      setReading(0, 'READY');
      return { group: g, setReading, startLedMat, stopLedMat };
    }

    // ─── MODE 1: ECHO WALL ───────────────────────────────────────────
    const echoGroup = new THREE.Group();
    root.add(echoGroup);

    // Track rail
    const echoRail = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.12, 0.52), slateMat);
    echoRail.position.set(0, 0.06, 0);
    echoGroup.add(echoRail);

    // Acoustic clapper & receiver horn at EMITTER_X
    const clapperGroup = new THREE.Group();
    clapperGroup.position.set(EMITTER_X, 0, 0);
    echoGroup.add(clapperGroup);

    const clapperPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.5, 16), darkMat);
    clapperPost.position.y = 0.75;
    clapperGroup.add(clapperPost);
    const clapperBase = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.16, 1.1), darkMat);
    clapperBase.position.y = 0.08;
    clapperGroup.add(clapperBase);

    const clapperTop = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.85, 0.44), woodMat);
    clapperTop.position.set(0.1, 1.92, 0.18);
    const clapperBot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.85, 0.44), woodMat);
    clapperBot.position.set(0.1, 1.92, -0.18);
    clapperGroup.add(clapperTop, clapperBot);

    // Receiver horn next to clapper
    const echoMic = buildMicStand(0x38bdf8);
    echoMic.group.position.set(EMITTER_X + 0.55, 0, 0.85);
    echoMic.group.rotation.y = Math.PI; // face right (+X) toward returning echo
    echoGroup.add(echoMic.group);

    // Digital echo timer positioned neatly behind rail
    const echoTimer = buildTimerBox('ECHO TIMER');
    echoTimer.group.position.set(-3.6, 0, -2.0);
    echoGroup.add(echoTimer.group);

    // Draggable Reflecting Wall
    const wallGroup = new THREE.Group();
    wallGroup.position.set(mapDistToX(2.0, WALL_MIN_X, WALL_MAX_X), 0, 0);
    echoGroup.add(wallGroup);

    const wallCarriage = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.24, 2.7), darkMat);
    wallCarriage.position.y = 0.18;
    wallGroup.add(wallCarriage);

    const wallBlock = new THREE.Mesh(new THREE.BoxGeometry(0.42, 3.1, 2.6), wallMat);
    wallBlock.position.set(0, 1.82, 0);
    wallBlock.castShadow = true;
    wallBlock.receiveShadow = true;
    wallGroup.add(wallBlock);

    // Acoustic reflection front plate
    const wallPlate = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.85, 2.35), chromeMat);
    wallPlate.position.set(-0.22, 1.82, 0);
    wallGroup.add(wallPlate);

    const echoWallHandle = createDragHandle(0xfbbf24, 0.26);
    echoWallHandle.position.set(0, 3.65, 0);
    wallGroup.add(echoWallHandle);

    // Animated outgoing & reflected pulse arcs (pre-allocated, zero GC!)
    const echoOutMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      toneMapped: false,
      depthWrite: false,
    });
    const echoOutArc = new THREE.Mesh(
      new THREE.SphereGeometry(1, 24, 18, -Math.PI * 0.28, Math.PI * 0.56, Math.PI * 0.28, Math.PI * 0.44),
      echoOutMat
    );
    echoOutArc.position.set(EMITTER_X + 0.2, 1.82, 0);
    echoGroup.add(echoOutArc);

    const echoBackMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      toneMapped: false,
      depthWrite: false,
    });
    const echoBackArc = new THREE.Mesh(
      new THREE.SphereGeometry(1, 24, 18, Math.PI - Math.PI * 0.28, Math.PI * 0.56, Math.PI * 0.28, Math.PI * 0.44),
      echoBackMat
    );
    echoBackArc.position.set(0, 1.82, 0);
    echoGroup.add(echoBackArc);

    const echoDistLine = createDashedLine(
      new THREE.Vector3(EMITTER_X, 0.35, 1.25),
      new THREE.Vector3(2, 0.35, 1.25),
      0x94a3b8
    );
    echoGroup.add(echoDistLine);

    // ─── MODE 2: DUAL-MIC TIMER ──────────────────────────────────────
    const dualMicGroup = new THREE.Group();
    dualMicGroup.visible = false;
    root.add(dualMicGroup);

    const dualRail = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.14, 0.5), chromeMat);
    dualRail.position.set(0, 0.07, 0);
    dualMicGroup.add(dualRail);

    // Impulse source at left
    const dualSource = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.4, 0.55, 20), darkMat);
    dualSource.rotation.z = Math.PI / 2;
    dualSource.position.set(EMITTER_X, 1.82, 0);
    dualMicGroup.add(dualSource);
    const dualSrcPost = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 1.6, 14), darkMat);
    dualSrcPost.position.set(EMITTER_X, 0.82, 0);
    dualMicGroup.add(dualSrcPost);

    const dmMic1 = buildMicStand(0x22c55e);
    dmMic1.group.position.set(MIC1_X, 0, 0);
    dualMicGroup.add(dmMic1.group);

    const dmMic2 = buildMicStand(0xfbbf24);
    dmMic2.group.position.set(mapDistToX(2.0, MIC2_MIN_X, MIC2_MAX_X), 0, 0);
    dualMicGroup.add(dmMic2.group);

    const dualMicHandle = createDragHandle(0xfbbf24, 0.25);
    dualMicHandle.position.set(0, 2.55, 0);
    dmMic2.group.add(dualMicHandle);

    const dualTimer = buildTimerBox('Δt COUNTER');
    dualTimer.group.position.set(0, 0, -2.0);
    dualMicGroup.add(dualTimer.group);

    const dualPulseMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      toneMapped: false,
      depthWrite: false,
    });
    const dualPulseRing = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.04, 12, 32), dualPulseMat);
    dualPulseRing.rotation.y = Math.PI / 2;
    dualPulseRing.position.set(EMITTER_X, 1.82, 0);
    dualMicGroup.add(dualPulseRing);

    const dualSpanLine = createDashedLine(
      new THREE.Vector3(MIC1_X, 0.4, 0.9),
      new THREE.Vector3(2, 0.4, 0.9),
      0xfbbf24
    );
    dualMicGroup.add(dualSpanLine);

    // ─── MODE 3: CRO PHASE METHOD ────────────────────────────────────
    const phaseGroup = new THREE.Group();
    phaseGroup.visible = false;
    root.add(phaseGroup);

    const phaseRail = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.14, 0.5), slateMat);
    phaseRail.position.set(0, 0.07, 0);
    phaseGroup.add(phaseRail);

    // Continuous speaker
    const phaseSpk = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.2, 1.45), darkMat);
    phaseSpk.position.set(EMITTER_X, 1.15, 0);
    phaseSpk.castShadow = true;
    phaseGroup.add(phaseSpk);
    const phaseCone = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.06, 12, 28), chromeMat);
    phaseCone.rotation.y = Math.PI / 2;
    phaseCone.position.set(EMITTER_X + 0.59, 1.55, 0);
    phaseGroup.add(phaseCone);

    const phMic1 = buildMicStand(0x38bdf8);
    phMic1.group.position.set(MIC1_X, 0, 0.35);
    phaseGroup.add(phMic1.group);

    const phMic2 = buildMicStand(0xfbbf24);
    phMic2.group.position.set(mapDistToX(2.0, MIC2_MIN_X, MIC2_MAX_X), 0, -0.35);
    phaseGroup.add(phMic2.group);

    const phaseMicHandle = createDragHandle(0xfbbf24, 0.25);
    phaseMicHandle.position.set(0, 2.55, 0);
    phMic2.group.add(phaseMicHandle);

    // Continuous wave ribbon + pooled phase rings
    const phaseWaveRibbon = createDynamicWaveRibbon(RIBBON_PTS, 0.055, 0x38bdf8, { opacity: 0.9, plane: 'xy' });
    phaseGroup.add(phaseWaveRibbon);
    const phaseRibbonPts = Array.from({ length: RIBBON_PTS }, () => ({ x: 0, y: 1.82, z: 0 }));

    const phaseRings = [];
    const prGeom = new THREE.TorusGeometry(0.48, 0.02, 8, 28);
    for (let i = 0; i < PHASE_RING_COUNT; i += 1) {
      const m = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.45,
        toneMapped: false,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(prGeom, m);
      mesh.rotation.y = Math.PI / 2;
      mesh.position.set(EMITTER_X + 0.6, 1.82, 0);
      phaseGroup.add(mesh);
      phaseRings.push({ mesh, mat: m });
    }

    // Glowing emerald halo on Mic 2 when in phase (Δx = nλ)
    const inPhaseHaloMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.0,
      toneMapped: false,
    });
    const inPhaseHalo = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.035, 10, 28), inPhaseHaloMat);
    inPhaseHalo.position.set(0, 1.82, 0);
    phMic2.group.add(inPhaseHalo);

    // ─── MODE 4: VACUUM BELL JAR ─────────────────────────────────────
    const bellJarGroup = new THREE.Group();
    bellJarGroup.visible = false;
    root.add(bellJarGroup);

    // Heavy vacuum base plate at x = -0.7
    const jarCenterX = -0.7;
    const vacBase = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.2, 0.34, 36), darkMat);
    vacBase.position.set(jarCenterX, 0.17, 0);
    vacBase.castShadow = true;
    bellJarGroup.add(vacBase);

    const oRing = new THREE.Mesh(new THREE.TorusGeometry(1.74, 0.06, 12, 40), rubberMat);
    oRing.rotation.x = Math.PI / 2;
    oRing.position.set(jarCenterX, 0.35, 0);
    bellJarGroup.add(oRing);

    // Electric Brass Bell suspended inside jar
    const bellInner = new THREE.Group();
    bellInner.position.set(jarCenterX, 0.35, 0);
    bellJarGroup.add(bellInner);

    // Insulating rubber suspension cords from top of dome
    for (const sx of [-0.22, 0.22]) {
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.45, 8), rubberMat);
      cord.position.set(sx, 2.85, 0);
      bellInner.add(cord);
    }

    // Bell mounting frame + electromagnet coils
    const bellFrame = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.85, 0.26), darkMat);
    bellFrame.position.set(0, 1.98, 0);
    bellInner.add(bellFrame);

    const coilMat = makeBrassMat(0xb45309);
    for (const cx of [-0.18, 0.18]) {
      const coil = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.42, 16), coilMat);
      coil.position.set(cx, 2.02, 0.18);
      bellInner.add(coil);
    }

    // Polished Brass Gong Dome
    const gong = new THREE.Mesh(
      new THREE.SphereGeometry(0.54, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.52),
      brassMat
    );
    gong.rotation.x = Math.PI / 2;
    gong.position.set(0, 1.15, 0.12);
    bellInner.add(gong);
    const gongBolt = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.2, 12), chromeMat);
    gongBolt.rotation.x = Math.PI / 2;
    gongBolt.position.set(0, 1.15, 0.42);
    bellInner.add(gongBolt);

    // Pivoting Vibrating Hammer Arm (strikes gong continuously in tick!)
    const hammerPivot = new THREE.Group();
    hammerPivot.position.set(0.32, 1.85, 0.28);
    bellInner.add(hammerPivot);

    const hammerArm = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.72, 10), chromeMat);
    hammerArm.position.set(0.18, -0.34, 0);
    hammerArm.rotation.z = 0.48;
    hammerPivot.add(hammerArm);

    const hammerBall = new THREE.Mesh(new THREE.SphereGeometry(0.105, 16, 16), brassMat);
    hammerBall.position.set(0.35, -0.66, 0);
    hammerPivot.add(hammerBall);

    // Transparent Glass Bell Jar Dome
    const jarGlassMat = makeGlassMat({ color: 0xdcf4ff, opacity: 0.24, transmission: 0.85, roughness: 0.05 });
    const jarCyl = new THREE.Mesh(new THREE.CylinderGeometry(1.74, 1.74, 2.55, 40, 1, true), jarGlassMat);
    jarCyl.position.set(jarCenterX, 1.62, 0);
    bellJarGroup.add(jarCyl);

    const jarDome = new THREE.Mesh(
      new THREE.SphereGeometry(1.74, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.5),
      jarGlassMat
    );
    jarDome.position.set(jarCenterX, 2.89, 0);
    bellJarGroup.add(jarDome);

    const jarKnob = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 16), jarGlassMat);
    jarKnob.position.set(jarCenterX, 4.78, 0);
    bellJarGroup.add(jarKnob);

    // Animated sound wave rings radiating from bell (opacity scales with pressureAtm!)
    const bellWaveRings = [];
    const bellRingGeom = new THREE.TorusGeometry(0.65, 0.028, 10, 36);
    for (let i = 0; i < BELL_RING_COUNT; i += 1) {
      const m = new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.65,
        toneMapped: false,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(bellRingGeom, m);
      mesh.position.set(jarCenterX, 1.55, 0.2);
      bellJarGroup.add(mesh);
      bellWaveRings.push({ mesh, mat: m });
    }

    // Rotary Vacuum Pump + Hose + Analog Pressure Gauge (right side, x = 4.2)
    const pumpGroup = new THREE.Group();
    pumpGroup.position.set(4.1, 0, 0);
    bellJarGroup.add(pumpGroup);

    const pumpMotor = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 1.65, 24), slateMat);
    pumpMotor.rotation.z = Math.PI / 2;
    pumpMotor.position.set(0.15, 0.72, 0);
    pumpMotor.castShadow = true;
    pumpGroup.add(pumpMotor);

    const pumpBase = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.2, 1.35), darkMat);
    pumpBase.position.y = 0.1;
    pumpGroup.add(pumpBase);

    // Vacuum hose connecting base plate to pump
    const hoseCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(jarCenterX + 1.95, 0.22, 0.2),
      new THREE.Vector3(1.85, 0.25, 0.55),
      new THREE.Vector3(2.85, 0.52, 0.35),
      new THREE.Vector3(3.35, 0.82, 0.0),
    ]);
    const hoseMesh = new THREE.Mesh(new THREE.TubeGeometry(hoseCurve, 28, 0.075, 10, false), rubberMat);
    bellJarGroup.add(hoseMesh);

    // Dial Pressure Gauge sitting on top of pump manifold
    const gaugeBody = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.24, 28), chromeMat);
    gaugeBody.rotation.x = Math.PI / 2;
    gaugeBody.position.set(-0.35, 1.95, 0);
    pumpGroup.add(gaugeBody);

    const gaugeStem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.65, 12), brassMat);
    gaugeStem.position.set(-0.35, 1.25, 0);
    pumpGroup.add(gaugeStem);

    // Gauge dial face
    const gCanvas = document.createElement('canvas');
    gCanvas.width = 256;
    gCanvas.height = 256;
    const gCtx = gCanvas.getContext('2d');
    drawPressureDialFace(gCtx, 256, 256);
    const gTex = new THREE.CanvasTexture(gCanvas);
    gTex.colorSpace = THREE.SRGBColorSpace;
    const gaugeFace = new THREE.Mesh(
      new THREE.CircleGeometry(0.51, 28),
      new THREE.MeshBasicMaterial({ map: gTex, toneMapped: false })
    );
    gaugeFace.position.set(-0.35, 1.95, 0.125);
    pumpGroup.add(gaugeFace);

    // Rotating Red Gauge Needle
    const gaugeNeedlePivot = new THREE.Group();
    gaugeNeedlePivot.position.set(-0.35, 1.95, 0.14);
    pumpGroup.add(gaugeNeedlePivot);

    const needleMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.036, 0.42, 0.02),
      makeEmissiveMat(0xef4444, 0.95, 0.2)
    );
    needleMesh.position.y = 0.16;
    gaugeNeedlePivot.add(needleMesh);

    const needleCap = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 14), darkMat);
    needleCap.rotation.x = Math.PI / 2;
    gaugeNeedlePivot.add(needleCap);

    const pumpTag = createTextSprite('Vacuum Pump', { fontSize: 26, color: '#cbd5e1', scale: 0.0082 });
    pumpTag.position.set(0.25, 0.35, 0.95);
    pumpGroup.add(pumpTag);

    this._state = {
      root,
      ui,
      labels,
      params: { ...this.defaultParams },
      mediumSleeve,
      mediumSleeveMat,
      // Mode groups
      echoGroup,
      dualMicGroup,
      phaseGroup,
      bellJarGroup,
      // Echo objects
      clapperTop,
      clapperBot,
      wallGroup,
      echoWallHandle,
      echoOutArc,
      echoOutMat,
      echoBackArc,
      echoBackMat,
      echoDistLine,
      echoTimer,
      // Dual Mic objects
      dmMic1,
      dmMic2,
      dualMicHandle,
      dualTimer,
      dualPulseRing,
      dualPulseMat,
      dualSpanLine,
      // Phase CRO objects
      phMic1,
      phMic2,
      phaseMicHandle,
      phaseWaveRibbon,
      phaseRibbonPts,
      phaseRings,
      inPhaseHaloMat,
      // Bell jar objects
      hammerPivot,
      bellWaveRings,
      gaugeNeedlePivot,
      // Pulse animation state
      pulseActive: true,
      pulseProgress: 0, // 0..1 outgoing, 1..2 returning (echo) or 0..1 across rail (dualMic)
      clapAnim: 0,
      echoTimeoutId: 0,
      phaseAnim: 0,
      bellWaveScroll: 0,
      bellStrikeTimer: 0.48,
      suppressNextAudioEnable: false,
    };
  },

  onAudioEnabled(params) {
    const st = this._state;
    if (!st || st.suppressNextAudioEnable) return;
    const mode = params.mode;
    if (mode === 'echo' || mode === 'dualMic') {
      this._launchPulse(params, true);
    } else if (mode === 'bellJar') {
      const pAtm = clamp(Number(params.pressureAtm) ?? 1.0, 0, 1);
      st.bellStrikeTimer = 0;
      if (pAtm > 0.015) {
        st.ui.audio.playBellStrike({ gain: 0.36 * Math.pow(pAtm, 1.35) });
      }
    } else {
      this.update(params);
    }
  },

  onAction(actionKey, params) {
    const st = this._state;
    if (!st) return;
    if (actionKey === 'triggerPulse') {
      st.suppressNextAudioEnable = true;
      try {
        st.ui.audio.enableFromUserGesture();
      } finally {
        st.suppressNextAudioEnable = false;
      }
      this._launchPulse(params, true);
    }
  },

  _launchPulse(params, playAudio = true) {
    const st = this._state;
    if (!st) return;
    clearTimeout(st.echoTimeoutId);
    st.pulseActive = true;
    st.pulseProgress = 0;
    st.clapAnim = 1.0;

    const v = getSpeed(params);
    if (params.mode === 'echo') {
      const dEcho = (Number(params.distance) || 2) * ECHO_SCALE;
      const echoTravelTimeSec = (2 * dEcho) / v;
      st.echoTimer.startLedMat.emissiveIntensity = 1.4;
      st.echoTimer.stopLedMat.emissiveIntensity = 0.15;
      st.echoTimer.setReading(0, 'EMITTED…');
      if (playAudio) {
        st.ui.audio.playEchoClap({
          delaySec: Math.max(0.08, Math.min(1.5, echoTravelTimeSec)),
          gain: 0.55,
        });
      }
    } else if (params.mode === 'dualMic') {
      st.dualTimer.startLedMat.emissiveIntensity = 0.15;
      st.dualTimer.stopLedMat.emissiveIntensity = 0.15;
      st.dualTimer.setReading(0, 'CLAPPED…');
      if (playAudio) {
        st.ui.audio.playClap({ gain: 0.55 });
      }
    } else if (params.mode === 'bellJar') {
      const pAtm = clamp(Number(params.pressureAtm) ?? 1.0, 0, 1);
      st.bellStrikeTimer = 0;
      if (playAudio && pAtm > 0.015) {
        st.ui.audio.playBellStrike({ gain: 0.42 * pAtm });
      }
    }
  },

  getDragHandles() {
    const st = this._state;
    if (!st) return [];
    if (st.params.mode === 'echo') {
      return [{ id: 'echoWall', object: st.echoWallHandle, plane: 'xy', cursor: 'ew-resize' }];
    }
    if (st.params.mode === 'dualMic') {
      return [{ id: 'dualMic2', object: st.dualMicHandle, plane: 'xy', cursor: 'ew-resize' }];
    }
    if (st.params.mode === 'phaseCRO') {
      return [{ id: 'phaseMic2', object: st.phaseMicHandle, plane: 'xy', cursor: 'ew-resize' }];
    }
    return [];
  },

  onDrag(handleId, worldPos) {
    const st = this._state;
    if (!st) return;
    if (handleId === 'echoWall') {
      const nextDist = mapXToDist(worldPos.x, WALL_MIN_X, WALL_MAX_X);
      st.ui.setParams({ distance: nextDist });
    } else if (handleId === 'dualMic2' || handleId === 'phaseMic2') {
      const nextDist = mapXToDist(worldPos.x, MIC2_MIN_X, MIC2_MAX_X);
      st.ui.setParams({ distance: nextDist });
    }
  },

  update(params) {
    const st = this._state;
    if (!st) return;
    const prevMode = st.params.mode;
    st.params = { ...params };

    const mode = params.mode;
    const med = MEDIUMS[params.medium] || MEDIUMS.air;
    const v = getSpeed(params);
    const vAir = speedOfSoundAir(Number(params.tempC) || 20);
    const dist = clamp(Number(params.distance) || 2.0, 0.5, 4.0);
    const freq = clamp(Number(params.freq) || 1000, 500, 2000);
    const pAtm = clamp(Number(params.pressureAtm) ?? 1.0, 0, 1);

    // Clear pending echo ping if switching modes
    if (prevMode !== mode) {
      clearTimeout(st.echoTimeoutId);
      st.pulseActive = true;
      st.pulseProgress = 0;
      if (mode === 'bellJar') st.bellStrikeTimer = 0.48;
    }

    // Visibility of mode sub-scenes
    st.echoGroup.visible = mode === 'echo';
    st.dualMicGroup.visible = mode === 'dualMic';
    st.phaseGroup.visible = mode === 'phaseCRO';
    st.bellJarGroup.visible = mode === 'bellJar';

    // Medium visual sleeve (for Helium / Water / Steel in acoustic modes)
    const showSleeve = mode !== 'bellJar' && med.sleeveOpacity > 0.01;
    st.mediumSleeve.visible = showSleeve;
    if (showSleeve) {
      st.mediumSleeveMat.color.setHex(med.sleeveColor);
      st.mediumSleeveMat.opacity = med.sleeveOpacity;
    }

    // Hide all stale dynamic labels before setting active mode labels
    for (const spr of st.labels.values()) spr.visible = false;

    // Position hardware & update audio per mode
    const lambda = v / freq;
    let hudFormulaLatex = 'v = \\frac{2d}{t},\\quad v_{\\text{air}} \\approx 331.3 + 0.61T';
    let hudFormulaText = 'v = 2d / t, v_air ≈ 331.3 + 0.61T';
    let hudMetrics = [];
    let hudBadge = { text: `${med.label} · v = ${v.toFixed(1)} m/s`, tone: 'info' };
    let hudNote = '';

    // Bench chip
    if (mode === 'echo') {
      st.ui.setBenchChip('Echo Scale: d = 20 to 160 m');
      const wallX = mapDistToX(dist, WALL_MIN_X, WALL_MAX_X);
      st.wallGroup.position.x = wallX;
      st.echoBackArc.position.x = wallX - 0.25;
      st.echoDistLine.setEndpoints(
        new THREE.Vector3(EMITTER_X + 0.2, 0.35, 1.3),
        new THREE.Vector3(wallX - 0.22, 0.35, 1.3),
        0x94a3b8
      );
      st.echoOutMat.color.setHex(med.color);

      const dEcho = dist * ECHO_SCALE;
      const tSec = (2 * dEcho) / v;
      const tMs = tSec * 1000;
      if (!st.pulseActive) {
        st.echoTimer.setReading(tMs, `2d = ${(2 * dEcho).toFixed(0)} m`);
      }

      setDynamicLabel(st.labels, st.root, 'eSrc', 'Clapper & Mic', new THREE.Vector3(EMITTER_X, 2.95, 0), {
        color: '#7dd3fc',
        scale: 0.0088,
      });
      setDynamicLabel(
        st.labels,
        st.root,
        'eWall',
        `Reflecting Wall · d = ${dEcho.toFixed(0)} m`,
        new THREE.Vector3(wallX, 4.18, 0),
        { color: '#fde68a', borderColor: 'rgba(251,191,36,0.55)', scale: 0.0092 }
      );

      st.ui.audio.silence();

      hudMetrics = [
        { label: 'Medium', value: params.medium === 'air' ? `Air (${params.tempC}°C)` : med.label, tone: 'accent' },
        { label: 'Speed v', value: `${v.toFixed(1)} m/s`, tone: 'emerald' },
        { label: 'Wall Distance d', value: `${dEcho.toFixed(0)} m (2d=${(2 * dEcho).toFixed(0)} m)`, tone: 'amber' },
        { label: 'Echo Time t', value: `${tMs.toFixed(1)} ms`, tone: 'accent' },
        { label: 'λ at 1 kHz', value: `${(v / 1000).toFixed(3)} m`, tone: '' },
      ];
      hudNote = 'Drag the reflecting wall or click Clap / Emit Pulse to time the round-trip echo (2d = vt).';
    } else if (mode === 'dualMic') {
      st.ui.setBenchChip('Dual-Mic Bench: Δx = 0.50 to 4.00 m');
      const m2x = mapDistToX(dist, MIC2_MIN_X, MIC2_MAX_X);
      st.dmMic2.group.position.x = m2x;
      st.dualSpanLine.setEndpoints(
        new THREE.Vector3(MIC1_X, 0.42, 0.85),
        new THREE.Vector3(m2x, 0.42, 0.85),
        0xfbbf24
      );
      st.dualPulseMat.color.setHex(med.color);

      const dtSec = dist / v;
      const dtMs = dtSec * 1000;
      if (!st.pulseActive) {
        st.dualTimer.setReading(dtMs, `Δx = ${dist.toFixed(2)} m`);
      }

      setDynamicLabel(st.labels, st.root, 'dm1', 'Mic 1 (Start)', new THREE.Vector3(MIC1_X, 2.55, 0), {
        color: '#6ee7b7',
        scale: 0.0085,
      });
      setDynamicLabel(
        st.labels,
        st.root,
        'dm2',
        `Mic 2 (Stop) · Δx = ${dist.toFixed(2)} m`,
        new THREE.Vector3(m2x, 3.05, 0),
        { color: '#fde68a', borderColor: 'rgba(251,191,36,0.55)', scale: 0.009 }
      );

      st.ui.audio.silence();

      hudFormulaLatex = 'v = \\frac{\\Delta x}{\\Delta t},\\quad v_{\\text{air}} \\approx 331.3 + 0.61T';
      hudFormulaText = 'v = Δx / Δt';
      hudMetrics = [
        { label: 'Medium', value: params.medium === 'air' ? `Air (${params.tempC}°C)` : med.label, tone: 'accent' },
        { label: 'Speed v', value: `${v.toFixed(1)} m/s`, tone: 'emerald' },
        { label: 'Mic Spacing Δx', value: `${dist.toFixed(2)} m`, tone: 'amber' },
        { label: 'Transit Time Δt', value: `${dtMs.toFixed(2)} ms`, tone: 'accent' },
        { label: 'λ at 1 kHz', value: `${(v / 1000).toFixed(3)} m`, tone: '' },
      ];
      hudNote = 'Sound triggers Mic 1 (Start) then Mic 2 (Stop). Plot Δx vs Δt in Lab Graph to read slope = v!';
    } else if (mode === 'phaseCRO') {
      st.ui.setBenchChip('CRO Phase Bench: Slide Mic 2 to Match λ');
      const m2x = mapDistToX(dist, MIC2_MIN_X, MIC2_MAX_X);
      st.phMic2.group.position.x = m2x;
      st.phaseWaveRibbon.setColor(med.color);
      for (const r of st.phaseRings) r.mat.color.setHex(med.color);

      const cycles = dist / lambda;
      const frac = Math.abs(cycles - Math.round(cycles));
      const inPhase = frac < 0.06;
      const antiPhase = Math.abs(frac - 0.5) < 0.06;
      const phaseRad = (cycles % 1) * 2 * Math.PI;
      const phaseDeg = ((cycles % 1) * 360) % 360;

      st.inPhaseHaloMat.opacity = inPhase ? 0.9 : 0.0;

      setDynamicLabel(st.labels, st.root, 'ph1', 'Mic 1 (CH1 Ref)', new THREE.Vector3(MIC1_X, 2.55, 0.35), {
        color: '#7dd3fc',
        scale: 0.0085,
      });
      setDynamicLabel(
        st.labels,
        st.root,
        'ph2',
        `Mic 2 (CH2) · Δx = ${dist.toFixed(2)} m`,
        new THREE.Vector3(m2x, 3.05, -0.35),
        { color: inPhase ? '#6ee7b7' : '#fde68a', borderColor: inPhase ? 'rgba(52,211,153,0.7)' : 'rgba(251,191,36,0.5)', scale: 0.009 }
      );

      st.ui.audio.setTone({ freq, gain: 0.28, type: 'sine' });

      hudFormulaLatex = 'v = f\\lambda,\\quad \\Delta\\phi = \\frac{2\\pi\\Delta x}{\\lambda}';
      hudFormulaText = 'v = fλ, Δφ = 2πΔx / λ';
      hudBadge = inPhase
        ? { text: `In Phase! Δx ≈ ${Math.round(cycles)}λ`, tone: 'good' }
        : antiPhase
          ? { text: 'Antiphase (180° Out of Phase)', tone: 'warn' }
          : { text: `Phase Shift ${phaseDeg.toFixed(0)}°`, tone: 'info' };
      hudMetrics = [
        { label: 'Medium', value: params.medium === 'air' ? `Air (${params.tempC}°C)` : med.label, tone: 'accent' },
        { label: 'Speed v', value: `${v.toFixed(1)} m/s`, tone: 'emerald' },
        { label: 'Mic Spacing Δx', value: `${dist.toFixed(2)} m (${cycles.toFixed(2)}λ)`, tone: 'amber' },
        { label: 'Wavelength λ', value: `${lambda.toFixed(3)} m`, tone: 'accent' },
        { label: 'Phase Δφ', value: `${phaseDeg.toFixed(0)}° (${phaseRad.toFixed(2)} rad)`, tone: inPhase ? 'emerald' : '' },
      ];
      hudNote = 'Watch the dual-trace CRO PiP: every time CH1 & CH2 align in phase, Mic 2 has moved by one wavelength λ.';
    } else {
      // Vacuum Bell Jar mode
      st.ui.setBenchChip('Vacuum Bell Jar: P = 0.00 to 1.00 atm');
      // Rotate pressure needle: 0 atm = +125 deg (left), 1 atm = -125 deg (right)
      st.gaugeNeedlePivot.rotation.z = lerp(2.18, -2.18, pAtm);

      const relLoudness = Math.pow(pAtm, 0.72);
      const dbEst = pAtm <= 0.01 ? 0 : clamp(22 + 58 * relLoudness, 0, 82);

      setDynamicLabel(
        st.labels,
        st.root,
        'jar',
        pAtm <= 0.03 ? 'Vacuum (0 atm) · Hammer Visible, Silent!' : `Bell Jar · P = ${pAtm.toFixed(2)} atm`,
        new THREE.Vector3(-0.7, 5.25, 0),
        {
          color: pAtm <= 0.03 ? '#fda4af' : '#fde68a',
          borderColor: pAtm <= 0.03 ? 'rgba(244,63,94,0.6)' : 'rgba(251,191,36,0.5)',
          scale: 0.0095,
        }
      );

      // Periodic metallic bell strikes are driven in sync with the hammer inside tick()
      st.ui.audio.silence();

      hudFormulaLatex = 'P \\to 0 \\implies \\text{No Air Molecules} \\implies I_{\\text{sound}} \\to 0';
      hudFormulaText = 'Sound is a mechanical wave requiring a medium';
      hudBadge =
        pAtm <= 0.03
          ? { text: 'Vacuum: No Sound Transmitted!', tone: 'alert' }
          : pAtm < 0.35
            ? { text: 'Low Pressure: Sound Fading', tone: 'warn' }
            : { text: 'Air Present: Bell Clearly Audible', tone: 'good' };
      hudMetrics = [
        { label: 'Medium', value: pAtm <= 0.03 ? 'Vacuum' : 'Air in Bell Jar', tone: pAtm <= 0.03 ? 'rose' : 'accent' },
        { label: 'Air Pressure P', value: `${pAtm.toFixed(2)} atm`, tone: 'amber' },
        { label: 'Sound Level', value: pAtm <= 0.01 ? '0 dB (Silent)' : `${dbEst.toFixed(0)} dB`, tone: pAtm <= 0.03 ? 'rose' : 'emerald' },
        { label: 'Hammer Vibration', value: 'Active (Visible!)', tone: 'emerald' },
        { label: 'Light Visible?', value: 'Yes (EM Wave)', tone: 'accent' },
      ];
      hudNote = 'Sound is a mechanical wave and cannot travel through vacuum, whereas light still lets you see the hammer striking!';
    }

    st.ui.setHUD({
      formulaLatex: hudFormulaLatex,
      formulaText: hudFormulaText,
      badge: hudBadge,
      metrics: hudMetrics,
      note: hudNote,
    });

    this._updatePreview(params, v, lambda);
    this._updateGraph(params, v, vAir);
  },

  _updatePreview(params, v, lambda) {
    const st = this._state;
    if (!st) return;
    const mode = params.mode;
    const dist = clamp(Number(params.distance) || 2.0, 0.5, 4.0);

    if (mode === 'phaseCRO') {
      const cycles = dist / lambda;
      const frac = Math.abs(cycles - Math.round(cycles));
      const inPhase = frac < 0.06;
      st.ui.setImagePreview({
        title: 'Dual-Trace CRO Phase Monitor',
        badge: inPhase ? 'IN PHASE (nλ)' : `Δx = ${cycles.toFixed(2)}λ`,
        badgeTone: inPhase ? 'real' : 'virtual',
        caption: `CH1 Cyan (Mic 1) vs CH2 Amber (Mic 2) · λ = ${lambda.toFixed(3)} m`,
        draw: (ctx, w, h) => drawPhaseCroPip(ctx, w, h, cycles, st.phaseAnim),
      });
    } else if (mode === 'bellJar') {
      const pAtm = clamp(Number(params.pressureAtm) ?? 1.0, 0, 1);
      st.ui.setImagePreview({
        title: 'Bell Jar Sound-Level Meter',
        badge: `${pAtm.toFixed(2)} atm`,
        badgeTone: pAtm <= 0.03 ? 'infinity' : 'real',
        caption: pAtm <= 0.03 ? 'Vacuum reached — zero mechanical wave transmission' : 'Sound intensity drops smoothly as air is pumped out',
        draw: (ctx, w, h) => drawBellJarMeterPip(ctx, w, h, pAtm, st.phaseAnim),
      });
    } else {
      const isEcho = mode === 'echo';
      const pathM = isEcho ? dist * ECHO_SCALE * 2 : dist;
      const tMs = (pathM / v) * 1000;
      st.ui.setImagePreview({
        title: isEcho ? 'Echo Pulse Oscillogram' : 'Dual-Mic Timing Trace',
        badge: `t = ${tMs.toFixed(tMs < 10 ? 2 : 1)} ms`,
        badgeTone: 'real',
        caption: isEcho ? `Direct pulse (t=0) & Echo (t=${tMs.toFixed(1)} ms)` : `Mic 1 Start → Mic 2 Stop (${tMs.toFixed(2)} ms)`,
        draw: (ctx, w, h) => drawPulseTimingPip(ctx, w, h, tMs, isEcho, st.pulseProgress),
      });
    }
  },

  _updateGraph(params, v, vAir) {
    const st = this._state;
    if (!st) return;
    const isEcho = params.mode === 'echo';
    const dist = clamp(Number(params.distance) || 2.0, 0.5, 4.0);
    const med = MEDIUMS[params.medium] || MEDIUMS.air;

    // Mode 1: Path length (2d or Δx) vs travel time t (slope = v!)
    const maxDist = isEcho ? 4.0 * ECHO_SCALE * 2 : 4.0;
    const curPath = isEcho ? dist * ECHO_SCALE * 2 : dist;
    const maxTimeS = maxDist / Math.max(100, v);
    const curTimeS = curPath / Math.max(100, v);
    const useMs = !isEcho;
    const xScale = useMs ? 1000 : 1;

    const linePts = [
      { x: 0, y: 0 },
      { x: maxTimeS * xScale, y: maxDist },
    ];

    const mode1Spec = {
      tabLabel: isEcho ? '2d vs t (Slope = v)' : 'Δx vs Δt (Slope = v)',
      title: isEcho ? 'Round-Trip Path 2d vs. Echo Time t' : 'Mic Separation Δx vs. Transit Time Δt',
      subtitle: `${med.label} · Slope = v = ${v.toFixed(1)} m/s (+ Point for OLS fit)`,
      xLabel: useMs ? 'Time Δt (ms)' : 'Echo Time t (s)',
      yLabel: isEcho ? 'Round-Trip Path 2d (m)' : 'Mic Separation Δx (m)',
      xMin: 0,
      xMax: maxTimeS * xScale * 1.08,
      yMin: 0,
      yMax: maxDist * 1.08,
      xTicks: 5,
      yTicks: 4,
      formatX: (val) => (useMs ? val.toFixed(1) : val.toFixed(2)),
      formatY: (val) => (isEcho ? val.toFixed(0) : val.toFixed(1)),
      series: [{ points: linePts, color: '#38bdf8', width: 2.0 }],
      currentPoint: { x: curTimeS * xScale, y: curPath, color: '#fbbf24' },
      badgeText: `Slope = v = ${v.toFixed(1)} m/s`,
    };

    // Mode 2: Speed of Sound in Air vs Temperature (0–40 °C)
    const tempPts = [];
    for (let t = 0; t <= 40; t += 2) {
      tempPts.push({ x: t, y: speedOfSoundAir(t) });
    }
    const mode2Spec = {
      tabLabel: 'Air Speed vs Temp',
      title: 'Speed of Sound in Air vs. Temperature',
      subtitle: 'v = 331.3 + 0.606 T (dry air, 0–40 °C)',
      xLabel: 'Temperature T (°C)',
      yLabel: 'Speed v (m/s)',
      xMin: 0,
      xMax: 40,
      yMin: 325,
      yMax: 360,
      xTicks: 4,
      yTicks: 5,
      formatX: (val) => `${Math.round(val)}°`,
      formatY: (val) => val.toFixed(0),
      series: [{ points: tempPts, color: '#34d399', width: 2.1 }],
      guides: [{ y: 343.4, label: '20 °C (343 m/s)', color: 'rgba(251, 191, 36, 0.7)' }],
      currentPoint: { x: Number(params.tempC) || 20, y: vAir, color: '#38bdf8' },
      badgeText: `v(${params.tempC}°C) = ${vAir.toFixed(1)} m/s`,
      table: {
        title: 'Typical Speed of Sound in Mediums (20 °C)',
        headers: ['Medium', 'State', 'Speed v (m/s)'],
        rows: [
          ['Air (20 °C)', 'Gas', '343'],
          ['Helium', 'Gas', '1007'],
          ['Fresh Water', 'Liquid', '1482'],
          ['Steel', 'Solid', '5960'],
        ],
      },
    };

    st.ui.setGraph({ modes: [mode1Spec, mode2Spec] });
  },

  tick(elapsed, dt) {
    const st = this._state;
    if (!st) return;
    const safeDt = Number.isFinite(dt) ? Math.min(dt, 0.05) : 0;
    const { params } = st;
    const mode = params.mode;
    const v = getSpeed(params);
    const dist = clamp(Number(params.distance) || 2.0, 0.5, 4.0);
    st.phaseAnim = elapsed;

    // ─── Mode 1: Echo Wall pulse animation ───────────────────────────
    if (mode === 'echo') {
      if (st.clapAnim > 0) {
        st.clapAnim = Math.max(0, st.clapAnim - safeDt * 4.5);
      }
      const sep = 0.08 + 0.14 * (1 - st.clapAnim);
      st.clapperTop.position.z = sep;
      st.clapperBot.position.z = -sep;

      const wallX = st.wallGroup.position.x;
      const span = Math.max(0.8, wallX - 0.25 - (EMITTER_X + 0.2));
      const dEcho = dist * ECHO_SCALE;
      const tMs = ((2 * dEcho) / v) * 1000;

      if (st.pulseActive) {
        // Visually readable transit speed scaling subtly with medium speed
        const speedFactor = clamp(Math.sqrt(v / 343) * 0.72, 0.55, 1.9);
        st.pulseProgress += safeDt * speedFactor;

        if (st.pulseProgress < 1.0) {
          const r = Math.max(0.15, st.pulseProgress * span);
          st.echoOutArc.visible = true;
          st.echoOutArc.scale.setScalar(r);
          st.echoOutMat.opacity = clamp(0.85 * (1 - 0.35 * st.pulseProgress), 0.15, 0.85);
          st.echoBackArc.visible = false;
          st.echoTimer.setReading(tMs * 0.5 * st.pulseProgress, 'OUTGOING →');
        } else if (st.pulseProgress < 2.0) {
          const u = st.pulseProgress - 1.0;
          const r = Math.max(0.15, u * span);
          st.echoOutArc.visible = false;
          st.echoBackArc.visible = true;
          st.echoBackArc.scale.setScalar(r);
          st.echoBackMat.opacity = clamp(0.88 * (1 - 0.35 * u), 0.15, 0.88);
          st.echoTimer.setReading(tMs * (0.5 + 0.5 * u), '← ECHO RETURN');
        } else {
          st.pulseActive = false;
          st.echoOutArc.visible = false;
          st.echoBackArc.visible = false;
          st.echoTimer.stopLedMat.emissiveIntensity = 1.4;
          st.echoTimer.setReading(tMs, `2d = ${(2 * dEcho).toFixed(0)} m`);
        }
      }
    }

    // ─── Mode 2: Dual-Mic pulse animation ────────────────────────────
    if (mode === 'dualMic') {
      const m2x = st.dmMic2.group.position.x;
      const totalSpan = m2x + 1.1 - EMITTER_X;
      const dtMs = (dist / v) * 1000;

      if (st.pulseActive) {
        const speedFactor = clamp(Math.sqrt(v / 343) * 0.65, 0.5, 1.8);
        st.pulseProgress += safeDt * speedFactor;
        const curX = EMITTER_X + st.pulseProgress * totalSpan;
        st.dualPulseRing.visible = true;
        st.dualPulseRing.position.x = curX;
        const s = 0.6 + st.pulseProgress * 0.85;
        st.dualPulseRing.scale.set(s, s, 1);
        st.dualPulseMat.opacity = clamp(Math.sin(Math.min(1, st.pulseProgress) * Math.PI) * 0.9, 0.1, 0.9);

        if (curX >= MIC1_X && curX < m2x) {
          st.dualTimer.startLedMat.emissiveIntensity = 1.4;
          const frac = clamp((curX - MIC1_X) / Math.max(0.1, m2x - MIC1_X), 0, 1);
          st.dualTimer.setReading(dtMs * frac, 'TIMING Δt…');
        } else if (curX >= m2x) {
          st.dualTimer.stopLedMat.emissiveIntensity = 1.4;
          st.dualTimer.setReading(dtMs, `Δx = ${dist.toFixed(2)} m`);
        }

        if (st.pulseProgress >= 1.0) {
          st.pulseActive = false;
          st.dualPulseRing.visible = false;
        }
      }
    }

    // ─── Mode 3: CRO Phase continuous wave ───────────────────────────
    if (mode === 'phaseCRO') {
      const freq = clamp(Number(params.freq) || 1000, 500, 2000);
      const lambda = v / freq;
      const m2x = st.phMic2.group.position.x;
      const startX = EMITTER_X + 0.65;
      const endX = 5.9;
      // Scale physical spatial wavenumber cleanly onto bench [MIC1_X .. MIC2_MAX_X] = 3.5 m
      const metersPerUnit = 3.5 / (MIC2_MAX_X - MIC2_MIN_X);
      const kBench = (2 * Math.PI * metersPerUnit) / Math.max(0.08, lambda);
      const omegaVis = 5.5;

      for (let i = 0; i < RIBBON_PTS; i += 1) {
        const u = i / (RIBBON_PTS - 1);
        const x = lerp(startX, endX, u);
        const y = 1.82 + 0.42 * Math.sin(kBench * (x - MIC1_X) - omegaVis * elapsed);
        st.phaseRibbonPts[i].x = x;
        st.phaseRibbonPts[i].y = y;
        st.phaseRibbonPts[i].z = 0;
      }
      st.phaseWaveRibbon.setPoints(st.phaseRibbonPts, 1.0);

      const spanX = m2x + 0.6 - startX;
      for (let i = 0; i < PHASE_RING_COUNT; i += 1) {
        const r = st.phaseRings[i];
        const u = ((elapsed * 0.45 + i / PHASE_RING_COUNT) % 1);
        r.mesh.position.x = startX + u * Math.max(1.5, spanX);
        const s = 0.65 + u * 0.85;
        r.mesh.scale.set(s, s, 1);
        r.mat.opacity = Math.sin(u * Math.PI) * 0.45;
      }

      // Live PiP dual-trace CRO refresh
      this._updatePreview(params, v, lambda);
    }

    // ─── Mode 4: Vacuum Bell Jar hammer + fading rings ───────────────
    if (mode === 'bellJar') {
      const pAtm = clamp(Number(params.pressureAtm) ?? 1.0, 0, 1);

      // Sync realistic periodic metallic bell strikes every ~0.55 s (silent at 0.00 atm vacuum!)
      st.bellStrikeTimer += safeDt;
      if (st.bellStrikeTimer >= 0.55) {
        st.bellStrikeTimer -= 0.55;
        if (pAtm > 0.015) {
          st.ui.audio.playBellStrike({ gain: 0.36 * Math.pow(pAtm, 1.35) });
        }
      }

      // Hammer keeps striking visibly even at 0.00 atm vacuum, synced to each 0.55 s strike!
      const strikePhase = st.bellStrikeTimer / 0.55;
      const strikeKick = Math.exp(-strikePhase * 7.5);
      st.hammerPivot.rotation.z = -0.2 + 0.28 * strikeKick + 0.06 * Math.abs(Math.sin(elapsed * Math.PI * 18));

      st.bellWaveScroll = (st.bellWaveScroll + safeDt * 0.72) % 1;
      const strength = Math.pow(pAtm, 0.75);
      for (let i = 0; i < BELL_RING_COUNT; i += 1) {
        const r = st.bellWaveRings[i];
        if (pAtm <= 0.015) {
          r.mesh.visible = false;
          continue;
        }
        r.mesh.visible = true;
        const u = (st.bellWaveScroll + i / BELL_RING_COUNT) % 1;
        const sc = 0.55 + u * 3.8;
        r.mesh.scale.set(sc, sc, 1);
        r.mat.opacity = clamp((1 - u) * 0.72 * strength, 0, 0.75);
      }
      this._updatePreview(params, v, 0.5);
    }
  },

  dispose(parentGroup) {
    const st = this._state;
    if (!st) return;
    clearTimeout(st.echoTimeoutId);
    st.ui.audio.silence();
    parentGroup.remove(st.root);
    disposeObject3D(st.root);
    this._state = null;
  },
};

function drawPressureDialFace(ctx, w, h) {
  const cx = w / 2;
  const cy = h / 2;
  ctx.fillStyle = '#f8fafc';
  ctx.beginPath();
  ctx.arc(cx, cy, cx - 2, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 6;
  ctx.stroke();

  // Arc ticks from 0.0 to 1.0 atm
  for (let i = 0; i <= 10; i += 1) {
    const u = i / 10;
    const ang = lerp(-Math.PI * 0.5 - 2.18, -Math.PI * 0.5 + 2.18, u);
    const rOut = cx - 18;
    const rIn = i % 2 === 0 ? cx - 38 : cx - 28;
    ctx.strokeStyle = i <= 2 ? '#dc2626' : '#0f172a';
    ctx.lineWidth = i % 2 === 0 ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(ang) * rIn, cy + Math.sin(ang) * rIn);
    ctx.lineTo(cx + Math.cos(ang) * rOut, cy + Math.sin(ang) * rOut);
    ctx.stroke();

    if (i % 2 === 0) {
      const rTxt = cx - 58;
      ctx.fillStyle = '#0f172a';
      ctx.font = "700 20px 'JetBrains Mono', monospace";
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText((i / 10).toFixed(1), cx + Math.cos(ang) * rTxt, cy + Math.sin(ang) * rTxt);
    }
  }

  ctx.fillStyle = '#475569';
  ctx.font = "700 22px 'Inter', sans-serif";
  ctx.textAlign = 'center';
  ctx.fillText('ATM', cx, cy + 56);
  ctx.fillStyle = '#dc2626';
  ctx.font = "700 15px 'Inter', sans-serif";
  ctx.fillText('VAC', cx - 44, cy + 72);
}

function drawPhaseCroPip(ctx, w, h, cycles, anim) {
  ctx.fillStyle = '#031214';
  ctx.fillRect(0, 0, w, h);

  // Graticule
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
  ctx.lineWidth = 1;
  for (let i = 1; i < 10; i += 1) {
    const x = (i / 10) * w;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let j = 1; j < 6; j += 1) {
    const y = (j / 6) * h;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  const mid1 = h * 0.34;
  const mid2 = h * 0.68;
  const amp = h * 0.2;
  const phaseShift = cycles * Math.PI * 2;
  const drift = anim * 2.2;

  // CH1 Cyan (Mic 1)
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let px = 0; px <= w; px += 2) {
    const th = (px / w) * Math.PI * 4 - drift;
    const py = mid1 - amp * Math.sin(th);
    if (px === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // CH2 Amber (Mic 2)
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let px = 0; px <= w; px += 2) {
    const th = (px / w) * Math.PI * 4 - drift - phaseShift;
    const py = mid2 - amp * Math.sin(th);
    if (px === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.stroke();

  // Labels
  ctx.font = "600 9.5px 'JetBrains Mono', monospace";
  ctx.textAlign = 'left';
  ctx.fillStyle = '#7dd3fc';
  ctx.fillText('CH1 Mic 1', 6, 12);
  ctx.fillStyle = '#fde68a';
  ctx.fillText('CH2 Mic 2', 6, h * 0.53);
}

function drawBellJarMeterPip(ctx, w, h, pAtm, anim) {
  ctx.fillStyle = '#070f1d';
  ctx.fillRect(0, 0, w, h);

  const strength = Math.pow(pAtm, 0.72);
  const db = pAtm <= 0.01 ? 0 : 22 + 58 * strength;

  // Left: Live acoustic waveform fading to flat line
  const waveW = w * 0.62;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.beginPath();
  ctx.moveTo(8, h * 0.52);
  ctx.lineTo(waveW, h * 0.52);
  ctx.stroke();

  ctx.strokeStyle = pAtm <= 0.03 ? '#f43f5e' : '#34d399';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 8; x <= waveW; x += 2) {
    const u = (x - 8) / (waveW - 8);
    const y = h * 0.52 - strength * (h * 0.3) * Math.sin(u * Math.PI * 10 - anim * 12) * (0.75 + 0.25 * Math.sin(u * Math.PI * 2));
    if (x === 8) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Right: Vertical Sound Level Bar Meter
  const bx = w * 0.72;
  const bw = 26;
  const by = 22;
  const bh = h - 44;
  ctx.fillStyle = '#0f172a';
  ctx.strokeStyle = 'rgba(148,163,184,0.35)';
  ctx.fillRect(bx, by, bw, bh);
  ctx.strokeRect(bx, by, bw, bh);

  const segs = 12;
  const lit = Math.round((db / 85) * segs);
  for (let i = 0; i < segs; i += 1) {
    const sy = by + bh - ((i + 1) / segs) * bh + 2;
    const sh = bh / segs - 3;
    ctx.fillStyle = i < lit ? (i > 9 ? '#f59e0b' : '#34d399') : 'rgba(51,65,85,0.45)';
    ctx.fillRect(bx + 3, sy, bw - 6, sh);
  }

  ctx.fillStyle = '#e2e8f0';
  ctx.font = "600 10px 'JetBrains Mono', monospace";
  ctx.textAlign = 'center';
  ctx.fillText(`${db.toFixed(0)} dB`, bx + bw / 2, h - 10);
  ctx.textAlign = 'left';
  ctx.fillStyle = pAtm <= 0.03 ? '#fda4af' : '#7dd3fc';
  ctx.fillText(pAtm <= 0.03 ? 'VACUUM: SILENT' : `P = ${pAtm.toFixed(2)} atm`, 8, 14);
}

function drawPulseTimingPip(ctx, w, h, tMs, isEcho, progress) {
  ctx.fillStyle = '#041218';
  ctx.fillRect(0, 0, w, h);

  const padX = 14;
  const baseY = h * 0.68;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(padX, baseY);
  ctx.lineTo(w - padX, baseY);
  ctx.stroke();

  const x1 = padX + 26;
  const x2 = w - padX - 36;

  // Draw pulse spike helper
  const drawSpike = (cx, ampH, color, label) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let dx = -16; dx <= 16; dx += 1.5) {
      const env = Math.exp(-(dx * dx) / 36);
      const y = baseY - ampH * env * Math.cos(dx * 0.9);
      if (dx === -16) ctx.moveTo(cx + dx, y);
      else ctx.lineTo(cx + dx, y);
    }
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.font = "600 9.5px 'JetBrains Mono', monospace";
    ctx.textAlign = 'center';
    ctx.fillText(label, cx, baseY - ampH - 10);
  };

  drawSpike(x1, h * 0.42, '#38bdf8', isEcho ? 'Emit' : 'Mic 1');
  drawSpike(x2, h * (isEcho ? 0.3 : 0.38), '#fbbf24', isEcho ? 'Echo' : 'Mic 2');

  // Time span arrow
  const arrY = h * 0.84;
  ctx.strokeStyle = '#34d399';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(x1, arrY);
  ctx.lineTo(x2, arrY);
  ctx.stroke();

  ctx.fillStyle = '#6ee7b7';
  ctx.font = "600 10px 'JetBrains Mono', monospace";
  ctx.textAlign = 'center';
  ctx.fillText(`t = ${tMs.toFixed(tMs < 10 ? 2 : 1)} ms`, (x1 + x2) / 2, arrY - 6);
}
