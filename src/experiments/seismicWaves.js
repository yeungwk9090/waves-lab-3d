import * as THREE from 'three';
import {
  degToRad, radToDeg, clamp, lerp,
  makeAnodizedMat, makeMetalMat, makeEmissiveMat,
  createDynamicLine, createDragHandle, createTextSprite, setDynamicLabel, disposeObject3D,
} from '../utils/waveMath.js';

const EARTH_RADIUS_KM = 6371;
const R_WORLD = 4.6;
const R_MANTLE = R_WORLD * 0.985;
const R_OUTER_CORE = R_WORLD * 0.546; // 3480 km / 6371 km
const R_INNER_CORE = R_WORLD * 0.192; // 1221 km / 6371 km
const MAX_SIM_MIN = 28.5;

const RAY_PTS = 48;

function getPTravelTimeMin(thetaDeg) {
  if (thetaDeg <= 105) {
    return Math.max(0, 0.218 * thetaDeg - 0.000798 * thetaDeg * thetaDeg);
  }
  if (thetaDeg < 142) return null; // P-wave shadow zone (105° - 142°)
  const u = clamp((thetaDeg - 142) / 38, 0, 1);
  return 19.5 + 0.7 * Math.sin((Math.PI / 2) * u);
}

function getSTravelTimeMin(thetaDeg) {
  if (thetaDeg <= 105) {
    return Math.max(0, 0.395 * thetaDeg - 0.00141 * thetaDeg * thetaDeg);
  }
  return null; // Blocked by liquid outer core (105° - 180°)
}

function polarToXY(r, deg, sign = 1) {
  const rad = degToRad(deg);
  return { x: sign * r * Math.sin(rad), y: r * Math.cos(rad) };
}

/**
 * Generates curved refracted mantle ray from North Pole (0 deg) to endDeg (<= 105 deg).
 */
function buildMantleRayPoints(endDeg, sign = 1, zOff = 0.08) {
  const pts = [];
  const halfRad = degToRad(endDeg / 2);
  // Velocity increases with depth -> ray dips deeply toward core and curves convexly back out
  const rawMin = R_WORLD * Math.cos(halfRad) * 0.87;
  const rMin = Math.max(R_OUTER_CORE + 0.07, rawMin);
  for (let i = 0; i < RAY_PTS; i++) {
    const u = i / (RAY_PTS - 1);
    const phi = u * endDeg;
    const r = R_WORLD - (R_WORLD - rMin) * Math.sin(Math.PI * u);
    const p = polarToXY(r, phi, sign);
    pts.push({ x: p.x, y: p.y, z: zOff });
  }
  return pts;
}

/**
 * Generates PKP core-refracted P-wave ray (142 deg <= endDeg <= 180 deg)
 * visibly refracting sharply INWARD at the liquid outer core boundary.
 */
function buildCorePkpRayPoints(endDeg, sign = 1, zOff = 0.08) {
  const pts = [];
  const frac = clamp((endDeg - 142) / 38, 0, 1);
  const phiIn = lerp(45, 0, frac);
  const phiOut = endDeg - phiIn;

  const leg1 = 15;
  const leg2 = 18;
  const leg3 = RAY_PTS - leg1 - leg2;

  // Leg 1: North Pole -> CMB entry (gently curved in mantle)
  for (let i = 0; i < leg1; i++) {
    const u = i / leg1;
    const phi = phiIn * u + Math.sin(Math.PI * u) * 3.5 * (1 - frac);
    const r = lerp(R_WORLD, R_OUTER_CORE, u);
    const p = polarToXY(r, phi, sign);
    pts.push({ x: p.x, y: p.y, z: zOff });
  }
  // Leg 2: Inside Core (sharp inward Snell refraction -> straight/slightly convex chord through liquid core)
  const pIn = polarToXY(R_OUTER_CORE, phiIn, sign);
  const pOut = polarToXY(R_OUTER_CORE, phiOut, sign);
  for (let i = 0; i < leg2; i++) {
    const u = i / leg2;
    const bx = lerp(pIn.x, pOut.x, u);
    const by = lerp(pIn.y, pOut.y, u);
    // Slight inward bow through slower outer core
    const bow = Math.sin(Math.PI * u) * 0.14 * (1 - frac);
    pts.push({ x: bx * (1 - bow), y: by * (1 - bow), z: zOff });
  }
  // Leg 3: CMB exit -> Surface emergence
  for (let i = 0; i < leg3; i++) {
    const u = i / Math.max(1, leg3 - 1);
    const phi = lerp(phiOut, endDeg, u) - Math.sin(Math.PI * u) * 3.5 * (1 - frac);
    const r = lerp(R_OUTER_CORE, R_WORLD, u);
    const p = polarToXY(r, phi, sign);
    pts.push({ x: p.x, y: p.y, z: zOff });
  }
  return pts;
}

/**
 * Generates an S-wave ray that heads steeply into Earth and terminates at the liquid outer core.
 */
function buildBlockedSRayPoints(cmbHitDeg, sign = 1, zOff = 0.09) {
  const pts = [];
  for (let i = 0; i < RAY_PTS; i++) {
    const u = i / (RAY_PTS - 1);
    const phi = cmbHitDeg * u + Math.sin(Math.PI * u) * 4.0 * (cmbHitDeg / 45);
    const r = lerp(R_WORLD, R_OUTER_CORE + 0.02, u);
    const p = polarToXY(r, phi, sign);
    pts.push({ x: p.x, y: p.y, z: zOff });
  }
  return pts;
}

function createEarthCutawayTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  const cx = 256;
  const cy = 256;

  // Radial geological cross-section gradient
  const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, 256);
  grad.addColorStop(0.0, '#fef9c3'); // Solid inner core bright white-gold
  grad.addColorStop(0.185, '#fde047');
  grad.addColorStop(0.195, '#f59e0b'); // Liquid outer core molten gold
  grad.addColorStop(0.538, '#d97706');
  grad.addColorStop(0.548, '#9a3412'); // Lower mantle
  grad.addColorStop(0.84, '#b45309');  // Upper mantle
  grad.addColorStop(0.965, '#475569'); // Lithosphere
  grad.addColorStop(0.985, '#0284c7'); // Ocean crust rim
  grad.addColorStop(1.0, '#38bdf8');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle dashed concentric boundary rings
  const rings = [
    { frac: 0.192, color: 'rgba(255,255,255,0.65)', width: 2 },
    { frac: 0.546, color: 'rgba(254,240,138,0.85)', width: 2.5 },
    { frac: 0.985, color: 'rgba(186,230,253,0.7)', width: 2 },
  ];
  for (const r of rings) {
    ctx.strokeStyle = r.color;
    ctx.lineWidth = r.width;
    ctx.beginPath();
    ctx.arc(cx, cy, r.frac * 256, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Degree tick marks every 15° around rim
  for (let d = 0; d < 360; d += 15) {
    const rad = degToRad(d - 90);
    const major = d % 45 === 0;
    const r0 = major ? 236 : 244;
    ctx.strokeStyle = 'rgba(226,232,240,0.45)';
    ctx.lineWidth = major ? 2 : 1;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(rad) * r0, cy + Math.sin(rad) * r0);
    ctx.lineTo(cx + Math.cos(rad) * 254, cy + Math.sin(rad) * 254);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createBackGlobeTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0c4a6e';
  ctx.fillRect(0, 0, 512, 256);

  // Stylized dark ocean currents & stylized continent silhouettes
  ctx.fillStyle = '#14532d';
  const blobs = [
    [110, 80, 62, 34], [140, 145, 38, 48], [260, 74, 78, 36],
    [290, 132, 46, 44], [385, 86, 68, 42], [415, 168, 38, 24],
  ];
  for (const [bx, by, rx, ry] of blobs) {
    ctx.beginPath();
    ctx.ellipse(bx, by, rx, ry, 0.25, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle lat/lon graticule
  ctx.strokeStyle = 'rgba(125,211,252,0.16)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= 512; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }
  for (let y = 0; y <= 256; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawSeismogramPreview(ctx, w, h, stationAngle, quakeTimeMin) {
  const tP = getPTravelTimeMin(stationAngle);
  const tS = getSTravelTimeMin(stationAngle);

  ctx.fillStyle = '#070d18';
  ctx.fillRect(0, 0, w, h);

  const padL = 30;
  const padR = 8;
  const padT = 14;
  const padB = 18;
  const pw = w - padL - padR;
  const ph = h - padT - padB;
  const toPxX = (tMin) => padL + clamp(tMin / MAX_SIM_MIN, 0, 1) * pw;

  // Seismograph chart grid
  ctx.strokeStyle = 'rgba(148,163,184,0.14)';
  ctx.lineWidth = 1;
  for (let t = 0; t <= 28; t += 4) {
    const px = toPxX(t);
    ctx.beginPath();
    ctx.moveTo(px, padT);
    ctx.lineTo(px, padT + ph);
    ctx.stroke();
  }

  // Header
  ctx.fillStyle = '#94a3b8';
  ctx.font = "600 8.5px 'JetBrains Mono', monospace";
  ctx.textAlign = 'left';
  ctx.fillText(`STATION θ = ${stationAngle.toFixed(0)}°`, padL, 10);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#38bdf8';
  ctx.fillText(`t = ${quakeTimeMin.toFixed(1)} min`, w - padR, 10);

  // 3 channels: Z (Vertical), N-S, E-W
  const channels = [
    { label: 'Z', cy: padT + ph * 0.2, pScale: 1.0, sScale: 0.72, color: '#38bdf8' },
    { label: 'N-S', cy: padT + ph * 0.52, pScale: 0.75, sScale: 1.15, color: '#a78bfa' },
    { label: 'E-W', cy: padT + ph * 0.84, pScale: 0.45, sScale: 1.32, color: '#fb7185' },
  ];

  // Draw highlighted S-P lag band if both arrive
  if (tP !== null && tS !== null) {
    const xP = toPxX(tP);
    const xS = toPxX(tS);
    ctx.fillStyle = 'rgba(251, 191, 36, 0.10)';
    ctx.fillRect(xP, padT, xS - xP, ph);
  }

  for (const ch of channels) {
    // Baseline
    ctx.strokeStyle = 'rgba(148,163,184,0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padL, ch.cy);
    ctx.lineTo(padL + pw, ch.cy);
    ctx.stroke();

    ctx.fillStyle = ch.color;
    ctx.font = "700 8.5px 'JetBrains Mono', monospace";
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(ch.label, padL - 5, ch.cy);

    // Draw recorded waveform up to current quakeTimeMin (scrolling drum!)
    ctx.strokeStyle = ch.color;
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    const steps = 150;
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * MAX_SIM_MIN;
      if (t > quakeTimeMin + 0.15) break;
      let y = Math.sin(t * 23 + ch.cy) * 0.45; // faint microseismic noise

      if (tP !== null && t >= tP) {
        const dtP = t - tP;
        const envP = Math.exp(-dtP * 0.55) * Math.min(1, dtP * 5);
        y += ch.pScale * 10.5 * envP * Math.sin(dtP * 38 + 0.4) * Math.cos(dtP * 11);
      }
      if (tS !== null && t >= tS) {
        const dtS = t - tS;
        const envS = Math.exp(-dtS * 0.36) * Math.min(1, dtS * 4);
        y += ch.sScale * 16.5 * envS * Math.sin(dtS * 21 + 1.1) * Math.cos(dtS * 6.5);
      }

      const px = toPxX(t);
      const py = ch.cy - clamp(y, -21, 21);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }

  // P & S arrival markers
  ctx.font = "700 8.5px 'JetBrains Mono', monospace";
  ctx.textBaseline = 'top';
  if (tP !== null) {
    const xP = toPxX(tP);
    ctx.strokeStyle = 'rgba(56,189,248,0.8)';
    ctx.setLineDash([2, 2]);
    ctx.beginPath();
    ctx.moveTo(xP, padT);
    ctx.lineTo(xP, padT + ph);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#38bdf8';
    ctx.textAlign = 'left';
    ctx.fillText(stationAngle >= 142 ? 'PKP' : 'P', xP + 2, padT + 1);
  }
  if (tS !== null) {
    const xS = toPxX(tS);
    ctx.strokeStyle = 'rgba(251,113,133,0.85)';
    ctx.setLineDash([2, 2]);
    ctx.beginPath();
    ctx.moveTo(xS, padT);
    ctx.lineTo(xS, padT + ph);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#fb7185';
    ctx.textAlign = 'left';
    ctx.fillText('S', xS + 2, padT + 1);
  }

  // Shadow zone overlay message if missing P or S
  if (tP === null && tS === null) {
    ctx.fillStyle = 'rgba(244, 63, 94, 0.92)';
    ctx.font = "700 10px 'JetBrains Mono', monospace";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('P & S SHADOW ZONE (105°–142°)', padL + pw / 2, padT + ph * 0.5);
  } else if (tS === null) {
    ctx.fillStyle = 'rgba(251, 191, 36, 0.92)';
    ctx.font = "700 8.5px 'JetBrains Mono', monospace";
    ctx.textAlign = 'left';
    ctx.textBaseline = 'bottom';
    ctx.fillText('S-Wave Blocked by Liquid Outer Core', padL + 4, padT + ph - 2);
  }

  // Live red time cursor
  const curPx = toPxX(quakeTimeMin);
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(curPx, padT);
  ctx.lineTo(curPx, padT + ph);
  ctx.stroke();

  // Bottom time ticks
  ctx.fillStyle = '#64748b';
  ctx.font = "600 8px 'JetBrains Mono', monospace";
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (let t = 0; t <= 28; t += 7) {
    ctx.fillText(`${t}m`, toPxX(t), padT + ph + 3);
  }
}

function samplePolyline(pts, frac) {
  const f = clamp(frac, 0, 1);
  const pos = f * (pts.length - 1);
  const idx = Math.floor(pos);
  const next = Math.min(pts.length - 1, idx + 1);
  const t = pos - idx;
  return {
    x: lerp(pts[idx].x, pts[next].x, t),
    y: lerp(pts[idx].y, pts[next].y, t),
    z: lerp(pts[idx].z, pts[next].z, t),
  };
}

let root = null;
let uiRef = null;
let state = null;
let quakeTimeMin = 0;
let pipAccum = 0;

// Scene refs
let pRayItems = []; // { line, bead, pts, travelMin }
let sRayItems = []; // { line, bead, pts, travelMin, blocked, stopDot }
let stationPRay = null;
let stationSRay = null;
let shadowGroup = null;
let epicentreRing = null;
let stationGroup = null;
let stationDragHandle = null;
let stationBeaconMat = null;
let labels = new Map();

function pushSeismogramPip() {
  if (!state || !uiRef) return;
  const { stationAngle } = state;
  const tP = getPTravelTimeMin(stationAngle);
  const tS = getSTravelTimeMin(stationAngle);
  const lag = tP !== null && tS !== null ? `${(tS - tP).toFixed(1)} min lag` : tP !== null ? 'P-Only (PKP)' : 'Shadow Zone';

  uiRef.setImagePreview({
    title: '3-Axis Seismogram Drum',
    badge: lag,
    badgeTone: tP === null ? 'infinity' : tS === null ? 'virtual' : 'real',
    caption:
      tP !== null && tS !== null
        ? `P arrives ${tP.toFixed(1)}m · S arrives ${tS.toFixed(1)}m · Δt = ${(tS - tP).toFixed(1)}m`
        : tP !== null
          ? `Core-refracted P arrives ${tP.toFixed(1)}m · S blocked by liquid core`
          : 'Direct P and S both absent between 105° and 142°',
    draw: (ctx, w, h) => drawSeismogramPreview(ctx, w, h, stationAngle, quakeTimeMin),
  });
}

export default {
  id: 'seismicWaves',
  title: 'Seismic Waves (P & S Waves) & Shadow Zones',
  shortTitle: 'Seismic P & S Waves',
  formulaPreview: 'd ≈ [v_P v_S / (v_P−v_S)] Δt',
  description:
    'Trigger an earthquake at the North Pole to watch curved P-waves and S-waves race through Earth’s interior—proving the outer core is liquid through the classic 105°–142° P-shadow and 105°–180° S-shadow zones.',
  benchChip: 'Earth Radius: 6371 km',
  hideLabTable: true,
  sceneBackground: 0x060b16,
  projectorBackground: 0x101c33,
  iconSvg: `<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <circle cx="9" cy="9" r="7"/>
    <circle cx="9" cy="9" r="3.4" stroke-dasharray="1.8 1.4"/>
    <path d="M9 2 C11.8 5, 12.8 8.5, 11.2 14.5"/>
    <circle cx="9" cy="2.2" r="1.2" fill="currentColor" stroke="none"/>
  </svg>`,
  cameraPreset: {
    pos3D: [1.8, 1.6, 16.4],
    target3D: [0, 0, 0],
    view2D: 'side',
    orthoHeight: 13.2,
    target2D: [0, 0, 0],
  },
  defaultParams: {
    stationAngle: 65,
    showP: true,
    showS: true,
    showShadows: true,
    paused: false,
  },
  controls: [
    {
      type: 'range',
      key: 'stationAngle',
      label: 'Seismograph Angle θ',
      min: 10,
      max: 180,
      step: 1,
      decimals: 0,
      unit: '°',
      hint: 'Drag the seismograph observatory around Earth’s rim (try 65°, 120°, 160°!)',
    },
    {
      type: 'toggle',
      key: 'showP',
      label: 'Show P-Waves (Longitudinal)',
    },
    {
      type: 'toggle',
      key: 'showS',
      label: 'Show S-Waves (Transverse)',
    },
    {
      type: 'toggle',
      key: 'showShadows',
      label: 'Highlight Shadow Zones',
    },
    {
      type: 'toggle',
      key: 'paused',
      label: 'Pause Animation',
    },
    {
      type: 'button',
      key: 'triggerQuake',
      label: 'Trigger Earthquake',
      hint: 'Restarts seismic wave propagation from the epicentre at t = 0 min',
    },
  ],

  init(parentGroup, ui) {
    uiRef = ui;
    quakeTimeMin = 0;
    pipAccum = 0;
    labels = new Map();
    pRayItems = [];
    sRayItems = [];

    root = new THREE.Group();
    parentGroup.add(root);

    // ─── Cutaway 3D Earth Hemisphere ─────────────────────────────────
    // Back hemisphere (curved globe behind z = 0)
    const backGlobe = new THREE.Mesh(
      new THREE.SphereGeometry(R_WORLD, 48, 32, Math.PI, Math.PI),
      new THREE.MeshStandardMaterial({
        map: createBackGlobeTexture(),
        roughness: 0.72,
        metalness: 0.12,
      })
    );
    root.add(backGlobe);

    // Front flat cutaway geological cross-section disc facing +Z
    const cutawayDisc = new THREE.Mesh(
      new THREE.CircleGeometry(R_WORLD, 72),
      new THREE.MeshBasicMaterial({ map: createEarthCutawayTexture(), toneMapped: false })
    );
    cutawayDisc.position.z = 0.01;
    root.add(cutawayDisc);

    // Subtle 3D glowing inner core dome protruding slightly for rich 3D depth
    const innerCoreDome = new THREE.Mesh(
      new THREE.SphereGeometry(R_INNER_CORE, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
      makeEmissiveMat(0xfef08a, 0.9, 0.2)
    );
    innerCoreDome.rotation.x = Math.PI / 2;
    innerCoreDome.scale.set(1, 0.055, 1);
    innerCoreDome.position.z = 0.015;
    root.add(innerCoreDome);

    // Crisp interior layer labels
    const lblIC = createTextSprite('Solid Inner Core', { color: '#fef9c3', fontSize: 19, scale: 0.0072 });
    lblIC.position.set(0, -0.15, 0.25);
    const lblOC = createTextSprite('Liquid Outer Core (Blocks S!)', { color: '#fde68a', fontSize: 19, scale: 0.0074 });
    lblOC.position.set(0, -1.62, 0.25);
    const lblM = createTextSprite('Solid Mantle', { color: '#fed7aa', fontSize: 19, scale: 0.0074 });
    lblM.position.set(-2.95, 1.85, 0.25);
    root.add(lblIC, lblOC, lblM);

    // ─── Shadow Zone Rim Arcs (105°-142° P-Shadow, 105°-180° S-Shadow) ─
    shadowGroup = new THREE.Group();
    root.add(shadowGroup);

    const addShadowArc = (degStart, degEnd, rInner, rOuter, colorHex, opacity, sign = 1) => {
      // Three.js RingGeometry angle starts at +X (east) CCW.
      // Our epicentral angle 0° is at +Y (Math.PI/2) moving clockwise (decreasing angle) on right (sign=+1).
      const a1 = sign > 0 ? Math.PI / 2 - degToRad(degEnd) : Math.PI / 2 + degToRad(degStart);
      const span = degToRad(degEnd - degStart);
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(rInner, rOuter, 36, 1, a1, span),
        new THREE.MeshBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      );
      ring.position.z = 0.04;
      shadowGroup.add(ring);
    };

    for (const s of [-1, 1]) {
      // P-Wave Shadow Zone: 105° to 142° (bright amber inner rim halo)
      addShadowArc(105, 142, R_WORLD + 0.06, R_WORLD + 0.34, 0xfbbf24, 0.48, s);
      // S-Wave Shadow Zone: 105° to 180° (rose outer rim halo)
      addShadowArc(105, 180, R_WORLD + 0.38, R_WORLD + 0.64, 0xf43f5e, 0.42, s);
    }

    const pShadLbl = createTextSprite('P-Shadow (105°–142°)', { color: '#fde68a', fontSize: 19, scale: 0.0075 });
    const pShadPos = polarToXY(R_WORLD + 1.02, 123, -1);
    pShadLbl.position.set(pShadPos.x, pShadPos.y, 0.15);
    const sShadLbl = createTextSprite('S-Shadow (105°–180°)', { color: '#fda4af', fontSize: 19, scale: 0.0075 });
    const sShadPos = polarToXY(R_WORLD + 1.08, 162, -1);
    sShadLbl.position.set(sShadPos.x, sShadPos.y, 0.15);
    shadowGroup.add(pShadLbl, sShadLbl);

    // ─── Earthquake Epicentre Beacon (North Pole) ────────────────────
    const epiDot = new THREE.Mesh(new THREE.SphereGeometry(0.18, 16, 16), makeEmissiveMat(0xf43f5e, 1.8));
    epiDot.position.set(0, R_WORLD, 0.14);
    epicentreRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.04, 10, 28),
      new THREE.MeshBasicMaterial({ color: 0xf43f5e, transparent: true, opacity: 0.9, toneMapped: false })
    );
    epicentreRing.position.set(0, R_WORLD, 0.15);
    const epiLbl = createTextSprite('Earthquake Epicentre (0°)', { color: '#fda4af', fontSize: 22, scale: 0.0085 });
    epiLbl.position.set(0, R_WORLD + 0.68, 0.15);
    root.add(epiDot, epicentreRing, epiLbl);

    // ─── Pre-built P-Wave & S-Wave Refracted Ray Network + Pulse Beads ─
    const beadGeom = new THREE.SphereGeometry(0.115, 12, 12);
    const stopGeom = new THREE.SphereGeometry(0.095, 10, 10);
    const pBeadMat = makeEmissiveMat(0x38bdf8, 1.6);
    const sBeadMat = makeEmissiveMat(0xfb7185, 1.6);
    const stopMat = makeEmissiveMat(0xf43f5e, 1.4);

    // 1. Direct Mantle P-waves & S-waves (both sides, 25°..105°)
    const mantleAngles = [25, 48, 72, 92, 105];
    for (const sign of [-1, 1]) {
      for (const deg of mantleAngles) {
        // P-wave ray
        const pPts = buildMantleRayPoints(deg, sign, 0.08);
        const pLine = createDynamicLine(RAY_PTS, 0x38bdf8, 0.58);
        pLine.setPoints(pPts);
        const pBead = new THREE.Mesh(beadGeom, pBeadMat);
        pBead.visible = false;
        root.add(pLine, pBead);
        pRayItems.push({ line: pLine, bead: pBead, pts: pPts, travelMin: getPTravelTimeMin(deg) });

        // S-wave ray (slightly offset in Z so both are crisp)
        const sPts = buildMantleRayPoints(deg, sign, 0.105);
        const sLine = createDynamicLine(RAY_PTS, 0xfb7185, 0.52);
        sLine.setPoints(sPts);
        const sBead = new THREE.Mesh(beadGeom, sBeadMat);
        sBead.visible = false;
        root.add(sLine, sBead);
        sRayItems.push({
          line: sLine,
          bead: sBead,
          pts: sPts,
          travelMin: getSTravelTimeMin(deg),
          blocked: false,
          stopDot: null,
        });
      }

      // 2. Core-refracted PKP P-waves (142°..180°)
      const pkpAngles = sign > 0 ? [142, 155, 168, 180] : [142, 155, 168];
      for (const deg of pkpAngles) {
        const pPts = buildCorePkpRayPoints(deg, sign, 0.085);
        const pLine = createDynamicLine(RAY_PTS, 0x38bdf8, 0.65);
        pLine.setPoints(pPts);
        const pBead = new THREE.Mesh(beadGeom, pBeadMat);
        pBead.visible = false;
        root.add(pLine, pBead);
        pRayItems.push({ line: pLine, bead: pBead, pts: pPts, travelMin: getPTravelTimeMin(deg) });
      }

      // 3. Blocked S-waves terminating at Liquid Outer Core boundary!
      const blockedAngles = [14, 28, 42];
      for (const cmbDeg of blockedAngles) {
        const sPts = buildBlockedSRayPoints(cmbDeg, sign, 0.11);
        const sLine = createDynamicLine(RAY_PTS, 0xf43f5e, 0.45);
        sLine.setPoints(sPts);
        const sBead = new THREE.Mesh(beadGeom, sBeadMat);
        sBead.visible = false;
        const endPt = sPts[sPts.length - 1];
        const stopDot = new THREE.Mesh(stopGeom, stopMat);
        stopDot.position.set(endPt.x, endPt.y, endPt.z);
        root.add(sLine, sBead, stopDot);
        sRayItems.push({
          line: sLine,
          bead: sBead,
          pts: sPts,
          travelMin: 8.2 + cmbDeg * 0.11,
          blocked: true,
          stopDot,
        });
      }
    }

    // Highlighted live rays targeting the user's Seismograph Station
    stationPRay = createDynamicLine(RAY_PTS, 0x7dd3fc, 0.98);
    stationSRay = createDynamicLine(RAY_PTS, 0xfda4af, 0.98);
    root.add(stationPRay, stationSRay);

    // ─── Draggable Seismograph Station Orbiting Right Rim ────────────
    stationGroup = new THREE.Group();
    const stBase = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.18, 16), makeAnodizedMat(0x1e293b));
    stBase.position.y = 0.09;
    const stDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 })
    );
    stDome.position.y = 0.18;
    const stAnt = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.025, 0.36, 8), makeMetalMat(0x94a3b8));
    stAnt.position.y = 0.48;
    stationBeaconMat = makeEmissiveMat(0x34d399, 1.5);
    const stBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 12), stationBeaconMat);
    stBeacon.position.y = 0.68;

    stationDragHandle = createDragHandle(0xfbbf24, 0.32);
    stationDragHandle.position.set(0, 0.52, 0.25);

    stationGroup.add(stBase, stDome, stAnt, stBeacon, stationDragHandle);
    root.add(stationGroup);
  },

  update(params) {
    if (!root) return;
    state = { ...params };
    const { stationAngle, showP, showS, showShadows } = state;

    shadowGroup.visible = Boolean(showShadows);

    // Toggle P and S ray pools
    for (const item of pRayItems) {
      item.line.visible = Boolean(showP);
      if (!showP) item.bead.visible = false;
    }
    for (const item of sRayItems) {
      item.line.visible = Boolean(showS);
      if (item.stopDot) item.stopDot.visible = Boolean(showS);
      if (!showS) item.bead.visible = false;
    }

    // Place draggable Seismograph Station at stationAngle on right rim
    const stPos = polarToXY(R_WORLD, stationAngle, 1);
    stationGroup.position.set(stPos.x, stPos.y, 0.14);
    stationGroup.rotation.z = -degToRad(stationAngle);

    // Highlight direct/refracted rays to this station
    const tP = getPTravelTimeMin(stationAngle);
    const tS = getSTravelTimeMin(stationAngle);

    if (showP && tP !== null) {
      stationPRay.visible = true;
      const pts =
        stationAngle <= 105
          ? buildMantleRayPoints(stationAngle, 1, 0.14)
          : buildCorePkpRayPoints(stationAngle, 1, 0.14);
      stationPRay.setPoints(pts);
    } else {
      stationPRay.visible = false;
    }

    if (showS && tS !== null) {
      stationSRay.visible = true;
      stationSRay.setPoints(buildMantleRayPoints(stationAngle, 1, 0.16));
    } else {
      stationSRay.visible = false;
    }

    // Station zone classification
    const surfDistKm = EARTH_RADIUS_KM * degToRad(stationAngle);
    let zoneBadgeText = 'Both P & S Waves Arrive';
    let zoneTone = 'good';
    let beaconHex = 0x34d399;
    if (tP === null && tS === null) {
      zoneBadgeText = 'P- & S-Shadow Zone (105°–142°)';
      zoneTone = 'alert';
      beaconHex = 0xf43f5e;
    } else if (tS === null) {
      zoneBadgeText = 'P-Only Core Refraction (S Blocked)';
      zoneTone = 'warn';
      beaconHex = 0xfbbf24;
    }
    if (stationBeaconMat) {
      stationBeaconMat.color.setHex(beaconHex);
      stationBeaconMat.emissive.setHex(beaconHex);
    }

    const lblPos = polarToXY(R_WORLD + 1.12, stationAngle, 1);
    setDynamicLabel(
      labels,
      root,
      'stationLbl',
      `Station θ = ${stationAngle.toFixed(0)}° (${Math.round(surfDistKm)} km)`,
      new THREE.Vector3(lblPos.x, lblPos.y, 0.25),
      { color: tP === null ? '#fda4af' : tS === null ? '#fde68a' : '#6ee7b7', fontSize: 21, scale: 0.0082 }
    );

    const lagText = tP !== null && tS !== null ? `${(tS - tP).toFixed(2)} min` : '—';

    uiRef?.setHUD({
      formulaLatex: `\\Delta t_{S-P} = t_S - t_P,\\quad d \\approx \\frac{v_P v_S}{v_P - v_S}\\,\\Delta t`,
      formulaText: 'Δt_(S-P) = t_S − t_P, d ≈ [v_P v_S / (v_P − v_S)] Δt',
      badge: { text: zoneBadgeText, tone: zoneTone },
      metrics: [
        { label: 'Epicentral Angle θ', value: `${stationAngle.toFixed(0)}°`, tone: 'accent' },
        { label: 'Surface Distance d', value: `${Math.round(surfDistKm).toLocaleString()} km` },
        { label: 'P-Wave Arrival t_P', value: tP !== null ? `${tP.toFixed(2)} min` : 'Shadowed!', tone: tP !== null ? 'accent' : 'rose' },
        { label: 'S-Wave Arrival t_S', value: tS !== null ? `${tS.toFixed(2)} min` : 'Blocked!', tone: tS !== null ? 'emerald' : 'rose' },
        { label: 'S–P Lag Δt', value: lagText, tone: 'amber' },
      ],
      note:
        tP === null
          ? 'Between 105° and 142°, P-waves refract sharply inward at the low-velocity liquid outer core, creating the classic P-wave shadow zone!'
          : tS === null
            ? 'Past 105°, transverse S-waves vanish completely because liquids cannot support shear stress—direct proof that Earth’s outer core is liquid!'
            : `Longitudinal P-waves outrun transverse S-waves; measuring Δt = ${lagText} pinpoints the epicentre distance d ≈ ${Math.round(surfDistKm)} km!`,
    });

    pushSeismogramPip();

    // Lab Graph: Seismic Travel-Time Curves (tP & tS in minutes vs. Epicentral Angle 0°-180°)
    const pMantleCurve = [];
    const sMantleCurve = [];
    for (let deg = 0; deg <= 105; deg += 2.5) {
      pMantleCurve.push({ x: deg, y: getPTravelTimeMin(deg) });
      sMantleCurve.push({ x: deg, y: getSTravelTimeMin(deg) });
    }
    const pCoreCurve = [];
    for (let deg = 142; deg <= 180; deg += 2) {
      pCoreCurve.push({ x: deg, y: getPTravelTimeMin(deg) });
    }

    const cpY = tP !== null ? tP : 0;

    uiRef?.setGraph({
      title: 'Seismic Travel-Time Curve (P & S Waves)',
      subtitle: 'P-shadow: 105°–142° · S-shadow: 105°–180° (liquid outer core)',
      xLabel: 'Epicentral Angle θ (°)',
      yLabel: 'Travel Time t (min)',
      xMin: 0,
      xMax: 180,
      yMin: 0,
      yMax: 28,
      xTicks: 6,
      yTicks: 7,
      formatX: (x) => `${x.toFixed(0)}°`,
      formatY: (y) => y.toFixed(0),
      badgeText: tP !== null && tS !== null ? `Δt = ${(tS - tP).toFixed(1)} min` : zoneBadgeText,
      guides: [
        { x: 105, label: '105° Shadow Start', color: 'rgba(244,63,94,0.8)', dash: [3, 3] },
        { x: 142, label: '142° PKP', color: 'rgba(251,191,36,0.8)', dash: [3, 3] },
      ],
      series: [
        { points: pMantleCurve, color: '#38bdf8', width: 2.2 },
        { points: pCoreCurve, color: '#38bdf8', width: 2.2 },
        { points: sMantleCurve, color: '#fb7185', width: 2.2 },
      ],
      currentPoint: tP !== null ? { x: stationAngle, y: cpY, color: '#fbbf24' } : null,
      table: {
        title: 'Seismic Wave Zone Summary',
        headers: ['Zone (°)', 'P-Wave', 'S-Wave', 'Cause'],
        rows: [
          ['0° – 105°', { text: 'Direct', tone: 'accent' }, { text: 'Direct', tone: 'emerald' }, 'Solid Mantle'],
          ['105° – 142°', { text: 'Shadow', tone: 'rose' }, { text: 'Blocked', tone: 'rose' }, 'Core Refraction'],
          ['142° – 180°', { text: 'PKP', tone: 'amber' }, { text: 'Blocked', tone: 'rose' }, 'Liquid Outer Core'],
        ],
      },
    });
  },

  tick(elapsed, dt) {
    if (!state || !root) return;
    const safeDt = Number.isFinite(dt) ? Math.min(dt, 0.05) : 0;

    if (!state.paused) {
      // Advance earthquake clock (~2.0 seismic minutes per real second -> 14s full loop)
      quakeTimeMin = (quakeTimeMin + safeDt * 2.0) % MAX_SIM_MIN;
    }

    // Epicentre pulsing beacon ring
    if (epicentreRing) {
      const p = (quakeTimeMin * 0.45) % 1;
      epicentreRing.scale.setScalar(0.6 + p * 2.2);
      epicentreRing.material.opacity = clamp((1 - p) * 0.85, 0, 0.85);
    }

    // Update P-wave pulse beads along rays (zero allocation!)
    if (state.showP) {
      for (const item of pRayItems) {
        const frac = quakeTimeMin / Math.max(0.5, item.travelMin);
        if (frac > 0.01 && frac < 1.0) {
          const pos = samplePolyline(item.pts, frac);
          item.bead.position.set(pos.x, pos.y, pos.z + 0.04);
          item.bead.visible = true;
        } else {
          item.bead.visible = false;
        }
      }
    }

    // Update S-wave pulse beads along rays
    if (state.showS) {
      for (const item of sRayItems) {
        const frac = quakeTimeMin / Math.max(0.5, item.travelMin);
        if (frac > 0.01 && frac < 1.0) {
          const pos = samplePolyline(item.pts, frac);
          item.bead.position.set(pos.x, pos.y, pos.z + 0.04);
          item.bead.visible = true;
        } else {
          item.bead.visible = false;
        }
        if (item.blocked && item.stopDot) {
          const hitFlash = frac >= 1.0 && frac < 1.45 ? 1.55 : 0.9;
          item.stopDot.scale.setScalar(hitFlash);
        }
      }
    }

    // Subtle mechanical tremor on Seismograph Station when P or S arrives!
    if (stationGroup && state) {
      const tP = getPTravelTimeMin(state.stationAngle);
      const tS = getSTravelTimeMin(state.stationAngle);
      let shake = 0;
      if (tP !== null && quakeTimeMin >= tP && quakeTimeMin < tP + 2.5) {
        shake = Math.max(shake, 0.05 * Math.exp(-(quakeTimeMin - tP)));
      }
      if (tS !== null && quakeTimeMin >= tS && quakeTimeMin < tS + 3.5) {
        shake = Math.max(shake, 0.11 * Math.exp(-(quakeTimeMin - tS) * 0.6));
      }
      const stPos = polarToXY(R_WORLD, state.stationAngle, 1);
      const jx = shake > 0 ? Math.sin(elapsed * 42) * shake : 0;
      const jy = shake > 0 ? Math.cos(elapsed * 37) * shake : 0;
      stationGroup.position.set(stPos.x + jx, stPos.y + jy, 0.14);
    }

    // Update scrolling Seismogram Paper Drum PiP smoothly (~25 fps)
    if (!state.paused) {
      pipAccum += safeDt;
      if (pipAccum >= 0.04) {
        pipAccum = 0;
        pushSeismogramPip();
      }
    }
  },

  onAction(actionKey) {
    if (actionKey === 'triggerQuake') {
      quakeTimeMin = 0;
      pushSeismogramPip();
    }
  },

  getDragHandles() {
    if (!stationDragHandle) return [];
    return [{ id: 'station', object: stationDragHandle, plane: 'xy', cursor: 'grab' }];
  },

  onDrag(handleId, worldPos) {
    if (handleId === 'station') {
      // Angle from North Pole (+Y) down right rim (+X) to South Pole (-Y)
      const deg = radToDeg(Math.atan2(Math.abs(worldPos.x), worldPos.y));
      const clampedDeg = clamp(Math.round(deg), 10, 180);
      uiRef?.setParams({ stationAngle: clampedDeg });
    }
  },

  dispose(parentGroup) {
    if (root) {
      parentGroup.remove(root);
      disposeObject3D(root);
    }
    root = null;
    uiRef = null;
    state = null;
    pRayItems = [];
    sRayItems = [];
    stationPRay = null;
    stationSRay = null;
    shadowGroup = null;
    epicentreRing = null;
    stationGroup = null;
    stationDragHandle = null;
    stationBeaconMat = null;
    labels = new Map();
  },
};
