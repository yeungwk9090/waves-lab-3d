import * as THREE from 'three';
import {
  clamp,
  makeAnodizedMat,
  makeMetalMat,
  makeEmissiveMat,
  createDashedLine,
  setDynamicLabel,
  disposeObject3D,
} from '../utils/waveMath.js';

// ─── Tank & Physics Constants (1 world unit = 1 cm) ──────────────────
const TANK_W = 13.0;
const TANK_D = 9.5;
const HALF_W = TANK_W / 2;
const HALF_D = TANK_D / 2;

const SCREEN_Y = -1.12;
const BOTTOM_Y = 0.56;
const WATER_Y = 1.08;
const WALL_TOP_Y = 1.54;
const OVERLAY_Y = 1.36;

const V_DEEP = 3.6; // cm/s
const X_SRC = -4.20;
const WAVE_SEG_X = 140;
const WAVE_SEG_Z = 108;
const WAVE_AMP_3D = 0.145;

const MAX_CURVES = 24;
const CURVE_PTS = 48;

const ICON_SVG = `<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <circle cx="4" cy="6" r="1.4" fill="#38bdf8" stroke="none" />
  <circle cx="4" cy="12" r="1.4" fill="#fbbf24" stroke="none" />
  <path d="M6.5 9H16" stroke="#34d399" />
  <path d="M6.2 6.8Q11 5.6 16 3.5" stroke="#fb7185" stroke-dasharray="2 1.6" />
  <path d="M6.2 11.2Q11 12.4 16 14.5" stroke="#fb7185" stroke-dasharray="2 1.6" />
  <circle cx="12.5" cy="9" r="1.5" fill="#fbbf24" stroke="none" />
</svg>`;

// ─── Exact Analytical 2-Source Interference GLSL ─────────────────────
const GLSL_INTERF_FUNCTIONS = /* glsl */ `
  uniform float uPhase;
  uniform float uK;
  uniform float uSep;
  uniform float uPhaseOffset; // 0.0 for in-phase, PI for antiphase
  uniform float uWaveAmp;

  vec3 evalWaveAndGrad(vec2 xz) {
    float edgeDamp = smoothstep(-6.50, -6.10, xz.x)
                   * (1.0 - smoothstep(6.16, 6.50, xz.x))
                   * (1.0 - smoothstep(4.40, 4.75, abs(xz.y)));

    vec2 d1 = xz - vec2(-4.20, -0.5 * uSep);
    vec2 d2 = xz - vec2(-4.20,  0.5 * uSep);
    float r1 = sqrt(dot(d1, d1) + 0.08);
    float r2 = sqrt(dot(d2, d2) + 0.08);

    float a1 = 1.0 / pow(r1 + 0.45, 0.36);
    float a2 = 1.0 / pow(r2 + 0.45, 0.36);

    float ph1 = uK * r1 - uPhase;
    float ph2 = uK * r2 - uPhase + uPhaseOffset;

    float c1 = cos(ph1);
    float s1 = sin(ph1);
    float c2 = cos(ph2);
    float s2 = sin(ph2);

    float scale = 0.86 * edgeDamp;
    float h = (a1 * c1 + a2 * c2) * scale;
    float dhdx = (-a1 * uK * s1 * (d1.x / r1) - a2 * uK * s2 * (d2.x / r2)) * scale;
    float dhdz = (-a1 * uK * s1 * (d1.y / r1) - a2 * uK * s2 * (d2.y / r2)) * scale;
    return vec3(h, dhdx, dhdz);
  }
`;

const WATER_VERTEX_SHADER = /* glsl */ `
  ${GLSL_INTERF_FUNCTIONS}
  varying vec2 vTankXZ;
  varying vec3 vWorldPos;

  void main() {
    vec3 pos = position;
    vTankXZ = pos.xz;
    vec3 wg = evalWaveAndGrad(pos.xz);
    pos.y += wg.x * uWaveAmp;

    vec4 worldPos = modelMatrix * vec4(pos, 1.0);
    vWorldPos = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const WATER_FRAGMENT_SHADER = /* glsl */ `
  ${GLSL_INTERF_FUNCTIONS}
  varying vec2 vTankXZ;
  varying vec3 vWorldPos;

  void main() {
    vec3 wg = evalWaveAndGrad(vTankXZ);
    float h = wg.x;
    float dhdx = wg.y;
    float dhdz = wg.z;

    vec3 N = normalize(vec3(-dhdx * uWaveAmp * 1.48, 1.0, -dhdz * uWaveAmp * 1.48));
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L1 = normalize(vec3(0.22, 0.94, 0.24));
    vec3 L2 = normalize(vec3(-0.38, 0.78, -0.48));

    float diff1 = max(dot(N, L1), 0.0);
    float spec1 = pow(max(dot(N, normalize(L1 + V)), 0.0), 64.0);
    float spec2 = pow(max(dot(N, normalize(L2 + V)), 0.0), 28.0);
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);

    // Subtle envelope tinting to accentuate crisp nodal quiet channels vs bright antinodal bands
    vec2 d1 = vTankXZ - vec2(-4.20, -0.5 * uSep);
    vec2 d2 = vTankXZ - vec2(-4.20,  0.5 * uSep);
    float r1 = sqrt(dot(d1, d1) + 0.08);
    float r2 = sqrt(dot(d2, d2) + 0.08);
    float env = abs(cos(0.5 * (uK * (r1 - r2) - uPhaseOffset)));

    float t = clamp(h * 0.5 + 0.5, 0.0, 1.0);
    vec3 troughCol = vec3(0.018, 0.074, 0.195);
    vec3 midCol    = vec3(0.044, 0.240, 0.455);
    vec3 crestCol  = vec3(0.22,  0.80,  0.98);

    vec3 baseCol = mix(troughCol, midCol, smoothstep(0.0, 0.55, t));
    baseCol = mix(baseCol, crestCol, smoothstep(0.46, 0.96, t));

    // Slightly darker calm slate along destructive nodal paths
    baseCol = mix(vec3(0.032, 0.085, 0.155), baseCol, 0.45 + 0.55 * env);

    float caustic = pow(t, 2.8) * 0.56 + smoothstep(0.50, 0.96, h) * 0.52;
    vec3 col = baseCol * (0.70 + 0.44 * diff1)
             + vec3(0.80, 0.98, 1.0) * caustic
             + vec3(0.90, 0.98, 1.0) * spec1 * 0.70
             + vec3(0.32, 0.85, 1.0) * spec2 * 0.30
             + vec3(0.22, 0.74, 0.96) * fresnel * 0.28;

    float rimFade = (1.0 - smoothstep(6.26, 6.50, abs(vTankXZ.x)))
                  * (1.0 - smoothstep(4.52, 4.75, abs(vTankXZ.y)));
    col *= (0.74 + 0.26 * rimFade);

    gl_FragColor = vec4(col, 0.86);
  }
`;

const CAUSTIC_SCREEN_VERTEX = /* glsl */ `
  varying vec2 vTankXZ;
  void main() {
    vTankXZ = position.xz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const CAUSTIC_SCREEN_FRAGMENT = /* glsl */ `
  ${GLSL_INTERF_FUNCTIONS}
  varying vec2 vTankXZ;

  void main() {
    vec3 wg = evalWaveAndGrad(vTankXZ);
    float h = wg.x;

    float crestBright = smoothstep(0.14, 0.88, h);
    float troughDark  = smoothstep(-0.12, -0.84, h);
    float lum = 0.72 + 0.28 * crestBright - 0.38 * troughDark;
    vec3 col = vec3(0.86, 0.93, 0.98) * lum + vec3(0.14, 0.22, 0.26) * pow(crestBright, 2.2);

    float gx = abs(fract(vTankXZ.x + 0.5) - 0.5);
    float gz = abs(fract(vTankXZ.y + 0.5) - 0.5);
    float grid = 1.0 - smoothstep(0.015, 0.032, min(gx, gz));
    col = mix(col, vec3(0.42, 0.58, 0.72), grid * 0.18);

    float inTank = (1.0 - smoothstep(6.42, 6.62, abs(vTankXZ.x)))
                 * (1.0 - smoothstep(4.68, 4.88, abs(vTankXZ.y)));
    col = mix(vec3(0.72, 0.78, 0.84), col, inTank);
    gl_FragColor = vec4(col, 1.0);
  }
`;

// ─── Module State ────────────────────────────────────────────────────
let state = null;
const _tmpA = new THREE.Vector3();
const _tmpB = new THREE.Vector3();

function evalInstantWave(x, z, phys, phase) {
  const halfD = phys.separation * 0.5;
  const dx = x - X_SRC;
  const dz1 = z + halfD;
  const dz2 = z - halfD;
  const r1 = Math.sqrt(dx * dx + dz1 * dz1 + 0.08);
  const r2 = Math.sqrt(dx * dx + dz2 * dz2 + 0.08);
  const a1 = 1 / Math.pow(r1 + 0.45, 0.36);
  const a2 = 1 / Math.pow(r2 + 0.45, 0.36);
  const h1 = a1 * Math.cos(phys.k * r1 - phase);
  const h2 = a2 * Math.cos(phys.k * r2 - phase + phys.phaseOffset);
  return (h1 + h2) * 0.86;
}

function computePhysics(params) {
  const separation = clamp(Number(params.separation) || 3.6, 1.6, 6.4);
  const freq = clamp(Number(params.freq) || 2.2, 1.0, 4.0);
  const phaseMode = params.phaseMode === 'antiphase' ? 'antiphase' : 'inPhase';
  const probeX = clamp(Number(params.probeX) ?? 2.6, 0.5, 5.5);
  const probeZ = clamp(Number(params.probeZ) ?? 0.0, -3.8, 3.8);
  const showLines = Boolean(params.showLines);
  const paused = Boolean(params.paused);

  const v = V_DEEP;
  const lambda = v / freq;
  const k = (2 * Math.PI) / lambda;
  const phaseOffset = phaseMode === 'antiphase' ? Math.PI : 0;

  const halfSep = separation * 0.5;
  const s1p = Math.hypot(probeX - X_SRC, probeZ + halfSep);
  const s2p = Math.hypot(probeX - X_SRC, probeZ - halfSep);
  const pathDiff = Math.abs(s1p - s2p);
  const pathDiffLambda = pathDiff / lambda;

  // Envelope amplitude at probe normalized to [0, 1]
  const totalPhaseDiff = k * (s1p - s2p) - phaseOffset;
  const envelopeAtProbe = Math.abs(Math.cos(totalPhaseDiff * 0.5));

  let probeStatus = 'Partial Interference';
  let probeTone = 'warn';
  if (envelopeAtProbe >= 0.88) {
    probeStatus = 'Constructive (Antinode)';
    probeTone = 'good';
  } else if (envelopeAtProbe <= 0.24) {
    probeStatus = 'Destructive (Node)';
    probeTone = 'alert';
  }

  // Count total nodal lines in water (strictly |r1 - r2| < d)
  let nodalCount = 0;
  let antinodalCount = 0;
  if (phaseMode === 'inPhase') {
    antinodalCount = 1; // central z = 0
    for (let m = 1; m * lambda < separation - 1e-4; m += 1) antinodalCount += 2;
    for (let m = 0; (m + 0.5) * lambda < separation - 1e-4; m += 1) nodalCount += 2;
  } else {
    nodalCount = 1; // central z = 0 is nodal when antiphase!
    for (let m = 1; m * lambda < separation - 1e-4; m += 1) nodalCount += 2;
    for (let m = 0; (m + 0.5) * lambda < separation - 1e-4; m += 1) antinodalCount += 2;
  }

  return {
    separation,
    freq,
    phaseMode,
    phaseOffset,
    probeX,
    probeZ,
    showLines,
    paused,
    v,
    lambda,
    k,
    s1p,
    s2p,
    pathDiff,
    pathDiffLambda,
    envelopeAtProbe,
    probeStatus,
    probeTone,
    nodalCount,
    antinodalCount,
  };
}

function buildTankAndDualDipperHardware() {
  const group = new THREE.Group();
  const frameMat = makeAnodizedMat(0x162235, 0.30, 0.80);
  const trimMat = makeMetalMat(0x475569, 0.28, 0.86);
  const alumMat = makeMetalMat(0xdbeafe, 0.22, 0.85);
  const glassWallMat = new THREE.MeshPhysicalMaterial({
    color: 0x93c5fd,
    roughness: 0.08,
    metalness: 0.04,
    transmission: 0.78,
    transparent: true,
    opacity: 0.30,
    ior: 1.49,
    depthWrite: false,
  });
  const glassBottomMat = new THREE.MeshPhysicalMaterial({
    color: 0xcbe8ff,
    roughness: 0.08,
    transparent: true,
    opacity: 0.15,
    depthWrite: false,
  });
  const spongeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.94, metalness: 0.04 });

  // White projection base + 4 anodized legs
  const screenBase = new THREE.Mesh(new THREE.BoxGeometry(TANK_W + 2.2, 0.14, TANK_D + 1.8), frameMat);
  screenBase.position.set(0, SCREEN_Y - 0.08, 0);
  group.add(screenBase);

  const legH = BOTTOM_Y - SCREEN_Y;
  const legGeom = new THREE.CylinderGeometry(0.14, 0.16, legH, 16);
  for (const [lx, lz] of [
    [-HALF_W - 0.12, -HALF_D - 0.12],
    [HALF_W + 0.12, -HALF_D - 0.12],
    [-HALF_W - 0.12, HALF_D + 0.12],
    [HALF_W + 0.12, HALF_D + 0.12],
  ]) {
    const leg = new THREE.Mesh(legGeom, trimMat);
    leg.position.set(lx, SCREEN_Y + legH / 2, lz);
    group.add(leg);
  }

  // Tank bottom rim + clear glass floor
  const rimT = 0.22;
  const botFront = new THREE.Mesh(new THREE.BoxGeometry(TANK_W + 0.56, 0.14, rimT), frameMat);
  botFront.position.set(0, BOTTOM_Y - 0.05, HALF_D + 0.10);
  const botBack = new THREE.Mesh(new THREE.BoxGeometry(TANK_W + 0.56, 0.14, rimT), frameMat);
  botBack.position.set(0, BOTTOM_Y - 0.05, -(HALF_D + 0.10));
  const botLeft = new THREE.Mesh(new THREE.BoxGeometry(rimT, 0.14, TANK_D + 0.36), frameMat);
  botLeft.position.set(-(HALF_W + 0.10), BOTTOM_Y - 0.05, 0);
  const botRight = new THREE.Mesh(new THREE.BoxGeometry(rimT, 0.14, TANK_D + 0.36), frameMat);
  botRight.position.set(HALF_W + 0.10, BOTTOM_Y - 0.05, 0);
  group.add(botFront, botBack, botLeft, botRight);

  const glassFloor = new THREE.Mesh(new THREE.PlaneGeometry(TANK_W, TANK_D), glassBottomMat);
  glassFloor.rotation.x = -Math.PI / 2;
  glassFloor.position.set(0, BOTTOM_Y, 0);
  group.add(glassFloor);

  // Acrylic perimeter walls + top bezel
  const wallH = WALL_TOP_Y - BOTTOM_Y;
  const wallMidY = BOTTOM_Y + wallH / 2;
  const wallT = 0.10;
  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(TANK_W + wallT * 2, wallH, wallT), glassWallMat);
  frontWall.position.set(0, wallMidY, HALF_D + wallT / 2);
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(TANK_W + wallT * 2, wallH, wallT), glassWallMat);
  backWall.position.set(0, wallMidY, -(HALF_D + wallT / 2));
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, wallH, TANK_D), glassWallMat);
  leftWall.position.set(-(HALF_W + wallT / 2), wallMidY, 0);
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(wallT, wallH, TANK_D), glassWallMat);
  rightWall.position.set(HALF_W + wallT / 2, wallMidY, 0);
  group.add(frontWall, backWall, leftWall, rightWall);

  const railH = 0.09;
  const railW = 0.16;
  const topFront = new THREE.Mesh(new THREE.BoxGeometry(TANK_W + 0.44, railH, railW), frameMat);
  topFront.position.set(0, WALL_TOP_Y + railH / 2, HALF_D + 0.08);
  const topBack = new THREE.Mesh(new THREE.BoxGeometry(TANK_W + 0.44, railH, railW), frameMat);
  topBack.position.set(0, WALL_TOP_Y + railH / 2, -(HALF_D + 0.08));
  const topLeft = new THREE.Mesh(new THREE.BoxGeometry(railW, railH, TANK_D + 0.34), frameMat);
  topLeft.position.set(-(HALF_W + 0.08), WALL_TOP_Y + railH / 2, 0);
  const topRight = new THREE.Mesh(new THREE.BoxGeometry(railW, railH, TANK_D + 0.34), frameMat);
  topRight.position.set(HALF_W + 0.08, WALL_TOP_Y + railH / 2, 0);
  group.add(topFront, topBack, topLeft, topRight);

  // All-around sponge beach absorbers
  const spongeH = WATER_Y - BOTTOM_Y + 0.05;
  const rightBeach = new THREE.Mesh(new THREE.BoxGeometry(0.16, spongeH, TANK_D - 0.22), spongeMat);
  rightBeach.position.set(HALF_W - 0.09, BOTTOM_Y + spongeH / 2, 0);
  const leftBeach = new THREE.Mesh(new THREE.BoxGeometry(0.16, spongeH, TANK_D - 0.22), spongeMat);
  leftBeach.position.set(-HALF_W + 0.09, BOTTOM_Y + spongeH / 2, 0);
  const topBeach = new THREE.Mesh(new THREE.BoxGeometry(TANK_W - 0.28, spongeH, 0.14), spongeMat);
  topBeach.position.set(0, BOTTOM_Y + spongeH / 2, -(HALF_D - 0.08));
  const botBeach = new THREE.Mesh(new THREE.BoxGeometry(TANK_W - 0.28, spongeH, 0.14), spongeMat);
  botBeach.position.set(0, BOTTOM_Y + spongeH / 2, HALF_D - 0.08);
  group.add(rightBeach, leftBeach, topBeach, botBeach);

  // Overhead Dual-Dipper Gantry Bridge spanning at x = X_SRC
  const gantryBar = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, TANK_D + 0.66), frameMat);
  gantryBar.position.set(X_SRC, WALL_TOP_Y + 0.72, 0);
  group.add(gantryBar);
  for (const sign of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.72, 0.20), frameMat);
    leg.position.set(X_SRC, WALL_TOP_Y + 0.38, sign * (HALF_D + 0.16));
    group.add(leg);
  }
  const motorBox = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.64), trimMat);
  motorBox.position.set(X_SRC, WALL_TOP_Y + 0.94, 0);
  group.add(motorBox);

  // Dual spherical dipper assemblies S₁ (-z) and S₂ (+z)
  const makeDipper = (accentHex) => {
    const dGroup = new THREE.Group();
    const rodLen = WALL_TOP_Y + 0.68 - WATER_Y;
    const clampCollar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.28), trimMat);
    clampCollar.position.y = rodLen;
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, rodLen, 12), alumMat);
    rod.position.y = rodLen * 0.5;
    const tip = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 20, 16),
      makeEmissiveMat(accentHex, 1.05, 0.2)
    );
    tip.position.y = 0;
    const haloRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.27, 0.03, 10, 24),
      new THREE.MeshBasicMaterial({ color: accentHex, transparent: true, opacity: 0.72, toneMapped: false })
    );
    haloRing.rotation.x = Math.PI / 2;
    dGroup.add(clampCollar, rod, tip, haloRing);
    dGroup.position.set(X_SRC, WATER_Y, 0);
    return dGroup;
  };

  const dipper1 = makeDipper(0x38bdf8);
  const dipper2 = makeDipper(0xfbbf24);
  group.add(dipper1, dipper2);

  return { group, dipper1, dipper2 };
}

function buildCorkProbe() {
  const group = new THREE.Group();
  const corkMat = new THREE.MeshStandardMaterial({ color: 0xd99b52, roughness: 0.82, metalness: 0.04 });
  const corkBody = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.28, 20), corkMat);
  corkBody.position.y = 0.08;
  const pinShaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.03, 0.34, 10),
    makeMetalMat(0xe2e8f0, 0.2, 0.9)
  );
  pinShaft.position.y = 0.32;
  const beaconMat = makeEmissiveMat(0x34d399, 1.1, 0.2);
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.14, 18, 16), beaconMat);
  beacon.position.y = 0.52;
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.8, toneMapped: false });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.035, 10, 28), ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.04;
  // Generous invisible drag hit volume
  const hitMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.68, 10, 10),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false })
  );
  hitMesh.position.y = 0.25;
  group.add(corkBody, pinShaft, beacon, ring, hitMesh);
  return { group, beaconMat, ringMat };
}

function createPooledHyperbolaLine(colorHex, dashed = false) {
  const positions = new Float32Array(CURVE_PTS * 3);
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = dashed
    ? new THREE.LineDashedMaterial({
        color: colorHex,
        dashSize: 0.24,
        gapSize: 0.16,
        transparent: true,
        opacity: 0.88,
        depthTest: false,
      })
    : new THREE.LineBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.88,
        depthTest: false,
      });
  const line = new THREE.Line(geom, mat);
  line.renderOrder = 16;
  line.frustumCulled = false;
  line.visible = false;
  return line;
}

function writeHyperbolaCurve(line, delta, sign, sep, dashed) {
  const pos = line.geometry.attributes.position;
  const xEnd = HALF_W - 0.16;
  const zMax = HALF_D - 0.16;

  if (delta < 1e-4) {
    for (let i = 0; i < CURVE_PTS; i += 1) {
      const f = i / (CURVE_PTS - 1);
      pos.setXYZ(i, X_SRC + f * (xEnd - X_SRC), OVERLAY_Y, 0);
    }
  } else {
    const aH = delta * 0.5;
    const cH = sep * 0.5;
    const bH = Math.sqrt(Math.max(1e-5, cH * cH - aH * aH));
    const tMaxX = Math.asinh((xEnd - X_SRC) / bH);
    const tMaxZ = Math.acosh(Math.max(1.0, zMax / aH));
    const tMax = Math.min(tMaxX, tMaxZ);
    for (let i = 0; i < CURVE_PTS; i += 1) {
      const t = (i / (CURVE_PTS - 1)) * tMax;
      const x = X_SRC + bH * Math.sinh(t);
      const z = sign * aH * Math.cosh(t);
      pos.setXYZ(i, x, OVERLAY_Y, z);
    }
  }
  pos.needsUpdate = true;
  if (dashed) line.computeLineDistances();
  line.visible = true;
}

function updateHUD(ui, phys) {
  if (!ui?.setHUD) return;
  const {
    lambda,
    s1p,
    s2p,
    pathDiff,
    pathDiffLambda,
    probeStatus,
    probeTone,
    nodalCount,
    phaseMode,
    separation,
    paused,
  } = phys;

  const isInPhase = phaseMode === 'inPhase';
  const formulaLatex = isInPhase
    ? '\\Delta r = |S_1P - S_2P| = m\\lambda \\;\\text{(Antinode)}, \\quad (m + \\tfrac{1}{2})\\lambda \\;\\text{(Node)}'
    : '\\Delta r = |S_1P - S_2P| = (m + \\tfrac{1}{2})\\lambda \\;\\text{(Antinode)}, \\quad m\\lambda \\;\\text{(Node)}';

  const note = isInPhase
    ? `Sources S₁ and S₂ vibrate in phase (d = ${separation.toFixed(1)} cm): the central line (Δr = 0) is an Antinodal crest line. Drag cork P onto rose dashed lines to see it stop bobbing!`
    : `Sources S₁ and S₂ vibrate in antiphase (π rad): the central line (Δr = 0) flips to a Destructive Nodal line! Drag cork P across the tank to measure Δr = |S₁P − S₂P|.`;

  ui.setHUD({
    formulaLatex,
    formulaText: 'Δr = |S₁P − S₂P| = mλ vs (m + ½)λ',
    badge: { text: probeStatus, tone: probeTone },
    metrics: [
      { label: 'Wavelength λ', value: `${lambda.toFixed(2)} cm`, tone: 'accent' },
      { label: 'S₁P', value: `${s1p.toFixed(2)} cm`, tone: 'accent' },
      { label: 'S₂P', value: `${s2p.toFixed(2)} cm`, tone: 'amber' },
      { label: 'Path Diff Δr / λ', value: `${pathDiffLambda.toFixed(2)} λ (${pathDiff.toFixed(2)} cm)`, tone: probeTone === 'good' ? 'emerald' : probeTone === 'alert' ? 'rose' : 'amber' },
      { label: 'Nodal Lines', value: `${nodalCount} total`, tone: 'rose' },
      { label: 'Source Phase', value: isInPhase ? 'In Phase (0)' : 'Antiphase (π)' },
    ],
    note: note + (paused ? ' [Wavefronts frozen.]' : ''),
  });
}

function updateGraph(ui, phys) {
  if (!ui?.setGraph) return;
  const { separation, lambda, k, phaseOffset, probeX, probeZ, envelopeAtProbe, nodalCount } = phys;

  // Cross-sectional wave amplitude envelope along x = probeX across z ∈ [-4.5, +4.5]
  const pts = [];
  const halfSep = separation * 0.5;
  const dx = probeX - X_SRC;
  for (let i = 0; i <= 120; i += 1) {
    const z = -4.5 + (i / 120) * 9.0;
    const r1 = Math.hypot(dx, z + halfSep);
    const r2 = Math.hypot(dx, z - halfSep);
    const env = Math.abs(Math.cos(0.5 * (k * (r1 - r2) - phaseOffset)));
    pts.push({ x: z, y: env });
  }

  // Tab 2: Total Nodal Lines vs d / λ
  const nodalPts = [];
  for (let i = 0; i <= 60; i += 1) {
    const r = 0.5 + (i / 60) * 6.5;
    let cnt = 0;
    if (phys.phaseMode === 'inPhase') {
      for (let m = 0; m + 0.5 < r - 1e-4; m += 1) cnt += 2;
    } else {
      cnt = 1;
      for (let m = 1; m < r - 1e-4; m += 1) cnt += 2;
    }
    nodalPts.push({ x: r, y: cnt });
  }

  ui.setGraph({
    modes: [
      {
        tabLabel: 'Amplitude vs z',
        title: `Interference Envelope at x = ${probeX.toFixed(1)} cm`,
        subtitle: 'Peaks = Antinodes (max bobbing); Zeros = Nodes (calm water)',
        xLabel: 'Lateral Position z (cm)',
        yLabel: 'Normalized Amplitude |A(z)|',
        xMin: -4.5,
        xMax: 4.5,
        yMin: 0,
        yMax: 1.12,
        xTicks: 6,
        yTicks: 4,
        formatX: (v) => v.toFixed(1),
        formatY: (v) => v.toFixed(2),
        guides: [{ x: probeZ, label: `Cork P (${probeZ.toFixed(1)} cm)`, color: '#fbbf24', dash: [3, 3] }],
        series: [
          {
            points: pts,
            color: '#34d399',
            width: 2.0,
            fill: 'rgba(52, 211, 153, 0.16)',
          },
        ],
        currentPoint: { x: probeZ, y: envelopeAtProbe, color: '#fbbf24' },
        badgeText: `|A(P)| = ${(envelopeAtProbe * 100).toFixed(0)}%`,
      },
      {
        tabLabel: 'Nodal Count vs d/λ',
        title: 'Total Nodal Lines vs Source Separation d / λ',
        subtitle: 'Wider separation d or shorter λ packs more nodal lines into the tank',
        xLabel: 'Separation Ratio d / λ',
        yLabel: 'Total Nodal Lines',
        xMin: 0.5,
        xMax: 7.0,
        yMin: 0,
        yMax: 15,
        xTicks: 6,
        yTicks: 5,
        formatX: (v) => v.toFixed(1),
        formatY: (v) => v.toFixed(0),
        series: [{ points: nodalPts, color: '#fb7185', width: 2.0 }],
        currentPoint: { x: clamp(separation / lambda, 0.5, 7.0), y: nodalCount, color: '#fbbf24' },
        badgeText: `d/λ = ${(separation / lambda).toFixed(2)} → ${nodalCount} nodes`,
      },
    ],
  });
}

// ─── Experiment Module Export ────────────────────────────────────────
export default {
  id: 'rippleInterference',
  title: 'Ripple Tank III: Two-Source Interference',
  shortTitle: 'Ripple Tank III: Interference',
  formulaPreview: 'Δr = nλ vs (n+½)λ',
  description: 'Superpose coherent circular waves from dual spherical dippers S₁ and S₂, map nodal and antinodal hyperbolas, and test path difference with a draggable floating cork.',
  benchChip: 'Ripple Tank: 13 × 9.5 cm',
  hideLabTable: true,
  sceneBackground: 0x0a1324,
  iconSvg: ICON_SVG,
  cameraPreset: {
    pos3D: [0.2, 11.8, 10.8],
    target3D: [0, 0.7, 0],
    view2D: 'top',
    orthoHeight: 12.2,
    target2D: [0, 0.7, 0],
  },
  defaultParams: {
    separation: 3.6,
    freq: 2.2,
    phaseMode: 'inPhase',
    probeX: 2.6,
    probeZ: 0.0,
    showLines: true,
    paused: false,
  },
  controls: [
    {
      type: 'range',
      key: 'separation',
      label: 'Dipper Separation d',
      min: 1.6,
      max: 6.4,
      step: 0.1,
      unit: 'cm',
      decimals: 1,
    },
    {
      type: 'range',
      key: 'freq',
      label: 'Dipper Frequency f',
      min: 1.0,
      max: 4.0,
      step: 0.1,
      unit: 'Hz',
      decimals: 1,
    },
    {
      type: 'segmented',
      key: 'phaseMode',
      label: 'Source Phase Relation',
      options: [
        { value: 'inPhase', label: 'In Phase (0)' },
        { value: 'antiphase', label: 'Antiphase (π)' },
      ],
    },
    {
      type: 'range',
      key: 'probeX',
      label: 'Cork Probe X',
      min: 0.5,
      max: 5.5,
      step: 0.1,
      unit: 'cm',
      decimals: 1,
      hint: 'Drag the floating cork P directly anywhere on the water!',
    },
    {
      type: 'range',
      key: 'probeZ',
      label: 'Cork Probe Z',
      min: -3.8,
      max: 3.8,
      step: 0.1,
      unit: 'cm',
      decimals: 1,
    },
    {
      type: 'toggle',
      key: 'showLines',
      label: 'Nodal & Antinodal Lines',
    },
    {
      type: 'toggle',
      key: 'paused',
      label: 'Freeze Wavefronts',
    },
  ],

  init(parentGroup, ui) {
    const root = new THREE.Group();
    root.name = 'rippleInterferenceRoot';
    parentGroup.add(root);

    const hw = buildTankAndDualDipperHardware();
    root.add(hw.group);

    const uniforms = {
      uPhase: { value: 0 },
      uK: { value: (2 * Math.PI) / (V_DEEP / 2.2) },
      uSep: { value: 3.6 },
      uPhaseOffset: { value: 0.0 },
      uWaveAmp: { value: WAVE_AMP_3D },
    };

    const waterGeom = new THREE.PlaneGeometry(TANK_W, TANK_D, WAVE_SEG_X, WAVE_SEG_Z);
    waterGeom.rotateX(-Math.PI / 2);
    const waterMesh = new THREE.Mesh(
      waterGeom,
      new THREE.ShaderMaterial({
        uniforms,
        vertexShader: WATER_VERTEX_SHADER,
        fragmentShader: WATER_FRAGMENT_SHADER,
        transparent: true,
        side: THREE.DoubleSide,
      })
    );
    waterMesh.position.set(0, WATER_Y, 0);
    waterMesh.renderOrder = 5;
    root.add(waterMesh);

    const screenGeom = new THREE.PlaneGeometry(TANK_W + 1.4, TANK_D + 1.0, 2, 2);
    screenGeom.rotateX(-Math.PI / 2);
    const screenMesh = new THREE.Mesh(
      screenGeom,
      new THREE.ShaderMaterial({
        uniforms,
        vertexShader: CAUSTIC_SCREEN_VERTEX,
        fragmentShader: CAUSTIC_SCREEN_FRAGMENT,
      })
    );
    screenMesh.position.set(0, SCREEN_Y + 0.005, 0);
    root.add(screenMesh);

    // Pooled hyperbola overlays (emerald antinodal solid, rose nodal dashed)
    const curvesGroup = new THREE.Group();
    const antinodalPool = [];
    const nodalPool = [];
    for (let i = 0; i < MAX_CURVES; i += 1) {
      const aLine = createPooledHyperbolaLine(0x34d399, false);
      const nLine = createPooledHyperbolaLine(0xfb7185, true);
      antinodalPool.push(aLine);
      nodalPool.push(nLine);
      curvesGroup.add(aLine, nLine);
    }
    root.add(curvesGroup);

    // Draggable floating cork probe P + S₁P and S₂P measuring lines + cross-section line
    const cork = buildCorkProbe();
    root.add(cork.group);

    const lineS1P = createDashedLine(new THREE.Vector3(), new THREE.Vector3(), 0x38bdf8, 0.22, 0.12, 0.92);
    const lineS2P = createDashedLine(new THREE.Vector3(), new THREE.Vector3(), 0xfbbf24, 0.22, 0.12, 0.92);
    const scanLine = createDashedLine(new THREE.Vector3(), new THREE.Vector3(), 0x94a3b8, 0.14, 0.18, 0.45);
    root.add(lineS1P, lineS2P, scanLine);

    const labels = new Map();

    state = {
      root,
      ui,
      hw,
      uniforms,
      curvesGroup,
      antinodalPool,
      nodalPool,
      cork,
      lineS1P,
      lineS2P,
      scanLine,
      labels,
      phys: computePhysics(this.defaultParams),
      phase: 0,
    };
  },

  update(params) {
    if (!state) return;
    const phys = computePhysics(params);
    state.phys = phys;

    const { separation, k, lambda, phaseMode, phaseOffset, probeX, probeZ, showLines, probeTone } = phys;
    const halfSep = separation * 0.5;

    state.uniforms.uK.value = k;
    state.uniforms.uSep.value = separation;
    state.uniforms.uPhaseOffset.value = phaseOffset;

    // Position dual dippers S₁ (-halfSep) and S₂ (+halfSep)
    state.hw.dipper1.position.z = -halfSep;
    state.hw.dipper2.position.z = halfSep;

    // Update cork probe horizontal location & status beacon color
    state.cork.group.position.x = probeX;
    state.cork.group.position.z = probeZ;
    const probeHex = probeTone === 'good' ? 0x34d399 : probeTone === 'alert' ? 0xfb7185 : 0xfbbf24;
    state.cork.beaconMat.color.setHex(probeHex);
    state.cork.beaconMat.emissive.setHex(probeHex);
    state.cork.ringMat.color.setHex(probeHex);

    // Update S₁P, S₂P measuring lines and probe x-scan cross-section reference line
    _tmpA.set(X_SRC, OVERLAY_Y, -halfSep);
    _tmpB.set(probeX, OVERLAY_Y, probeZ);
    state.lineS1P.setEndpoints(_tmpA, _tmpB);

    _tmpA.set(X_SRC, OVERLAY_Y, halfSep);
    state.lineS2P.setEndpoints(_tmpA, _tmpB);

    _tmpA.set(probeX, OVERLAY_Y - 0.08, -HALF_D + 0.2);
    _tmpB.set(probeX, OVERLAY_Y - 0.08, HALF_D - 0.2);
    state.scanLine.setEndpoints(_tmpA, _tmpB);

    // Update pooled antinodal & nodal hyperbolas
    state.curvesGroup.visible = showLines;
    for (let i = 0; i < MAX_CURVES; i += 1) {
      state.antinodalPool[i].visible = false;
      state.nodalPool[i].visible = false;
    }

    if (showLines) {
      let aIdx = 0;
      let nIdx = 0;
      const isInPhase = phaseMode === 'inPhase';

      // Central line (Δr = 0)
      if (isInPhase) {
        if (aIdx < MAX_CURVES) writeHyperbolaCurve(state.antinodalPool[aIdx++], 0, 1, separation, false);
      } else {
        if (nIdx < MAX_CURVES) writeHyperbolaCurve(state.nodalPool[nIdx++], 0, 1, separation, true);
      }

      // Integer m λ branches
      for (let m = 1; m * lambda < separation - 0.02; m += 1) {
        const delta = m * lambda;
        for (const sgn of [-1, 1]) {
          if (isInPhase) {
            if (aIdx < MAX_CURVES) writeHyperbolaCurve(state.antinodalPool[aIdx++], delta, sgn, separation, false);
          } else {
            if (nIdx < MAX_CURVES) writeHyperbolaCurve(state.nodalPool[nIdx++], delta, sgn, separation, true);
          }
        }
      }

      // Half-integer (m + 0.5) λ branches
      for (let m = 0; (m + 0.5) * lambda < separation - 0.02; m += 1) {
        const delta = (m + 0.5) * lambda;
        for (const sgn of [-1, 1]) {
          if (isInPhase) {
            if (nIdx < MAX_CURVES) writeHyperbolaCurve(state.nodalPool[nIdx++], delta, sgn, separation, true);
          } else {
            if (aIdx < MAX_CURVES) writeHyperbolaCurve(state.antinodalPool[aIdx++], delta, sgn, separation, false);
          }
        }
      }
    }

    // Floating labels
    setDynamicLabel(
      state.labels,
      state.root,
      's1',
      'S₁',
      new THREE.Vector3(X_SRC - 0.55, OVERLAY_Y + 0.35, -halfSep),
      { color: '#7dd3fc', scale: 0.0095 }
    );
    setDynamicLabel(
      state.labels,
      state.root,
      's2',
      'S₂',
      new THREE.Vector3(X_SRC - 0.55, OVERLAY_Y + 0.35, halfSep),
      { color: '#fde68a', scale: 0.0095 }
    );
    setDynamicLabel(
      state.labels,
      state.root,
      'probe',
      `P  (Δr = ${phys.pathDiffLambda.toFixed(2)}λ)`,
      new THREE.Vector3(probeX, OVERLAY_Y + 0.72, probeZ),
      {
        color: probeTone === 'good' ? '#6ee7b7' : probeTone === 'alert' ? '#fda4af' : '#fde68a',
        scale: 0.0095,
      }
    );

    updateHUD(state.ui, phys);
    updateGraph(state.ui, phys);
  },

  tick(elapsed, dt) {
    if (!state) return;
    const safeDt = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 0.05) : 0;
    const { paused, freq, phaseOffset, probeX, probeZ } = state.phys;

    if (!paused) {
      state.phase += safeDt * 2 * Math.PI * freq;
    }
    state.uniforms.uPhase.value = state.phase;

    // Dippers S₁ & S₂ oscillate vertically (in-phase or antiphase!)
    const y1 = Math.cos(-state.phase) * WAVE_AMP_3D * 1.05;
    const y2 = Math.cos(-state.phase + phaseOffset) * WAVE_AMP_3D * 1.05;
    state.hw.dipper1.position.y = WATER_Y + y1;
    state.hw.dipper2.position.y = WATER_Y + y2;

    // Cork probe P bobs vertically with the EXACT instantaneous superposed water height!
    const hP = evalInstantWave(probeX, probeZ, state.phys, state.phase);
    const hPx = evalInstantWave(probeX + 0.08, probeZ, state.phys, state.phase);
    const hPz = evalInstantWave(probeX, probeZ + 0.08, state.phys, state.phase);
    state.cork.group.position.y = WATER_Y + hP * WAVE_AMP_3D * 1.2;
    state.cork.group.rotation.z = -(hPx - hP) * 1.8;
    state.cork.group.rotation.x = (hPz - hP) * 1.8;
  },

  getDragHandles() {
    if (!state) return [];
    return [
      {
        id: 'corkProbe',
        object: state.cork.group,
        plane: 'xz',
        cursor: 'grab',
      },
    ];
  },

  onDrag(handleId, worldPos) {
    if (!state || handleId !== 'corkProbe') return;
    const nx = Math.round(clamp(worldPos.x, 0.5, 5.5) * 10) / 10;
    const nz = Math.round(clamp(worldPos.z, -3.8, 3.8) * 10) / 10;
    state.ui.setParams({ probeX: nx, probeZ: nz });
  },

  dispose(parentGroup) {
    if (!state) return;
    state.ui?.audio?.silence();
    parentGroup.remove(state.root);
    disposeObject3D(state.root);
    state = null;
  },
};
