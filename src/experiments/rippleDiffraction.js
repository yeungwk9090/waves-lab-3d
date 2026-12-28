import * as THREE from 'three';
import {
  radToDeg,
  clamp,
  makeAnodizedMat,
  makeMetalMat,
  makeEmissiveMat,
  createDashedLine,
  createDragHandle,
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
const OVERLAY_Y = 1.38;

const V_DEEP = 3.6; // cm/s
const X_PADDLE = -6.22;
const X_SLIT = -1.60;

const WAVE_SEG_X = 136;
const WAVE_SEG_Z = 104;
const WAVE_AMP_3D = 0.145;

const ICON_SVG = `<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d="M2.2 4.2V13.8" stroke="#94a3b8" />
  <path d="M5.0 4.2V13.8" stroke="#38bdf8" />
  <path d="M7.8 2.5V6.6M7.8 11.4V15.5" stroke="#e2e8f0" stroke-width="1.8" />
  <path d="M10.2 6.0A3.5 3.5 0 0 1 10.2 12.0" stroke="#67e8f9" />
  <path d="M12.6 4.4A5.5 5.5 0 0 1 12.6 13.6" stroke="#34d399" />
  <path d="M15.0 3.2A7.2 7.2 0 0 1 15.0 14.8" stroke="#34d399" opacity="0.7" />
</svg>`;

// ─── Shared 24-Source Huygens-Fresnel + Babinet GLSL Wave Functions ──
const GLSL_DIFF_FUNCTIONS = /* glsl */ `
  uniform int uMode; // 0 = gap, 1 = obstacle, 2 = harbour
  uniform float uPhase;
  uniform float uK1;
  uniform float uLambda1;
  uniform float uWidthA;
  uniform float uWaveAmp;

  vec3 evalWaveAndGrad(vec2 xz) {
    float edgeDamp = smoothstep(-6.50, -6.10, xz.x)
                   * (1.0 - smoothstep(6.16, 6.50, xz.x))
                   * (1.0 - smoothstep(4.40, 4.75, abs(xz.y)));

    float dx = xz.x - (-1.60);
    float halfA = 0.5 * uWidthA;
    float phi0 = uK1 * (-1.60);

    float incC = cos(uK1 * xz.x - uPhase);
    float incS = sin(uK1 * xz.x - uPhase);

    // 24-source 2D Kirchhoff-Fresnel slit integral over [-halfA, +halfA]
    float slitH = 0.0;
    float slitDx = 0.0;
    float slitDz = 0.0;

    if (dx > -0.22) {
      float dxPos = max(dx, 0.04);
      float dz = uWidthA / 24.0;
      float sumC = 0.0;
      float sumS = 0.0;
      float dCdx = 0.0;
      float dSdx = 0.0;
      float dCdz = 0.0;
      float dSdz = 0.0;

      for (int j = 0; j < 24; j++) {
        float zs = -halfA + (float(j) + 0.5) * dz;
        float dzz = xz.y - zs;
        float r = sqrt(dxPos * dxPos + dzz * dzz + 0.045);
        float cosT = dxPos / r;
        float sinT = dzz / r;
        float obliq = 0.50 * (1.0 + cosT);
        float ph = phi0 + uK1 * r - 0.78539816;
        float w = (obliq / sqrt(r + 0.08)) * dz;
        float cp = cos(ph);
        float sp = sin(ph);

        sumC += w * cp;
        sumS += w * sp;

        float wkX = w * uK1 * cosT;
        float wkZ = w * uK1 * sinT;
        dCdx -= wkX * sp;
        dSdx += wkX * cp;
        dCdz -= wkZ * sp;
        dSdz += wkZ * cp;
      }

      float invSqrtL = 1.0 / sqrt(max(uLambda1, 0.35));
      float cP = cos(uPhase);
      float sP = sin(uPhase);

      slitH  = (sumC * cP + sumS * sP) * invSqrtL;
      slitDx = (dCdx * cP + dSdx * sP) * invSqrtL;
      slitDz = (dCdz * cP + dSdz * sP) * invSqrtL;
    }

    if (uMode == 1) {
      // Mode 1: Solid Obstacle of width a -> Babinet's Principle: psi_obs = psi_inc - psi_slit
      float inBlock = 1.0 - smoothstep(halfA - 0.08, halfA + 0.08, abs(xz.y));
      float refDecay = 0.32 * inBlock * exp(-0.18 * max(0.0, -dx));
      float phLR = phi0 - uK1 * dx - uPhase;
      float leftH = (incC + refDecay * cos(phLR)) * 0.90;
      float leftDx = (-uK1 * incS + refDecay * uK1 * sin(phLR)) * 0.90;

      // Exact near-field boundary right behind the obstacle transitioning smoothly to Babinet field
      float nearH = incC * (1.0 - inBlock);
      float nearDx = -uK1 * incS * (1.0 - inBlock);

      float rawBabH = incC - slitH;
      float rawBabDx = -uK1 * incS - slitDx;
      float rawBabDz = -slitDz;

      float denom = 1.0 + 0.14 * abs(rawBabH);
      float invD2 = 1.0 / (denom * denom);
      float babH = rawBabH / denom;
      float babDx = rawBabDx * invD2;
      float babDz = rawBabDz * invD2;

      float tBab = smoothstep(0.08, 0.45, dx);
      float rightH = mix(nearH, babH, tBab) * 0.92;
      float rightDx = mix(nearDx, babDx, tBab) * 0.92;
      float rightDz = mix(0.0, babDz, tBab) * 0.92;

      float tRight = smoothstep(-0.14, 0.16, dx);
      float solidMask = inBlock * (1.0 - smoothstep(0.14, 0.24, abs(dx)));
      float m = (1.0 - solidMask) * edgeDamp;

      return vec3(
        mix(leftH, rightH, tRight) * m,
        mix(leftDx, rightDx, tRight) * m,
        mix(0.0, rightDz, tRight) * m
      );
    }

    // Mode 0 (Single Gap) & Mode 2 (Harbour Breakwater): Huygens-Fresnel Aperture Diffraction
    float wallMask = smoothstep(halfA - 0.12, halfA + 0.22, abs(xz.y));
    float refStrength = (uMode == 2) ? 0.18 : 0.26;
    float refDecay = refStrength * wallMask * exp(-0.15 * max(0.0, -dx));
    float phLR = phi0 - uK1 * dx - uPhase;
    float leftH = (incC + refDecay * cos(phLR)) * 0.90;
    float leftDx = (-uK1 * incS + refDecay * uK1 * sin(phLR)) * 0.90;

    // Gentle visibility boost for very narrow apertures so circular wavelets remain crisp
    float aOverL = uWidthA / max(uLambda1, 0.35);
    float boost = 1.0 + 0.58 / (0.45 + aOverL);
    float rawH = slitH * boost;
    float denom = 1.0 + 0.24 * abs(rawH);
    float invD2 = 1.0 / (denom * denom);
    float diffH = rawH / denom;
    float diffDx = (slitDx * boost) * invD2;
    float diffDz = (slitDz * boost) * invD2;

    float inGap = 1.0 - smoothstep(halfA - 0.06, halfA + 0.08, abs(xz.y));
    float tRight = smoothstep(-0.12, 0.24, dx);
    float wallHalfT = (uMode == 2) ? 0.24 : 0.13;
    float inWall = (1.0 - inGap) * (1.0 - smoothstep(wallHalfT, wallHalfT + 0.10, abs(dx)));
    float m = (1.0 - inWall) * edgeDamp;

    return vec3(
      mix(leftH, diffH, tRight) * m,
      mix(leftDx, diffDx, tRight) * m,
      mix(0.0, diffDz, tRight) * m
    );
  }
`;

const WATER_VERTEX_SHADER = /* glsl */ `
  ${GLSL_DIFF_FUNCTIONS}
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
  ${GLSL_DIFF_FUNCTIONS}
  varying vec2 vTankXZ;
  varying vec3 vWorldPos;

  void main() {
    vec3 wg = evalWaveAndGrad(vTankXZ);
    float h = wg.x;
    float dhdx = wg.y;
    float dhdz = wg.z;

    vec3 N = normalize(vec3(-dhdx * uWaveAmp * 1.48, 1.0, -dhdz * uWaveAmp * 1.48));
    vec3 V = normalize(cameraPosition - vWorldPos);
    vec3 L1 = normalize(vec3(0.24, 0.94, 0.22));
    vec3 L2 = normalize(vec3(-0.40, 0.76, -0.50));

    float diff1 = max(dot(N, L1), 0.0);
    float spec1 = pow(max(dot(N, normalize(L1 + V)), 0.0), 64.0);
    float spec2 = pow(max(dot(N, normalize(L2 + V)), 0.0), 28.0);
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);

    float t = clamp(h * 0.5 + 0.5, 0.0, 1.0);
    // Harbour mode gets rich coastal teal-sapphire water tint
    vec3 troughCol = (uMode == 2) ? vec3(0.014, 0.095, 0.185) : vec3(0.018, 0.075, 0.200);
    vec3 midCol    = (uMode == 2) ? vec3(0.032, 0.285, 0.420) : vec3(0.045, 0.245, 0.465);
    vec3 crestCol  = (uMode == 2) ? vec3(0.24,  0.84,  0.90)  : vec3(0.22,  0.78,  0.98);

    vec3 baseCol = mix(troughCol, midCol, smoothstep(0.0, 0.55, t));
    baseCol = mix(baseCol, crestCol, smoothstep(0.46, 0.96, t));

    float caustic = pow(t, 2.8) * 0.56 + smoothstep(0.54, 0.98, h) * 0.52;
    vec3 col = baseCol * (0.70 + 0.44 * diff1)
             + vec3(0.80, 0.98, 1.0) * caustic
             + vec3(0.90, 0.98, 1.0) * spec1 * 0.70
             + vec3(0.32, 0.85, 1.0) * spec2 * 0.30
             + vec3(0.22, 0.74, 0.96) * fresnel * 0.28;

    float rimFade = (1.0 - smoothstep(6.26, 6.50, abs(vTankXZ.x)))
                  * (1.0 - smoothstep(4.52, 4.75, abs(vTankXZ.y)));
    col *= (0.74 + 0.26 * rimFade);

    gl_FragColor = vec4(col, 0.85);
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
  ${GLSL_DIFF_FUNCTIONS}
  varying vec2 vTankXZ;

  void main() {
    vec3 wg = evalWaveAndGrad(vTankXZ);
    float h = wg.x;

    float crestBright = smoothstep(0.14, 0.90, h);
    float troughDark  = smoothstep(-0.12, -0.86, h);
    float lum = 0.72 + 0.28 * crestBright - 0.38 * troughDark;
    vec3 col = vec3(0.86, 0.93, 0.98) * lum + vec3(0.14, 0.22, 0.26) * pow(crestBright, 2.2);

    // Barrier shadow on screen
    float dx = vTankXZ.x - (-1.60);
    float halfA = 0.5 * uWidthA;
    float inGap = 1.0 - smoothstep(halfA - 0.04, halfA + 0.04, abs(vTankXZ.y));
    float barMask = (uMode == 1)
      ? inGap * (1.0 - smoothstep(0.14, 0.22, abs(dx)))
      : (1.0 - inGap) * (1.0 - smoothstep(0.14, 0.22, abs(dx)));
    col = mix(col, vec3(0.16, 0.22, 0.30), barMask * 0.85);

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
const _upY = new THREE.Vector3(0, 1, 0);
const _tmpDir = new THREE.Vector3();
const _tmpA = new THREE.Vector3();
const _tmpB = new THREE.Vector3();

function computePhysics(params) {
  const mode = params.mode || 'gap';
  const freq = clamp(Number(params.freq) || 2.0, 1.0, 4.0);
  const widthA = clamp(Number(params.widthA) || 1.6, 0.6, 5.0);
  const showEnvelope = Boolean(params.showEnvelope);
  const paused = Boolean(params.paused);

  const v = V_DEEP;
  const lambda = v / freq;
  const k1 = (2 * Math.PI) / lambda;
  const ratio = widthA / lambda;
  const sinTheta1 = clamp(lambda / widthA, 0.04, 1.0);
  const spreadRad = Math.asin(sinTheta1);
  const spreadDeg = radToDeg(spreadRad);

  let strengthText = 'Weak Diffraction (a ≫ λ)';
  let strengthTone = 'info';
  if (ratio <= 1.2) {
    strengthText = 'Strong Diffraction (a ≲ λ)';
    strengthTone = 'good';
  } else if (ratio <= 2.4) {
    strengthText = 'Moderate Diffraction (a ~ 2λ)';
    strengthTone = 'warn';
  }

  return {
    mode,
    freq,
    widthA,
    showEnvelope,
    paused,
    v,
    lambda,
    k1,
    ratio,
    sinTheta1,
    spreadRad,
    spreadDeg,
    strengthText,
    strengthTone,
  };
}

function createCaliperBracket(colorHex, tickHalf = 0.22) {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.96,
    toneMapped: false,
    depthTest: false,
  });
  const mainBar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 8), mat);
  const tickA = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, tickHalf * 2, 8), mat);
  const tickB = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, tickHalf * 2, 8), mat);
  mainBar.renderOrder = 18;
  tickA.renderOrder = 18;
  tickB.renderOrder = 18;
  group.add(mainBar, tickA, tickB);

  const perp = new THREE.Vector3();
  group.setSpan = (p1, p2) => {
    _tmpDir.subVectors(p2, p1);
    const len = _tmpDir.length();
    if (len < 0.1) {
      group.visible = false;
      return;
    }
    group.visible = true;
    _tmpDir.divideScalar(len);
    perp.set(-_tmpDir.z, 0, _tmpDir.x).normalize();

    mainBar.position.copy(p1).addScaledVector(_tmpDir, len * 0.5);
    mainBar.scale.set(1, len, 1);
    mainBar.quaternion.setFromUnitVectors(_upY, _tmpDir);
    tickA.position.copy(p1);
    tickA.quaternion.setFromUnitVectors(_upY, perp);
    tickB.position.copy(p2);
    tickB.quaternion.setFromUnitVectors(_upY, perp);
  };
  return group;
}

function buildTankHardware() {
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

  const screenBase = new THREE.Mesh(
    new THREE.BoxGeometry(TANK_W + 2.2, 0.14, TANK_D + 1.8),
    frameMat
  );
  screenBase.position.set(0, SCREEN_Y - 0.08, 0);
  group.add(screenBase);

  const legH = BOTTOM_Y - SCREEN_Y;
  const legGeom = new THREE.CylinderGeometry(0.14, 0.16, legH, 16);
  const legCoords = [
    [-HALF_W - 0.12, -HALF_D - 0.12],
    [HALF_W + 0.12, -HALF_D - 0.12],
    [-HALF_W - 0.12, HALF_D + 0.12],
    [HALF_W + 0.12, HALF_D + 0.12],
  ];
  for (const [lx, lz] of legCoords) {
    const leg = new THREE.Mesh(legGeom, trimMat);
    leg.position.set(lx, SCREEN_Y + legH / 2, lz);
    group.add(leg);
  }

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

  const spongeH = WATER_Y - BOTTOM_Y + 0.05;
  const rightBeach = new THREE.Mesh(new THREE.BoxGeometry(0.16, spongeH, TANK_D - 0.22), spongeMat);
  rightBeach.position.set(HALF_W - 0.09, BOTTOM_Y + spongeH / 2, 0);
  const topBeach = new THREE.Mesh(new THREE.BoxGeometry(TANK_W - 0.28, spongeH, 0.14), spongeMat);
  topBeach.position.set(0, BOTTOM_Y + spongeH / 2, -(HALF_D - 0.08));
  const botBeach = new THREE.Mesh(new THREE.BoxGeometry(TANK_W - 0.28, spongeH, 0.14), spongeMat);
  botBeach.position.set(0, BOTTOM_Y + spongeH / 2, HALF_D - 0.08);
  group.add(rightBeach, topBeach, botBeach);

  // Vibrating left dipper paddle
  const bridgeBar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, TANK_D + 0.62), frameMat);
  bridgeBar.position.set(X_PADDLE - 0.14, WALL_TOP_Y + 0.62, 0);
  group.add(bridgeBar);
  for (const sign of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.60, 0.18), frameMat);
    leg.position.set(X_PADDLE - 0.14, WALL_TOP_Y + 0.34, sign * (HALF_D + 0.14));
    group.add(leg);
  }
  const motorBox = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.60), frameMat);
  motorBox.position.set(X_PADDLE - 0.16, WALL_TOP_Y + 0.84, 0);
  group.add(motorBox);

  const camWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 18), alumMat);
  camWheel.rotation.z = Math.PI / 2;
  camWheel.position.set(X_PADDLE + 0.12, WALL_TOP_Y + 0.82, 0.34);
  group.add(camWheel);

  const dipperGroup = new THREE.Group();
  dipperGroup.position.set(X_PADDLE, WATER_Y, 0);
  const dipperBar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, TANK_D - 0.36), alumMat);
  dipperBar.position.set(0, 0.04, 0);
  dipperGroup.add(dipperBar);
  const dipperGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.04, 0.05, TANK_D - 0.40),
    new THREE.MeshBasicMaterial({ color: 0x7dd3fc, toneMapped: false })
  );
  dipperGlow.position.set(0.085, 0.01, 0);
  dipperGroup.add(dipperGlow);
  const rodLen = WALL_TOP_Y + 0.58 - WATER_Y;
  const rodGeom = new THREE.CylinderGeometry(0.04, 0.04, rodLen, 10);
  for (const rz of [-2.4, 2.4]) {
    const rod = new THREE.Mesh(rodGeom, alumMat);
    rod.position.set(0, rodLen / 2 + 0.06, rz);
    dipperGroup.add(rod);
  }
  group.add(dipperGroup);

  return { group, dipperGroup, camWheel };
}

function buildHarbourInserts() {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.88, metalness: 0.08 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.72, metalness: 0.12 });
  const redBeaconMat = makeEmissiveMat(0xf43f5e, 1.3, 0.2);
  const greenBeaconMat = makeEmissiveMat(0x10b981, 1.3, 0.2);

  const pierH = WATER_Y - BOTTOM_Y + 0.46;
  const pierY = BOTTOM_Y + pierH / 2;

  const makePier = (beaconMat) => {
    const pGroup = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, pierH, 1.0), stoneMat);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.10, 1.0), capMat);
    cap.position.y = pierH / 2 + 0.04;
    pGroup.add(body, cap);

    // Lighthouse tower mounted cleanly at the inner harbour mouth tip (positioned dynamically)
    const tower = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.15, 0.58, 14), capMat);
    shaft.position.y = pierH / 2 + 0.34;
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.10, 14, 14), beaconMat);
    lamp.position.y = pierH / 2 + 0.68;
    tower.add(shaft, lamp);
    return { pGroup, body, cap, tower };
  };

  const northPier = makePier(greenBeaconMat);
  const southPier = makePier(redBeaconMat);
  northPier.pGroup.position.set(X_SLIT, pierY, 0);
  southPier.pGroup.position.set(X_SLIT, pierY, 0);
  northPier.tower.position.set(X_SLIT, pierY, 0);
  southPier.tower.position.set(X_SLIT, pierY, 0);
  group.add(northPier.pGroup, southPier.pGroup, northPier.tower, southPier.tower);

  // Miniature moored boats inside the sheltered harbour basin (bob based on local wave amplitude!)
  const boatHullMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.38, metalness: 0.12 });
  const boatCabinMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.35, metalness: 0.2 });
  const buoyMat = makeEmissiveMat(0xfbbf24, 0.85, 0.3);

  const boats = [];
  const boatCoords = [
    { x: 2.2, z: -2.9 },
    { x: 3.4, z: 2.8 },
    { x: 4.1, z: -0.4 },
  ];
  for (const bc of boatCoords) {
    const bGroup = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.28), boatHullMat);
    const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.20), boatCabinMat);
    cabin.position.set(-0.04, 0.14, 0);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.36, 8), capMat);
    mast.position.set(0.12, 0.24, 0);
    const light = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 10), buoyMat);
    light.position.set(0.12, 0.44, 0);
    bGroup.add(hull, cabin, mast, light);
    bGroup.position.set(bc.x, WATER_Y + 0.05, bc.z);
    group.add(bGroup);
    boats.push({ mesh: bGroup, x: bc.x, z: bc.z });
  }

  return { group, northPier, southPier, boats };
}

function updateHUD(ui, phys) {
  if (!ui?.setHUD) return;
  const { mode, freq, widthA, v, lambda, ratio, spreadDeg, strengthText, strengthTone, paused } = phys;

  const modeNoun =
    mode === 'gap' ? 'Gap Width a' : mode === 'obstacle' ? 'Obstacle Width a' : 'Harbour Mouth a';
  const noteMap = {
    gap: `Wave speed v (${v.toFixed(1)} cm/s), frequency f (${freq.toFixed(1)} Hz), and wavelength λ (${lambda.toFixed(2)} cm) remain completely UNCHANGED after passing through the gap!`,
    obstacle: `Plane waves wrap around both edges of the solid block into the geometric shadow. Narrow blocks (a ≲ λ) leave almost no shadow; wide blocks (a ≫ λ) cast a long calm shadow.`,
    harbour: `Coastal breakwaters use narrow entrances (a ≲ λ or angled walls) so energy spreads over a wide angle, keeping moored boats in the corners calm while speed & λ stay constant.`,
  };

  ui.setHUD({
    formulaLatex: '\\sin\\theta_1 \\approx \\frac{\\lambda}{a}, \\quad v = f\\lambda = \\text{const.}',
    formulaText: 'sin θ₁ ≈ λ / a,  v = f λ = const.',
    badge: { text: strengthText, tone: strengthTone },
    metrics: [
      { label: 'Wavelength λ', value: `${lambda.toFixed(2)} cm`, tone: 'accent' },
      { label: modeNoun, value: `${widthA.toFixed(2)} cm`, tone: 'amber' },
      { label: 'Ratio a / λ', value: ratio.toFixed(2), tone: ratio <= 1.2 ? 'emerald' : 'accent' },
      { label: 'Spread θ₁', value: ratio <= 1.0 ? '90° (Circular)' : `${spreadDeg.toFixed(1)}°`, tone: 'emerald' },
      { label: 'Speed v', value: `${v.toFixed(1)} cm/s` },
      { label: 'Freq f', value: `${freq.toFixed(1)} Hz` },
    ],
    note: noteMap[mode] + (paused ? ' [Wavefronts frozen for direct wavelength comparison.]' : ''),
  });
}

function updateGraph(ui, phys) {
  if (!ui?.setGraph) return;
  const { widthA, lambda, ratio, spreadDeg } = phys;

  // Mode 1: Angular Fraunhofer diffraction intensity I(θ)/I₀ = sinc²(π a sinθ / λ)
  const profilePts = [];
  for (let i = -60; i <= 60; i += 1) {
    const rad = (i * Math.PI) / 180;
    const beta = (Math.PI * widthA * Math.sin(rad)) / Math.max(lambda, 0.01);
    const val = Math.abs(beta) < 1e-4 ? 1.0 : Math.pow(Math.sin(beta) / beta, 2);
    profilePts.push({ x: i, y: val });
  }

  const guides = [];
  if (lambda / widthA < 0.866) {
    const t1 = radToDeg(Math.asin(lambda / widthA));
    guides.push({ x: t1, label: `+θ₁ (${t1.toFixed(0)}°)`, color: '#fbbf24', dash: [4, 3] });
    guides.push({ x: -t1, label: `−θ₁`, color: '#fbbf24', dash: [4, 3] });
  }

  // Mode 2: Diffraction spread angle θ₁ vs a / λ
  const spreadPts = [];
  for (let i = 0; i <= 60; i += 1) {
    const r = 0.3 + (i / 60) * 4.7;
    const deg = radToDeg(Math.asin(clamp(1 / r, 0, 1)));
    spreadPts.push({ x: r, y: deg });
  }

  ui.setGraph({
    modes: [
      {
        tabLabel: 'Intensity I(θ)',
        title: 'Angular Diffraction Intensity Profile',
        subtitle: `I(θ)/I₀ = sinc²(π a sin θ / λ)   (a / λ = ${ratio.toFixed(2)})`,
        xLabel: 'Diffraction Angle θ (°)',
        yLabel: 'Relative Intensity I / I₀',
        xMin: -60,
        xMax: 60,
        yMin: 0,
        yMax: 1.1,
        xTicks: 6,
        yTicks: 4,
        formatX: (v) => `${v.toFixed(0)}°`,
        formatY: (v) => v.toFixed(1),
        series: [
          {
            points: profilePts,
            color: '#38bdf8',
            width: 2.1,
            fill: 'rgba(56, 189, 248, 0.16)',
          },
        ],
        guides,
        badgeText: ratio <= 1.0 ? 'Broad Circular Spread' : `First Min θ₁ = ±${spreadDeg.toFixed(1)}°`,
      },
      {
        tabLabel: 'Spread θ₁ vs a/λ',
        title: 'Diffraction Spread Angle vs Ratio a / λ',
        subtitle: 'Narrower gap (smaller a/λ) causes stronger angular spreading',
        xLabel: 'Aperture-to-Wavelength Ratio a / λ',
        yLabel: 'Spread Half-Angle θ₁ (°)',
        xMin: 0.3,
        xMax: 5.0,
        yMin: 0,
        yMax: 95,
        xTicks: 5,
        yTicks: 5,
        formatX: (v) => v.toFixed(1),
        formatY: (v) => `${v.toFixed(0)}°`,
        guides: [{ x: 1.0, label: 'a = λ', color: '#34d399', dash: [4, 3] }],
        series: [{ points: spreadPts, color: '#34d399', width: 2.1 }],
        currentPoint: { x: clamp(ratio, 0.3, 5.0), y: spreadDeg, color: '#fbbf24' },
        badgeText: `Current: a/λ = ${ratio.toFixed(2)}`,
      },
    ],
  });
}

// ─── Experiment Module Export ────────────────────────────────────────
export default {
  id: 'rippleDiffraction',
  title: 'Ripple Tank II: Diffraction (Gaps & Obstacles)',
  shortTitle: 'Ripple Tank II: Diffraction',
  formulaPreview: 'a ≲ λ (Strong Spread)',
  description: 'Observe water waves spreading through a single gap, wrapping around a solid obstacle, or entering a coastal harbour breakwater.',
  benchChip: 'Ripple Tank: 13 × 9.5 cm',
  hideLabTable: true,
  sceneBackground: 0x0a1324,
  iconSvg: ICON_SVG,
  cameraPreset: {
    pos3D: [0.4, 11.5, 11.2],
    target3D: [0, 0.7, 0],
    view2D: 'top',
    orthoHeight: 12.2,
    target2D: [0, 0.7, 0],
  },
  defaultParams: {
    mode: 'gap',
    freq: 2.0,
    widthA: 1.6,
    showEnvelope: true,
    paused: false,
  },
  controls: [
    {
      type: 'segmented',
      key: 'mode',
      label: 'Diffraction Apparatus',
      options: [
        { value: 'gap', label: 'Single Gap' },
        { value: 'obstacle', label: 'Solid Obstacle' },
        { value: 'harbour', label: 'Harbour Breakwater' },
      ],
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
      hint: 'Lower frequency increases λ = v / f and strengthens diffraction',
    },
    {
      type: 'range',
      key: 'widthA',
      label: 'Gap / Obstacle Width a',
      min: 0.6,
      max: 5.0,
      step: 0.1,
      unit: 'cm',
      decimals: 1,
      hint: 'Drag the glowing amber jaw handle directly in the tank!',
    },
    {
      type: 'toggle',
      key: 'showEnvelope',
      label: 'Show Diffraction Envelope & Calipers',
    },
    {
      type: 'toggle',
      key: 'paused',
      label: 'Freeze Wavefronts',
    },
  ],

  init(parentGroup, ui) {
    const root = new THREE.Group();
    root.name = 'rippleDiffractionRoot';
    parentGroup.add(root);

    const hw = buildTankHardware();
    root.add(hw.group);

    const uniforms = {
      uMode: { value: 0 },
      uPhase: { value: 0 },
      uK1: { value: (2 * Math.PI) / 1.8 },
      uLambda1: { value: 1.8 },
      uWidthA: { value: 1.6 },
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

    // 1. Two-jaw metal slit barrier (Mode 0)
    const jawMat = makeMetalMat(0xcbd5e1, 0.24, 0.88);
    const barH = WATER_Y - BOTTOM_Y + 0.36;
    const barY = BOTTOM_Y + barH / 2;
    const gapGroup = new THREE.Group();
    const jawTop = new THREE.Mesh(new THREE.BoxGeometry(0.22, barH, 1.0), jawMat);
    const jawBot = new THREE.Mesh(new THREE.BoxGeometry(0.22, barH, 1.0), jawMat);
    jawTop.position.set(X_SLIT, barY, -3);
    jawBot.position.set(X_SLIT, barY, 3);
    gapGroup.add(jawTop, jawBot);
    root.add(gapGroup);

    // 2. Solid obstacle block (Mode 1)
    const obstacleMat = makeAnodizedMat(0x334155, 0.36, 0.72);
    const obstacleBlock = new THREE.Mesh(new THREE.BoxGeometry(0.34, barH, 1.0), obstacleMat);
    obstacleBlock.position.set(X_SLIT, barY, 0);
    const obsTrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.36, 0.06, 1.0),
      makeEmissiveMat(0xfbbf24, 0.6, 0.3)
    );
    obsTrim.position.y = barH / 2 + 0.02;
    obstacleBlock.add(obsTrim);
    root.add(obstacleBlock);

    // 3. Coastal harbour breakwater & boats (Mode 2)
    const harbour = buildHarbourInserts();
    root.add(harbour.group);

    // 4. Draggable jaw / obstacle edge handle (adjusts widthA!)
    const dragHandle = createDragHandle(0xfbbf24, 0.28);
    dragHandle.position.set(X_SLIT, OVERLAY_Y + 0.16, 0.8);
    root.add(dragHandle);

    // 5. Envelope, geometric shadow lines, and calipers
    const overlayGroup = new THREE.Group();
    root.add(overlayGroup);

    const envTop = createDashedLine(new THREE.Vector3(), new THREE.Vector3(), 0x67e8f9, 0.26, 0.14, 0.92);
    const envBot = createDashedLine(new THREE.Vector3(), new THREE.Vector3(), 0x67e8f9, 0.26, 0.14, 0.92);
    const geomTop = createDashedLine(new THREE.Vector3(), new THREE.Vector3(), 0x94a3b8, 0.18, 0.18, 0.55);
    const geomBot = createDashedLine(new THREE.Vector3(), new THREE.Vector3(), 0x94a3b8, 0.18, 0.18, 0.55);
    const calWidth = createCaliperBracket(0xfbbf24);
    const calLambda = createCaliperBracket(0x38bdf8);
    overlayGroup.add(envTop, envBot, geomTop, geomBot, calWidth, calLambda);

    const labels = new Map();

    state = {
      root,
      ui,
      hw,
      uniforms,
      gapGroup,
      jawTop,
      jawBot,
      obstacleBlock,
      harbour,
      dragHandle,
      overlayGroup,
      envTop,
      envBot,
      geomTop,
      geomBot,
      calWidth,
      calLambda,
      labels,
      phys: computePhysics(this.defaultParams),
      phase: 0,
    };
  },

  update(params) {
    if (!state) return;
    const phys = computePhysics(params);
    state.phys = phys;

    const { mode, widthA, lambda, k1, spreadRad, showEnvelope } = phys;
    const modeIdx = mode === 'gap' ? 0 : mode === 'obstacle' ? 1 : 2;
    const halfA = widthA * 0.5;

    state.uniforms.uMode.value = modeIdx;
    state.uniforms.uK1.value = k1;
    state.uniforms.uLambda1.value = lambda;
    state.uniforms.uWidthA.value = widthA;

    // Position physical apparatus for selected mode
    state.gapGroup.visible = mode === 'gap';
    state.obstacleBlock.visible = mode === 'obstacle';
    state.harbour.group.visible = mode === 'harbour';

    const jawLen = Math.max(0.25, HALF_D - 0.06 - halfA);
    const jawCenterZ = halfA + jawLen * 0.5;

    if (mode === 'gap') {
      state.jawTop.scale.set(1, 1, jawLen);
      state.jawTop.position.z = -jawCenterZ;
      state.jawBot.scale.set(1, 1, jawLen);
      state.jawBot.position.z = jawCenterZ;
    } else if (mode === 'obstacle') {
      state.obstacleBlock.scale.set(1, 1, widthA);
    } else {
      state.harbour.northPier.pGroup.scale.set(1, 1, jawLen);
      state.harbour.northPier.pGroup.position.z = -jawCenterZ;
      state.harbour.northPier.tower.position.z = -(halfA + 0.22);

      state.harbour.southPier.pGroup.scale.set(1, 1, jawLen);
      state.harbour.southPier.pGroup.position.z = jawCenterZ;
      state.harbour.southPier.tower.position.z = halfA + 0.22;
    }

    // Keep draggable handle right at the front jaw/edge (z = +halfA)
    state.dragHandle.position.set(X_SLIT, OVERLAY_Y + 0.16, halfA);

    for (const spr of state.labels.values()) spr.visible = false;
    state.overlayGroup.visible = showEnvelope;

    if (showEnvelope) {
      // Geometric boundary lines extending downstream from ±halfA
      const xEnd = HALF_W - 0.3;
      state.geomTop.setEndpoints(
        new THREE.Vector3(X_SLIT, OVERLAY_Y, -halfA),
        new THREE.Vector3(xEnd, OVERLAY_Y, -halfA)
      );
      state.geomBot.setEndpoints(
        new THREE.Vector3(X_SLIT, OVERLAY_Y, halfA),
        new THREE.Vector3(xEnd, OVERLAY_Y, halfA)
      );

      // Primary diffraction spread rays at ±spreadRad
      const effAngle = Math.min(spreadRad, 1.28);
      const rayLen = 6.8;
      const dxR = Math.cos(effAngle) * rayLen;
      const dzR = Math.sin(effAngle) * rayLen;

      if (mode === 'obstacle') {
        // Wrapping rays bending INWARD into the shadow zone behind the obstacle
        const wrapLen = Math.min(rayLen, (halfA / Math.max(Math.sin(effAngle), 0.12)) * 1.15);
        const wdx = Math.min(xEnd - X_SLIT, Math.cos(effAngle) * wrapLen);
        const wdz = Math.sin(effAngle) * wrapLen;
        state.envTop.setEndpoints(
          new THREE.Vector3(X_SLIT, OVERLAY_Y, -halfA),
          new THREE.Vector3(X_SLIT + wdx, OVERLAY_Y, Math.min(0.4, -halfA + wdz))
        );
        state.envBot.setEndpoints(
          new THREE.Vector3(X_SLIT, OVERLAY_Y, halfA),
          new THREE.Vector3(X_SLIT + wdx, OVERLAY_Y, Math.max(-0.4, halfA - wdz))
        );
        setDynamicLabel(
          state.labels,
          state.overlayGroup,
          'shadowLbl',
          'Geometric Shadow & Wave Wrap',
          new THREE.Vector3(2.4, OVERLAY_Y + 0.34, 0),
          { color: '#67e8f9', scale: 0.0095 }
        );
      } else {
        // Spreading rays flaring OUTWARD from the gap/harbour entrance edges
        const endX = Math.min(xEnd, X_SLIT + dxR);
        const scaleT = (endX - X_SLIT) / Math.max(dxR, 0.01);
        const topZ = clamp(-halfA - dzR * scaleT, -HALF_D + 0.15, HALF_D - 0.15);
        const botZ = clamp(halfA + dzR * scaleT, -HALF_D + 0.15, HALF_D - 0.15);
        state.envTop.setEndpoints(
          new THREE.Vector3(X_SLIT, OVERLAY_Y, -halfA),
          new THREE.Vector3(endX, OVERLAY_Y, topZ)
        );
        state.envBot.setEndpoints(
          new THREE.Vector3(X_SLIT, OVERLAY_Y, halfA),
          new THREE.Vector3(endX, OVERLAY_Y, botZ)
        );
        setDynamicLabel(
          state.labels,
          state.overlayGroup,
          'spreadLbl',
          mode === 'harbour' ? 'Sheltered Harbour Basin' : `Spread Envelope ±${phys.spreadDeg.toFixed(0)}°`,
          new THREE.Vector3(2.8, OVERLAY_Y + 0.34, mode === 'harbour' ? -3.4 : 0),
          { color: '#67e8f9', scale: 0.0095 }
        );
      }

      // Caliper bracket for width a
      _tmpA.set(X_SLIT - 0.55, OVERLAY_Y, -halfA);
      _tmpB.set(X_SLIT - 0.55, OVERLAY_Y, halfA);
      state.calWidth.setSpan(_tmpA, _tmpB);
      setDynamicLabel(
        state.labels,
        state.overlayGroup,
        'widthLbl',
        `a = ${widthA.toFixed(1)} cm`,
        new THREE.Vector3(X_SLIT - 1.55, OVERLAY_Y + 0.36, 0),
        { color: '#fde68a', scale: 0.0095 }
      );

      // Caliper bracket for incoming wavelength λ
      const lx0 = -5.1;
      const lz = 3.55;
      _tmpA.set(lx0, OVERLAY_Y, lz);
      _tmpB.set(lx0 + lambda, OVERLAY_Y, lz);
      state.calLambda.setSpan(_tmpA, _tmpB);
      setDynamicLabel(
        state.labels,
        state.overlayGroup,
        'lamLbl',
        `λ = ${lambda.toFixed(2)} cm`,
        new THREE.Vector3(lx0 + lambda * 0.5, OVERLAY_Y + 0.36, lz + 0.45),
        { color: '#7dd3fc', scale: 0.0095 }
      );
    }

    updateHUD(state.ui, phys);
    updateGraph(state.ui, phys);
  },

  tick(elapsed, dt) {
    if (!state) return;
    const safeDt = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 0.05) : 0;
    const { paused, freq, k1, mode, widthA, lambda } = state.phys;

    if (!paused) {
      state.phase += safeDt * 2 * Math.PI * freq;
    }
    state.uniforms.uPhase.value = state.phase;

    const paddlePhase = k1 * X_PADDLE - state.phase;
    state.hw.dipperGroup.position.y = WATER_Y + Math.cos(paddlePhase) * WAVE_AMP_3D * 0.95;
    state.hw.camWheel.rotation.x = state.phase;

    // Gentle pulse on draggable jaw handle
    const pulse = 1.0 + 0.08 * Math.sin(elapsed * 4.0);
    state.dragHandle.scale.setScalar(pulse);

    // Animate moored harbour boats based on angular diffraction amplitude at each boat's position!
    if (mode === 'harbour') {
      for (const b of state.harbour.boats) {
        const dx = b.x - X_SLIT;
        const r = Math.hypot(dx, b.z);
        const sinTheta = b.z / Math.max(r, 0.1);
        const beta = (Math.PI * widthA * sinTheta) / Math.max(lambda, 0.1);
        const sinc = Math.abs(beta) < 1e-4 ? 1.0 : Math.abs(Math.sin(beta) / beta);
        const localAmp = clamp(sinc * (1.2 / Math.sqrt(r + 0.4)), 0.06, 1.0) * WAVE_AMP_3D;
        const ph = k1 * (X_SLIT + r) - state.phase;
        b.mesh.position.y = WATER_Y + 0.05 + Math.cos(ph) * localAmp;
        b.mesh.rotation.z = -Math.sin(ph) * localAmp * 1.4;
        b.mesh.rotation.x = Math.cos(ph * 0.7) * localAmp * 0.8;
      }
    }
  },

  getDragHandles() {
    if (!state) return [];
    return [
      {
        id: 'widthHandle',
        object: state.dragHandle,
        plane: 'xz',
        cursor: 'ns-resize',
      },
    ];
  },

  onDrag(handleId, worldPos) {
    if (!state || handleId !== 'widthHandle') return;
    const rawA = clamp(Math.abs(worldPos.z) * 2.0, 0.6, 5.0);
    const snapped = Math.round(rawA * 10) / 10;
    state.ui.setParams({ widthA: snapped });
  },

  dispose(parentGroup) {
    if (!state) return;
    state.ui?.audio?.silence();
    parentGroup.remove(state.root);
    disposeObject3D(state.root);
    state = null;
  },
};
