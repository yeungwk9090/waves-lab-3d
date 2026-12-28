import * as THREE from 'three';
import {
  degToRad,
  radToDeg,
  clamp,
  makeAnodizedMat,
  makeMetalMat,
  makeEmissiveMat,
  createArrow3D,
  createDashedLine,
  setDynamicLabel,
  disposeObject3D,
} from '../utils/waveMath.js';

// ─── Tank & Wave Constants (1 world unit = 1 cm) ─────────────────────
const TANK_W = 13.0;
const TANK_D = 9.5;
const HALF_W = TANK_W / 2; // 6.5 cm
const HALF_D = TANK_D / 2; // 4.75 cm

const SCREEN_Y = -1.12; // White caustic projection screen on bench below tank
const BOTTOM_Y = 0.56;  // Glass bottom of ripple tank
const WATER_Y = 1.08;   // Water surface level
const WALL_TOP_Y = 1.54;
const OVERLAY_Y = 1.36;

const V_DEEP = 3.6; // Deep-water wave speed (cm/s)
const X_PADDLE = -6.22;
const X_REFLECT = 1.60;

// Parabolic curved barrier geometry
const CURVE_HALF_Z = 3.85;
const F_CURVE = 2.60;       // Focal length = 2.60 cm
const X_CONCAVE_V = 3.80;   // Concave vertex (Real focus F at x = 1.20)
const X_CONVEX_V = 1.20;    // Convex vertex (Virtual focus F' at x = 3.80)

const WAVE_SEG_X = 136;
const WAVE_SEG_Z = 104;
const WAVE_AMP_3D = 0.145;
const ARC_SEGMENTS = 32;

const ICON_SVG = `<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d="M2.2 4.2V13.8" stroke="#94a3b8" />
  <path d="M5.2 4.2V13.8" stroke="#38bdf8" />
  <path d="M8.2 4.2L10.8 13.8" stroke="rgba(148, 163, 184, 0.55)" stroke-dasharray="1.8 1.6" />
  <path d="M9.6 5.0L11.9 13.0" stroke="#67e8f9" />
  <path d="M12.3 4.6L14.5 12.6" stroke="#34d399" />
  <path d="M14.8 4.4L16.3 10.2" stroke="#34d399" />
</svg>`;

const COLORS = Object.freeze({
  incident: 0xfbbf24,
  refracted: 0x34d399,
  reflected: 0x34d399,
  normal: 0xcbd5e1,
  cyan: 0x38bdf8,
  virtual: 0xf472b6,
});

// ─── Shared GLSL Wave Evaluator ──────────────────────────────────────
const GLSL_WAVE_FUNCTIONS = /* glsl */ `
  uniform int uMode;
  uniform float uPhase;
  uniform float uK1;
  uniform float uLambda1;
  uniform float uN;
  uniform float uAlpha;
  uniform float uWaveAmp;
  uniform vec2 uRefU;

  // Returns vec3(height, dh/dx, dh/dz) for modes 0..3
  vec3 evalWaveAndGrad(vec2 xz) {
    float edgeDamp = smoothstep(-6.50, -6.10, xz.x)
                   * (1.0 - smoothstep(6.16, 6.50, xz.x))
                   * (1.0 - smoothstep(4.40, 4.75, abs(xz.y)));

    if (uMode == 0) {
      // Mode 0: Deep -> Shallow Refraction across x*cos(a) - z*sin(a) = 0
      float ca = cos(uAlpha);
      float sa = sin(uAlpha);
      float s = xz.x * ca - xz.y * sa;
      float u = xz.x * sa + xz.y * ca;
      float sinT2 = clamp(sa / max(uN, 1.0), 0.0, 0.999);
      float cosT2 = sqrt(max(0.0, 1.0 - sinT2 * sinT2));

      float k1n = uK1 * ca;
      float k2n = uN * uK1 * cosT2;
      float kTan = uK1 * sa;

      float shallowMask = smoothstep(-0.055, 0.055, s);
      float kn = mix(k1n, k2n, shallowMask);
      float phi = kTan * u + kn * s;
      float amp = mix(1.0, 0.94, shallowMask) * edgeDamp;

      float c = cos(phi - uPhase);
      float sn = sin(phi - uPhase);
      float dphiDx = kTan * sa + kn * ca;
      float dphiDz = kTan * ca - kn * sa;
      return vec3(amp * c, -amp * sn * dphiDx, -amp * sn * dphiDz);
    }

    if (uMode == 1) {
      // Mode 1: Flat Angled Metal Mirror Reflection
      float ca = cos(uAlpha);
      float sa = sin(uAlpha);
      float dx = xz.x - 1.60;
      float s = dx * ca - xz.y * sa;
      float u = dx * sa + xz.y * ca;

      float kTan = uK1 * sa;
      float kNorm = uK1 * ca;
      float phiInc = uK1 * xz.x;
      float phiRef = uK1 * 1.60 + kTan * u - kNorm * s;

      float tanA = sa / max(ca, 0.001);
      float u0 = u + s * tanA;
      float refFootprint = smoothstep(uRefU.x - 0.50, uRefU.x + 0.30, u0)
                         * (1.0 - smoothstep(uRefU.y - 0.30, uRefU.y + 0.50, u0));

      float frontMask = (1.0 - smoothstep(-0.08, 0.08, s)) * 0.65 * edgeDamp;
      float rAmp = 0.86 * exp(-0.025 * max(0.0, -s)) * refFootprint;

      float incC = cos(phiInc - uPhase);
      float incS = sin(phiInc - uPhase);
      float refC = cos(phiRef - uPhase);
      float refS = sin(phiRef - uPhase);

      float kRefX = -uK1 * cos(2.0 * uAlpha);
      float kRefZ =  uK1 * sin(2.0 * uAlpha);

      float h = frontMask * (incC + rAmp * refC);
      float dhdx = frontMask * (-uK1 * incS - rAmp * refS * kRefX);
      float dhdz = frontMask * (-rAmp * refS * kRefZ);
      return vec3(h, dhdx, dhdz);
    }

    // Mode 2 (Concave Focus) & Mode 3 (Convex Diverge):
    // 24-element Huygens-Fresnel reflection along exact parabolic metal reflector
    float isConcave = (uMode == 2) ? 1.0 : 0.0;
    float zClamped = clamp(xz.y, -3.85, 3.85);
    float xBConcave = 3.80 - (zClamped * zClamped) / (4.0 * 2.60);
    float xBConvex  = 1.20 + (zClamped * zClamped) / (4.0 * 2.60);
    float xBarrier = mix(xBConvex, xBConcave, isConcave);

    // Mask behind the physical curved barrier (within its z-aperture)
    float inAperture = 1.0 - smoothstep(3.75, 4.05, abs(xz.y));
    float behindBarrier = smoothstep(xBarrier - 0.08, xBarrier + 0.14, xz.x) * inAperture;
    float frontMask = (1.0 - behindBarrier) * edgeDamp;

    float incC = cos(uK1 * xz.x - uPhase);
    float incS = sin(uK1 * xz.x - uPhase);

    float sumC = 0.0;
    float sumS = 0.0;
    float dCdx = 0.0;
    float dSdx = 0.0;
    float dCdz = 0.0;
    float dSdz = 0.0;

    float dz = (2.0 * 3.85) / 24.0;
    float cP = cos(uPhase);
    float sP = sin(uPhase);

    if (frontMask > 0.01) {
      for (int j = 0; j < 24; j++) {
        float zj = -3.85 + (float(j) + 0.5) * dz;
        float xj = mix(
          1.20 + (zj * zj) / (4.0 * 2.60),
          3.80 - (zj * zj) / (4.0 * 2.60),
          isConcave
        );
        // Outward mirror normal (facing incoming wave from -x)
        float nz = mix(zj / (2.0 * 2.60), -zj / (2.0 * 2.60), isConcave);
        vec2 nrm = normalize(vec2(-1.0, nz));

        vec2 dVec = xz - vec2(xj, zj);
        float r = sqrt(dot(dVec, dVec) + 0.06);
        vec2 uDir = dVec / r;
        float cosT = max(0.0, dot(uDir, nrm));
        float obliq = 0.25 + 0.75 * cosT;
        float w = (obliq / sqrt(r + 0.28)) * dz;

        float ph = uK1 * (xj + r) - 0.78539816;
        float cp = cos(ph);
        float sp = sin(ph);

        sumC += w * cp;
        sumS += w * sp;

        float wkX = w * uK1 * uDir.x;
        float wkZ = w * uK1 * uDir.y;
        dCdx -= wkX * sp;
        dSdx += wkX * cp;
        dCdz -= wkZ * sp;
        dSdz += wkZ * cp;
      }
    }

    float scale = 0.92 / sqrt(max(uLambda1, 0.4));
    float rawRef = (sumC * cP + sumS * sP) * scale;
    float dRefDx = (dCdx * cP + dSdx * sP) * scale;
    float dRefDz = (dCdz * cP + dSdz * sP) * scale;

    float denom = 1.0 + 0.34 * abs(rawRef);
    float invD2 = 1.0 / (denom * denom);
    float refH = rawRef / denom;
    float refDx = dRefDx * invD2;
    float refDz = dRefDz * invD2;

    float incWeight = 0.46;
    float refWeight = 0.88;

    float h = frontMask * (incWeight * incC + refWeight * refH);
    float dhdx = frontMask * (-incWeight * uK1 * incS + refWeight * refDx);
    float dhdz = frontMask * (refWeight * refDz);
    return vec3(h, dhdx, dhdz);
  }
`;

const WATER_VERTEX_SHADER = /* glsl */ `
  ${GLSL_WAVE_FUNCTIONS}

  varying vec2 vTankXZ;
  varying vec3 vWorldPos;
  varying float vHeight;

  void main() {
    vec3 pos = position;
    vTankXZ = pos.xz;
    vec3 wg = evalWaveAndGrad(pos.xz);
    vHeight = wg.x;
    pos.y += wg.x * uWaveAmp;

    vec4 worldPos = modelMatrix * vec4(pos, 1.0);
    vWorldPos = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const WATER_FRAGMENT_SHADER = /* glsl */ `
  ${GLSL_WAVE_FUNCTIONS}
  uniform float uStrobePulse;

  varying vec2 vTankXZ;
  varying vec3 vWorldPos;
  varying float vHeight;

  void main() {
    vec3 wg = evalWaveAndGrad(vTankXZ);
    float h = wg.x;
    float dhdx = wg.y;
    float dhdz = wg.z;

    vec3 N = normalize(vec3(-dhdx * uWaveAmp * 1.45, 1.0, -dhdz * uWaveAmp * 1.45));
    vec3 V = normalize(cameraPosition - vWorldPos);

    vec3 L1 = normalize(vec3(0.22, 0.94, 0.24));
    vec3 L2 = normalize(vec3(-0.38, 0.78, -0.48));

    float diff1 = max(dot(N, L1), 0.0);
    float spec1 = pow(max(dot(N, normalize(L1 + V)), 0.0), 64.0);
    float spec2 = pow(max(dot(N, normalize(L2 + V)), 0.0), 28.0);
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);

    float t = clamp(h * 0.5 + 0.5, 0.0, 1.0);
    vec3 troughCol = vec3(0.020, 0.078, 0.205);
    vec3 midCol    = vec3(0.048, 0.250, 0.475);
    vec3 crestCol  = vec3(0.22,  0.78,  0.98);

    vec3 baseCol = mix(troughCol, midCol, smoothstep(0.0, 0.55, t));
    baseCol = mix(baseCol, crestCol, smoothstep(0.46, 0.96, t));

    float causticBand = pow(t, 2.8) * 0.55 + smoothstep(0.54, 0.98, h) * 0.52;
    vec3 col = baseCol * (0.70 + 0.44 * diff1)
             + vec3(0.78, 0.98, 1.0) * causticBand * uStrobePulse
             + vec3(0.90, 0.98, 1.0) * spec1 * 0.70 * uStrobePulse
             + vec3(0.32, 0.85, 1.0) * spec2 * 0.30
             + vec3(0.22, 0.74, 0.96) * fresnel * 0.28;

    float alpha = 0.84;

    if (uMode == 0) {
      float s = vTankXZ.x * cos(uAlpha) - vTankXZ.y * sin(uAlpha);
      float shallowMask = smoothstep(-0.04, 0.04, s);
      float shelfStrength = clamp((uN - 1.0) / 1.4, 0.0, 1.0);
      col += shallowMask * vec3(0.015, 0.12, 0.16) * (0.35 + 0.65 * shelfStrength);
      float seam = exp(-abs(s) * 26.0);
      col += vec3(0.38, 0.94, 1.0) * seam * (0.30 + 0.40 * shelfStrength);
      alpha = mix(0.84, 0.79, shallowMask);
    } else if (uMode == 1) {
      float s = (vTankXZ.x - 1.60) * cos(uAlpha) - vTankXZ.y * sin(uAlpha);
      float behindMask = smoothstep(0.02, 0.16, s);
      col = mix(col, vec3(0.018, 0.055, 0.135) + vec3(0.06, 0.18, 0.32) * fresnel, behindMask * 0.85);
    } else {
      float isConcave = (uMode == 2) ? 1.0 : 0.0;
      float zClamped = clamp(vTankXZ.y, -3.85, 3.85);
      float xBarrier = mix(
        1.20 + (zClamped * zClamped) / (4.0 * 2.60),
        3.80 - (zClamped * zClamped) / (4.0 * 2.60),
        isConcave
      );
      float inAp = 1.0 - smoothstep(3.75, 4.05, abs(vTankXZ.y));
      float behind = smoothstep(xBarrier + 0.02, xBarrier + 0.18, vTankXZ.x) * inAp;
      col = mix(col, vec3(0.018, 0.055, 0.135) + vec3(0.06, 0.18, 0.32) * fresnel, behind * 0.85);
    }

    float rimFade = (1.0 - smoothstep(6.26, 6.50, abs(vTankXZ.x)))
                  * (1.0 - smoothstep(4.52, 4.75, abs(vTankXZ.y)));
    col *= (0.74 + 0.26 * rimFade);

    gl_FragColor = vec4(col, alpha);
  }
`;

// Projected light/dark caustic wavefront bands on the white screen below the glass tank
const CAUSTIC_SCREEN_VERTEX = /* glsl */ `
  varying vec2 vTankXZ;
  void main() {
    vTankXZ = position.xz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const CAUSTIC_SCREEN_FRAGMENT = /* glsl */ `
  ${GLSL_WAVE_FUNCTIONS}
  uniform float uStrobePulse;
  varying vec2 vTankXZ;

  void main() {
    vec3 wg = evalWaveAndGrad(vTankXZ);
    float h = wg.x;

    // Crests act as convex converging lenses -> crisp bright bands on white screen
    // Troughs act as diverging lenses -> crisp dark shadow bands
    float crestBright = smoothstep(0.15, 0.92, h);
    float troughDark  = smoothstep(-0.12, -0.88, h);

    float lum = 0.72 + 0.28 * crestBright * uStrobePulse - 0.38 * troughDark;
    vec3 screenCol = vec3(0.86, 0.93, 0.98) * lum;
    screenCol += vec3(0.14, 0.22, 0.26) * pow(crestBright, 2.2) * uStrobePulse;

    // Subtle shadow silhouette of the barrier or Perspex shelf on the projection screen
    if (uMode == 0) {
      float s = vTankXZ.x * cos(uAlpha) - vTankXZ.y * sin(uAlpha);
      float shelf = smoothstep(-0.04, 0.04, s);
      screenCol = mix(screenCol, screenCol * vec3(0.82, 0.96, 1.02), shelf * 0.55);
    } else if (uMode == 1) {
      float s = (vTankXZ.x - 1.60) * cos(uAlpha) - vTankXZ.y * sin(uAlpha);
      float bar = 1.0 - smoothstep(0.06, 0.14, abs(s));
      screenCol = mix(screenCol, vec3(0.16, 0.22, 0.30), bar * 0.85);
    } else {
      float isConcave = (uMode == 2) ? 1.0 : 0.0;
      float zc = clamp(vTankXZ.y, -3.85, 3.85);
      float xb = mix(1.20 + zc * zc / 10.4, 3.80 - zc * zc / 10.4, isConcave);
      float inAp = 1.0 - smoothstep(3.80, 4.0, abs(vTankXZ.y));
      float bar = (1.0 - smoothstep(0.07, 0.16, abs(vTankXZ.x - xb))) * inAp;
      screenCol = mix(screenCol, vec3(0.16, 0.22, 0.30), bar * 0.85);
    }

    // Subtle 1 cm ruled grid lines on the white lab projection paper
    float gx = abs(fract(vTankXZ.x + 0.5) - 0.5);
    float gz = abs(fract(vTankXZ.y + 0.5) - 0.5);
    float gridLine = 1.0 - smoothstep(0.015, 0.032, min(gx, gz));
    screenCol = mix(screenCol, vec3(0.42, 0.58, 0.72), gridLine * 0.18);

    // Vignette outside illuminated glass aperture
    float inTank = (1.0 - smoothstep(6.42, 6.62, abs(vTankXZ.x)))
                 * (1.0 - smoothstep(4.68, 4.88, abs(vTankXZ.y)));
    screenCol = mix(vec3(0.72, 0.78, 0.84), screenCol, inTank);

    gl_FragColor = vec4(screenCol, 1.0);
  }
`;

// ─── Module State ────────────────────────────────────────────────────
let state = null;
const _upY = new THREE.Vector3(0, 1, 0);
const _tmpDir = new THREE.Vector3();
const _tmpA = new THREE.Vector3();
const _tmpB = new THREE.Vector3();

// ─── Geometry & Physics Helpers ──────────────────────────────────────
function computeReflectionBarrierSpan(alphaRad) {
  const ca = Math.cos(alphaRad);
  const sa = Math.sin(alphaRad);
  const zLim = HALF_D - 0.10;
  const xMinLim = -HALF_W + 0.55;
  const xMaxLim = HALF_W - 0.10;

  let uMin = -zLim / Math.max(ca, 1e-4);
  let uMax = zLim / Math.max(ca, 1e-4);

  if (sa > 1e-4) {
    const uXMin = (xMinLim - X_REFLECT) / sa;
    const uXMax = (xMaxLim - X_REFLECT) / sa;
    uMin = Math.max(uMin, Math.min(uXMin, uXMax));
    uMax = Math.min(uMax, Math.max(uXMin, uXMax));
  }
  return { uMin, uMax, length: Math.max(0.2, uMax - uMin) };
}

function clipShallowShelfPolygon(alphaRad) {
  const xMin = -HALF_W + 0.05;
  const xMax = HALF_W - 0.05;
  const zMin = -HALF_D + 0.05;
  const zMax = HALF_D - 0.05;
  const rect = [
    { x: xMin, z: zMin },
    { x: xMax, z: zMin },
    { x: xMax, z: zMax },
    { x: xMin, z: zMax },
  ];
  const ca = Math.cos(alphaRad);
  const sa = Math.sin(alphaRad);
  const evalS = (p) => p.x * ca - p.z * sa;

  const out = [];
  const cuts = [];
  for (let i = 0; i < rect.length; i += 1) {
    const a = rect[i];
    const b = rect[(i + 1) % rect.length];
    const saVal = evalS(a);
    const sbVal = evalS(b);
    const aIn = saVal >= -1e-6;
    const bIn = sbVal >= -1e-6;
    if (aIn && bIn) {
      out.push(b);
    } else if (aIn && !bIn) {
      const t = saVal / (saVal - sbVal);
      const pt = { x: a.x + t * (b.x - a.x), z: a.z + t * (b.z - a.z) };
      out.push(pt);
      cuts.push(pt);
    } else if (!aIn && bIn) {
      const t = saVal / (saVal - sbVal);
      const pt = { x: a.x + t * (b.x - a.x), z: a.z + t * (b.z - a.z) };
      out.push(pt);
      out.push(b);
      cuts.push(pt);
    }
  }
  let p1 = cuts[0] || { x: zMin * Math.tan(alphaRad), z: zMin };
  let p2 = cuts[1] || { x: zMax * Math.tan(alphaRad), z: zMax };
  if (p1.z > p2.z) {
    const tmp = p1;
    p1 = p2;
    p2 = tmp;
  }
  return { polygon: out, edgeStart: p1, edgeEnd: p2 };
}

function buildDynamicShelfGeometry(alphaRad, shelfHeight) {
  const { polygon, edgeStart, edgeEnd } = clipShallowShelfPolygon(alphaRad);
  const shape = new THREE.Shape();
  if (polygon.length >= 3) {
    shape.moveTo(polygon[0].x, -polygon[0].z);
    for (let i = 1; i < polygon.length; i += 1) {
      shape.lineTo(polygon[i].x, -polygon[i].z);
    }
    shape.closePath();
  }
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.04, shelfHeight),
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  geom.rotateX(-Math.PI / 2);
  return { geom, edgeStart, edgeEnd };
}

function buildParabolicBarrierMesh(isConcave, mat) {
  const segs = 36;
  const thickness = 0.16;
  const height = WATER_Y - BOTTOM_Y + 0.34;
  const shape = new THREE.Shape();
  const frontPts = [];
  const backPts = [];

  for (let i = 0; i <= segs; i += 1) {
    const z = -CURVE_HALF_Z + (i / segs) * (2 * CURVE_HALF_Z);
    const x = isConcave
      ? X_CONCAVE_V - (z * z) / (4 * F_CURVE)
      : X_CONVEX_V + (z * z) / (4 * F_CURVE);
    const dxdz = isConcave ? -z / (2 * F_CURVE) : z / (2 * F_CURVE);
    const len = Math.hypot(1, dxdz) || 1;
    // Normal pointing into +x (behind barrier)
    const nx = 1 / len;
    const nz = -dxdz / len;
    frontPts.push({ x: x - nx * thickness * 0.35, z: z - nz * thickness * 0.35 });
    backPts.push({ x: x + nx * thickness * 0.65, z: z + nz * thickness * 0.65 });
  }

  shape.moveTo(frontPts[0].x, -frontPts[0].z);
  for (let i = 1; i < frontPts.length; i += 1) {
    shape.lineTo(frontPts[i].x, -frontPts[i].z);
  }
  for (let i = backPts.length - 1; i >= 0; i -= 1) {
    shape.lineTo(backPts[i].x, -backPts[i].z);
  }
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.018,
    bevelSegments: 2,
  });
  geom.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geom, mat);
  mesh.position.y = BOTTOM_Y + 0.02;
  return mesh;
}

function createAngleArc(colorHex) {
  const group = new THREE.Group();
  const linePositions = new Float32Array((ARC_SEGMENTS + 1) * 3);
  const lineGeom = new THREE.BufferGeometry();
  lineGeom.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
  const arcLine = new THREE.Line(
    lineGeom,
    new THREE.LineBasicMaterial({ color: colorHex, transparent: true, opacity: 0.95, depthTest: false })
  );
  arcLine.renderOrder = 18;

  const wedgePositions = new Float32Array((ARC_SEGMENTS + 2) * 3);
  const wedgeIndices = [];
  for (let i = 0; i < ARC_SEGMENTS; i += 1) wedgeIndices.push(0, i + 1, i + 2);
  const wedgeGeom = new THREE.BufferGeometry();
  wedgeGeom.setAttribute('position', new THREE.BufferAttribute(wedgePositions, 3));
  wedgeGeom.setIndex(wedgeIndices);
  const wedge = new THREE.Mesh(
    wedgeGeom,
    new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthTest: false,
      depthWrite: false,
    })
  );
  wedge.renderOrder = 13;
  group.add(wedge, arcLine);

  group.setArc = (cx, cz, radius, angleStart, angleEnd, y = OVERLAY_Y) => {
    if (Math.abs(angleEnd - angleStart) < 0.03) {
      group.visible = false;
      return;
    }
    group.visible = true;
    const lPos = arcLine.geometry.attributes.position;
    const wPos = wedge.geometry.attributes.position;
    wPos.setXYZ(0, cx, y, cz);
    for (let i = 0; i <= ARC_SEGMENTS; i += 1) {
      const a = angleStart + (i / ARC_SEGMENTS) * (angleEnd - angleStart);
      const x = cx + Math.cos(a) * radius;
      const z = cz + Math.sin(a) * radius;
      lPos.setXYZ(i, x, y, z);
      wPos.setXYZ(i + 1, x, y, z);
    }
    lPos.needsUpdate = true;
    wPos.needsUpdate = true;
  };
  return group;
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

function computeStrobePhysics(freqHz, strobeRatio) {
  if (strobeRatio <= 0.01) {
    return {
      active: false,
      strobeHz: 0,
      apparentFreq: freqHz,
      statusText: 'Continuous',
      tone: 'accent',
    };
  }
  const strobeHz = strobeRatio * freqHz;
  const harmonicK = Math.max(1, Math.round(1 / strobeRatio));
  const apparentFreq = freqHz * (1 - harmonicK * strobeRatio);
  if (Math.abs(apparentFreq) < 0.04) {
    return {
      active: true,
      strobeHz,
      apparentFreq: 0,
      statusText: `Frozen (${strobeRatio.toFixed(2)}f)`,
      tone: 'emerald',
    };
  }
  const dir = apparentFreq > 0 ? 'Slow Forward' : 'Slow Reverse';
  return {
    active: true,
    strobeHz,
    apparentFreq,
    statusText: `${dir} (${strobeHz.toFixed(1)} Hz)`,
    tone: 'amber',
  };
}

function computePhysics(params) {
  const mode = params.mode || 'refraction';
  const freq = clamp(Number(params.freq) || 2.0, 1.0, 4.0);
  const depthRatio = clamp(Number(params.depthRatio) || 1.65, 1.1, 2.4);
  const angle = clamp(Number(params.angle) ?? 30, 0, 60);
  const strobeRatio = clamp(Number(params.strobeRatio) ?? 0, 0, 1.5);
  const showRays = Boolean(params.showRays);
  const paused = Boolean(params.paused);

  const v1 = V_DEEP;
  const lambda1 = v1 / freq;
  const k1 = (2 * Math.PI) / lambda1;
  const n = mode === 'refraction' ? depthRatio : 1.0;
  const v2 = v1 / n;
  const lambda2 = lambda1 / n;

  const alphaRad = degToRad(angle);
  const sinT1 = Math.sin(alphaRad);
  const sinT2 = clamp(sinT1 / n, 0, 1);
  const theta2Rad = Math.asin(sinT2);
  const theta2Deg = mode === 'flatReflect' ? angle : radToDeg(theta2Rad);

  const refSpan = computeReflectionBarrierSpan(alphaRad);
  const strobe = computeStrobePhysics(freq, strobeRatio);

  return {
    mode,
    freq,
    depthRatio,
    angle,
    strobeRatio,
    showRays,
    paused,
    v1,
    v2,
    lambda1,
    lambda2,
    k1,
    n,
    alphaRad,
    sinT1,
    sinT2,
    theta1Deg: angle,
    theta2Rad,
    theta2Deg,
    refSpan,
    strobe,
  };
}

// ─── 3D Hardware Builders ────────────────────────────────────────────
function buildTankAndStrobeHardware() {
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
    metalness: 0.02,
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  });
  const spongeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.94, metalness: 0.04 });

  // 1. White laboratory projection screen frame below tank
  const screenBase = new THREE.Mesh(
    new THREE.BoxGeometry(TANK_W + 2.2, 0.14, TANK_D + 1.8),
    frameMat
  );
  screenBase.position.set(0, SCREEN_Y - 0.08, 0);
  screenBase.receiveShadow = true;
  group.add(screenBase);

  // 2. Four tall anodized tank legs connecting projection base to glass tank frame
  const legH = BOTTOM_Y - SCREEN_Y;
  const legGeom = new THREE.CylinderGeometry(0.14, 0.16, legH, 16);
  const collarGeom = new THREE.CylinderGeometry(0.22, 0.22, 0.12, 16);
  const legCoords = [
    [-HALF_W - 0.12, -HALF_D - 0.12],
    [HALF_W + 0.12, -HALF_D - 0.12],
    [-HALF_W - 0.12, HALF_D + 0.12],
    [HALF_W + 0.12, HALF_D + 0.12],
  ];
  for (const [lx, lz] of legCoords) {
    const leg = new THREE.Mesh(legGeom, trimMat);
    leg.position.set(lx, SCREEN_Y + legH / 2, lz);
    const foot = new THREE.Mesh(collarGeom, frameMat);
    foot.position.set(lx, SCREEN_Y + 0.06, lz);
    group.add(leg, foot);
  }

  // 3. Tank bottom rim & clear glass floor (so caustics project visibly onto screen below!)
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

  // 4. Acrylic perimeter walls + top bezel rails + corner posts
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

  // Subtle glowing rim line
  const rimPts = [
    new THREE.Vector3(-HALF_W - 0.04, WALL_TOP_Y + 0.095, -HALF_D - 0.04),
    new THREE.Vector3(HALF_W + 0.04, WALL_TOP_Y + 0.095, -HALF_D - 0.04),
    new THREE.Vector3(HALF_W + 0.04, WALL_TOP_Y + 0.095, HALF_D + 0.04),
    new THREE.Vector3(-HALF_W - 0.04, WALL_TOP_Y + 0.095, HALF_D + 0.04),
    new THREE.Vector3(-HALF_W - 0.04, WALL_TOP_Y + 0.095, -HALF_D - 0.04),
  ];
  group.add(
    new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(rimPts),
      new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.4 })
    )
  );

  // Wave-absorber foam beaches
  const spongeH = WATER_Y - BOTTOM_Y + 0.05;
  const rightBeach = new THREE.Mesh(new THREE.BoxGeometry(0.16, spongeH, TANK_D - 0.22), spongeMat);
  rightBeach.position.set(HALF_W - 0.09, BOTTOM_Y + spongeH / 2, 0);
  const topBeach = new THREE.Mesh(new THREE.BoxGeometry(TANK_W - 0.28, spongeH, 0.14), spongeMat);
  topBeach.position.set(0, BOTTOM_Y + spongeH / 2, -(HALF_D - 0.08));
  const botBeach = new THREE.Mesh(new THREE.BoxGeometry(TANK_W - 0.28, spongeH, 0.14), spongeMat);
  botBeach.position.set(0, BOTTOM_Y + spongeH / 2, HALF_D - 0.08);
  group.add(rightBeach, topBeach, botBeach);

  // 5. Rear-mounted Overhead Stroboscope Lamp Bar (positioned cleanly behind back rim so 2D view is unobstructed)
  const strobeRig = new THREE.Group();
  const mastH = 3.2;
  const mastGeom = new THREE.CylinderGeometry(0.09, 0.11, mastH, 14);
  for (const sx of [-4.2, 4.2]) {
    const mast = new THREE.Mesh(mastGeom, frameMat);
    mast.position.set(sx, WALL_TOP_Y + mastH / 2, -HALF_D - 0.34);
    strobeRig.add(mast);
  }
  const lampBar = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.20, 0.38), frameMat);
  lampBar.position.set(0, WALL_TOP_Y + mastH, -HALF_D - 0.30);
  strobeRig.add(lampBar);

  const strobeLedMat = makeEmissiveMat(0xfef9c3, 1.35, 0.15);
  const strobeStrip = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.06, 0.18), strobeLedMat);
  strobeStrip.position.set(0, WALL_TOP_Y + mastH - 0.11, -HALF_D - 0.24);
  strobeRig.add(strobeStrip);

  // Twin angled stroboscope projector heads
  for (const sx of [-2.4, 2.4]) {
    const hood = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 0.34, 16), trimMat);
    hood.position.set(sx, WALL_TOP_Y + mastH - 0.22, -HALF_D - 0.14);
    hood.rotation.x = 0.55;
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 12), strobeLedMat);
    bulb.position.set(sx, WALL_TOP_Y + mastH - 0.34, -HALF_D - 0.04);
    strobeRig.add(hood, bulb);
  }
  group.add(strobeRig);

  // 6. Left-Edge Vibrating Horizontal Dipper Paddle Assembly
  const paddleRig = new THREE.Group();
  const bridgeBar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, TANK_D + 0.62), frameMat);
  bridgeBar.position.set(X_PADDLE - 0.14, WALL_TOP_Y + 0.62, 0);
  paddleRig.add(bridgeBar);

  for (const sign of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.60, 0.18), frameMat);
    leg.position.set(X_PADDLE - 0.14, WALL_TOP_Y + 0.34, sign * (HALF_D + 0.14));
    paddleRig.add(leg);
  }

  const motorBox = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 0.60), frameMat);
  motorBox.position.set(X_PADDLE - 0.16, WALL_TOP_Y + 0.84, 0);
  paddleRig.add(motorBox);

  const ledBeacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.085, 14, 12),
    makeEmissiveMat(0x38bdf8, 1.0, 0.2)
  );
  ledBeacon.position.set(X_PADDLE + 0.08, WALL_TOP_Y + 0.88, 0);
  paddleRig.add(ledBeacon);

  const camWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 18), alumMat);
  camWheel.rotation.z = Math.PI / 2;
  camWheel.position.set(X_PADDLE + 0.12, WALL_TOP_Y + 0.82, 0.34);
  paddleRig.add(camWheel);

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
  paddleRig.add(dipperGroup);
  group.add(paddleRig);

  return { group, dipperGroup, camWheel, strobeLedMat, strobeRig };
}

// ─── HUD & Graph Updaters ────────────────────────────────────────────
function updateHUD(ui, phys) {
  if (!ui?.setHUD) return;
  const { mode, freq, lambda1, lambda2, v1, v2, n, theta1Deg, theta2Deg, strobe, paused } = phys;

  let formulaLatex = '\\frac{\\sin\\theta_1}{\\sin\\theta_2} = \\frac{v_1}{v_2} = \\frac{\\lambda_1}{\\lambda_2}';
  let formulaText = 'sin θ₁ / sin θ₂ = v₁ / v₂ = λ₁ / λ₂';
  let badge = { text: `Refraction: θ₁ = ${theta1Deg.toFixed(0)}° → θ₂ = ${theta2Deg.toFixed(1)}°`, tone: 'good' };
  let note = `Frequency f = ${freq.toFixed(1)} Hz stays constant across the Perspex plate; slower shallow wave speed v₂ = ${v2.toFixed(2)} cm/s shortens λ₂ = ${lambda2.toFixed(2)} cm.`;

  if (mode === 'refraction' && theta1Deg < 0.5) {
    badge = { text: 'Normal Incidence (λ₂ < λ₁, Straight Path)', tone: 'info' };
  } else if (mode === 'flatReflect') {
    formulaLatex = '\\theta_i = \\theta_r, \\quad v = f\\lambda';
    formulaText = 'θᵢ = θᵣ,  v = fλ';
    badge = { text: `Flat Reflection: θᵢ = θᵣ = ${theta1Deg.toFixed(0)}°`, tone: 'good' };
    note = `Waves reflect off the metal barrier with unchanged depth, speed (${v1.toFixed(1)} cm/s), and wavelength (${lambda1.toFixed(2)} cm).`;
  } else if (mode === 'concave') {
    formulaLatex = 'f_c = \\frac{R}{2} = 2.60\\text{ cm}, \\quad v = f\\lambda';
    formulaText = 'Parabolic Focus f_c = 2.60 cm,  v = fλ';
    badge = { text: 'Concave Mirror: Converges to Real Focus F', tone: 'good' };
    note = `Parallel incident wavefronts reflect off the parabolic concave barrier and converge in phase at the real focal point F (f_c = ${F_CURVE.toFixed(2)} cm).`;
  } else if (mode === 'convex') {
    formulaLatex = 'f_c = -2.60\\text{ cm}, \\quad v = f\\lambda';
    formulaText = 'Convex Virtual Focus f_c = -2.60 cm,  v = fλ';
    badge = { text: 'Convex Mirror: Diverges from Virtual Focus F′', tone: 'info' };
    note = `Incident plane wavefronts reflect outward as expanding circular arcs centered on the virtual focus F′ behind the convex metal barrier.`;
  }

  if (paused) {
    note += ' [Paused — inspect crest spacing on the projection screen below.]';
  } else if (strobe.active && Math.abs(strobe.apparentFreq) < 0.04) {
    note += ' [Stroboscope synchronized (f_strobe = f) — wavefronts appear stationary!]';
  }

  ui.setHUD({
    formulaLatex,
    formulaText,
    badge,
    metrics: [
      { label: 'Freq f', value: `${freq.toFixed(1)} Hz`, tone: 'accent' },
      { label: 'λ₁ (Deep)', value: `${lambda1.toFixed(2)} cm`, tone: 'accent' },
      { label: mode === 'refraction' ? 'λ₂ (Shallow)' : 'λ (Reflected)', value: `${lambda2.toFixed(2)} cm`, tone: 'emerald' },
      { label: 'v₁ / v₂', value: `${v1.toFixed(1)} / ${v2.toFixed(2)} cm/s` },
      {
        label: mode === 'concave' || mode === 'convex' ? 'Focal Length' : 'θ₁ → θ₂',
        value:
          mode === 'concave'
            ? `+${F_CURVE.toFixed(2)} cm`
            : mode === 'convex'
              ? `−${F_CURVE.toFixed(2)} cm`
              : `${theta1Deg.toFixed(0)}° → ${theta2Deg.toFixed(1)}°`,
        tone: 'amber',
      },
      { label: 'Strobe', value: strobe.statusText, tone: strobe.tone },
    ],
    note,
  });
}

function updateGraph(ui, phys) {
  if (!ui?.setGraph) return;
  const { n, v1, v2, freq, lambda1, sinT1, sinT2 } = phys;

  const snellPts = [];
  for (let i = 0; i <= 40; i += 1) {
    const x = i / 40;
    snellPts.push({ x, y: x / n });
  }

  const lambdaPts = [];
  for (let i = 0; i <= 40; i += 1) {
    const invF = 0.2 + (i / 40) * 0.85;
    lambdaPts.push({ x: invF, y: v1 * invF });
  }

  ui.setGraph({
    modes: [
      {
        tabLabel: 'sin θ₂ vs sin θ₁',
        title: 'Snell’s Law Verification',
        subtitle: `Linear slope = v₂ / v₁ = 1 / n = ${(1 / n).toFixed(3)}`,
        xLabel: 'sin θ₁ (Deep Water)',
        yLabel: 'sin θ₂ (Shallow Water)',
        xMin: 0,
        xMax: 1.0,
        yMin: 0,
        yMax: 1.0,
        xTicks: 5,
        yTicks: 5,
        formatX: (v) => v.toFixed(1),
        formatY: (v) => v.toFixed(1),
        series: [
          { points: [{ x: 0, y: 0 }, { x: 1, y: 1 }], color: 'rgba(148, 163, 184, 0.35)', width: 1.2, dash: [4, 4] },
          { points: snellPts, color: '#34d399', width: 2.1 },
        ],
        currentPoint: { x: sinT1, y: sinT2, color: '#fbbf24' },
        badgeText: `Slope = v₂/v₁ = ${(v2 / v1).toFixed(2)}`,
      },
      {
        tabLabel: 'λ₁ vs 1/f',
        title: 'Wave Equation: λ₁ = v₁ (1/f)',
        subtitle: `Linear slope = Deep-Water Speed v₁ = ${v1.toFixed(1)} cm/s`,
        xLabel: 'Period T = 1/f (s)',
        yLabel: 'Deep Wavelength λ₁ (cm)',
        xMin: 0.2,
        xMax: 1.05,
        yMin: 0,
        yMax: 4.0,
        xTicks: 4,
        yTicks: 4,
        formatX: (v) => v.toFixed(2),
        formatY: (v) => v.toFixed(1),
        series: [{ points: lambdaPts, color: '#38bdf8', width: 2.1 }],
        currentPoint: { x: 1 / freq, y: lambda1, color: '#38bdf8' },
        badgeText: `Slope = v₁ = ${v1.toFixed(1)} cm/s`,
      },
    ],
  });
}

// ─── Experiment Module Export ────────────────────────────────────────
export default {
  id: 'rippleTankWavefronts',
  title: 'Ripple Tank I: Reflection, Refraction & Curved Barriers',
  shortTitle: 'Ripple Tank I: Refract & Reflect',
  formulaPreview: 'sin θ₁ / sin θ₂ = v₁ / v₂',
  description: 'Explore water wave refraction across a shallow Perspex plate, flat reflection, and focusing/diverging from curved mirrors under a stroboscope lamp.',
  benchChip: 'Ripple Tank: 13 × 9.5 cm',
  hideLabTable: true,
  sceneBackground: 0x0a1324,
  iconSvg: ICON_SVG,
  cameraPreset: {
    pos3D: [0.5, 11.5, 11.5],
    target3D: [0, 0.7, 0],
    view2D: 'top',
    orthoHeight: 12.2,
    target2D: [0, 0.7, 0],
  },
  defaultParams: {
    mode: 'refraction',
    freq: 2.0,
    depthRatio: 1.65,
    angle: 30,
    strobeRatio: 0.0,
    showRays: true,
    paused: false,
  },
  controls: [
    {
      type: 'segmented',
      key: 'mode',
      label: 'Tank Insert Mode',
      options: [
        { value: 'refraction', label: 'Refraction' },
        { value: 'flatReflect', label: 'Flat Mirror' },
        { value: 'concave', label: 'Concave Focus' },
        { value: 'convex', label: 'Convex Diverge' },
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
    },
    {
      type: 'range',
      key: 'depthRatio',
      label: 'Speed Ratio n = v₁/v₂',
      min: 1.1,
      max: 2.4,
      step: 0.05,
      decimals: 2,
      hint: 'Shallower Perspex shelf lowers v₂ and compresses λ₂',
      enabledWhen: (p) => p.mode === 'refraction',
    },
    {
      type: 'range',
      key: 'angle',
      label: 'Boundary / Mirror Angle θ₁',
      min: 0,
      max: 60,
      step: 1,
      unit: '°',
      decimals: 0,
      enabledWhen: (p) => p.mode === 'refraction' || p.mode === 'flatReflect',
    },
    {
      type: 'range',
      key: 'strobeRatio',
      label: 'Stroboscope Ratio f_s / f',
      min: 0.0,
      max: 1.5,
      step: 0.05,
      decimals: 2,
      hint: '0 = Continuous; 1.00 = Frozen wavefronts (f_strobe = f)',
    },
    {
      type: 'toggle',
      key: 'showRays',
      label: 'Show Rays, Normals & Focus',
    },
    {
      type: 'toggle',
      key: 'paused',
      label: 'Freeze Wavefronts',
    },
  ],

  init(parentGroup, ui) {
    const root = new THREE.Group();
    root.name = 'rippleTankWavefrontsRoot';
    parentGroup.add(root);

    const hw = buildTankAndStrobeHardware();
    root.add(hw.group);

    // Shared wave uniforms driving BOTH water mesh and caustic projection screen
    const uniforms = {
      uMode: { value: 0 },
      uPhase: { value: 0 },
      uK1: { value: (2 * Math.PI) / 1.8 },
      uLambda1: { value: 1.8 },
      uN: { value: 1.65 },
      uAlpha: { value: degToRad(30) },
      uWaveAmp: { value: WAVE_AMP_3D },
      uRefU: { value: new THREE.Vector2(-5.4, 5.4) },
      uStrobePulse: { value: 1.0 },
    };

    // Animated 3D water surface
    const waterGeom = new THREE.PlaneGeometry(TANK_W, TANK_D, WAVE_SEG_X, WAVE_SEG_Z);
    waterGeom.rotateX(-Math.PI / 2);
    const waterMat = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: WATER_VERTEX_SHADER,
      fragmentShader: WATER_FRAGMENT_SHADER,
      transparent: true,
      side: THREE.DoubleSide,
    });
    const waterMesh = new THREE.Mesh(waterGeom, waterMat);
    waterMesh.position.set(0, WATER_Y, 0);
    waterMesh.renderOrder = 5;
    root.add(waterMesh);

    // Animated Caustic Projection Screen underneath the glass tank
    const screenGeom = new THREE.PlaneGeometry(TANK_W + 1.4, TANK_D + 1.0, 2, 2);
    screenGeom.rotateX(-Math.PI / 2);
    const screenMat = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: CAUSTIC_SCREEN_VERTEX,
      fragmentShader: CAUSTIC_SCREEN_FRAGMENT,
    });
    const screenMesh = new THREE.Mesh(screenGeom, screenMat);
    screenMesh.position.set(0, SCREEN_Y + 0.005, 0);
    root.add(screenMesh);

    // 1. Refraction Perspex shallow plate (dynamic geometry rebuilt only when angle/n changes)
    const shelfMat = new THREE.MeshPhysicalMaterial({
      color: 0x22d3ee,
      emissive: 0x083344,
      emissiveIntensity: 0.45,
      roughness: 0.14,
      metalness: 0.05,
      transparent: true,
      opacity: 0.56,
      ior: 1.49,
      depthWrite: false,
    });
    const shelfGroup = new THREE.Group();
    const { geom: initShelfGeom } = buildDynamicShelfGeometry(degToRad(30), 0.30);
    const shelfMesh = new THREE.Mesh(initShelfGeom, shelfMat);
    shelfMesh.position.y = BOTTOM_Y + 0.015;
    shelfGroup.add(shelfMesh);
    const shelfEdgeLine = createDashedLine(
      new THREE.Vector3(0, OVERLAY_Y, -4),
      new THREE.Vector3(0, OVERLAY_Y, 4),
      0x67e8f9,
      0.30,
      0.16,
      0.85
    );
    shelfGroup.add(shelfEdgeLine);
    root.add(shelfGroup);

    // 2. Flat metal reflector barrier
    const metalBarrierMat = makeMetalMat(0xcbd5e1, 0.24, 0.88);
    const flatBarrier = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, WATER_Y - BOTTOM_Y + 0.36, 1.0),
      metalBarrierMat
    );
    flatBarrier.position.set(X_REFLECT, BOTTOM_Y + (WATER_Y - BOTTOM_Y + 0.36) / 2, 0);
    root.add(flatBarrier);

    // 3. Concave & Convex parabolic metal barriers
    const concaveBarrier = buildParabolicBarrierMesh(true, metalBarrierMat);
    const convexBarrier = buildParabolicBarrierMesh(false, metalBarrierMat);
    root.add(concaveBarrier, convexBarrier);

    // 4. Ray, Normal, Arc, Caliper, and Focal Point Overlays
    const overlayGroup = new THREE.Group();
    root.add(overlayGroup);

    const incRay = createArrow3D(COLORS.incident, 0.046, 0.14, 0.36);
    const outRay = createArrow3D(COLORS.refracted, 0.046, 0.14, 0.36);
    const normalLine = createDashedLine(new THREE.Vector3(), new THREE.Vector3(), COLORS.normal, 0.22, 0.14, 0.85);
    const arc1 = createAngleArc(COLORS.incident);
    const arc2 = createAngleArc(COLORS.refracted);
    const calDeep = createCaliperBracket(COLORS.cyan);
    const calShallow = createCaliperBracket(COLORS.refracted);
    overlayGroup.add(incRay, outRay, normalLine, arc1, arc2, calDeep, calShallow);

    // Curved mirror multi-ray bundle (5 parallel incident + 5 reflected + 5 virtual dashed)
    const curveRaysGroup = new THREE.Group();
    const curveIncRays = [];
    const curveRefRays = [];
    const curveVirtLines = [];
    for (let i = 0; i < 5; i += 1) {
      const ir = createArrow3D(COLORS.incident, 0.036, 0.11, 0.28);
      const rr = createArrow3D(COLORS.reflected, 0.036, 0.11, 0.28);
      const vl = createDashedLine(new THREE.Vector3(), new THREE.Vector3(), COLORS.virtual, 0.20, 0.14, 0.78);
      curveIncRays.push(ir);
      curveRefRays.push(rr);
      curveVirtLines.push(vl);
      curveRaysGroup.add(ir, rr, vl);
    }
    // Glowing focus beacon orb + ring
    const focusMarker = new THREE.Group();
    const focusCore = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 18, 18),
      makeEmissiveMat(0x34d399, 1.3, 0.15)
    );
    const focusRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.04, 10, 28),
      new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.85, toneMapped: false })
    );
    focusRing.rotation.x = Math.PI / 2;
    focusMarker.add(focusCore, focusRing);
    curveRaysGroup.add(focusMarker);
    overlayGroup.add(curveRaysGroup);

    const labels = new Map();

    state = {
      root,
      ui,
      hw,
      uniforms,
      shelfGroup,
      shelfMesh,
      shelfEdgeLine,
      flatBarrier,
      concaveBarrier,
      convexBarrier,
      overlayGroup,
      incRay,
      outRay,
      normalLine,
      arc1,
      arc2,
      calDeep,
      calShallow,
      curveRaysGroup,
      curveIncRays,
      curveRefRays,
      curveVirtLines,
      focusMarker,
      focusCore,
      focusRing,
      labels,
      phys: computePhysics(this.defaultParams),
      phase: 0,
      strobeClock: 0,
      lastShelfKey: '',
    };
  },

  update(params) {
    if (!state) return;
    const phys = computePhysics(params);
    state.phys = phys;

    const {
      mode,
      lambda1,
      lambda2,
      k1,
      n,
      alphaRad,
      theta1Deg,
      theta2Rad,
      theta2Deg,
      refSpan,
      showRays,
    } = phys;

    const u = state.uniforms;
    const modeIdx = mode === 'refraction' ? 0 : mode === 'flatReflect' ? 1 : mode === 'concave' ? 2 : 3;
    u.uMode.value = modeIdx;
    u.uK1.value = k1;
    u.uLambda1.value = lambda1;
    u.uN.value = n;
    u.uAlpha.value = alphaRad;
    u.uRefU.value.set(refSpan.uMin, refSpan.uMax);

    // Toggle physical inserts
    state.shelfGroup.visible = mode === 'refraction';
    state.flatBarrier.visible = mode === 'flatReflect';
    state.concaveBarrier.visible = mode === 'concave';
    state.convexBarrier.visible = mode === 'convex';

    // Update Perspex shallow shelf geometry only when angle or depth ratio changes
    if (mode === 'refraction') {
      const shelfKey = `${theta1Deg.toFixed(1)}:${n.toFixed(2)}`;
      if (shelfKey !== state.lastShelfKey) {
        state.lastShelfKey = shelfKey;
        const shelfH = 0.14 + clamp((n - 1.0) / 1.4, 0, 1) * 0.28;
        const { geom, edgeStart, edgeEnd } = buildDynamicShelfGeometry(alphaRad, shelfH);
        state.shelfMesh.geometry.dispose();
        state.shelfMesh.geometry = geom;
        _tmpA.set(edgeStart.x, OVERLAY_Y - 0.12, edgeStart.z);
        _tmpB.set(edgeEnd.x, OVERLAY_Y - 0.12, edgeEnd.z);
        state.shelfEdgeLine.setEndpoints(_tmpA, _tmpB);
      }
    }

    // Update flat metal barrier orientation
    if (mode === 'flatReflect') {
      const midU = (refSpan.uMin + refSpan.uMax) * 0.5;
      state.flatBarrier.position.set(
        X_REFLECT + midU * Math.sin(alphaRad),
        BOTTOM_Y + (WATER_Y - BOTTOM_Y + 0.36) / 2,
        midU * Math.cos(alphaRad)
      );
      state.flatBarrier.rotation.y = alphaRad;
      state.flatBarrier.scale.set(1, 1, refSpan.length);
    }

    // Hide all dynamic labels before refreshing active ones
    for (const spr of state.labels.values()) spr.visible = false;

    state.overlayGroup.visible = showRays;
    if (showRays) {
      const isFlatOrRefract = mode === 'refraction' || mode === 'flatReflect';
      state.incRay.visible = isFlatOrRefract;
      state.outRay.visible = isFlatOrRefract;
      state.normalLine.visible = isFlatOrRefract;
      state.arc1.visible = isFlatOrRefract;
      state.arc2.visible = isFlatOrRefract;
      state.calDeep.visible = true;
      state.calShallow.visible = mode === 'refraction';
      state.curveRaysGroup.visible = !isFlatOrRefract;

      // Deep-water wavelength caliper bracket near front-left
      const calX0 = -4.8;
      const calZ = 3.55;
      _tmpA.set(calX0, OVERLAY_Y, calZ);
      _tmpB.set(calX0 + lambda1, OVERLAY_Y, calZ);
      state.calDeep.setSpan(_tmpA, _tmpB);
      setDynamicLabel(
        state.labels,
        state.overlayGroup,
        'lam1',
        `λ₁ = ${lambda1.toFixed(2)} cm`,
        new THREE.Vector3(calX0 + lambda1 * 0.5, OVERLAY_Y + 0.36, calZ + 0.42),
        { color: '#7dd3fc', scale: 0.0095 }
      );

      if (mode === 'refraction') {
        const ca = Math.cos(alphaRad);
        const sa = Math.sin(alphaRad);
        // Incident ray along +x meeting origin (0, 0)
        state.incRay.setEndpoints(
          new THREE.Vector3(-4.2, OVERLAY_Y, 0),
          new THREE.Vector3(-0.08, OVERLAY_Y, 0)
        );
        // Refracted ray direction: angle (alpha - theta2) below +x in XZ (towards normal (-ca, sa) flipped)
        // Normal pointing into shallow region is (+ca, -sa).
        // Incident dir = (1, 0), angle to normal (+ca, -sa) is alpha.
        // Refracted ray bends toward normal (+ca, -sa) -> angle from +x is -(alpha - theta2) in z!
        const dev = alphaRad - theta2Rad;
        const rdx = Math.cos(dev);
        const rdz = -Math.sin(dev);
        state.outRay.setEndpoints(
          new THREE.Vector3(0.08, OVERLAY_Y, 0),
          new THREE.Vector3(rdx * 4.2, OVERLAY_Y, rdz * 4.2)
        );
        // Dashed normal through origin along (+ca, -sa)
        state.normalLine.setEndpoints(
          new THREE.Vector3(-ca * 3.4, OVERLAY_Y, sa * 3.4),
          new THREE.Vector3(ca * 3.4, OVERLAY_Y, -sa * 3.4)
        );
        // Angle arcs around origin:
        // Incident ray arrives from angle π; outward deep normal is at angle π - alpha
        state.arc1.setArc(0, 0, 1.45, Math.PI - alphaRad, Math.PI, OVERLAY_Y);
        // Shallow normal is at angle -alpha; refracted ray is at angle -(alpha - theta2)
        state.arc2.setArc(0, 0, 1.45, -alphaRad, -alphaRad + theta2Rad, OVERLAY_Y);

        if (theta1Deg >= 6) {
          const mid1 = Math.PI - alphaRad * 0.5;
          setDynamicLabel(
            state.labels,
            state.overlayGroup,
            't1',
            `θ₁ = ${theta1Deg.toFixed(0)}°`,
            new THREE.Vector3(Math.cos(mid1) * 2.15, OVERLAY_Y + 0.30, Math.sin(mid1) * 2.15),
            { color: '#fde68a', scale: 0.009 }
          );
          const mid2 = -alphaRad + theta2Rad * 0.5;
          setDynamicLabel(
            state.labels,
            state.overlayGroup,
            't2',
            `θ₂ = ${theta2Deg.toFixed(1)}°`,
            new THREE.Vector3(Math.cos(mid2) * 2.15, OVERLAY_Y + 0.30, Math.sin(mid2) * 2.15),
            { color: '#6ee7b7', scale: 0.009 }
          );
        }

        // Shallow wavelength caliper bracket along refracted direction
        const sx0 = 2.6;
        const sz0 = -2.6;
        _tmpA.set(sx0, OVERLAY_Y, sz0);
        _tmpB.set(sx0 + rdx * lambda2, OVERLAY_Y, sz0 + rdz * lambda2);
        state.calShallow.setSpan(_tmpA, _tmpB);
        setDynamicLabel(
          state.labels,
          state.overlayGroup,
          'lam2',
          `λ₂ = ${lambda2.toFixed(2)} cm`,
          new THREE.Vector3(sx0 + rdx * lambda2 * 0.5, OVERLAY_Y + 0.36, sz0 + rdz * lambda2 * 0.5 - 0.55),
          { color: '#6ee7b7', scale: 0.0095 }
        );
        setDynamicLabel(
          state.labels,
          state.overlayGroup,
          'deepLbl',
          'Deep Water (Faster)',
          new THREE.Vector3(-4.2, OVERLAY_Y + 0.28, -3.55),
          { color: '#7dd3fc', scale: 0.0095 }
        );
        setDynamicLabel(
          state.labels,
          state.overlayGroup,
          'shalLbl',
          'Shallow Perspex Plate',
          new THREE.Vector3(4.1, OVERLAY_Y + 0.28, 3.45),
          { color: '#6ee7b7', scale: 0.0095 }
        );
      } else if (mode === 'flatReflect') {
        const ca = Math.cos(alphaRad);
        const sa = Math.sin(alphaRad);
        const cx = X_REFLECT;
        state.incRay.setEndpoints(
          new THREE.Vector3(cx - 4.4, OVERLAY_Y, 0),
          new THREE.Vector3(cx - 0.10, OVERLAY_Y, 0)
        );
        // Reflected ray direction from kRef = (-cos(2a), sin(2a))
        const rdx = -Math.cos(2 * alphaRad);
        const rdz = Math.sin(2 * alphaRad);
        state.outRay.setEndpoints(
          new THREE.Vector3(cx + rdx * 0.10, OVERLAY_Y, rdz * 0.10),
          new THREE.Vector3(cx + rdx * 4.2, OVERLAY_Y, rdz * 4.2)
        );
        // Normal pointing left from mirror at (cx, 0) is (-ca, +sa)
        state.normalLine.setEndpoints(
          new THREE.Vector3(cx - ca * 3.4, OVERLAY_Y, sa * 3.4),
          new THREE.Vector3(cx + ca * 1.4, OVERLAY_Y, -sa * 1.4)
        );
        // Angles measured around (cx, 0) from front normal (angle π - alpha)
        state.arc1.setArc(cx, 0, 1.45, Math.PI - alphaRad, Math.PI, OVERLAY_Y);
        state.arc2.setArc(cx, 0, 1.72, Math.PI - 2 * alphaRad, Math.PI - alphaRad, OVERLAY_Y);
        if (theta1Deg >= 6) {
          setDynamicLabel(
            state.labels,
            state.overlayGroup,
            'ti',
            `θᵢ = ${theta1Deg.toFixed(0)}°`,
            new THREE.Vector3(cx - 2.35, OVERLAY_Y + 0.30, 0.65),
            { color: '#fde68a', scale: 0.009 }
          );
          const midR = Math.PI - 1.5 * alphaRad;
          setDynamicLabel(
            state.labels,
            state.overlayGroup,
            'tr',
            `θᵣ = ${theta1Deg.toFixed(0)}°`,
            new THREE.Vector3(cx + Math.cos(midR) * 2.45, OVERLAY_Y + 0.30, Math.sin(midR) * 2.45),
            { color: '#6ee7b7', scale: 0.009 }
          );
        }
      } else {
        // Concave (real focus at x=1.2) or Convex (virtual focus at x=3.8)
        const isConcave = mode === 'concave';
        const xF = isConcave ? X_CONCAVE_V - F_CURVE : X_CONVEX_V + F_CURVE;
        const zRays = [-2.8, -1.4, 0, 1.4, 2.8];

        const focusColor = isConcave ? 0x34d399 : 0xf472b6;
        state.focusCore.material.color.setHex(focusColor);
        state.focusCore.material.emissive.setHex(focusColor);
        state.focusRing.material.color.setHex(focusColor);
        state.focusMarker.position.set(xF, OVERLAY_Y, 0);

        setDynamicLabel(
          state.labels,
          state.overlayGroup,
          'focusLbl',
          isConcave ? 'F (Real Focus)' : "F′ (Virtual Focus)",
          new THREE.Vector3(xF, OVERLAY_Y + 0.56, 0.72),
          { color: isConcave ? '#6ee7b7' : '#f9a8d4', scale: 0.010 }
        );

        for (let i = 0; i < 5; i += 1) {
          const zr = zRays[i];
          const xb = isConcave
            ? X_CONCAVE_V - (zr * zr) / (4 * F_CURVE)
            : X_CONVEX_V + (zr * zr) / (4 * F_CURVE);
          state.curveIncRays[i].setEndpoints(
            new THREE.Vector3(-4.8, OVERLAY_Y, zr),
            new THREE.Vector3(xb - 0.12, OVERLAY_Y, zr)
          );

          if (isConcave) {
            // Reflect straight through real focus (xF, 0) and continue slightly past
            const dx = xF - xb;
            const dz = -zr;
            const len = Math.hypot(dx, dz) || 1;
            const endDist = len + 1.8;
            state.curveRefRays[i].setEndpoints(
              new THREE.Vector3(xb, OVERLAY_Y, zr),
              new THREE.Vector3(xb + (dx / len) * endDist, OVERLAY_Y, zr + (dz / len) * endDist)
            );
            state.curveVirtLines[i].visible = false;
          } else {
            // Diverge along ray from virtual focus (xF, 0) outward through (xb, zr)
            const dx = xb - xF;
            const dz = zr;
            const len = Math.hypot(dx, dz) || 1;
            const outDist = 3.2;
            state.curveRefRays[i].setEndpoints(
              new THREE.Vector3(xb, OVERLAY_Y, zr),
              new THREE.Vector3(xb + (dx / len) * outDist, OVERLAY_Y, zr + (dz / len) * outDist)
            );
            state.curveVirtLines[i].visible = true;
            state.curveVirtLines[i].setEndpoints(
              new THREE.Vector3(xF, OVERLAY_Y, 0),
              new THREE.Vector3(xb, OVERLAY_Y, zr)
            );
          }
        }
      }
    }

    updateHUD(state.ui, phys);
    updateGraph(state.ui, phys);
  },

  tick(elapsed, dt) {
    if (!state) return;
    const safeDt = Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 0.05) : 0;
    const { paused, freq, strobe } = state.phys;

    if (!paused) {
      // Stroboscope aliasing rate (continuous when strobeRatio === 0, frozen when f_s === f!)
      const effectiveFreq = strobe.active ? strobe.apparentFreq : freq;
      state.phase += safeDt * 2 * Math.PI * effectiveFreq;
      state.strobeClock += safeDt * 2 * Math.PI * (strobe.active ? strobe.strobeHz : freq);
    }

    state.uniforms.uPhase.value = state.phase;

    // Subtle visual shimmer on strobe lamp strip when strobe is engaged (safe, classroom-friendly)
    const pulse = strobe.active && !paused ? 0.90 + 0.14 * Math.sin(state.strobeClock) : 1.0;
    state.uniforms.uStrobePulse.value = pulse;
    state.hw.strobeLedMat.emissiveIntensity = strobe.active ? 0.95 + 0.55 * Math.max(0, Math.sin(state.strobeClock)) : 1.25;

    // Hide overhead strobe mast in 2D top-down mode only if camera is directly above (already rear-mounted, stays clean!)
    const is2D = state.ui?.getCameraMode?.() === '2d';
    state.hw.strobeRig.visible = !is2D;

    // Bob the horizontal dipper paddle in exact phase lock with wave crests at X_PADDLE
    const paddlePhase = state.phys.k1 * X_PADDLE - state.phase;
    state.hw.dipperGroup.position.y = WATER_Y + Math.cos(paddlePhase) * WAVE_AMP_3D * 0.95;
    state.hw.camWheel.rotation.x = state.phase;

    // Gentle pulse on focus beacon in concave/convex modes
    if (state.focusMarker.visible) {
      const s = 1.0 + 0.14 * Math.sin(elapsed * 4.2);
      state.focusRing.scale.set(s, s, 1);
    }
  },

  dispose(parentGroup) {
    if (!state) return;
    state.ui?.audio?.silence();
    parentGroup.remove(state.root);
    disposeObject3D(state.root);
    state = null;
  },
};
