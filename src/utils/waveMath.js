import * as THREE from 'three';
import { translateText } from '../i18n/translations.js';

export const LAB_CONSTANTS = Object.freeze({
  TABLE_Y: 0,
  AXIS_Y: 2.2,
  TABLE_W: 17.0,
  TABLE_D: 8.6,
  TABLE_THICKNESS: 0.42,
});

export const degToRad = (deg) => (deg * Math.PI) / 180;
export const radToDeg = (rad) => (rad * 180) / Math.PI;
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;

// ─── Physics Formula Helpers ──────────────────────────────────────────

/** Speed of sound in dry air (m/s) as a function of temperature in °C. */
export function speedOfSoundAir(tempC = 20) {
  return 331.3 + 0.606 * tempC;
}

/** Acoustic impedance Z = rho * c (Rayl = kg m^-2 s^-1). */
export function acousticImpedance(rho, c) {
  return rho * c;
}

/** Normal-incidence intensity reflection coefficient alpha = ((Z2 - Z1)/(Z2 + Z1))^2. */
export function acousticReflectionCoeff(z1, z2) {
  const denom = z1 + z2;
  if (denom <= 0) return 0;
  const r = (z2 - z1) / denom;
  return r * r;
}

/** Sound intensity level in dB relative to I0 = 1e-12 W/m^2. */
export function dbFromIntensity(I, I0 = 1e-12) {
  if (I <= 0) return 0;
  return 10 * Math.log10(I / I0);
}

/** Intensity in W/m^2 from decibel level L (dB). */
export function intensityFromDb(L, I0 = 1e-12) {
  return I0 * Math.pow(10, L / 10);
}

/**
 * General Doppler frequency:
 * vo > 0 means observer moves TOWARD source; vs > 0 means source moves TOWARD observer.
 */
export function dopplerFreq(f0, v, vo = 0, vs = 0) {
  const denom = v - vs;
  if (Math.abs(denom) < 1e-3) return Infinity;
  return f0 * ((v + vo) / denom);
}

/** Visible wavelength (380-700 nm) to RGB helper (for EM spectrum & Doppler redshift). */
export function wavelengthToRGB(nm) {
  const w = clamp(Number(nm) || 550, 380, 700);
  let r = 0;
  let g = 0;
  let b = 0;
  if (w < 440) {
    r = -(w - 440) / 60;
    b = 1;
  } else if (w < 490) {
    g = (w - 440) / 50;
    b = 1;
  } else if (w < 510) {
    g = 1;
    b = -(w - 510) / 20;
  } else if (w < 580) {
    r = (w - 510) / 70;
    g = 1;
  } else if (w < 645) {
    r = 1;
    g = -(w - 645) / 65;
  } else {
    r = 1;
  }
  let factor = 1.0;
  if (w < 420) factor = 0.35 + (0.65 * (w - 380)) / 40;
  else if (w > 660) factor = 0.45 + (0.55 * (700 - w)) / 40;
  const gamma = 0.8;
  const adj = (c) => (c <= 0 ? 0 : Math.pow(c * factor, gamma));
  const rf = clamp(adj(r), 0, 1);
  const gf = clamp(adj(g), 0, 1);
  const bf = clamp(adj(b), 0, 1);
  const ri = Math.round(rf * 255);
  const gi = Math.round(gf * 255);
  const bi = Math.round(bf * 255);
  const hex = (ri << 16) | (gi << 8) | bi;
  return {
    r: rf,
    g: gf,
    b: bf,
    hex,
    css: `rgb(${ri}, ${gi}, ${bi})`,
    hexString: `#${hex.toString(16).padStart(6, '0')}`,
    threeColor: new THREE.Color(rf, gf, bf),
  };
}

// ─── Shared PBR Materials ─────────────────────────────────────────────

export function makeAnodizedMat(color = 0x1a2232, roughness = 0.38, metalness = 0.78) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

export function makeMetalMat(color = 0x94a3b8, roughness = 0.28, metalness = 0.88) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

export function makeBrassMat(color = 0xd4a950) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.28, metalness: 0.92 });
}

export function makeGlassMat({
  color = 0xbce8ff,
  opacity = 0.32,
  roughness = 0.06,
  transmission = 0.82,
  ior = 1.5,
} = {}) {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness,
    metalness: 0,
    transmission,
    ior,
    thickness: 0.6,
    transparent: true,
    opacity,
    depthWrite: false,
    clearcoat: 1.0,
  });
}

export function makeEmissiveMat(color = 0x38bdf8, emissiveIntensity = 0.85, roughness = 0.25) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity,
    roughness,
    metalness: 0.2,
  });
}

// ─── Reusable 3D Lab Table ────────────────────────────────────────────

export function createLabTable() {
  const group = new THREE.Group();
  const { TABLE_W, TABLE_D, TABLE_THICKNESS } = LAB_CONSTANTS;

  // Slate bench top with crisp ruler canvas texture
  const texCanvas = document.createElement('canvas');
  texCanvas.width = 1024;
  texCanvas.height = 512;
  const ctx = texCanvas.getContext('2d');
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 1024, 512);

  // Subtle laboratory grid lines
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= 1024; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  for (let y = 0; y <= 512; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
  }

  // Front ruler scale bar
  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.fillRect(0, 466, 1024, 46);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, 466);
  ctx.lineTo(1024, 466);
  ctx.stroke();

  ctx.fillStyle = '#94a3b8';
  ctx.font = "600 14px 'JetBrains Mono', monospace";
  ctx.textAlign = 'center';
  const ticks = 16;
  for (let i = 0; i <= ticks; i++) {
    const x = 32 + (i / ticks) * (1024 - 64);
    const major = i % 2 === 0;
    ctx.beginPath();
    ctx.moveTo(x, 466);
    ctx.lineTo(x, major ? 484 : 476);
    ctx.stroke();
    if (major) {
      const val = i - 8;
      ctx.fillText(val > 0 ? `+${val}` : String(val), x, 502);
    }
  }

  const topTex = new THREE.CanvasTexture(texCanvas);
  topTex.colorSpace = THREE.SRGBColorSpace;
  topTex.anisotropy = 4;

  const sideMat = makeAnodizedMat(0x162033, 0.45, 0.65);
  const topMat = new THREE.MeshStandardMaterial({
    map: topTex,
    roughness: 0.62,
    metalness: 0.22,
  });

  const slab = new THREE.Mesh(
    new THREE.BoxGeometry(TABLE_W, TABLE_THICKNESS, TABLE_D),
    [sideMat, sideMat, topMat, sideMat, sideMat, sideMat]
  );
  slab.position.y = -TABLE_THICKNESS / 2;
  slab.receiveShadow = true;
  group.add(slab);

  // Subtle brushed-metal front trim rail
  const trim = new THREE.Mesh(
    new THREE.BoxGeometry(TABLE_W + 0.08, 0.14, 0.08),
    makeMetalMat(0x475569, 0.35, 0.85)
  );
  trim.position.set(0, -0.09, TABLE_D / 2 + 0.02);
  group.add(trim);

  // Four anodized steel legs extending down to floor
  const legGeom = new THREE.CylinderGeometry(0.18, 0.2, 2.2, 14);
  const legMat = makeAnodizedMat(0x111827, 0.42, 0.8);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const leg = new THREE.Mesh(legGeom, legMat);
      leg.position.set(sx * (TABLE_W / 2 - 0.8), -TABLE_THICKNESS - 1.1, sz * (TABLE_D / 2 - 0.6));
      group.add(leg);
    }
  }

  return group;
}

// ─── Reusable 3D Geometry Helpers ─────────────────────────────────────

const _up = new THREE.Vector3(0, 1, 0);
const _dir = new THREE.Vector3();

export function positionCylinderBetween(mesh, p1, p2, radius = null) {
  _dir.subVectors(p2, p1);
  const len = _dir.length();
  if (len < 1e-5) {
    mesh.visible = false;
    return;
  }
  mesh.visible = true;
  mesh.position.copy(p1).addScaledVector(_dir, 0.5);
  _dir.normalize();
  mesh.quaternion.setFromUnitVectors(_up, _dir);
  if (mesh.userData.unitCylinder) {
    const r = radius ?? mesh.userData.radius ?? 0.04;
    mesh.scale.set(r, len, r);
  }
}

/**
 * Reusable 3D vector arrow with `.setEndpoints(p1, p2, opacity, hexColor)`.
 */
export function createArrow3D(color = 0x38bdf8, shaftRadius = 0.04, headRadius = 0.12, headLen = 0.32) {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.95,
    toneMapped: false,
  });

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 10), mat);
  shaft.userData.unitCylinder = true;
  shaft.userData.radius = shaftRadius;

  const head = new THREE.Mesh(new THREE.ConeGeometry(headRadius, headLen, 12), mat);
  group.add(shaft, head);

  const tmpDir = new THREE.Vector3();
  const shaftEnd = new THREE.Vector3();
  const headCenter = new THREE.Vector3();

  group.setEndpoints = (p1, p2, opacity = 1.0, hexColor = null) => {
    tmpDir.subVectors(p2, p1);
    const len = tmpDir.length();
    if (len < 0.04 || opacity <= 0.01) {
      group.visible = false;
      return;
    }
    group.visible = true;
    const effHead = Math.min(headLen, len * 0.45);
    const shaftLen = Math.max(0.001, len - effHead);
    tmpDir.normalize();

    shaftEnd.copy(p1).addScaledVector(tmpDir, shaftLen);
    positionCylinderBetween(shaft, p1, shaftEnd, shaftRadius);

    headCenter.copy(p1).addScaledVector(tmpDir, shaftLen + effHead * 0.5);
    head.position.copy(headCenter);
    head.quaternion.setFromUnitVectors(_up, tmpDir);
    head.scale.set(1, effHead / headLen, 1);

    mat.opacity = clamp(opacity, 0, 1);
    if (hexColor !== null) mat.color.set(hexColor);
  };

  return group;
}

/**
 * Dashed line segment with `.setEndpoints(a, b, newColor, newOpacity)`.
 */
export function createDashedLine(p1, p2, color = 0x94a3b8, dashSize = 0.22, gapSize = 0.14, opacity = 0.85) {
  const geom = new THREE.BufferGeometry().setFromPoints([p1.clone(), p2.clone()]);
  const mat = new THREE.LineDashedMaterial({
    color,
    dashSize,
    gapSize,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  const line = new THREE.Line(geom, mat);
  line.computeLineDistances();
  line.setEndpoints = (a, b, newColor = null, newOpacity = null) => {
    const pos = line.geometry.attributes.position;
    pos.setXYZ(0, a.x, a.y, a.z);
    pos.setXYZ(1, b.x, b.y, b.z);
    pos.needsUpdate = true;
    line.computeLineDistances();
    if (newColor !== null) mat.color.set(newColor);
    if (newOpacity !== null) mat.opacity = newOpacity;
  };
  return line;
}

/**
 * Zero-GC dynamic thick ribbon wave mesh (updates vertex buffer in place every frame!).
 * `plane`: 'xy' (vertical standing/transverse wave) or 'xz' (horizontal wave on table).
 */
export function createDynamicWaveRibbon(numPoints = 160, halfWidth = 0.065, color = 0x38bdf8, options = {}) {
  const { opacity = 0.96, plane = 'xy', doubleSided = true } = options;
  const positions = new Float32Array(numPoints * 2 * 3);
  const indices = [];
  for (let i = 0; i < numPoints - 1; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, b, c, b, d, c);
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geom.setIndex(indices);

  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: opacity < 1,
    opacity,
    side: doubleSided ? THREE.DoubleSide : THREE.FrontSide,
    toneMapped: false,
  });
  const mesh = new THREE.Mesh(geom, mat);
  mesh.frustumCulled = false;

  /**
   * Update vertices from array of `{ x, y, z }` points (length === numPoints).
   * Ribbon normal spreads perpendicular to curve tangent inside the chosen plane.
   */
  mesh.setPoints = (pts, widthScale = 1.0) => {
    const pos = geom.attributes.position.array;
    const hw = halfWidth * widthScale;
    const n = Math.min(numPoints, pts.length);
    for (let i = 0; i < n; i++) {
      const prev = pts[Math.max(0, i - 1)];
      const next = pts[Math.min(n - 1, i + 1)];
      let nx = 0;
      let ny = 0;
      let nz = 0;
      if (plane === 'xz') {
        const dx = next.x - prev.x;
        const dz = next.z - prev.z;
        const len = Math.hypot(dx, dz) || 1;
        nx = -dz / len;
        nz = dx / len;
      } else {
        const dx = next.x - prev.x;
        const dy = next.y - prev.y;
        const len = Math.hypot(dx, dy) || 1;
        nx = -dy / len;
        ny = dx / len;
      }
      const p = pts[i];
      const idx = i * 6;
      pos[idx] = p.x + nx * hw;
      pos[idx + 1] = p.y + ny * hw;
      pos[idx + 2] = p.z + nz * hw;
      pos[idx + 3] = p.x - nx * hw;
      pos[idx + 4] = p.y - ny * hw;
      pos[idx + 5] = p.z - nz * hw;
    }
    geom.attributes.position.needsUpdate = true;
  };

  mesh.setColor = (hex) => mat.color.set(hex);
  return mesh;
}

/**
 * Reusable dynamic polyline (fast zero-GC updates for dashed/secondary ghost waves).
 */
export function createDynamicLine(numPoints = 160, color = 0x94a3b8, opacity = 0.75) {
  const positions = new Float32Array(numPoints * 3);
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.LineBasicMaterial({
    color,
    transparent: opacity < 1,
    opacity,
    toneMapped: false,
  });
  const line = new THREE.Line(geom, mat);
  line.frustumCulled = false;

  line.setPoints = (pts) => {
    const pos = geom.attributes.position.array;
    const n = Math.min(numPoints, pts.length);
    for (let i = 0; i < n; i++) {
      const p = pts[i];
      pos[i * 3] = p.x;
      pos[i * 3 + 1] = p.y;
      pos[i * 3 + 2] = p.z;
    }
    geom.attributes.position.needsUpdate = true;
  };
  return line;
}

/**
 * Glowing draggable handle marker (visual ring + sphere + generous invisible hit volume).
 */
export function createDragHandle(color = 0xfbbf24, radius = 0.24) {
  const group = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 0.55, 16, 16),
    makeEmissiveMat(color, 1.0, 0.2)
  );
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(radius, radius * 0.14, 10, 28),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.78, toneMapped: false })
  );
  const hitSphere = new THREE.Mesh(
    new THREE.SphereGeometry(radius * 2.2, 10, 10),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false })
  );
  group.add(core, ring, hitSphere);
  return group;
}

/**
 * Crisp floating canvas-sprite text label (auto-translated).
 */
export function createTextSprite(text, options = {}) {
  const {
    fontSize = 34,
    color = '#e2e8f0',
    bg = 'rgba(8, 13, 24, 0.80)',
    borderColor = 'rgba(148, 163, 184, 0.38)',
    paddingX = 14,
    paddingY = 8,
    scale = 0.011,
    fontWeight = '600',
    mono = true,
  } = options;

  const displayText = translateText(text);
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const font = `${fontWeight} ${fontSize}px ${mono ? "'JetBrains Mono', 'Noto Sans TC', 'Noto Sans SC', monospace" : "'Inter', 'Noto Sans TC', 'Noto Sans SC', sans-serif"}`;
  ctx.font = font;
  const metrics = ctx.measureText(displayText);
  const w = Math.ceil(metrics.width + paddingX * 2);
  const h = Math.ceil(fontSize + paddingY * 2);
  canvas.width = Math.max(4, w);
  canvas.height = Math.max(4, h);

  const r = Math.min(12, h / 2);
  if (bg) {
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(1, 1, w - 2, h - 2, r);
    ctx.fill();
  }
  if (borderColor) {
    ctx.strokeStyle = borderColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(1, 1, w - 2, h - 2, r);
    ctx.stroke();
  }

  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(displayText, w / 2, h / 2 + 1);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.LinearFilter;
  const mat = new THREE.SpriteMaterial({
    map: texture,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(w * scale, h * scale, 1);
  sprite.renderOrder = 25;
  sprite.userData.labelText = displayText;
  return sprite;
}

/**
 * Leak-free cached dynamic label updater for experiments.
 */
export function setDynamicLabel(labelMap, parent, key, text, position, options = {}) {
  const translated = translateText(text);
  const existing = labelMap.get(key);
  if (existing && existing.userData.labelText === translated) {
    existing.position.copy(position);
    existing.visible = true;
    return existing;
  }
  if (existing) {
    parent.remove(existing);
    disposeObject3D(existing);
    labelMap.delete(key);
  }
  const sprite = createTextSprite(text, options);
  sprite.position.copy(position);
  parent.add(sprite);
  labelMap.set(key, sprite);
  return sprite;
}

/**
 * Recursively dispose geometries, materials, and textures inside an Object3D.
 */
export function disposeObject3D(obj) {
  if (!obj) return;
  const disposedGeoms = new Set();
  const disposedMats = new Set();
  const disposedTex = new Set();

  obj.traverse((child) => {
    if (child.geometry && !disposedGeoms.has(child.geometry)) {
      disposedGeoms.add(child.geometry);
      child.geometry.dispose();
    }
    if (child.material) {
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      for (const mat of mats) {
        if (!mat || disposedMats.has(mat)) continue;
        disposedMats.add(mat);
        for (const key of Object.keys(mat)) {
          const val = mat[key];
          if (val && val.isTexture && !disposedTex.has(val)) {
            disposedTex.add(val);
            val.dispose();
          }
        }
        mat.dispose();
      }
    }
  });
}
