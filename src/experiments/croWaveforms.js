import * as THREE from 'three';
import {
  LAB_CONSTANTS,
  clamp,
  makeAnodizedMat,
  makeMetalMat,
  makeBrassMat,
  makeGlassMat,
  makeEmissiveMat,
  createTextSprite,
  setDynamicLabel,
  disposeObject3D,
} from '../utils/waveMath.js';

const RING_COUNT = 9;
const RING_MIN_X = -4.55;
const RING_MAX_X = -1.35;

// Normalized waveform evaluators: peak amplitude = 1.0
function evalWaveform(waveform, phase) {
  const p = phase % (Math.PI * 2);
  if (waveform === 'flute') {
    const raw =
      1.0 * Math.sin(p) +
      0.38 * Math.sin(2 * p + 0.25) +
      0.12 * Math.sin(3 * p) +
      0.04 * Math.sin(4 * p);
    return raw / 1.24;
  }
  if (waveform === 'violin') {
    const raw =
      1.0 * Math.sin(p) +
      0.62 * Math.sin(2 * p) +
      0.44 * Math.sin(3 * p) +
      0.28 * Math.sin(4 * p) +
      0.18 * Math.sin(5 * p) +
      0.10 * Math.sin(6 * p);
    return raw / 1.98;
  }
  if (waveform === 'square') {
    // Band-limited 7-odd-harmonic Fourier square wave (authentic CRO bandwidth)
    let sum = 0;
    for (let k = 1; k <= 13; k += 2) {
      sum += Math.sin(k * p) / k;
    }
    return clamp((4 / Math.PI) * sum * 0.92, -1, 1);
  }
  if (waveform === 'sawtooth') {
    // Band-limited 9-harmonic sawtooth wave
    let sum = 0;
    for (let k = 1; k <= 9; k += 1) {
      sum += ((k % 2 === 1 ? 1 : -1) * Math.sin(k * p)) / k;
    }
    return clamp((2 / Math.PI) * sum * 0.94, -1, 1);
  }
  return Math.sin(p);
}

function getEffectiveFreq(params) {
  if (params.bandPreset === 'infrasound') return 12;
  if (params.bandPreset === 'ultrasound') return 28000;
  return clamp(Number(params.freq) || 500, 50, 2000);
}

function formatFreq(f) {
  if (f >= 1000) return `${(f / 1000).toFixed(f >= 10000 ? 1 : 2)} kHz`;
  return `${Math.round(f)} Hz`;
}

function formatPeriodMs(Tms) {
  if (Tms < 0.1) return `${(Tms * 1000).toFixed(1)} µs`;
  if (Tms < 10) return `${Tms.toFixed(2)} ms`;
  return `${Tms.toFixed(1)} ms`;
}

const TIMEBASE_OPTIONS = [0.2, 0.5, 1, 2, 5];
const YGAIN_OPTIONS = [0.5, 1, 2, 5];

export default {
  id: 'croWaveforms',
  title: 'CRO Oscilloscope: Pitch, Loudness & Waveform',
  shortTitle: 'CRO Oscilloscope',
  formulaPreview: 'f = 1 / T',
  description:
    'Observe how pitch (frequency), loudness (amplitude), and musical timbre appear on a calibrated 10 × 8 div Cathode-Ray Oscilloscope (CRO). Click the 3D −/+ buttons or rotary knobs directly on the oscilloscope front panel to adjust Time-base and Y-Gain.',
  benchChip: 'Acoustics Bench: Speaker → Mic → CRO',
  hideLabTable: false,
  hasAudio: true,
  iconSvg: `<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="2" y="3" width="14" height="12" rx="2"/><line x1="2" y1="9" x2="16" y2="9" stroke-opacity="0.35"/><path d="M3.5 9 Q5.5 4.2 7.5 9 T11.5 9 T14.5 9"/></svg>`,
  cameraPreset: {
    pos3D: [0.4, 5.6, 15.4],
    target3D: [-0.8, 1.9, 0.0],
    view2D: 'side',
    orthoHeight: 8.8,
    target2D: [-0.8, 1.9, 0.0],
  },
  defaultParams: {
    bandPreset: 'audible',
    freq: 500,
    amplitudeV: 3.0,
    waveform: 'sine',
    timeBase: 1,
    yGain: 1,
  },
  controls: [
    {
      type: 'segmented',
      key: 'bandPreset',
      label: 'Acoustic Band',
      options: [
        { value: 'audible', label: 'Audible' },
        { value: 'infrasound', label: 'Infrasound (12 Hz)' },
        { value: 'ultrasound', label: 'Ultrasound (28 kHz)' },
      ],
      hint: 'Human hearing spans 20 Hz to 20 kHz',
    },
    {
      type: 'range',
      key: 'freq',
      label: 'Frequency f (Pitch)',
      min: 50,
      max: 2000,
      step: 10,
      unit: 'Hz',
      decimals: 0,
      enabledWhen: (p) => p.bandPreset === 'audible',
      hint: 'Higher f → shorter period T → more cycles across screen',
    },
    {
      type: 'range',
      key: 'amplitudeV',
      label: 'Peak Voltage Vp (Loudness)',
      min: 0.5,
      max: 8.0,
      step: 0.1,
      unit: 'V',
      decimals: 1,
      hint: 'Larger amplitude → taller vertical trace & louder sound',
    },
    {
      type: 'segmented',
      key: 'waveform',
      label: 'Waveform (Timbre / Quality)',
      options: [
        { value: 'sine', label: 'Sine' },
        { value: 'flute', label: 'Flute' },
        { value: 'violin', label: 'Violin' },
        { value: 'square', label: 'Square' },
        { value: 'sawtooth', label: 'Sawtooth' },
      ],
      hint: 'Same pitch & loudness can have distinct overtone shapes',
    },
    {
      type: 'segmented',
      key: 'timeBase',
      label: 'Time-base (Horizontal)',
      options: [
        { value: 0.2, label: '0.2' },
        { value: 0.5, label: '0.5' },
        { value: 1, label: '1' },
        { value: 2, label: '2' },
        { value: 5, label: '5' },
      ],
      hint: 'ms / div across the 10 horizontal divisions',
    },
    {
      type: 'segmented',
      key: 'yGain',
      label: 'Y-Gain (Vertical)',
      options: [
        { value: 0.5, label: '0.5' },
        { value: 1, label: '1' },
        { value: 2, label: '2' },
        { value: 5, label: '5' },
      ],
      hint: 'V / div across the 8 vertical divisions (±4 div)',
    },
  ],

  _state: null,

  init(parentGroup, ui) {
    const root = new THREE.Group();
    root.name = 'croWaveformsRoot';
    parentGroup.add(root);

    const labels = new Map();
    const darkAnodized = makeAnodizedMat(0x182234, 0.42, 0.72);
    const croBodyMat = makeAnodizedMat(0x223047, 0.38, 0.62);
    const croPanelMat = makeAnodizedMat(0x131c2b, 0.48, 0.52);
    const chromeMat = makeMetalMat(0xcbd5e1, 0.22, 0.9);
    const brassMat = makeBrassMat(0xd4a950);
    const rubberMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85, metalness: 0.08 });
    const coneMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.15 });

    // ─── 1. Hi-Fi Loudspeaker (Left, x = -5.6) ───────────────────────
    const speakerGroup = new THREE.Group();
    speakerGroup.position.set(-5.6, LAB_CONSTANTS.TABLE_Y, 0);
    root.add(speakerGroup);

    const spkCabinet = new THREE.Mesh(new THREE.BoxGeometry(1.7, 3.0, 2.1), darkAnodized);
    spkCabinet.position.set(0, 1.54, 0);
    spkCabinet.castShadow = true;
    spkCabinet.receiveShadow = true;
    speakerGroup.add(spkCabinet);

    // Rubber feet
    const footGeom = new THREE.CylinderGeometry(0.14, 0.16, 0.08, 12);
    for (const fx of [-0.65, 0.65]) {
      for (const fz of [-0.82, 0.82]) {
        const foot = new THREE.Mesh(footGeom, rubberMat);
        foot.position.set(fx, 0.04, fz);
        speakerGroup.add(foot);
      }
    }

    // Front acoustic baffle ring + metallic trim
    const trimRing = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.06, 14, 36), chromeMat);
    trimRing.rotation.y = Math.PI / 2;
    trimRing.position.set(0.86, 1.82, 0);
    speakerGroup.add(trimRing);

    const surroundRing = new THREE.Mesh(new THREE.TorusGeometry(0.67, 0.07, 14, 36), rubberMat);
    surroundRing.rotation.y = Math.PI / 2;
    surroundRing.position.set(0.85, 1.82, 0);
    speakerGroup.add(surroundRing);

    // Vibrating speaker cone group (moves along +X in tick!)
    const speakerConeGroup = new THREE.Group();
    speakerConeGroup.position.set(0.76, 1.82, 0);
    speakerGroup.add(speakerConeGroup);

    const coneMesh = new THREE.Mesh(new THREE.ConeGeometry(0.66, 0.34, 32, 1, true), coneMat);
    coneMesh.rotation.z = Math.PI / 2;
    coneMesh.position.x = -0.02;
    speakerConeGroup.add(coneMesh);

    const dustCap = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
      makeAnodizedMat(0x334155, 0.35, 0.55)
    );
    dustCap.rotation.z = -Math.PI / 2;
    dustCap.position.x = 0.06;
    speakerConeGroup.add(dustCap);

    // Tweeter dome above woofer + glowing status LED
    const tweeterRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.03, 10, 24), chromeMat);
    tweeterRing.rotation.y = Math.PI / 2;
    tweeterRing.position.set(0.86, 2.74, 0);
    speakerGroup.add(tweeterRing);

    const tweeterDome = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 12), makeAnodizedMat(0x475569, 0.25, 0.7));
    tweeterDome.scale.set(0.45, 1, 1);
    tweeterDome.position.set(0.85, 2.74, 0);
    speakerGroup.add(tweeterDome);

    const spkLedMat = makeEmissiveMat(0x38bdf8, 1.0, 0.2);
    const spkLed = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), spkLedMat);
    spkLed.position.set(0.86, 0.56, 0.72);
    speakerGroup.add(spkLed);

    // Bass reflex port
    const portMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.12, 20), rubberMat);
    portMesh.rotation.z = Math.PI / 2;
    portMesh.position.set(0.83, 0.62, 0);
    speakerGroup.add(portMesh);

    // ─── 2. Pooled Pressure-Wave Rings (Speaker → Mic) ───────────────
    const waveRings = [];
    const ringGeom = new THREE.TorusGeometry(0.55, 0.026, 10, 32);
    for (let i = 0; i < RING_COUNT; i += 1) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.65,
        toneMapped: false,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(ringGeom, mat);
      mesh.rotation.y = Math.PI / 2;
      mesh.position.set(RING_MIN_X, 1.82, 0);
      root.add(mesh);
      waveRings.push({ mesh, mat, phaseOffset: i / RING_COUNT });
    }

    // ─── 3. Condenser Microphone on Stand (x = -1.15) ────────────────
    const micGroup = new THREE.Group();
    micGroup.position.set(-1.15, LAB_CONSTANTS.TABLE_Y, 0);
    root.add(micGroup);

    const micBase = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.56, 0.14, 24), darkAnodized);
    micBase.position.y = 0.07;
    micBase.castShadow = true;
    micGroup.add(micBase);

    const micPole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 1.55, 14), chromeMat);
    micPole.position.y = 0.88;
    micGroup.add(micPole);

    const micClamp = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.24), darkAnodized);
    micClamp.position.y = 1.66;
    micGroup.add(micClamp);

    // Horizontal condenser body facing speaker (-X)
    const micBody = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.68, 18), makeAnodizedMat(0x334155, 0.32, 0.82));
    micBody.rotation.z = Math.PI / 2;
    micBody.position.set(0.06, 1.82, 0);
    micGroup.add(micBody);

    const micGrille = new THREE.Mesh(new THREE.SphereGeometry(0.145, 18, 16), chromeMat);
    micGrille.scale.set(1.25, 1, 1);
    micGrille.position.set(-0.32, 1.82, 0);
    micGroup.add(micGrille);

    const micRingGlowMat = makeEmissiveMat(0x34d399, 0.9, 0.2);
    const micRing = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.018, 10, 24), micRingGlowMat);
    micRing.rotation.y = Math.PI / 2;
    micRing.position.set(-0.22, 1.82, 0);
    micGroup.add(micRing);

    // Shielded coaxial cable from Microphone XLR to CRO CH1 BNC input
    const cableCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.76, 1.82, 0.0),
      new THREE.Vector3(-0.45, 1.55, 0.45),
      new THREE.Vector3(-0.15, 0.16, 1.15),
      new THREE.Vector3(1.55, 0.14, 1.75),
      new THREE.Vector3(3.45, 0.24, 1.82),
      new THREE.Vector3(3.85, 0.40, 1.62),
    ]);
    const cableMesh = new THREE.Mesh(
      new THREE.TubeGeometry(cableCurve, 44, 0.04, 10, false),
      rubberMat
    );
    root.add(cableMesh);

    // ─── 4. Benchtop Cathode-Ray Oscilloscope (CRO, x = 2.9) ─────────
    const croGroup = new THREE.Group();
    croGroup.position.set(2.9, LAB_CONSTANTS.TABLE_Y, 0);
    root.add(croGroup);

    const croW = 4.9;
    const croH = 3.25;
    const croD = 3.0;

    // Main steel chassis
    const croChassis = new THREE.Mesh(new THREE.BoxGeometry(croW, croH, croD), croBodyMat);
    croChassis.position.set(0, croH / 2 + 0.12, 0);
    croChassis.castShadow = true;
    croChassis.receiveShadow = true;
    croGroup.add(croChassis);

    // CRO rubber feet
    for (const fx of [-2.05, 2.05]) {
      for (const fz of [-1.15, 1.15]) {
        const foot = new THREE.Mesh(footGeom, rubberMat);
        foot.position.set(fx, 0.06, fz);
        croGroup.add(foot);
      }
    }

    // Top carrying handle
    const handleBar = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.11, 0.16), chromeMat);
    handleBar.position.set(0, croH + 0.42, 0);
    croGroup.add(handleBar);
    for (const hx of [-1.14, 1.14]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.16), darkAnodized);
      post.position.set(hx, croH + 0.25, 0);
      croGroup.add(post);
    }

    // Recessed front control faceplate
    const frontFace = new THREE.Mesh(new THREE.BoxGeometry(croW - 0.18, croH - 0.2, 0.08), croPanelMat);
    frontFace.position.set(0, croH / 2 + 0.12, croD / 2 + 0.01);
    croGroup.add(frontFace);

    // CRT Bezel frame (Left side of front panel)
    const crtCenterX = -0.82;
    const crtCenterY = 1.82;
    const crtW = 2.68;
    const crtH = 2.14; // exact 10:8 ratio

    const crtBezel = new THREE.Mesh(new THREE.BoxGeometry(crtW + 0.26, crtH + 0.26, 0.14), rubberMat);
    crtBezel.position.set(crtCenterX, crtCenterY, croD / 2 + 0.03);
    croGroup.add(crtBezel);

    // Live CRT CanvasTexture + pre-rendered static graticule layer
    const crtCanvas = document.createElement('canvas');
    crtCanvas.width = 512;
    crtCanvas.height = 410;
    const crtCtx = crtCanvas.getContext('2d');

    const gratCanvas = document.createElement('canvas');
    gratCanvas.width = 512;
    gratCanvas.height = 410;
    const gratCtx = gratCanvas.getContext('2d');
    renderStaticGraticule(gratCtx, 512, 410);

    const crtTexture = new THREE.CanvasTexture(crtCanvas);
    crtTexture.colorSpace = THREE.SRGBColorSpace;
    crtTexture.minFilter = THREE.LinearFilter;

    const crtScreenMat = new THREE.MeshBasicMaterial({
      map: crtTexture,
      toneMapped: false,
    });
    const crtScreen = new THREE.Mesh(new THREE.PlaneGeometry(crtW, crtH), crtScreenMat);
    crtScreen.position.set(crtCenterX, crtCenterY, croD / 2 + 0.105);
    croGroup.add(crtScreen);

    // Thin curved protective glass sheen over CRT
    const crtGlass = new THREE.Mesh(
      new THREE.PlaneGeometry(crtW + 0.02, crtH + 0.02),
      makeGlassMat({ color: 0xcffafe, opacity: 0.14, transmission: 0.7 })
    );
    crtGlass.position.set(crtCenterX, crtCenterY, croD / 2 + 0.12);
    croGroup.add(crtGlass);

    // Helper to build authentic rotary CRO knobs
    function buildRotaryKnob(radius, depth, capColor) {
      const kGroup = new THREE.Group();
      const dialPlate = new THREE.Mesh(new THREE.CylinderGeometry(radius * 1.38, radius * 1.38, 0.03, 28), darkAnodized);
      dialPlate.rotation.x = Math.PI / 2;
      kGroup.add(dialPlate);

      const spinner = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.08, depth, 24), makeAnodizedMat(0x334155, 0.35, 0.7));
      body.rotation.x = Math.PI / 2;
      body.position.z = depth / 2 + 0.02;
      spinner.add(body);

      const cap = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.72, radius * 0.72, 0.04, 20), makeAnodizedMat(capColor, 0.3, 0.4));
      cap.rotation.x = Math.PI / 2;
      cap.position.z = depth + 0.03;
      spinner.add(cap);

      const pointer = new THREE.Mesh(new THREE.BoxGeometry(0.045, radius * 0.85, 0.05), makeEmissiveMat(0xf8fafc, 0.9, 0.2));
      pointer.position.set(0, radius * 0.42, depth + 0.05);
      spinner.add(pointer);

      // Subtle glowing accent ring around clickable rotary knob
      const ringMat = new THREE.MeshBasicMaterial({
        color: capColor,
        transparent: true,
        opacity: 0.42,
        toneMapped: false,
      });
      const glowRing = new THREE.Mesh(new THREE.TorusGeometry(radius * 1.24, 0.018, 10, 28), ringMat);
      glowRing.position.z = 0.025;
      kGroup.add(glowRing);

      kGroup.add(spinner);
      return { group: kGroup, spinner, ringMat, pressAnim: 0, baseSpinnerZ: 0 };
    }

    // Helper to build sleek tactile 3D front-panel push-buttons with glowing -/+ decals
    function buildPushButton(symbol, accentHex, accentCss) {
      const btnGroup = new THREE.Group();

      // Outer beveled dark-metallic bezel housing
      const bezelOuter = new THREE.Mesh(
        new THREE.BoxGeometry(0.46, 0.25, 0.06),
        makeAnodizedMat(0x0b1220, 0.35, 0.82)
      );
      bezelOuter.position.z = 0.02;
      btnGroup.add(bezelOuter);

      // Glowing accent collar rim
      const rimMat = new THREE.MeshBasicMaterial({
        color: accentHex,
        transparent: true,
        opacity: 0.65,
        toneMapped: false,
      });
      const rimBox = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.215, 0.04), rimMat);
      rimBox.position.z = 0.048;
      btnGroup.add(rimBox);

      // Movable plunger cap (animates inward along -Z when clicked!)
      const capGroup = new THREE.Group();
      const capBody = new THREE.Mesh(
        new THREE.BoxGeometry(0.37, 0.175, 0.11),
        makeAnodizedMat(0x1e293b, 0.28, 0.65)
      );
      capBody.position.z = 0.085;
      capGroup.add(capBody);

      // Crisp CanvasTexture decal with glowing - / + glyph
      const decCanvas = document.createElement('canvas');
      decCanvas.width = 128;
      decCanvas.height = 64;
      const dCtx = decCanvas.getContext('2d');
      dCtx.fillStyle = '#0f172a';
      dCtx.fillRect(0, 0, 128, 64);

      const grad = dCtx.createLinearGradient(0, 0, 0, 64);
      grad.addColorStop(0, 'rgba(255,255,255,0.14)');
      grad.addColorStop(0.5, 'rgba(255,255,255,0.02)');
      grad.addColorStop(1, 'rgba(0,0,0,0.28)');
      dCtx.fillStyle = grad;
      dCtx.fillRect(2, 2, 124, 60);

      dCtx.strokeStyle = accentCss;
      dCtx.lineWidth = 4;
      dCtx.strokeRect(4, 4, 120, 56);

      dCtx.shadowColor = accentCss;
      dCtx.shadowBlur = 10;
      dCtx.fillStyle = '#f8fafc';
      dCtx.font = "700 44px 'JetBrains Mono', monospace";
      dCtx.textAlign = 'center';
      dCtx.textBaseline = 'middle';
      dCtx.fillText(symbol, 64, 34);

      const decTex = new THREE.CanvasTexture(decCanvas);
      decTex.colorSpace = THREE.SRGBColorSpace;
      decTex.minFilter = THREE.LinearFilter;

      const capFace = new THREE.Mesh(
        new THREE.PlaneGeometry(0.34, 0.155),
        new THREE.MeshBasicMaterial({ map: decTex, toneMapped: false })
      );
      capFace.position.z = 0.143;
      capGroup.add(capFace);

      btnGroup.add(capGroup);

      // Invisible generous click hit volume so buttons are effortless to click in 3D or 2D
      const hitBox = new THREE.Mesh(
        new THREE.BoxGeometry(0.52, 0.30, 0.24),
        new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false })
      );
      hitBox.position.z = 0.08;
      btnGroup.add(hitBox);

      return { group: btnGroup, capGroup, rimMat, pressAnim: 0, baseZ: 0 };
    }

    // Time-base rotary knob (upper right panel, clickable!)
    const timeKnob = buildRotaryKnob(0.26, 0.21, 0x0284c7);
    timeKnob.group.position.set(1.48, 2.66, croD / 2 + 0.06);
    croGroup.add(timeKnob.group);

    // Tactile TIME/DIV − and + push-buttons directly beneath TIME/DIV knob
    const tbMinusBtn = buildPushButton('−', 0x38bdf8, '#38bdf8');
    tbMinusBtn.group.position.set(1.18, 2.10, croD / 2 + 0.05);
    croGroup.add(tbMinusBtn.group);

    const tbPlusBtn = buildPushButton('+', 0x38bdf8, '#38bdf8');
    tbPlusBtn.group.position.set(1.78, 2.10, croD / 2 + 0.05);
    croGroup.add(tbPlusBtn.group);

    // Y-Gain rotary knob (middle right panel, clickable!)
    const yGainKnob = buildRotaryKnob(0.26, 0.21, 0xd97706);
    yGainKnob.group.position.set(1.48, 1.32, croD / 2 + 0.06);
    croGroup.add(yGainKnob.group);

    // Tactile VOLTS/DIV − and + push-buttons directly beneath VOLTS/DIV knob
    const ygMinusBtn = buildPushButton('−', 0xfbbf24, '#fbbf24');
    ygMinusBtn.group.position.set(1.18, 0.78, croD / 2 + 0.05);
    croGroup.add(ygMinusBtn.group);

    const ygPlusBtn = buildPushButton('+', 0xfbbf24, '#fbbf24');
    ygPlusBtn.group.position.set(1.78, 0.78, croD / 2 + 0.05);
    croGroup.add(ygPlusBtn.group);

    // Smaller auxiliary knobs (Focus, Trigger) along bottom row
    const aux1 = buildRotaryKnob(0.11, 0.12, 0x475569);
    aux1.group.position.set(1.48, 0.40, croD / 2 + 0.06);
    aux1.spinner.rotation.z = -0.6;
    croGroup.add(aux1.group);

    const aux2 = buildRotaryKnob(0.11, 0.12, 0x475569);
    aux2.group.position.set(1.84, 0.40, croD / 2 + 0.06);
    aux2.spinner.rotation.z = 0.5;
    croGroup.add(aux2.group);

    // BNC CH1 input connector (matches cable end at world x = 3.85 → local x = 0.95)
    const bncOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.10, 0.22, 16), chromeMat);
    bncOuter.rotation.x = Math.PI / 2;
    bncOuter.position.set(0.95, 0.40, croD / 2 + 0.11);
    croGroup.add(bncOuter);
    const bncPin = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.25, 10), brassMat);
    bncPin.rotation.x = Math.PI / 2;
    bncPin.position.set(0.95, 0.40, croD / 2 + 0.11);
    croGroup.add(bncPin);

    // Green Power LED on CRO front
    const pwrLed = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), makeEmissiveMat(0x22c55e, 1.2, 0.2));
    pwrLed.position.set(2.14, 0.40, croD / 2 + 0.08);
    croGroup.add(pwrLed);

    // Static crisp panel badges
    const tbTag = createTextSprite('TIME/DIV', { fontSize: 22, color: '#7dd3fc', bg: 'rgba(15,23,42,0.72)', scale: 0.0066 });
    tbTag.position.set(1.48, 3.12, croD / 2 + 0.12);
    croGroup.add(tbTag);

    const ygTag = createTextSprite('VOLTS/DIV', { fontSize: 22, color: '#fcd34d', bg: 'rgba(15,23,42,0.72)', scale: 0.0066 });
    ygTag.position.set(1.48, 1.76, croD / 2 + 0.12);
    croGroup.add(ygTag);

    this._state = {
      root,
      ui,
      labels,
      params: { ...this.defaultParams },
      speakerConeGroup,
      spkLedMat,
      micRingGlowMat,
      waveRings,
      crtCanvas,
      crtCtx,
      gratCanvas,
      crtTexture,
      timeKnob,
      yGainKnob,
      timeKnobSpinner: timeKnob.spinner,
      yGainKnobSpinner: yGainKnob.spinner,
      buttons: {
        'tb-minus': tbMinusBtn,
        'tb-plus': tbPlusBtn,
        'yg-minus': ygMinusBtn,
        'yg-plus': ygPlusBtn,
      },
      ringScroll: 0,
      crtPhase: 0,
    };
  },

  getClickTargets() {
    const st = this._state;
    if (!st) return [];
    return [
      { id: 'tb-minus', object: st.buttons['tb-minus'].group, cursor: 'pointer' },
      { id: 'tb-plus', object: st.buttons['tb-plus'].group, cursor: 'pointer' },
      { id: 'yg-minus', object: st.buttons['yg-minus'].group, cursor: 'pointer' },
      { id: 'yg-plus', object: st.buttons['yg-plus'].group, cursor: 'pointer' },
      { id: 'tb-knob', object: st.timeKnob.group, cursor: 'pointer' },
      { id: 'yg-knob', object: st.yGainKnob.group, cursor: 'pointer' },
    ];
  },

  onClick(id) {
    const st = this._state;
    if (!st) return;

    const tbCur = Number(st.params.timeBase) || 1;
    const ygCur = Number(st.params.yGain) || 1;
    const tbIdx = Math.max(0, TIMEBASE_OPTIONS.indexOf(tbCur));
    const ygIdx = Math.max(0, YGAIN_OPTIONS.indexOf(ygCur));

    if (id === 'tb-minus') {
      st.buttons['tb-minus'].pressAnim = 1.0;
      const nextVal = TIMEBASE_OPTIONS[Math.max(0, tbIdx - 1)];
      st.ui.audio.playClick({ freq: 1220 });
      st.ui.setParams({ timeBase: nextVal });
    } else if (id === 'tb-plus') {
      st.buttons['tb-plus'].pressAnim = 1.0;
      const nextVal = TIMEBASE_OPTIONS[Math.min(TIMEBASE_OPTIONS.length - 1, tbIdx + 1)];
      st.ui.audio.playClick({ freq: 1580 });
      st.ui.setParams({ timeBase: nextVal });
    } else if (id === 'tb-knob') {
      st.timeKnob.pressAnim = 1.0;
      const nextVal = TIMEBASE_OPTIONS[(tbIdx + 1) % TIMEBASE_OPTIONS.length];
      st.ui.audio.playClick({ freq: 1400 });
      st.ui.setParams({ timeBase: nextVal });
    } else if (id === 'yg-minus') {
      st.buttons['yg-minus'].pressAnim = 1.0;
      const nextVal = YGAIN_OPTIONS[Math.max(0, ygIdx - 1)];
      st.ui.audio.playClick({ freq: 1180 });
      st.ui.setParams({ yGain: nextVal });
    } else if (id === 'yg-plus') {
      st.buttons['yg-plus'].pressAnim = 1.0;
      const nextVal = YGAIN_OPTIONS[Math.min(YGAIN_OPTIONS.length - 1, ygIdx + 1)];
      st.ui.audio.playClick({ freq: 1520 });
      st.ui.setParams({ yGain: nextVal });
    } else if (id === 'yg-knob') {
      st.yGainKnob.pressAnim = 1.0;
      const nextVal = YGAIN_OPTIONS[(ygIdx + 1) % YGAIN_OPTIONS.length];
      st.ui.audio.playClick({ freq: 1360 });
      st.ui.setParams({ yGain: nextVal });
    }
  },

  onAudioEnabled(params) {
    this.update(params);
  },

  update(params) {
    const st = this._state;
    if (!st) return;
    st.params = { ...params };

    const f = getEffectiveFreq(params);
    const T_sec = 1 / f;
    const T_ms = T_sec * 1000;
    const tb = Number(params.timeBase) || 1;
    const yg = Number(params.yGain) || 1;
    const ampV = Number(params.amplitudeV) || 3;
    const divsPerCycle = T_ms / tb;
    const peakDivs = ampV / yg;

    // Rotate physical CRO knobs to match active Time-base & Y-gain
    const tbIdx = Math.max(0, TIMEBASE_OPTIONS.indexOf(tb));
    const ygIdx = Math.max(0, YGAIN_OPTIONS.indexOf(yg));
    st.timeKnobSpinner.rotation.z = 1.2 - (tbIdx / (TIMEBASE_OPTIONS.length - 1)) * 2.4;
    st.yGainKnobSpinner.rotation.z = 1.2 - (ygIdx / (YGAIN_OPTIONS.length - 1)) * 2.4;

    // Color theme for acoustic band
    const bandColor =
      params.bandPreset === 'infrasound'
        ? 0xf59e0b
        : params.bandPreset === 'ultrasound'
          ? 0xa78bfa
          : 0x38bdf8;
    st.spkLedMat.color.setHex(bandColor);
    st.spkLedMat.emissive.setHex(bandColor);
    for (const r of st.waveRings) r.mat.color.setHex(bandColor);

    // 3D floating labels
    setDynamicLabel(
      st.labels,
      st.root,
      'spk',
      `Speaker: ${formatFreq(f)}`,
      new THREE.Vector3(-5.6, 3.55, 0),
      { color: '#e2e8f0', borderColor: 'rgba(56, 189, 248, 0.5)', scale: 0.0095 }
    );
    setDynamicLabel(
      st.labels,
      st.root,
      'mic',
      'Microphone',
      new THREE.Vector3(-1.15, 2.55, 0),
      { color: '#6ee7b7', borderColor: 'rgba(52, 211, 153, 0.45)', scale: 0.009 }
    );
    setDynamicLabel(
      st.labels,
      st.root,
      'cro',
      `CRO: ${tb} ms/div · ${yg} V/div`,
      new THREE.Vector3(2.9, 4.12, 0),
      { color: '#fde68a', borderColor: 'rgba(251, 191, 36, 0.5)', scale: 0.0095 }
    );

    // Audio synthesis (silent in infrasound / ultrasound!)
    if (params.bandPreset === 'audible') {
      const gain = clamp(0.08 + 0.5 * (ampV / 8.0), 0.06, 0.62);
      if (params.waveform === 'sine') {
        st.ui.audio.setTone({ freq: f, gain, type: 'sine' });
      } else if (params.waveform === 'square') {
        st.ui.audio.setTone({ freq: f, gain: gain * 0.55, type: 'square' });
      } else if (params.waveform === 'sawtooth') {
        st.ui.audio.setTone({ freq: f, gain: gain * 0.6, type: 'sawtooth' });
      } else if (params.waveform === 'flute') {
        st.ui.audio.setHarmonics({ f0: f, amps: [1.0, 0.38, 0.12, 0.04], gain });
      } else if (params.waveform === 'violin') {
        st.ui.audio.setHarmonics({ f0: f, amps: [1.0, 0.62, 0.44, 0.28, 0.18, 0.10], gain });
      }
    } else {
      st.ui.audio.silence();
    }

    // HUD Readout
    let badge;
    if (params.bandPreset === 'infrasound') {
      badge = { text: 'Infrasound (< 20 Hz · Inaudible)', tone: 'warn' };
    } else if (params.bandPreset === 'ultrasound') {
      badge = { text: 'Ultrasound (> 20 kHz · Inaudible)', tone: 'info' };
    } else {
      badge = { text: 'Audible Range (20 Hz – 20 kHz)', tone: 'good' };
    }

    const clipped = peakDivs > 4.0;
    const note = clipped
      ? 'Trace exceeds ±4 div — increase Y-gain (V/div) to view full peak amplitude.'
      : params.bandPreset === 'ultrasound'
        ? '28 kHz period is 35.7 µs — cycles pack densely on a ms/div time-base!'
        : params.bandPreset === 'infrasound'
          ? '12 Hz period is 83.3 ms — fewer than 1 full cycle fits across 10 div.'
          : `1 full cycle spans ${divsPerCycle.toFixed(2)} div × ${tb} ms/div = ${formatPeriodMs(T_ms)}.`;

    st.ui.setHUD({
      formulaLatex: 'T = n_{\\text{div}} \\times \\text{Time-base},\\quad f = \\frac{1}{T}',
      formulaText: 'T = n_div × Time-base, f = 1 / T',
      badge,
      metrics: [
        { label: 'Frequency f', value: formatFreq(f), tone: 'accent' },
        { label: 'Period T', value: formatPeriodMs(T_ms), tone: 'emerald' },
        {
          label: 'Divs / Cycle',
          value: divsPerCycle < 0.05 ? `${divsPerCycle.toFixed(3)} div` : `${divsPerCycle.toFixed(2)} div`,
          tone: 'amber',
        },
        {
          label: 'Peak Voltage Vp',
          value: `${ampV.toFixed(1)} V (${peakDivs.toFixed(1)} div)`,
          tone: clipped ? 'rose' : 'accent',
        },
      ],
      note,
    });

    // Redraw 3D CRT immediately
    drawCroTrace(st.crtCtx, 512, 410, st.gratCanvas, params, st.crtPhase, false);
    st.crtTexture.needsUpdate = true;

    // PiP Calibrated 10×8 div CRO Preview with measurement cursors
    this._updatePreview(params);

    // Lab Graph: Voltage vs Time (ms) + Audible Spectrum Table
    const totalMs = 10 * tb;
    const pts = [];
    const samples = 220;
    const omega = 2 * Math.PI * f * 0.001; // rad per ms
    for (let i = 0; i <= samples; i += 1) {
      const tMs = (i / samples) * totalMs;
      const vVal = ampV * evalWaveform(params.waveform, omega * tMs);
      pts.push({ x: tMs, y: vVal });
    }
    const yLim = Math.max(4 * yg, Math.ceil(ampV + 1.2));
    const guides = [
      { y: ampV, label: `+Vp = ${ampV.toFixed(1)} V`, color: 'rgba(56, 189, 248, 0.7)' },
      { y: -ampV, color: 'rgba(56, 189, 248, 0.4)' },
    ];
    if (T_ms <= totalMs && T_ms >= totalMs * 0.04) {
      guides.push({ x: T_ms, label: `T = ${formatPeriodMs(T_ms)}`, color: 'rgba(251, 191, 36, 0.85)' });
    }

    const peakT = Math.min(totalMs * 0.9, T_ms * 0.25);
    st.ui.setGraph({
      title: 'CRO Trace: Voltage vs. Time',
      subtitle: `${formatFreq(f)} · ${params.waveform} · 10 div × ${tb} ms/div`,
      xLabel: 'Time t (ms)',
      yLabel: 'Voltage V (V)',
      xMin: 0,
      xMax: totalMs,
      yMin: -yLim,
      yMax: yLim,
      xTicks: 5,
      yTicks: 4,
      formatX: (v) => (totalMs < 5 ? v.toFixed(2) : v.toFixed(1)),
      formatY: (v) => v.toFixed(1),
      series: [{ points: pts, color: '#34d399', width: 2.0 }],
      guides,
      currentPoint: { x: peakT, y: ampV * evalWaveform(params.waveform, omega * peakT), color: '#fbbf24' },
      badgeText: `f = ${formatFreq(f)} · T = ${formatPeriodMs(T_ms)}`,
      table: {
        title: 'Acoustic Frequency Spectrum',
        headers: ['Band', 'Range', 'Examples'],
        rows: [
          [
            { text: 'Infrasound', tone: params.bandPreset === 'infrasound' ? 'amber' : '' },
            '< 20 Hz',
            'Elephants, seismic',
          ],
          [
            { text: 'Audible', tone: params.bandPreset === 'audible' ? 'emerald' : '' },
            '20 Hz–20 kHz',
            'Speech, music, forks',
          ],
          [
            { text: 'Ultrasound', tone: params.bandPreset === 'ultrasound' ? 'accent' : '' },
            '> 20 kHz',
            'Bats, sonar, medical',
          ],
        ],
      },
    });
  },

  _updatePreview(params) {
    const st = this._state;
    if (!st) return;
    const f = getEffectiveFreq(params);
    const tb = Number(params.timeBase) || 1;
    const yg = Number(params.yGain) || 1;
    const T_ms = 1000 / f;

    st.ui.setImagePreview({
      title: 'Calibrated CRO (10 × 8 div)',
      badge: `${tb} ms/div · ${yg} V/div`,
      badgeTone: params.bandPreset === 'audible' ? 'real' : 'virtual',
      caption: `T = ${formatPeriodMs(T_ms)} · Vp = ${Number(params.amplitudeV).toFixed(1)} V · ${params.waveform}`,
      draw: (ctx, w, h) => {
        drawCroTrace(ctx, w, h, null, params, st.crtPhase, true);
      },
    });
  },

  tick(elapsed, dt) {
    const st = this._state;
    if (!st) return;
    const safeDt = Number.isFinite(dt) ? Math.min(dt, 0.05) : 0;
    const { params } = st;
    const f = getEffectiveFreq(params);
    const ampNorm = clamp((Number(params.amplitudeV) || 3) / 8.0, 0.08, 1.0);

    // Visual oscillation rate for speaker cone (capped for smooth 60fps visibility)
    const visConeHz =
      params.bandPreset === 'infrasound'
        ? 3.0
        : params.bandPreset === 'ultrasound'
          ? 24.0
          : clamp(4 + (f / 2000) * 14, 4, 18);
    const disp = evalWaveform(params.waveform, elapsed * visConeHz * Math.PI * 2);
    st.speakerConeGroup.position.x = 0.76 + disp * 0.14 * ampNorm;

    // Mic ring pulses slightly in sync with arriving wave
    st.micRingGlowMat.emissiveIntensity = 0.45 + 0.75 * ampNorm * (0.5 + 0.5 * Math.sin(elapsed * visConeHz * Math.PI * 2 - 1.5));

    // Propagate pooled pressure-wave rings smoothly from speaker to mic
    const speed =
      params.bandPreset === 'infrasound'
        ? 0.28
        : params.bandPreset === 'ultrasound'
          ? 0.95
          : 0.42 + (f / 2000) * 0.35;
    st.ringScroll = (st.ringScroll + safeDt * speed) % 1;

    const spanX = RING_MAX_X - RING_MIN_X;
    // Denser rings for higher frequencies via active subset visibility
    const activeRings =
      params.bandPreset === 'infrasound'
        ? 3
        : params.bandPreset === 'ultrasound'
          ? RING_COUNT
          : clamp(Math.round(4 + (f / 2000) * 5), 4, RING_COUNT);

    for (let i = 0; i < RING_COUNT; i += 1) {
      const r = st.waveRings[i];
      if (i >= activeRings) {
        r.mesh.visible = false;
        continue;
      }
      r.mesh.visible = true;
      const u = (st.ringScroll + i / activeRings) % 1;
      r.mesh.position.x = RING_MIN_X + u * spanX;
      const scale = 0.72 + u * (0.85 + 0.35 * ampNorm);
      r.mesh.scale.set(scale, scale, 1);
      const fade = Math.sin(u * Math.PI);
      r.mat.opacity = clamp(fade * (0.28 + 0.58 * ampNorm), 0.04, 0.88);
    }

    // Smooth physical Z-press-in bounce animations for clickable 3D CRO buttons & knobs
    for (const btn of Object.values(st.buttons)) {
      if (btn.pressAnim > 0) {
        btn.pressAnim = Math.max(0, btn.pressAnim - safeDt * 6.0);
        const press = Math.sin(btn.pressAnim * Math.PI);
        btn.capGroup.position.z = btn.baseZ - 0.072 * press;
        btn.rimMat.opacity = 0.65 + 0.35 * press;
      } else {
        btn.capGroup.position.z = btn.baseZ;
        btn.rimMat.opacity = 0.65;
      }
    }
    for (const knob of [st.timeKnob, st.yGainKnob]) {
      if (knob.pressAnim > 0) {
        knob.pressAnim = Math.max(0, knob.pressAnim - safeDt * 5.5);
        const press = Math.sin(knob.pressAnim * Math.PI);
        knob.spinner.position.z = knob.baseSpinnerZ - 0.045 * press;
        knob.ringMat.opacity = 0.42 + 0.55 * press;
      } else {
        knob.spinner.position.z = knob.baseSpinnerZ;
        knob.ringMat.opacity = 0.42;
      }
    }

    // Gentle triggered phosphor breathing (kept triggered at 0 phase so students can read T accurately!)
    st.crtPhase = elapsed * 1.4;
    drawCroTrace(st.crtCtx, 512, 410, st.gratCanvas, params, st.crtPhase, false);
    st.crtTexture.needsUpdate = true;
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

function renderStaticGraticule(ctx, w, h) {
  ctx.fillStyle = '#031312';
  ctx.fillRect(0, 0, w, h);

  // Subtle CRT radial phosphor vignette
  const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, w * 0.08, w * 0.5, h * 0.5, w * 0.65);
  grad.addColorStop(0, 'rgba(16, 185, 129, 0.14)');
  grad.addColorStop(1, 'rgba(2, 10, 12, 0.55)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  const cols = 10;
  const rows = 8;
  const dx = w / cols;
  const dy = h / rows;

  // Minor grid
  ctx.strokeStyle = 'rgba(52, 211, 153, 0.24)';
  ctx.lineWidth = 1;
  for (let c = 0; c <= cols; c += 1) {
    const x = c * dx;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let r = 0; r <= rows; r += 1) {
    const y = r * dy;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Central axes + 0.2-div subdivision ticks
  ctx.strokeStyle = 'rgba(110, 231, 183, 0.52)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, h / 2);
  ctx.lineTo(w, h / 2);
  ctx.moveTo(w / 2, 0);
  ctx.lineTo(w / 2, h);
  ctx.stroke();

  const tickLen = Math.max(3, w * 0.01);
  ctx.lineWidth = 1;
  for (let i = 0; i <= 50; i += 1) {
    const tx = (i / 50) * w;
    ctx.beginPath();
    ctx.moveTo(tx, h / 2 - tickLen);
    ctx.lineTo(tx, h / 2 + tickLen);
    ctx.stroke();
  }
  for (let j = 0; j <= 40; j += 1) {
    const ty = (j / 40) * h;
    ctx.beginPath();
    ctx.moveTo(w / 2 - tickLen, ty);
    ctx.lineTo(w / 2 + tickLen, ty);
    ctx.stroke();
  }
}

function drawCroTrace(ctx, w, h, cachedGrat, params, animPhase, showCursors) {
  if (cachedGrat) {
    ctx.drawImage(cachedGrat, 0, 0, w, h);
  } else {
    renderStaticGraticule(ctx, w, h);
  }

  const f = getEffectiveFreq(params);
  const tb = Number(params.timeBase) || 1;
  const yg = Number(params.yGain) || 1;
  const ampV = Number(params.amplitudeV) || 3;
  const totalMs = 10 * tb;
  const T_ms = 1000 / f;
  const cycles = totalMs / T_ms;
  const peakDivs = ampV / yg;
  const dy = h / 8;
  const dx = w / 10;

  // Phosphor glow trace
  ctx.save();
  const isDense = cycles > 45;

  if (isDense) {
    // High-frequency ultrasound band envelope + fine vertical carrier texture
    const topY = clamp(h / 2 - peakDivs * dy, 2, h - 2);
    const botY = clamp(h / 2 + peakDivs * dy, 2, h - 2);
    ctx.fillStyle = 'rgba(52, 255, 165, 0.28)';
    ctx.fillRect(0, topY, w, botY - topY);

    ctx.strokeStyle = '#4ade80';
    ctx.lineWidth = Math.max(1, w / 280);
    ctx.beginPath();
    const stepPx = 1.5;
    for (let px = 0; px <= w; px += stepPx) {
      const y = h / 2 - peakDivs * dy * Math.sin(px * 1.9 + animPhase * 3);
      if (px === 0) ctx.moveTo(px, y);
      else ctx.lineTo(px, y);
    }
    ctx.stroke();
  } else {
    const samples = Math.min(480, Math.max(180, Math.ceil(cycles * 40)));
    const omega = 2 * Math.PI * f * 0.001; // rad / ms

    // Soft outer phosphor glow
    ctx.strokeStyle = 'rgba(52, 255, 155, 0.32)';
    ctx.lineWidth = Math.max(4.5, w * 0.015);
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let i = 0; i <= samples; i += 1) {
      const u = i / samples;
      const tMs = u * totalMs;
      const vVal = ampV * evalWaveform(params.waveform, omega * tMs);
      const px = u * w;
      const py = h / 2 - (vVal / yg) * dy;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();

    // Crisp bright phosphor core
    ctx.strokeStyle = '#6bffb8';
    ctx.lineWidth = Math.max(1.8, w * 0.0055);
    ctx.stroke();
  }

  // Calibrated dashed measurement cursors (1T & Vp) for PiP preview
  if (showCursors) {
    // Vp horizontal dashed cursor
    const vpY = clamp(h / 2 - peakDivs * dy, 10, h - 10);
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(0, vpY);
    ctx.lineTo(w, vpY);
    ctx.stroke();

    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(7, 16, 28, 0.84)';
    ctx.fillRect(4, Math.max(3, vpY - 13), 68, 13);
    ctx.fillStyle = '#7dd3fc';
    ctx.font = "600 9.5px 'JetBrains Mono', monospace";
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(`Vp=${ampV.toFixed(1)}V`, 7, Math.max(9.5, vpY - 6.5));

    // 1T vertical cursor pair if 1 cycle is visually measurable (0.4 to 9.5 div)
    const divsPerCycle = T_ms / tb;
    if (divsPerCycle >= 0.4 && divsPerCycle <= 9.6) {
      const x0 = dx; // start at div 1
      const x1 = x0 + divsPerCycle * dx;
      const clampedX1 = Math.min(w - 4, x1);
      ctx.setLineDash([4, 3]);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x0, 6);
      ctx.lineTo(x0, h - 6);
      ctx.moveTo(clampedX1, 6);
      ctx.lineTo(clampedX1, h - 6);
      ctx.stroke();

      // Double-headed span bar
      const barY = h - 14;
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.moveTo(x0, barY);
      ctx.lineTo(clampedX1, barY);
      ctx.stroke();

      const midX = (x0 + clampedX1) * 0.5;
      const lbl = `1T=${divsPerCycle.toFixed(1)}div`;
      ctx.font = "600 9px 'JetBrains Mono', monospace";
      const tw = ctx.measureText(lbl).width + 8;
      ctx.fillStyle = 'rgba(7, 16, 28, 0.88)';
      ctx.fillRect(clamp(midX - tw / 2, 4, w - tw - 4), barY - 12, tw, 12);
      ctx.fillStyle = '#fde68a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(lbl, clamp(midX, tw / 2 + 4, w - tw / 2 - 4), barY - 6);
    }
  } else {
    // Subtle corner readout on 3D CRT screen
    ctx.fillStyle = 'rgba(110, 231, 183, 0.88)';
    ctx.font = "600 16px 'JetBrains Mono', monospace";
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`CH1 ${yg}V/div`, 12, 10);
    ctx.textAlign = 'right';
    ctx.fillText(`TB ${tb}ms/div`, w - 12, 10);
  }

  ctx.restore();
}
