import * as THREE from 'three';
import {
  degToRad, radToDeg, clamp, lerp, speedOfSoundAir,
  makeAnodizedMat, makeMetalMat, makeBrassMat, makeEmissiveMat,
  createArrow3D, createDynamicWaveRibbon, createDynamicLine, createDragHandle,
  createTextSprite, setDynamicLabel, disposeObject3D,
} from '../utils/waveMath.js';

const MAX_DIST_M = 300;
const MAX_ALT_M = 80;
const WORLD_X_MIN = -7.5;
const WORLD_X_MAX = 7.5;
const WORLD_Y_MAX = 6.4;
const SOURCE_ALT_M = 2.2;
const EAR_ALT_M = 2.2;

const RAY_STEPS = 120;
const NUM_FAN_RAYS = 13;
const NUM_WAVEFRONTS = 9;
const NUM_AIR_LAYERS = 6;
const NUM_WIND_ARROWS = 4;

const EXP_T_DENOM = 1 - Math.exp(-MAX_ALT_M / 36);
const EXP_W_DENOM = 1 - Math.exp(-MAX_ALT_M / 28);

function xToWorld(xM) {
  return lerp(WORLD_X_MIN, WORLD_X_MAX, clamp(xM / MAX_DIST_M, 0, 1));
}

function yToWorld(yM) {
  return clamp(yM / MAX_ALT_M, 0, 1.15) * WORLD_Y_MAX;
}

function getTempAt(yM, condition, deltaT) {
  const y = clamp(yM, 0, MAX_ALT_M);
  const f = (1 - Math.exp(-y / 36)) / EXP_T_DENOM;
  if (condition === 'day') {
    const tGround = 20 + deltaT;
    const tTop = 20;
    return lerp(tGround, tTop, f);
  }
  const tGround = 10;
  const tTop = 10 + deltaT;
  return lerp(tGround, tTop, f);
}

function getSoundSpeedProfile(yM, condition, deltaT, windSpeed) {
  const y = clamp(yM, 0, MAX_ALT_M);
  const T = getTempAt(y, condition, deltaT);
  const vThermal = speedOfSoundAir(T);
  const fw = (1 - Math.exp(-y / 28)) / EXP_W_DENOM;
  const vEff = vThermal + windSpeed * fw;

  // Analytical derivative dvEff / dy
  const dTdy =
    ((condition === 'day' ? -deltaT : deltaT) * (Math.exp(-y / 36) / 36)) / EXP_T_DENOM;
  const dwdy = (windSpeed * (Math.exp(-y / 28) / 28)) / EXP_W_DENOM;
  const dvdy = 0.606 * dTdy + dwdy;

  return { T, vThermal, vEff, dvdy };
}

/**
 * Integrates one acoustic ray via continuous Snell's Law (RK2 midpoint method):
 * dx/ds = cos(theta), dy/ds = sin(theta), d(theta)/ds = -(cos(theta)/v) * (dv/dy).
 * Allows calm lake surface reflection when refracting downward at night.
 */
function traceAcousticRay(launchDeg, condition, deltaT, windSpeed) {
  const ds = 2.85; // meters per step -> ~340 m max path
  let x = 0;
  let y = SOURCE_ALT_M;
  let theta = degToRad(launchDeg);
  let t = 0;

  const samples = [{ x, y, t }];

  for (let i = 1; i < RAY_STEPS; i++) {
    const p1 = getSoundSpeedProfile(y, condition, deltaT, windSpeed);
    const k1x = Math.cos(theta);
    const k1y = Math.sin(theta);
    const k1th = -(Math.cos(theta) / Math.max(200, p1.vEff)) * p1.dvdy;

    const ym = clamp(y + 0.5 * ds * k1y, 0, MAX_ALT_M);
    const thm = theta + 0.5 * ds * k1th;
    const pm = getSoundSpeedProfile(ym, condition, deltaT, windSpeed);

    const k2x = Math.cos(thm);
    const k2y = Math.sin(thm);
    const k2th = -(Math.cos(thm) / Math.max(200, pm.vEff)) * pm.dvdy;

    x += ds * k2x;
    y += ds * k2y;
    theta = clamp(theta + ds * k2th, degToRad(-65), degToRad(75));
    t += ds / Math.max(200, pm.vEff);

    // Specular reflection off calm lake surface during downward refraction
    if (y < 0.08 && theta < 0) {
      y = 0.08;
      theta = -theta * 0.96;
    }

    if (x > MAX_DIST_M + 4 || y > MAX_ALT_M + 6) {
      // Clamp final visible sample neatly to boundary
      const prev = samples[samples.length - 1];
      let frac = 1;
      if (x > MAX_DIST_M && x !== prev.x) frac = Math.min(frac, (MAX_DIST_M - prev.x) / (x - prev.x));
      if (y > MAX_ALT_M && y !== prev.y) frac = Math.min(frac, (MAX_ALT_M - prev.y) / (y - prev.y));
      frac = clamp(frac, 0, 1);
      samples.push({
        x: lerp(prev.x, x, frac),
        y: lerp(prev.y, y, frac),
        t: lerp(prev.t, t, frac),
      });
      // Pad remaining samples at boundary so fixed-length dynamic line stays clean
      const last = samples[samples.length - 1];
      while (samples.length < RAY_STEPS) {
        samples.push({ x: last.x, y: last.y, t: last.t + (samples.length - i) * 0.01 });
      }
      break;
    }

    samples.push({ x, y, t });
  }

  return samples;
}

function sampleRayAtX(samples, targetX) {
  for (let i = 1; i < samples.length; i++) {
    const a = samples[i - 1];
    const b = samples[i];
    if (b.x >= targetX && b.x > a.x) {
      const f = clamp((targetX - a.x) / (b.x - a.x), 0, 1);
      return { y: lerp(a.y, b.y, f), t: lerp(a.t, b.t, f) };
    }
  }
  return null;
}

function sampleRayAtTime(samples, targetT) {
  if (targetT <= samples[0].t) return samples[0];
  for (let i = 1; i < samples.length; i++) {
    const a = samples[i - 1];
    const b = samples[i];
    if (b.t >= targetT && b.t > a.t) {
      const f = clamp((targetT - a.t) / (b.t - a.t), 0, 1);
      return { x: lerp(a.x, b.x, f), y: lerp(a.y, b.y, f) };
    }
  }
  return samples[samples.length - 1];
}

let root = null;
let uiRef = null;
let state = null;
let wfClock = 0;

// Dynamic scene refs
let waterMesh = null;
let sunOrb = null;
let moonOrb = null;
let airLayers = [];
let primaryRibbon = null;
let primaryPts = [];
let fanLines = [];
let fanRayData = [];
let primaryRayData = [];
let wfLines = [];
let wfScratchPts = [];
let shadowWedge = null;
let listenerGroup = null;
let listenerDragHandle = null;
let listenerHalo = null;
let windArrows = [];
let sourcePulseRing = null;
let labels = new Map();
let listenerHeard = true;
let hornGain = 0.25;
let hornLowpass = 1400;
let hornBlastAnim = 0;
let suppressNextAudioEnable = false;

const tmpA = new THREE.Vector3();
const tmpB = new THREE.Vector3();

function updateWavefronts() {
  if (!state || fanRayData.length === 0) return;
  const show = Boolean(state.showWavefronts);
  const maxTime = 0.92; // seconds (~300 m at 340 m/s)

  for (let w = 0; w < NUM_WAVEFRONTS; w++) {
    const line = wfLines[w];
    if (!show) {
      line.visible = false;
      continue;
    }
    const frac = ((w / NUM_WAVEFRONTS) + wfClock) % 1.0;
    const tWf = 0.03 + frac * (maxTime - 0.03);
    line.visible = true;
    line.material.opacity = clamp((1 - frac * 0.72) * 0.85, 0.15, 0.85);

    for (let r = 0; r < NUM_FAN_RAYS; r++) {
      const pt = sampleRayAtTime(fanRayData[r], tWf);
      wfScratchPts[r].x = xToWorld(pt.x);
      wfScratchPts[r].y = yToWorld(pt.y);
      wfScratchPts[r].z = 0.12;
    }
    line.setPoints(wfScratchPts);
  }
}

export default {
  id: 'soundRefraction',
  title: 'Atmospheric Sound Refraction (Day vs. Night)',
  shortTitle: 'Atmospheric Sound Refraction',
  formulaPreview: 'v(y) = 331 + 0.6T(y)',
  description:
    'Discover why sound fades into an acoustic shadow zone on a hot afternoon yet carries clearly across a cool moonlit lake at night via continuous Snell’s Law refraction.',
  benchChip: 'Outdoor Lake: 0 to 300 m',
  hideLabTable: true,
  hasAudio: true,
  sceneBackground: 0x0b1629,
  projectorBackground: 0xd8e8f8,
  iconSvg: `<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <line x1="1.5" y1="14.5" x2="16.5" y2="14.5"/>
    <path d="M2.5 13 C6 12, 11 9.5, 15.5 3.5"/>
    <path d="M2.5 13 C7 6, 12 6, 15.5 13" stroke-dasharray="2 1.6"/>
    <circle cx="14.5" cy="4.2" r="1.5"/>
  </svg>`,
  cameraPreset: {
    pos3D: [0.5, 4.4, 15.6],
    target3D: [0, 2.5, 0],
    view2D: 'side',
    orthoHeight: 9.2,
    target2D: [0, 2.6, 0],
  },
  defaultParams: {
    condition: 'day',
    deltaT: 12,
    launchAngle: 6,
    windSpeed: 0,
    listenerDist: 210,
    showWavefronts: true,
  },
  controls: [
    {
      type: 'segmented',
      key: 'condition',
      label: 'Atmospheric Profile',
      options: [
        { value: 'day', label: 'Hot Afternoon' },
        { value: 'night', label: 'Cool Night Inversion' },
      ],
    },
    {
      type: 'range',
      key: 'deltaT',
      label: 'Temperature Difference ΔT',
      min: 2,
      max: 20,
      step: 1,
      decimals: 0,
      unit: '°C',
      hint: 'Larger ΔT produces steeper sound-speed gradient and stronger ray curvature',
    },
    {
      type: 'range',
      key: 'launchAngle',
      label: 'Highlighted Ray Elevation',
      min: 0,
      max: 25,
      step: 1,
      decimals: 0,
      unit: '°',
    },
    {
      type: 'range',
      key: 'windSpeed',
      label: 'Wind Shear (+ Downwind)',
      min: -10,
      max: 10,
      step: 1,
      decimals: 0,
      unit: 'm/s',
      hint: 'Downwind (+m/s) bends sound downward; upwind (−m/s) lifts sound upward',
    },
    {
      type: 'range',
      key: 'listenerDist',
      label: 'Listener Distance x',
      min: 40,
      max: 280,
      step: 5,
      decimals: 0,
      unit: 'm',
      hint: 'Drag the listener figure across the lake to test the acoustic shadow zone!',
    },
    {
      type: 'toggle',
      key: 'showWavefronts',
      label: 'Show Wavefronts',
    },
    {
      type: 'button',
      key: 'soundHorn',
      label: '🔊 Sound Foghorn',
      hint: 'Sound the lakeside foghorn — loud & bright under night inversion, faint & muffled in daytime shadow',
    },
  ],

  init(parentGroup, ui) {
    uiRef = ui;
    wfClock = 0;
    hornBlastAnim = 0;
    suppressNextAudioEnable = false;
    labels = new Map();
    airLayers = [];
    fanLines = [];
    fanRayData = [];
    primaryRayData = [];
    wfLines = [];
    windArrows = [];

    primaryPts = Array.from({ length: RAY_STEPS }, () => ({ x: 0, y: 0, z: 0 }));
    wfScratchPts = Array.from({ length: NUM_FAN_RAYS }, () => ({ x: 0, y: 0, z: 0 }));

    root = new THREE.Group();
    parentGroup.add(root);

    // ─── Outdoor Lake / Meadow Ground Landscape ──────────────────────
    waterMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(21, 11),
      new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.25, metalness: 0.45 })
    );
    waterMesh.rotation.x = -Math.PI / 2;
    waterMesh.position.set(0, 0, 0);
    waterMesh.receiveShadow = true;
    root.add(waterMesh);

    // Left & Right scenic riverbanks / piers
    const bankMat = new THREE.MeshStandardMaterial({ color: 0x3f4d3b, roughness: 0.88, metalness: 0.05 });
    const leftBank = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.32, 9.5), bankMat);
    leftBank.position.set(-8.6, 0.14, 0);
    const rightBank = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.32, 9.5), bankMat);
    rightBank.position.set(8.6, 0.14, 0);
    root.add(leftBank, rightBank);

    // Distance ruler stakes every 50 m along front waterline
    const stakeGeom = new THREE.CylinderGeometry(0.035, 0.035, 0.36, 8);
    const stakeMat = makeMetalMat(0x94a3b8);
    for (let dist = 0; dist <= 300; dist += 50) {
      const wx = xToWorld(dist);
      const stake = new THREE.Mesh(stakeGeom, stakeMat);
      stake.position.set(wx, 0.18, 2.2);
      root.add(stake);
      const lbl = createTextSprite(`${dist} m`, { color: '#94a3b8', fontSize: 20, scale: 0.0075 });
      lbl.position.set(wx, -0.35, 2.35);
      root.add(lbl);
    }

    // Sun & Moon sky cues (toggled by day / night)
    sunOrb = new THREE.Mesh(new THREE.SphereGeometry(0.68, 24, 24), makeEmissiveMat(0xfbbf24, 1.7));
    sunOrb.position.set(6.2, 6.2, -3.5);
    moonOrb = new THREE.Mesh(new THREE.SphereGeometry(0.54, 24, 24), makeEmissiveMat(0xe2e8f0, 1.35));
    moonOrb.position.set(6.2, 6.2, -3.5);
    root.add(sunOrb, moonOrb);

    // ─── Thermally Stratified Translucent Air Layers ─────────────────
    const layerH = WORLD_Y_MAX / NUM_AIR_LAYERS;
    for (let i = 0; i < NUM_AIR_LAYERS; i++) {
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(15.6, layerH - 0.03),
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.11,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      mesh.position.set(0, (i + 0.5) * layerH, -1.6);
      airLayers.push(mesh);
      root.add(mesh);
    }

    // ─── Left Bank Horn Speaker on Tripod ────────────────────────────
    const spkGroup = new THREE.Group();
    spkGroup.position.set(WORLD_X_MIN, 0, 0);
    const tripod = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.28, yToWorld(SOURCE_ALT_M) + 0.35, 8),
      makeAnodizedMat(0x1e293b)
    );
    tripod.position.y = (yToWorld(SOURCE_ALT_M) + 0.35) / 2;
    const hornCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 0.68, 18, 1, true),
      makeBrassMat(0xf59e0b)
    );
    hornCone.rotation.z = Math.PI / 2;
    hornCone.position.set(0.24, yToWorld(SOURCE_ALT_M) + 0.25, 0);
    const spkDriver = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.34, 14), makeAnodizedMat(0x0f172a));
    spkDriver.rotation.z = Math.PI / 2;
    spkDriver.position.set(-0.22, yToWorld(SOURCE_ALT_M) + 0.25, 0);

    sourcePulseRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.35, 0.035, 10, 24),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.85, toneMapped: false })
    );
    sourcePulseRing.rotation.y = Math.PI / 2;
    sourcePulseRing.position.set(0.58, yToWorld(SOURCE_ALT_M) + 0.25, 0);

    const spkLbl = createTextSprite('Sound Source', { color: '#fde68a', fontSize: 22, scale: 0.008 });
    spkLbl.position.set(-0.2, yToWorld(SOURCE_ALT_M) + 1.15, 0);
    spkGroup.add(tripod, hornCone, spkDriver, sourcePulseRing, spkLbl);
    root.add(spkGroup);

    // ─── Acoustic Shadow Zone Shaded Wedge (Zero-GC Buffer) ──────────
    const wedgeGeom = new THREE.BufferGeometry();
    wedgeGeom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(RAY_STEPS * 2 * 3), 3));
    const wedgeIndices = [];
    for (let i = 0; i < RAY_STEPS - 1; i++) {
      const a = i * 2;
      wedgeIndices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
    wedgeGeom.setIndex(wedgeIndices);
    shadowWedge = new THREE.Mesh(
      wedgeGeom,
      new THREE.MeshBasicMaterial({
        color: 0xf43f5e,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    shadowWedge.frustumCulled = false;
    shadowWedge.visible = false;
    root.add(shadowWedge);

    // ─── Curved Ray Trajectories & Dynamic Wavefront Arcs ────────────
    primaryRibbon = createDynamicWaveRibbon(RAY_STEPS, 0.055, 0x38bdf8, { plane: 'xy', opacity: 0.98 });
    root.add(primaryRibbon);

    for (let i = 0; i < NUM_FAN_RAYS; i++) {
      const isGrazing = i === 0;
      const line = createDynamicLine(RAY_STEPS, isGrazing ? 0xfbbf24 : 0x7dd3fc, isGrazing ? 0.92 : 0.42);
      fanLines.push(line);
      root.add(line);
    }

    for (let w = 0; w < NUM_WAVEFRONTS; w++) {
      const wf = createDynamicLine(NUM_FAN_RAYS, 0x67e8f9, 0.72);
      wfLines.push(wf);
      root.add(wf);
    }

    // Wind direction arrows aloft
    for (let i = 0; i < NUM_WIND_ARROWS; i++) {
      const arr = createArrow3D(0x94a3b8, 0.032, 0.09, 0.26);
      arr.visible = false;
      windArrows.push(arr);
      root.add(arr);
    }

    // ─── Draggable Listener Figure on Boat / Platform ────────────────
    listenerGroup = new THREE.Group();
    const boat = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 0.22, 0.72),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.75 })
    );
    boat.position.y = 0.11;
    const torso = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.18, 0.56, 14),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.5 })
    );
    torso.position.y = 0.50;
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.15, 16, 16),
      new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.45 })
    );
    head.position.y = 0.94;

    listenerHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.38, 0.035, 10, 28),
      new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.85, toneMapped: false })
    );
    listenerHalo.position.y = 0.94;

    listenerDragHandle = createDragHandle(0xfbbf24, 0.28);
    listenerDragHandle.position.set(0, 0.65, 0.65);

    listenerGroup.add(boat, torso, head, listenerHalo, listenerDragHandle);
    root.add(listenerGroup);
  },

  update(params) {
    if (!root) return;
    state = { ...params };
    const { condition, deltaT, launchAngle, windSpeed, listenerDist } = state;
    const isDay = condition === 'day';

    // Update scenic atmosphere cues
    sunOrb.visible = isDay;
    moonOrb.visible = !isDay;
    waterMesh.material.color.setHex(isDay ? 0x5c472e : 0x0c2444);
    waterMesh.material.roughness = isDay ? 0.82 : 0.18;

    // Color thermally stratified air layers smoothly (hot = warm coral/amber, cool = icy cyan)
    for (let i = 0; i < NUM_AIR_LAYERS; i++) {
      const frac = (i + 0.5) / NUM_AIR_LAYERS;
      const warmFrac = isDay ? 1 - frac : frac;
      const col = new THREE.Color().setRGB(
        lerp(0.12, 0.95, warmFrac),
        lerp(0.62, 0.38, warmFrac),
        lerp(0.95, 0.18, warmFrac)
      );
      airLayers[i].material.color.copy(col);
      airLayers[i].material.opacity = 0.08 + 0.09 * (deltaT / 20);
    }

    // Update wind shear arrows aloft
    for (let i = 0; i < NUM_WIND_ARROWS; i++) {
      const arr = windArrows[i];
      if (Math.abs(windSpeed) < 0.5) {
        arr.visible = false;
      } else {
        const xBase = lerp(-4.5, 4.5, i / (NUM_WIND_ARROWS - 1));
        const yAlt = 4.6 + (i % 2) * 0.9;
        const len = 0.55 + Math.abs(windSpeed) * 0.11;
        const dir = windSpeed > 0 ? 1 : -1;
        tmpA.set(xBase - dir * len * 0.5, yAlt, -0.8);
        tmpB.set(xBase + dir * len * 0.5, yAlt, -0.8);
        arr.setEndpoints(tmpA, tmpB, 0.72, windSpeed > 0 ? 0x34d399 : 0xfb7185);
      }
    }

    // Trace primary ray + 13-ray fan from 0° to 24°
    primaryRayData = traceAcousticRay(launchAngle, condition, deltaT, windSpeed);
    fanRayData = [];
    for (let r = 0; r < NUM_FAN_RAYS; r++) {
      const ang = (r / (NUM_FAN_RAYS - 1)) * 24;
      const ray = traceAcousticRay(ang, condition, deltaT, windSpeed);
      fanRayData.push(ray);
      const pts = ray.map((s) => ({ x: xToWorld(s.x), y: yToWorld(s.y), z: 0 }));
      fanLines[r].setPoints(pts);
    }

    for (let i = 0; i < RAY_STEPS; i++) {
      const s = primaryRayData[i];
      primaryPts[i].x = xToWorld(s.x);
      primaryPts[i].y = yToWorld(s.y);
      primaryPts[i].z = 0.06;
    }
    primaryRibbon.setPoints(primaryPts);

    // Update Acoustic Shadow Zone wedge underneath lowest grazing ray (0 deg)
    const grazing = fanRayData[0];
    const gAtEnd = sampleRayAtX(grazing, 240);
    const hasShadowZone = Boolean(gAtEnd && gAtEnd.y > 4.5);
    shadowWedge.visible = hasShadowZone;
    if (hasShadowZone) {
      const posArr = shadowWedge.geometry.attributes.position.array;
      for (let i = 0; i < RAY_STEPS; i++) {
        const wx = xToWorld(grazing[i].x);
        const wy = yToWorld(grazing[i].y);
        const idx = i * 6;
        posArr[idx] = wx;
        posArr[idx + 1] = 0.02;
        posArr[idx + 2] = -0.08;
        posArr[idx + 3] = wx;
        posArr[idx + 4] = wy;
        posArr[idx + 5] = -0.08;
      }
      shadowWedge.geometry.attributes.position.needsUpdate = true;
    }

    // Position listener & check acoustic reception at listenerDist
    const lx = xToWorld(listenerDist);
    listenerGroup.position.set(lx, 0, 0);

    let minRayHeightAtListener = Infinity;
    let raysNearEar = 0;
    for (const ray of fanRayData) {
      const hit = sampleRayAtX(ray, listenerDist);
      if (hit) {
        if (hit.y < minRayHeightAtListener) minRayHeightAtListener = hit.y;
        if (hit.y <= EAR_ALT_M + 3.8) raysNearEar++;
      }
    }
    const primaryAtListener = sampleRayAtX(primaryRayData, listenerDist);
    if (primaryAtListener && primaryAtListener.y < minRayHeightAtListener) {
      minRayHeightAtListener = primaryAtListener.y;
    }

    listenerHeard = minRayHeightAtListener <= EAR_ALT_M + 3.8;
    const stronglyDucted = raysNearEar >= 3;
    listenerHalo.material.color.setHex(listenerHeard ? 0x34d399 : 0xf43f5e);

    // Atmospheric foghorn audio: loud & bright when refracted downward, faint & muffled in daytime Acoustic Shadow Zone!
    const distFactor = clamp(1.0 - ((listenerDist - 40) / 240) * 0.32, 0.65, 1.0);
    if (!listenerHeard) {
      hornGain = 0.025;
      hornLowpass = 320;
    } else if (stronglyDucted) {
      hornGain = clamp(0.42 * distFactor + Math.min(0.10, (raysNearEar - 3) * 0.025), 0.34, 0.50);
      hornLowpass = 2200;
    } else {
      hornGain = clamp(0.24 * distFactor, 0.16, 0.30);
      hornLowpass = 1250;
    }
    uiRef?.audio?.setHorn({ freq: 210, gain: hornGain, lowpassHz: hornLowpass });

    // Dynamic thermal & listener labels
    const pGround = getSoundSpeedProfile(0, condition, deltaT, windSpeed);
    const pTop = getSoundSpeedProfile(MAX_ALT_M, condition, deltaT, windSpeed);

    setDynamicLabel(
      labels,
      root,
      'tempBot',
      `Ground: ${pGround.T.toFixed(0)}°C (v₀ = ${pGround.vEff.toFixed(1)} m/s)`,
      new THREE.Vector3(-4.8, 0.55, -1.4),
      { color: isDay ? '#fca5a5' : '#7dd3fc', fontSize: 21, scale: 0.008 }
    );
    setDynamicLabel(
      labels,
      root,
      'tempTop',
      `Aloft (80 m): ${pTop.T.toFixed(0)}°C (v = ${pTop.vEff.toFixed(1)} m/s)`,
      new THREE.Vector3(-4.8, WORLD_Y_MAX - 0.35, -1.4),
      { color: isDay ? '#7dd3fc' : '#fca5a5', fontSize: 21, scale: 0.008 }
    );
    setDynamicLabel(
      labels,
      root,
      'listenerLbl',
      listenerHeard
        ? stronglyDucted
          ? `Listener (${listenerDist} m): Loud Ducted Sound!`
          : `Listener (${listenerDist} m): Audible`
        : `Listener (${listenerDist} m): Acoustic Shadow Zone!`,
      new THREE.Vector3(lx, 1.85, 0),
      { color: listenerHeard ? '#6ee7b7' : '#fda4af', fontSize: 22, scale: 0.0085 }
    );

    if (hasShadowZone) {
      setDynamicLabel(
        labels,
        root,
        'shadowLbl',
        'Acoustic Shadow Zone',
        new THREE.Vector3(xToWorld(230), 0.72, 0.2),
        { color: '#fda4af', fontSize: 21, scale: 0.008 }
      );
    } else if (labels.has('shadowLbl')) {
      labels.get('shadowLbl').visible = false;
    }

    updateWavefronts();

    // Determine curvature direction from net speed difference
    const dvNet = pTop.vEff - pGround.vEff;
    const curvatureText =
      dvNet < -0.6
        ? 'Upward (Shadow Zone)'
        : dvNet > 0.6
          ? 'Downward (Ducting)'
          : 'Nearly Straight';

    uiRef?.setHUD({
      formulaLatex: `v(y) = 331.3 + 0.61\\,T(y),\\quad \\frac{\\cos\\theta(y)}{v(y)} = \\text{const}`,
      formulaText: 'v(y) = 331.3 + 0.61 T(y), cosθ(y)/v(y) = const',
      badge: {
        text: listenerHeard
          ? stronglyDucted
            ? 'Strong Downward Focusing!'
            : 'Sound Reaches Listener'
          : 'Listener in Acoustic Shadow!',
        tone: !listenerHeard ? 'alert' : stronglyDucted ? 'good' : 'info',
      },
      metrics: [
        { label: 'Ground Speed v₀', value: `${pGround.vEff.toFixed(1)} m/s`, tone: isDay ? 'amber' : 'accent' },
        { label: 'Upper Speed v_top', value: `${pTop.vEff.toFixed(1)} m/s`, tone: isDay ? 'accent' : 'amber' },
        { label: 'Ray Curvature', value: curvatureText, tone: dvNet > 0.6 ? 'emerald' : dvNet < -0.6 ? 'rose' : 'accent' },
        { label: 'Listener Dist x', value: `${listenerDist} m` },
        {
          label: 'Reception',
          value: listenerHeard ? (stronglyDucted ? 'Strong' : 'Clear') : 'Silent',
          tone: listenerHeard ? 'emerald' : 'rose',
        },
      ],
      note: isDay
        ? 'Hot ground heats lower air → higher sound speed near ground bends wavefronts UPWARD, creating an acoustic shadow zone.'
        : 'Cool lake air under warmer air aloft (temperature inversion) speeds up upper wavefronts, bending sound DOWNWARD across the lake!',
    });

    // Lab Graph: 2 Modes!
    // Mode 1: Sound Speed v(y) vs. Altitude y
    const vEffPts = [];
    const vThermPts = [];
    for (let y = 0; y <= MAX_ALT_M; y += 2) {
      const prof = getSoundSpeedProfile(y, condition, deltaT, windSpeed);
      vEffPts.push({ x: y, y: prof.vEff });
      vThermPts.push({ x: y, y: prof.vThermal });
    }
    const mode1 = {
      tabLabel: 'Speed v(y) vs. Altitude',
      title: 'Atmospheric Sound Speed Profile v(y)',
      subtitle: isDay ? 'Hot ground → faster sound near surface (dv/dy < 0)' : 'Night inversion → faster sound aloft (dv/dy > 0)',
      xLabel: 'Altitude y (m)',
      yLabel: 'Sound Speed v (m/s)',
      xMin: 0,
      xMax: 80,
      yMin: 325,
      yMax: 368,
      xTicks: 4,
      yTicks: 5,
      formatX: (x) => x.toFixed(0),
      formatY: (y) => y.toFixed(0),
      badgeText: `Δv = ${(pTop.vEff - pGround.vEff >= 0 ? '+' : '')}${(pTop.vEff - pGround.vEff).toFixed(1)} m/s`,
      series: [
        { points: vThermPts, color: '#94a3b8', width: 1.4, dash: [4, 3] },
        { points: vEffPts, color: isDay ? '#fb7185' : '#38bdf8', width: 2.2 },
      ],
      currentPoint: { x: 0, y: pGround.vEff, color: '#fbbf24' },
    };

    // Mode 2: Ray Height y vs. Horizontal Distance x
    const primGraphPts = primaryRayData.map((s) => ({ x: s.x, y: s.y }));
    const grazGraphPts = grazing.map((s) => ({ x: s.x, y: s.y }));
    const listenerDotY = primaryAtListener ? primaryAtListener.y : EAR_ALT_M;

    const mode2 = {
      tabLabel: 'Ray Path y(x) & Shadow',
      title: 'Curved Acoustic Ray Trajectories y(x)',
      subtitle: 'Amber = 0° grazing ray (shadow boundary); Cyan = highlighted ray',
      xLabel: 'Horizontal Distance x (m)',
      yLabel: 'Altitude y (m)',
      xMin: 0,
      xMax: 300,
      yMin: 0,
      yMax: 80,
      xTicks: 6,
      yTicks: 4,
      formatX: (x) => x.toFixed(0),
      formatY: (y) => y.toFixed(0),
      badgeText: listenerHeard ? 'Listener Reached' : 'In Shadow Zone',
      guides: [
        {
          x: listenerDist,
          label: `Listener (${listenerDist} m)`,
          color: listenerHeard ? 'rgba(52,211,153,0.85)' : 'rgba(244,63,94,0.85)',
          dash: [3, 3],
        },
      ],
      series: [
        {
          points: grazGraphPts,
          color: '#fbbf24',
          width: 1.8,
          fill: hasShadowZone ? 'rgba(244,63,94,0.18)' : null,
        },
        { points: primGraphPts, color: '#38bdf8', width: 2.2 },
      ],
      currentPoint: {
        x: listenerDist,
        y: clamp(listenerDotY, 0, MAX_ALT_M),
        color: listenerHeard ? '#34d399' : '#f43f5e',
      },
    };

    uiRef?.setGraph({ modes: [mode1, mode2] });
  },

  onAudioEnabled(params) {
    if (suppressNextAudioEnable) return;
    this.update(params);
  },

  onAction(actionKey, params) {
    if (actionKey === 'soundHorn' && uiRef?.audio) {
      hornBlastAnim = 1.0;
      suppressNextAudioEnable = true;
      try {
        uiRef.audio.enableFromUserGesture();
      } finally {
        suppressNextAudioEnable = false;
      }
      this.update(params);
      uiRef.audio.playPing({
        freq: 210,
        duration: 0.42,
        gain: listenerHeard ? clamp(hornGain * 0.72, 0.08, 0.38) : 0.02,
        type: listenerHeard ? 'sawtooth' : 'sine',
      });
    }
  },

  tick(elapsed, dt) {
    if (!state || !root) return;
    const safeDt = Number.isFinite(dt) ? Math.min(dt, 0.05) : 0;
    wfClock = (wfClock + safeDt * 0.34) % 1.0;
    if (hornBlastAnim > 0) {
      hornBlastAnim = Math.max(0, hornBlastAnim - safeDt * 2.2);
    }

    updateWavefronts();

    if (sourcePulseRing) {
      const p = (elapsed * 1.8) % 1;
      sourcePulseRing.scale.setScalar(0.65 + p * 1.45 + hornBlastAnim * 0.65);
      sourcePulseRing.material.opacity = clamp((1 - p) * 0.85 + hornBlastAnim * 0.4, 0, 1);
    }

    if (listenerHalo) {
      if (listenerHeard) {
        const s = 0.92 + 0.16 * Math.sin(elapsed * 6.5);
        listenerHalo.scale.setScalar(s);
        listenerHalo.material.opacity = 0.85;
      } else {
        listenerHalo.scale.setScalar(0.82);
        listenerHalo.material.opacity = 0.35;
      }
    }
  },

  getDragHandles() {
    if (!listenerDragHandle) return [];
    return [{ id: 'listener', object: listenerDragHandle, plane: 'xy', cursor: 'grab' }];
  },

  onDrag(handleId, worldPos) {
    if (handleId === 'listener') {
      const frac = clamp((worldPos.x - WORLD_X_MIN) / (WORLD_X_MAX - WORLD_X_MIN), 0, 1);
      const distM = clamp(Math.round((frac * MAX_DIST_M) / 5) * 5, 40, 280);
      uiRef?.setParams({ listenerDist: distM });
    }
  },

  dispose(parentGroup) {
    uiRef?.audio?.silence();
    if (root) {
      parentGroup.remove(root);
      disposeObject3D(root);
    }
    root = null;
    uiRef = null;
    state = null;
    hornBlastAnim = 0;
    suppressNextAudioEnable = false;
    waterMesh = null;
    sunOrb = null;
    moonOrb = null;
    airLayers = [];
    primaryRibbon = null;
    fanLines = [];
    fanRayData = [];
    primaryRayData = [];
    wfLines = [];
    shadowWedge = null;
    listenerGroup = null;
    listenerDragHandle = null;
    listenerHalo = null;
    windArrows = [];
    sourcePulseRing = null;
    labels = new Map();
  },
};
