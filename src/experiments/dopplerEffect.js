import * as THREE from 'three';
import {
  clamp,
  lerp,
  radToDeg,
  dopplerFreq,
  wavelengthToRGB,
  makeAnodizedMat,
  makeMetalMat,
  makeEmissiveMat,
  createDragHandle,
  setDynamicLabel,
  disposeObject3D,
} from '../utils/waveMath.js';

const V_SOUND = 343.0; // m/s
const WORLD_TO_M = 10.0; // 1 world unit = 10 m -> [-10, +10] = [-100 m, +100 m]
const TRACK_MIN_X = -10.5;
const TRACK_MAX_X = 10.5;
const C_WORLD = 3.2; // wavefront expansion speed in world units/s
const RING_POOL = 34;
const LIGHT_POOL = 18;
const BALMER_NM = [
  { name: 'Hα', nm: 656.3 },
  { name: 'Hβ', nm: 486.1 },
  { name: 'Hγ', nm: 434.0 },
  { name: 'Hδ', nm: 410.2 },
];

function computeLineOfSightFreq(f0, vsMach, voMach, xWorld, zObsWorld) {
  const dist = Math.hypot(xWorld, zObsWorld);
  const cosTheta = dist > 1e-4 ? -xWorld / dist : 0; // +1 approaching, -1 receding
  const vsLos = vsMach * V_SOUND * cosTheta;
  const vo = voMach * V_SOUND;
  // Guard near sonic singularity (v - vsLos -> 0)
  const denom = V_SOUND - vsLos;
  if (Math.abs(denom) < 0.08 * V_SOUND) {
    return clamp(f0 * ((V_SOUND + vo) / (0.08 * V_SOUND)), 120, 4500);
  }
  const fObs = dopplerFreq(f0, V_SOUND, vo, vsLos);
  if (!Number.isFinite(fObs) || fObs <= 0) return clamp(f0 * 4, 120, 4500);
  return clamp(Math.abs(fObs), 80, 4500);
}

function relativisticDopplerNm(lambda0, beta) {
  const b = clamp(beta, -0.6, 0.6);
  return lambda0 * Math.sqrt((1 + b) / (1 - b));
}

export default {
  id: 'dopplerEffect',
  title: 'Doppler Effect, Mach Cone & Redshift',
  shortTitle: 'Doppler Effect & Shock',
  formulaPreview: 'f′ = f₀ (v ± vₒ)/(v ∓ vₛ)',
  description:
    'Watch wavefronts compress ahead of a moving ambulance or form a supersonic Mach shock cone behind a jet, or switch to cosmic redshift to observe stellar hydrogen lines shift.',
  benchChip: 'Acoustic Field: 200 × 120 m',
  hideLabTable: true,
  hasAudio: true,
  sceneBackground: 0x091221,
  projectorBackground: 0x17253b,
  iconSvg: `<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11.5" cy="9" r="2"/><circle cx="10.2" cy="9" r="4.2" stroke-opacity="0.75"/><circle cx="8.6" cy="9" r="6.6" stroke-opacity="0.45"/></svg>`,
  cameraPreset: {
    pos3D: [0.0, 14.5, 16.5],
    target3D: [0.0, 0.4, 0.0],
    view2D: 'top',
    orthoHeight: 16.8,
    target2D: [0.0, 0.4, 0.0],
  },
  defaultParams: {
    mode: 'acoustic',
    vsMach: 0.55,
    vOverC: 0.12,
    voMach: 0.0,
    f0: 500,
    observerZ: 2.2,
    paused: false,
  },
  controls: [
    {
      type: 'segmented',
      key: 'mode',
      label: 'Doppler Scenario',
      options: [
        { value: 'acoustic', label: 'Acoustic' },
        { value: 'mach', label: 'Jet Mach Cone' },
        { value: 'redshift', label: 'Optical Redshift' },
      ],
    },
    {
      type: 'range',
      key: 'vsMach',
      label: 'Source Speed vₛ / v (Mach)',
      min: 0.0,
      max: 2.0,
      step: 0.05,
      unit: 'M',
      decimals: 2,
      enabledWhen: (p) => p.mode !== 'redshift',
      hint: 'M < 1 subsonic · M = 1 sonic barrier · M > 1 Mach shock cone',
    },
    {
      type: 'range',
      key: 'vOverC',
      label: 'Star Radial Velocity v / c',
      min: -0.3,
      max: 0.3,
      step: 0.01,
      unit: 'c',
      decimals: 2,
      enabledWhen: (p) => p.mode === 'redshift',
      hint: '+v/c receding (Redshift) · −v/c approaching (Blueshift)',
    },
    {
      type: 'range',
      key: 'voMach',
      label: 'Observer Speed vₒ / v',
      min: -0.5,
      max: 0.5,
      step: 0.05,
      unit: 'M',
      decimals: 2,
      enabledWhen: (p) => p.mode !== 'redshift',
      hint: '+ toward source increases f′ · − away decreases f′',
    },
    {
      type: 'range',
      key: 'f0',
      label: 'Emitted Frequency f₀',
      min: 300,
      max: 1000,
      step: 10,
      unit: 'Hz',
      decimals: 0,
      enabledWhen: (p) => p.mode !== 'redshift',
    },
    {
      type: 'range',
      key: 'observerZ',
      label: 'Roadside Observer Offset',
      min: 0.5,
      max: 4.0,
      step: 0.1,
      unit: 'm',
      decimals: 1,
      enabledWhen: (p) => p.mode !== 'redshift',
      hint: 'Drag the amber observer marker closer or further from the road',
    },
    {
      type: 'toggle',
      key: 'paused',
      label: 'Pause Motion',
    },
    {
      type: 'button',
      key: 'resetPass',
      label: 'Restart Pass-By',
      enabledWhen: (p) => p.mode !== 'redshift',
    },
  ],

  _state: null,

  init(parentGroup, ui) {
    const root = new THREE.Group();
    root.name = 'dopplerEffectRoot';
    parentGroup.add(root);

    const labels = new Map();
    const darkMat = makeAnodizedMat(0x182234, 0.45, 0.65);
    const chromeMat = makeMetalMat(0xcbd5e1, 0.25, 0.88);
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35, metalness: 0.18 });
    const redMat = makeEmissiveMat(0xef4444, 0.9, 0.3);
    const blueMat = makeEmissiveMat(0x3b82f6, 1.1, 0.25);

    // ─── MODE 1 & 2: ACOUSTIC ROADWAY + SUPERSONIC JET ───────────────
    const acousticGroup = new THREE.Group();
    root.add(acousticGroup);

    // Nocturnal landscape ground & subtle tactical grid
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(46, 30),
      new THREE.MeshStandardMaterial({ color: 0x0b1526, roughness: 0.92, metalness: 0.08 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.04;
    ground.receiveShadow = true;
    acousticGroup.add(ground);

    const fieldGrid = new THREE.GridHelper(32, 32, 0x1e3a5f, 0x11223a);
    fieldGrid.position.y = -0.02;
    acousticGroup.add(fieldGrid);

    // Asphalt highway / runway strip
    const road = new THREE.Mesh(
      new THREE.BoxGeometry(28, 0.06, 2.5),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.82, metalness: 0.05 })
    );
    road.position.y = -0.01;
    acousticGroup.add(road);

    // Dashed yellow highway lane markings
    const dashGeom = new THREE.BoxGeometry(0.85, 0.02, 0.1);
    const dashMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
    for (let x = -12; x <= 12; x += 2.0) {
      const dash = new THREE.Mesh(dashGeom, dashMat);
      dash.position.set(x, 0.03, 0);
      acousticGroup.add(dash);
    }

    // Moving Vehicle Container
    const vehicleGroup = new THREE.Group();
    vehicleGroup.position.set(-7.5, 0.05, 0);
    acousticGroup.add(vehicleGroup);

    // Sub-model A: 3D Ambulance
    const ambulanceGroup = new THREE.Group();
    vehicleGroup.add(ambulanceGroup);

    const ambBody = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.88, 0.96), whiteMat);
    ambBody.position.set(-0.1, 0.62, 0);
    ambBody.castShadow = true;
    ambulanceGroup.add(ambBody);

    const ambCab = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.68, 0.9), whiteMat);
    ambCab.position.set(0.95, 0.52, 0);
    ambulanceGroup.add(ambCab);

    const windshield = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.34, 0.82),
      makeAnodizedMat(0x0f172a, 0.15, 0.8)
    );
    windshield.position.set(1.22, 0.62, 0);
    ambulanceGroup.add(windshield);

    // Red emergency stripe & cross
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.16, 0.99), redMat);
    stripe.position.set(0.1, 0.45, 0);
    ambulanceGroup.add(stripe);

    const sirenRedMat = makeEmissiveMat(0xef4444, 1.4, 0.2);
    const sirenBlueMat = makeEmissiveMat(0x38bdf8, 1.4, 0.2);
    const sirenRed = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.3), sirenRedMat);
    sirenRed.position.set(0.55, 1.12, -0.2);
    const sirenBlue = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.3), sirenBlueMat);
    sirenBlue.position.set(0.55, 1.12, 0.2);
    ambulanceGroup.add(sirenRed, sirenBlue);

    const wheelGeom = new THREE.CylinderGeometry(0.22, 0.22, 0.16, 16);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });
    for (const wx of [-0.62, 0.82]) {
      for (const wz of [-0.48, 0.48]) {
        const wh = new THREE.Mesh(wheelGeom, wheelMat);
        wh.rotation.x = Math.PI / 2;
        wh.position.set(wx, 0.22, wz);
        ambulanceGroup.add(wh);
      }
    }

    // Sub-model B: Sleek 3D Supersonic Jet
    const jetGroup = new THREE.Group();
    jetGroup.visible = false;
    vehicleGroup.add(jetGroup);

    const fuselage = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.28, 2.5, 18), chromeMat);
    fuselage.rotation.z = -Math.PI / 2;
    fuselage.position.set(0, 0.95, 0);
    jetGroup.add(fuselage);

    const noseCone = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.85, 16), darkMat);
    noseCone.rotation.z = -Math.PI / 2;
    noseCone.position.set(1.65, 0.95, 0);
    jetGroup.add(noseCone);

    // Swept delta wings (BufferGeometry extruded or crisp flat diamond)
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0.8, 0);
    wingShape.lineTo(-1.1, 1.35);
    wingShape.lineTo(-1.25, 1.1);
    wingShape.lineTo(-0.85, 0);
    wingShape.lineTo(-1.25, -1.1);
    wingShape.lineTo(-1.1, -1.35);
    wingShape.closePath();
    const wingMesh = new THREE.Mesh(new THREE.ExtrudeGeometry(wingShape, { depth: 0.08, bevelEnabled: false }), chromeMat);
    wingMesh.rotation.x = Math.PI / 2;
    wingMesh.position.set(0, 0.98, 0);
    jetGroup.add(wingMesh);

    const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), blueMat);
    canopy.scale.set(2.2, 0.75, 0.72);
    canopy.position.set(0.68, 1.15, 0);
    jetGroup.add(canopy);

    const tailFin = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.65, 0.07), darkMat);
    tailFin.position.set(-0.95, 1.32, 0);
    jetGroup.add(tailFin);

    const burnerMat = makeEmissiveMat(0xf97316, 1.8, 0.2);
    const afterburner = new THREE.Mesh(new THREE.ConeGeometry(0.22, 1.1, 14), burnerMat);
    afterburner.rotation.z = Math.PI / 2;
    afterburner.position.set(-1.72, 0.95, 0);
    jetGroup.add(afterburner);

    // Luminous Supersonic Mach Shock Cone (attached to vehicle, visible when M > 1.01!)
    const machConeGroup = new THREE.Group();
    machConeGroup.visible = false;
    vehicleGroup.add(machConeGroup);

    const shockConeMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
      toneMapped: false,
    });
    // Unit cone with apex at +X and base opening toward -X (scaled dynamically in update!)
    const shockConeGeom = new THREE.ConeGeometry(1.0, 1.0, 32, 1, true);
    shockConeGeom.translate(0, -0.5, 0);
    shockConeGeom.rotateZ(-Math.PI / 2);
    const shockConeMesh = new THREE.Mesh(shockConeGeom, shockConeMat);
    shockConeMesh.position.set(1.6, 0.55, 0);
    machConeGroup.add(shockConeMesh);

    // Crisp luminous shock-front edge lines on the XZ plane
    const shockEdgeMat = new THREE.LineBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.95 });
    const shockEdgeGeom = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(1.6, 0.45, 0),
      new THREE.Vector3(-8, 0.45, 5),
      new THREE.Vector3(1.6, 0.45, 0),
      new THREE.Vector3(-8, 0.45, -5),
    ]);
    const shockEdges = new THREE.LineSegments(shockEdgeGeom, shockEdgeMat);
    machConeGroup.add(shockEdges);

    // Pooled Expanding Wavefront Rings (Zero GC!)
    const ringGeom = new THREE.TorusGeometry(1.0, 0.036, 10, 48);
    const waveRings = [];
    for (let i = 0; i < RING_POOL; i += 1) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.0,
        toneMapped: false,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(ringGeom, mat);
      mesh.rotation.x = Math.PI / 2;
      mesh.position.y = 0.25;
      mesh.visible = false;
      acousticGroup.add(mesh);
      waveRings.push({ mesh, mat, active: false, originX: 0, age: 0 });
    }

    // Draggable Roadside Observer (at x = 0, z = observerZ * 1.4)
    const obsGroup = new THREE.Group();
    obsGroup.position.set(0, 0, 2.2 * 1.4);
    acousticGroup.add(obsGroup);

    const obsPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.14, 20), darkMat);
    obsPedestal.position.y = 0.07;
    obsGroup.add(obsPedestal);

    const obsBody = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 1.05, 16), makeAnodizedMat(0x0284c7, 0.45, 0.3));
    obsBody.position.y = 0.66;
    obsGroup.add(obsBody);

    const obsHead = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), whiteMat);
    obsHead.position.y = 1.42;
    obsGroup.add(obsHead);

    const obsHaloMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.75,
      toneMapped: false,
    });
    const obsHalo = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.045, 10, 28), obsHaloMat);
    obsHalo.rotation.x = Math.PI / 2;
    obsHalo.position.y = 0.25;
    obsGroup.add(obsHalo);

    const obsHandle = createDragHandle(0xfbbf24, 0.3);
    obsHandle.position.set(0, 2.05, 0);
    obsGroup.add(obsHandle);

    // ─── MODE 3: OPTICAL REDSHIFT / BLUESHIFT (COSMIC SPACE) ─────────
    const redshiftGroup = new THREE.Group();
    redshiftGroup.visible = false;
    root.add(redshiftGroup);

    // Procedural starfield (allocated once in init!)
    const starCount = 320;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i += 1) {
      starPos[i * 3] = (Math.random() - 0.5) * 44;
      starPos[i * 3 + 1] = (Math.random() - 0.5) * 20;
      starPos[i * 3 + 2] = (Math.random() - 0.5) * 30 - 4;
    }
    const starGeom = new THREE.BufferGeometry();
    starGeom.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const stars = new THREE.Points(
      starGeom,
      new THREE.PointsMaterial({ color: 0xe2e8f0, size: 0.11, transparent: true, opacity: 0.75 })
    );
    redshiftGroup.add(stars);

    // Observatory Telescope on Left (x = -7.6)
    const scopeGroup = new THREE.Group();
    scopeGroup.position.set(-7.6, 0, 0);
    redshiftGroup.add(scopeGroup);

    const scopeTripod = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.45, 1.8, 12), darkMat);
    scopeTripod.position.y = -0.9;
    scopeGroup.add(scopeTripod);

    const scopeTube = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.34, 2.5, 22), chromeMat);
    scopeTube.rotation.z = -Math.PI / 2;
    scopeTube.position.set(0.3, 0.3, 0);
    scopeGroup.add(scopeTube);

    const scopeLens = new THREE.Mesh(
      new THREE.CircleGeometry(0.4, 22),
      makeEmissiveMat(0x38bdf8, 0.75, 0.15)
    );
    scopeLens.rotation.y = Math.PI / 2;
    scopeLens.position.set(1.56, 0.3, 0);
    scopeGroup.add(scopeLens);

    // Moving Distant Star / Galaxy
    const starGroup = new THREE.Group();
    starGroup.position.set(3.5, 0.3, 0);
    redshiftGroup.add(starGroup);

    const starCoreMat = makeEmissiveMat(0xfff4d6, 1.6, 0.15);
    const starCore = new THREE.Mesh(new THREE.SphereGeometry(0.85, 28, 24), starCoreMat);
    starGroup.add(starCore);

    const starCoronaMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      toneMapped: false,
    });
    const starCorona = new THREE.Mesh(new THREE.SphereGeometry(1.45, 24, 20), starCoronaMat);
    starGroup.add(starCorona);

    // Pooled Optical Wavefront Rings around Star
    const lightRingGeom = new THREE.TorusGeometry(1.0, 0.04, 10, 48);
    const lightRings = [];
    for (let i = 0; i < LIGHT_POOL; i += 1) {
      const m = new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.0,
        toneMapped: false,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(lightRingGeom, m);
      mesh.rotation.x = Math.PI / 2;
      mesh.position.y = 0.3;
      mesh.visible = false;
      redshiftGroup.add(mesh);
      lightRings.push({ mesh, mat: m, active: false, originX: 3.5, age: 0 });
    }

    this._state = {
      root,
      ui,
      labels,
      params: { ...this.defaultParams },
      lastMode: 'acoustic',
      acousticGroup,
      redshiftGroup,
      vehicleGroup,
      ambulanceGroup,
      jetGroup,
      sirenRedMat,
      sirenBlueMat,
      machConeGroup,
      shockConeMesh,
      shockEdgeGeom,
      waveRings,
      ringCursor: 0,
      emitTimer: 0,
      obsGroup,
      obsHalo,
      obsHaloMat,
      obsHandle,
      starGroup,
      starCoreMat,
      starCoronaMat,
      lightRings,
      lightCursor: 0,
      lightEmitTimer: 0,
      vehicleX: -7.5,
      starX: 2.5,
      hudThrottle: 0,
      currentFObs: 500,
      boomPlayedThisPass: false,
      boomFlash: 0,
    };
  },

  onAudioEnabled(params) {
    this.update(params);
  },

  onAction(actionKey) {
    const st = this._state;
    if (!st) return;
    if (actionKey === 'resetPass') {
      this._resetPassBy();
    }
  },

  _resetPassBy() {
    const st = this._state;
    if (!st) return;
    st.vehicleX = -8.8;
    st.vehicleGroup.position.x = st.vehicleX;
    st.emitTimer = 0;
    st.boomPlayedThisPass = false;
    st.boomFlash = 0;
    for (const r of st.waveRings) {
      r.active = false;
      r.mesh.visible = false;
    }
  },

  getDragHandles() {
    const st = this._state;
    if (!st || st.params.mode === 'redshift') return [];
    return [{ id: 'observer', object: st.obsHandle, plane: 'xz', axis: 'z', cursor: 'ns-resize' }];
  },

  onDrag(handleId, worldPos) {
    const st = this._state;
    if (!st || handleId !== 'observer') return;
    const nextZ = clamp(Math.round((worldPos.z / 1.4) * 10) / 10, 0.5, 4.0);
    st.ui.setParams({ observerZ: nextZ });
  },

  update(params) {
    const st = this._state;
    if (!st) return;

    const prevMode = st.lastMode;
    st.lastMode = params.mode;
    st.params = { ...params };

    // Auto-set intuitive Mach defaults when switching between Acoustic <-> Jet Mach Cone
    if (prevMode !== params.mode) {
      if (params.mode === 'mach' && params.vsMach < 1.1) {
        st.ui.setParams({ vsMach: 1.45 });
        return;
      }
      if (params.mode === 'acoustic' && params.vsMach >= 1.0) {
        st.ui.setParams({ vsMach: 0.55 });
        return;
      }
      if (params.mode !== 'redshift') {
        this._resetPassBy();
      } else {
        st.starX = 1.5;
        for (const r of st.lightRings) {
          r.active = false;
          r.mesh.visible = false;
        }
      }
    }

    const isRedshift = params.mode === 'redshift';
    const isMachModel = params.mode === 'mach';

    st.acousticGroup.visible = !isRedshift;
    st.redshiftGroup.visible = isRedshift;
    st.ambulanceGroup.visible = !isMachModel;
    st.jetGroup.visible = isMachModel;

    // Clear stale labels
    for (const spr of st.labels.values()) spr.visible = false;

    if (!isRedshift) {
      st.ui.setBenchChip('Acoustic Field: 200 × 120 m');
      const vsMach = clamp(Number(params.vsMach) || 0, 0, 2.0);
      const obsZWorld = clamp(Number(params.observerZ) || 2.2, 0.5, 4.0) * 1.4;
      st.obsGroup.position.z = obsZWorld;

      // Update Mach shock cone geometry when supersonic (M > 1.01)
      const isSupersonic = vsMach > 1.01;
      st.machConeGroup.visible = isSupersonic;
      if (isSupersonic) {
        const sinA = 1 / vsMach;
        const alpha = Math.asin(clamp(sinA, 0.05, 0.999));
        const coneLen = 11.5;
        const coneRad = coneLen * Math.tan(alpha);
        st.shockConeMesh.scale.set(coneLen, coneRad, coneRad);

        const pos = st.shockEdgeGeom.attributes.position;
        const apexX = 1.6;
        pos.setXYZ(0, apexX, 0.42, 0);
        pos.setXYZ(1, apexX - coneLen, 0.42, coneRad);
        pos.setXYZ(2, apexX, 0.42, 0);
        pos.setXYZ(3, apexX - coneLen, 0.42, -coneRad);
        pos.needsUpdate = true;
      }

      if (params.paused) {
        st.ui.audio.silence();
      }

      setDynamicLabel(
        st.labels,
        st.root,
        'veh',
        `${params.mode === 'mach' ? 'Jet' : 'Ambulance'} · M = ${vsMach.toFixed(2)}`,
        new THREE.Vector3(st.vehicleX, 2.15, 0),
        { color: isSupersonic ? '#fde047' : '#7dd3fc', scale: 0.011 }
      );
      setDynamicLabel(
        st.labels,
        st.root,
        'obs',
        `Observer · z = ${Number(params.observerZ).toFixed(1)} m`,
        new THREE.Vector3(0, 2.75, obsZWorld),
        { color: '#6ee7b7', borderColor: 'rgba(52,211,153,0.55)', scale: 0.011 }
      );

      this._refreshAcousticTelemetry();
    } else {
      st.ui.setBenchChip('Deep Space · Relativistic Optical Doppler');
      st.ui.audio.silence();
      const beta = clamp(Number(params.vOverC) || 0, -0.3, 0.3);
      const haObs = relativisticDopplerNm(656.3, beta);
      const hbObs = relativisticDopplerNm(486.1, beta);
      const zVal = haObs / 656.3 - 1;

      // Tint distant star using shifted green-yellow reference (540 nm -> shifted)
      const starRgb = wavelengthToRGB(clamp(relativisticDopplerNm(540, beta), 390, 690));
      st.starCoreMat.color.copy(starRgb.threeColor);
      st.starCoreMat.emissive.copy(starRgb.threeColor);
      st.starCoronaMat.color.copy(starRgb.threeColor);

      setDynamicLabel(st.labels, st.root, 'tel', 'Earth Telescope', new THREE.Vector3(-7.6, 1.85, 0), {
        color: '#7dd3fc',
        scale: 0.011,
      });
      setDynamicLabel(
        st.labels,
        st.root,
        'star',
        beta > 0.005 ? `Receding Star (+${beta.toFixed(2)}c)` : beta < -0.005 ? `Approaching Star (${beta.toFixed(2)}c)` : 'Stationary Star (0.00c)',
        new THREE.Vector3(st.starX, 2.35, 0),
        { color: starRgb.css, scale: 0.011 }
      );

      st.ui.setHUD({
        formulaLatex: '\\frac{\\lambda\'}{\\lambda_0} = \\sqrt{\\frac{1 + v/c}{1 - v/c}},\\quad z = \\frac{\\Delta\\lambda}{\\lambda_0}',
        formulaText: 'λ′/λ₀ = √((1+v/c)/(1−v/c)), z = Δλ/λ₀',
        badge:
          beta > 0.005
            ? { text: `Cosmic Redshift (z = +${zVal.toFixed(3)})`, tone: 'alert' }
            : beta < -0.005
              ? { text: `Cosmic Blueshift (z = ${zVal.toFixed(3)})`, tone: 'info' }
              : { text: 'Rest Frame (No Spectral Shift)', tone: 'good' },
        metrics: [
          { label: 'Velocity v / c', value: `${beta >= 0 ? '+' : ''}${beta.toFixed(2)} c`, tone: beta > 0 ? 'rose' : 'accent' },
          { label: 'Redshift z', value: `${zVal >= 0 ? '+' : ''}${zVal.toFixed(3)}`, tone: 'amber' },
          { label: 'Rest Hα Line', value: '656.3 nm', tone: '' },
          { label: 'Observed Hα′', value: `${haObs.toFixed(1)} nm`, tone: beta > 0 ? 'rose' : 'accent' },
          { label: 'Observed Hβ′', value: `${hbObs.toFixed(1)} nm`, tone: 'emerald' },
        ],
        note: 'Receding galaxies stretch light waves toward red (z > 0), providing direct evidence for an expanding universe!',
      });

      st.ui.setImagePreview({
        title: 'Hydrogen Balmer Spectrum',
        badge: `z = ${zVal >= 0 ? '+' : ''}${zVal.toFixed(3)}`,
        badgeTone: beta > 0.005 ? 'infinity' : beta < -0.005 ? 'virtual' : 'real',
        caption: 'Top: Lab Reference · Bottom: Shifted Star Absorption Lines',
        draw: (ctx, w, h) => drawBalmerSpectrumPip(ctx, w, h, beta),
      });

      // Lab Graph: H-alpha wavelength vs v/c
      const pts = [];
      for (let i = 0; i <= 80; i += 1) {
        const b = lerp(-0.3, 0.3, i / 80);
        pts.push({ x: b, y: relativisticDopplerNm(656.3, b) });
      }
      st.ui.setGraph({
        title: 'Relativistic Optical Doppler Shift (Hα Line)',
        subtitle: 'Observed Hα wavelength λ′ vs. radial velocity v/c',
        xLabel: 'Radial Velocity v / c',
        yLabel: 'Observed Hα Wavelength λ′ (nm)',
        xMin: -0.3,
        xMax: 0.3,
        yMin: 460,
        yMax: 920,
        xTicks: 6,
        yTicks: 5,
        formatX: (v) => v.toFixed(2),
        formatY: (v) => Math.round(v),
        series: [{ points: pts, color: '#f97316', width: 2.1 }],
        guides: [
          { y: 656.3, label: 'Rest Hα (656.3 nm)', color: 'rgba(148,163,184,0.75)' },
          { x: 0, color: 'rgba(148,163,184,0.4)' },
        ],
        currentPoint: { x: beta, y: haObs, color: '#fbbf24' },
        badgeText: `λ′ = ${haObs.toFixed(1)} nm (z = ${zVal >= 0 ? '+' : ''}${zVal.toFixed(3)})`,
      });
    }
  },

  _updateDopplerAudio() {
    const st = this._state;
    if (!st) return;
    const { params } = st;
    if (params.mode === 'redshift' || params.paused) {
      st.ui.audio.silence();
      return;
    }
    const vsMach = clamp(Number(params.vsMach) || 0, 0, 2.0);
    const voMach = clamp(Number(params.voMach) || 0, -0.5, 0.5);
    const f0 = clamp(Number(params.f0) || 500, 300, 1000);
    const obsZWorld = clamp(Number(params.observerZ) || 2.2, 0.5, 4.0) * 1.4;
    const fObs = computeLineOfSightFreq(f0, vsMach, voMach, st.vehicleX, obsZWorld);
    st.currentFObs = fObs;

    const dist = Math.hypot(st.vehicleX, obsZWorld);
    const distAtten = clamp(0.46 / (1 + 0.045 * dist * dist), 0.055, 0.46);
    const ratio = clamp(fObs / f0, 0.35, 3.0);

    st.ui.audio.setSiren({
      baseFreq: f0,
      dopplerRatio: ratio,
      gain: distAtten,
      mode: params.mode === 'mach' ? 'jet' : 'ambulance',
    });
  },

  _refreshAcousticTelemetry() {
    const st = this._state;
    if (!st) return;
    const { params } = st;
    const vsMach = clamp(Number(params.vsMach) || 0, 0, 2.0);
    const voMach = clamp(Number(params.voMach) || 0, -0.5, 0.5);
    const f0 = clamp(Number(params.f0) || 500, 300, 1000);
    const obsZWorld = clamp(Number(params.observerZ) || 2.2, 0.5, 4.0) * 1.4;
    const vs = vsMach * V_SOUND;
    const vo = voMach * V_SOUND;

    const fApp = vsMach < 0.99 ? dopplerFreq(f0, V_SOUND, vo, vs) : Infinity;
    const fRec = dopplerFreq(f0, V_SOUND, vo, -vs);
    const fCur = computeLineOfSightFreq(f0, vsMach, voMach, st.vehicleX, obsZWorld);
    st.currentFObs = fCur;

    const isSupersonic = vsMach > 1.01;
    const isSonic = Math.abs(vsMach - 1.0) <= 0.02;
    const machAngleDeg = isSupersonic ? radToDeg(Math.asin(1 / vsMach)) : null;

    // Live pitch-shifted ambulance siren / jet whoosh audio!
    this._updateDopplerAudio();

    // HUD
    let badge;
    if (isSupersonic) {
      badge = { text: `Supersonic Shock Cone · α = ${machAngleDeg.toFixed(1)}°`, tone: 'alert' };
    } else if (isSonic) {
      badge = { text: 'Sonic Barrier (Mach 1.0 · Wave Pile-Up!)', tone: 'warn' };
    } else if (st.vehicleX < -0.25) {
      badge = { text: 'Approaching · Higher Pitch (λ Compressed)', tone: 'good' };
    } else if (st.vehicleX > 0.25) {
      badge = { text: 'Receding · Lower Pitch (λ Stretched)', tone: 'info' };
    } else {
      badge = { text: 'Closest Approach · Pitch Drops Through f₀', tone: 'warn' };
    }

    st.ui.setHUD({
      formulaLatex: isSupersonic
        ? "f' = f_0\\frac{v \\pm v_o}{v \\mp v_s},\\quad \\sin\\alpha = \\frac{v}{v_s} = \\frac{1}{M}"
        : "f' = f_0\\frac{v \\pm v_o}{v \\mp v_s}",
      formulaText: 'f′ = f₀ (v ± vₒ) / (v ∓ vₛ)',
      badge,
      metrics: [
        { label: 'Mach Number M', value: `M = ${vsMach.toFixed(2)} (${Math.round(vs)} m/s)`, tone: isSupersonic ? 'rose' : 'accent' },
        { label: 'Approaching f_app', value: Number.isFinite(fApp) ? `${Math.round(fApp)} Hz` : 'Shock Front!', tone: 'emerald' },
        { label: 'Receding f_rec', value: `${Math.round(fRec)} Hz`, tone: 'amber' },
        { label: 'Observed Now f′', value: `${Math.round(fCur)} Hz`, tone: 'accent' },
        { label: 'Mach Half-Angle α', value: machAngleDeg !== null ? `${machAngleDeg.toFixed(1)}°` : 'Subsonic', tone: isSupersonic ? 'rose' : '' },
      ],
      note: isSupersonic
        ? 'When vₛ > v, overlapping circular wavefronts interfere constructively along the Mach shock cone (sonic boom!).'
        : 'Enable Audio (M) to hear the real-time Doppler pitch drop as the vehicle passes the roadside observer!',
    });

    // PiP Compression & Pitch Gauge
    st.ui.setImagePreview({
      title: isSupersonic ? 'Mach Shock Cone & Pitch' : 'Wavefront Compression Gauge',
      badge: `f′ = ${Math.round(fCur)} Hz`,
      badgeTone: isSupersonic ? 'infinity' : fCur >= f0 ? 'real' : 'virtual',
      caption: isSupersonic
        ? `sin α = 1 / ${vsMach.toFixed(2)} → α = ${machAngleDeg.toFixed(1)}°`
        : `f_app = ${Number.isFinite(fApp) ? Math.round(fApp) : '∞'} Hz · f₀ = ${f0} Hz · f_rec = ${Math.round(fRec)} Hz`,
      draw: (ctx, w, h) => drawAcousticGaugePip(ctx, w, h, f0, fCur, vsMach, machAngleDeg),
    });

    // Lab Graph: Observed frequency f' vs Vehicle Position x (-100 to +100 m)
    const pts = [];
    let yMax = f0 * 1.6;
    for (let i = 0; i <= 120; i += 1) {
      const xm = lerp(-100, 100, i / 120);
      const fy = computeLineOfSightFreq(f0, vsMach, voMach, xm / WORLD_TO_M, obsZWorld);
      pts.push({ x: xm, y: fy });
      if (fy > yMax) yMax = fy;
    }
    yMax = Math.min(2800, Math.max(f0 * 1.6, yMax * 1.08));
    const vehM = clamp(st.vehicleX * WORLD_TO_M, -100, 100);

    st.ui.setGraph({
      title: 'Pass-By Doppler Curve: Observed f′ vs. Position x',
      subtitle: `f₀ = ${f0} Hz · M = ${vsMach.toFixed(2)} · Observer offset z = ${params.observerZ.toFixed(1)} m`,
      xLabel: 'Vehicle Position x (m)',
      yLabel: 'Observed Frequency f′ (Hz)',
      xMin: -100,
      xMax: 100,
      yMin: 0,
      yMax,
      xTicks: 5,
      yTicks: 4,
      formatX: (v) => `${Math.round(v)}`,
      formatY: (v) => `${Math.round(v)}`,
      series: [{ points: pts, color: '#38bdf8', width: 2.1 }],
      guides: [
        { y: f0, label: `f₀ = ${f0} Hz`, color: 'rgba(148,163,184,0.75)' },
        { x: 0, label: 'Observer x=0', color: 'rgba(52,211,153,0.75)' },
      ],
      currentPoint: { x: vehM, y: Math.min(yMax, fCur), color: '#fbbf24' },
      badgeText: `f′(x=${Math.round(vehM)}m) = ${Math.round(fCur)} Hz`,
    });
  },

  tick(elapsed, dt) {
    const st = this._state;
    if (!st) return;
    const safeDt = Number.isFinite(dt) ? Math.min(dt, 0.05) : 0;
    const { params } = st;

    if (params.mode !== 'redshift') {
      // Flashing ambulance roof siren
      const flash = Math.sin(elapsed * 14) > 0;
      st.sirenRedMat.emissiveIntensity = flash ? 2.0 : 0.25;
      st.sirenBlueMat.emissiveIntensity = flash ? 0.25 : 2.0;

      if (!params.paused) {
        const vsMach = clamp(Number(params.vsMach) || 0, 0, 2.0);
        const vWorld = vsMach * C_WORLD;
        st.vehicleX += vWorld * safeDt;
        if (st.vehicleX > TRACK_MAX_X) {
          this._resetPassBy();
        }
        st.vehicleGroup.position.x = st.vehicleX;
        const vehLbl = st.labels.get('veh');
        if (vehLbl) vehLbl.position.x = st.vehicleX;

        // Smoothly update ambulance siren / jet whoosh every frame & trigger Sonic Boom on shock-cone arrival!
        const obsZWorld = clamp(Number(params.observerZ) || 2.2, 0.5, 4.0) * 1.4;
        if (vsMach > 1.01) {
          // Mach cone apex at vehicleX + 1.6 opens backward with cot(α) = sqrt(M² - 1)
          const shockFrontX = (st.vehicleX + 1.6) - obsZWorld * Math.sqrt(vsMach * vsMach - 1);
          if (!st.boomPlayedThisPass && shockFrontX >= 0) {
            st.boomPlayedThisPass = true;
            st.boomFlash = 1.0;
            st.ui.audio.playSonicBoom({ gain: 0.65 });
          }
        } else {
          st.boomPlayedThisPass = false;
        }
        this._updateDopplerAudio();

        // Emit pooled wavefront ring periodically (higher f0 -> tighter ring spacing!)
        const f0 = clamp(Number(params.f0) || 500, 300, 1000);
        const emitPeriod = clamp(0.46 * (500 / f0), 0.2, 0.65);
        st.emitTimer += safeDt;
        if (st.emitTimer >= emitPeriod) {
          st.emitTimer -= emitPeriod;
          const r = st.waveRings[st.ringCursor];
          st.ringCursor = (st.ringCursor + 1) % RING_POOL;
          r.active = true;
          r.originX = st.vehicleX + (params.mode === 'mach' ? 0.8 : 0.2);
          r.age = 0;
          r.mesh.visible = true;
          r.mesh.position.set(r.originX, 0.25, 0);
          r.mesh.scale.setScalar(0.18);
          r.mat.color.setHex(vsMach > 1.01 ? 0xfbbf24 : 0x38bdf8);
        }

        // Expand active wavefront rings at constant C_WORLD
        const maxAge = 4.6;
        for (let i = 0; i < RING_POOL; i += 1) {
          const r = st.waveRings[i];
          if (!r.active) continue;
          r.age += safeDt;
          if (r.age >= maxAge) {
            r.active = false;
            r.mesh.visible = false;
            continue;
          }
          const radius = Math.max(0.15, C_WORLD * r.age);
          r.mesh.scale.setScalar(radius);
          r.mat.opacity = clamp((1 - r.age / maxAge) * 0.78, 0, 0.8);
        }

        // Pulse observer reception halo proportionally to current f' + sonic boom arrival flash!
        if (st.boomFlash > 0) {
          st.boomFlash = Math.max(0, st.boomFlash - safeDt * 2.4);
          st.obsHaloMat.color.setHex(0xfde047);
          st.obsHaloMat.opacity = clamp(0.75 + 0.25 * st.boomFlash, 0.75, 1.0);
        } else {
          st.obsHaloMat.color.setHex(0x34d399);
          st.obsHaloMat.opacity = 0.75;
        }
        const haloPulse = 0.88 + 0.24 * Math.sin(elapsed * clamp(st.currentFObs / 55, 5, 22)) + 0.65 * st.boomFlash;
        st.obsHalo.scale.set(haloPulse, haloPulse, 1);

        // Throttled telemetry/audio/graph refresh (~12 Hz)
        st.hudThrottle += safeDt;
        if (st.hudThrottle >= 0.08) {
          st.hudThrottle = 0;
          this._refreshAcousticTelemetry();
        }
      }
    } else {
      // Optical Redshift animation
      if (!params.paused) {
        const beta = clamp(Number(params.vOverC) || 0, -0.3, 0.3);
        const cLightVis = 4.8;
        st.starX += beta * cLightVis * safeDt;
        if (st.starX > 8.5) st.starX = -1.5;
        if (st.starX < -3.2) st.starX = 7.2;
        st.starGroup.position.x = st.starX;

        const shiftedRgb = wavelengthToRGB(clamp(relativisticDopplerNm(540, beta), 390, 690));

        st.lightEmitTimer += safeDt;
        if (st.lightEmitTimer >= 0.34) {
          st.lightEmitTimer -= 0.34;
          const r = st.lightRings[st.lightCursor];
          st.lightCursor = (st.lightCursor + 1) % LIGHT_POOL;
          r.active = true;
          r.originX = st.starX;
          r.age = 0;
          r.mesh.visible = true;
          r.mesh.position.set(r.originX, 0.3, 0);
          r.mesh.scale.setScalar(0.5);
          r.mat.color.copy(shiftedRgb.threeColor);
        }

        const maxAge = 3.2;
        for (let i = 0; i < LIGHT_POOL; i += 1) {
          const r = st.lightRings[i];
          if (!r.active) continue;
          r.age += safeDt;
          if (r.age >= maxAge) {
            r.active = false;
            r.mesh.visible = false;
            continue;
          }
          r.mesh.scale.setScalar(0.5 + cLightVis * r.age);
          r.mat.opacity = clamp((1 - r.age / maxAge) * 0.72, 0, 0.75);
        }

        const starLbl = st.labels.get('star');
        if (starLbl) starLbl.position.x = st.starX;
      }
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

function drawAcousticGaugePip(ctx, w, h, f0, fCur, vsMach, machAngleDeg) {
  ctx.fillStyle = '#06101e';
  ctx.fillRect(0, 0, w, h);

  // Top section: Visual pitch frequency bar
  const padX = 14;
  const barY = 30;
  const barW = w - padX * 2;
  const barH = 16;

  ctx.fillStyle = '#0f172a';
  ctx.fillRect(padX, barY, barW, barH);
  ctx.strokeStyle = 'rgba(148,163,184,0.35)';
  ctx.strokeRect(padX, barY, barW, barH);

  // f0 center tick
  const fMin = f0 * 0.4;
  const fMax = f0 * 2.2;
  const x0 = padX + ((f0 - fMin) / (fMax - fMin)) * barW;
  const xCur = padX + clamp((fCur - fMin) / (fMax - fMin), 0, 1) * barW;

  ctx.fillStyle = fCur >= f0 ? '#34d399' : '#38bdf8';
  ctx.fillRect(Math.min(x0, xCur), barY + 2, Math.max(2, Math.abs(xCur - x0)), barH - 4);

  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x0, barY - 4);
  ctx.lineTo(x0, barY + barH + 4);
  ctx.stroke();

  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.arc(xCur, barY + barH / 2, 5, 0, Math.PI * 2);
  ctx.fill();

  ctx.font = "600 9.5px 'JetBrains Mono', monospace";
  ctx.fillStyle = '#94a3b8';
  ctx.textAlign = 'left';
  ctx.fillText('Receding', padX, 18);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e2e8f0';
  ctx.fillText(`f₀=${f0}`, x0, 18);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#6ee7b7';
  ctx.fillText('Approaching', w - padX, 18);

  // Bottom section: Mini wavefront compression / Mach angle diagram
  const cy = h * 0.72;
  const cx = w * 0.56;
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
  ctx.lineWidth = 1.2;
  for (let i = 1; i <= 5; i += 1) {
    const r = i * 9.5;
    const ox = cx - vsMach * r;
    ctx.beginPath();
    ctx.arc(ox, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (vsMach > 1.01 && machAngleDeg !== null) {
    const aRad = (machAngleDeg * Math.PI) / 180;
    const len = 76;
    ctx.strokeStyle = '#fde047';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx - Math.cos(aRad) * len, cy - Math.sin(aRad) * len);
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx - Math.cos(aRad) * len, cy + Math.sin(aRad) * len);
    ctx.stroke();

    ctx.fillStyle = '#fde047';
    ctx.textAlign = 'left';
    ctx.fillText(`α = ${machAngleDeg.toFixed(1)}°`, 12, h - 10);
  } else {
    ctx.fillStyle = '#7dd3fc';
    ctx.textAlign = 'left';
    ctx.fillText(`M = ${vsMach.toFixed(2)}`, 12, h - 10);
  }

  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.arc(cx, cy, 3.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawBalmerSpectrumPip(ctx, w, h, beta) {
  ctx.fillStyle = '#050b16';
  ctx.fillRect(0, 0, w, h);

  const padX = 10;
  const barW = w - padX * 2;
  const barH = 38;
  const yRef = 26;
  const yObs = 98;

  const drawRainbowStrip = (yTop, shiftBeta) => {
    for (let px = 0; px < barW; px += 2) {
      const nm = lerp(380, 700, px / barW);
      ctx.fillStyle = wavelengthToRGB(nm).css;
      ctx.fillRect(padX + px, yTop, 2.5, barH);
    }
    // Dark Balmer absorption lines
    for (const line of BALMER_NM) {
      const nm = shiftBeta === 0 ? line.nm : relativisticDopplerNm(line.nm, shiftBeta);
      if (nm >= 380 && nm <= 700) {
        const lx = padX + ((nm - 380) / 320) * barW;
        ctx.fillStyle = '#030712';
        ctx.fillRect(lx - 1.5, yTop, 3, barH);
      }
    }
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.35)';
    ctx.strokeRect(padX, yTop, barW, barH);
  };

  drawRainbowStrip(yRef, 0);
  drawRainbowStrip(yObs, beta);

  // Shift arrow on H-alpha line
  const haRefX = padX + ((656.3 - 380) / 320) * barW;
  const haObsNm = relativisticDopplerNm(656.3, beta);
  const haObsX = padX + clamp((haObsNm - 380) / 320, 0, 1) * barW;
  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([3, 2]);
  ctx.beginPath();
  ctx.moveTo(haRefX, yRef + barH);
  ctx.lineTo(haObsX, yObs);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.font = "600 9.5px 'JetBrains Mono', monospace";
  ctx.fillStyle = '#cbd5e1';
  ctx.textAlign = 'left';
  ctx.fillText('Lab Reference (Rest)', padX, 16);
  ctx.fillStyle = beta > 0.005 ? '#fda4af' : beta < -0.005 ? '#7dd3fc' : '#6ee7b7';
  ctx.fillText(
    beta > 0.005 ? 'Observed (REDSHIFTED →)' : beta < -0.005 ? 'Observed (← BLUESHIFTED)' : 'Observed (Rest)',
    padX,
    88
  );

  ctx.fillStyle = '#94a3b8';
  ctx.textAlign = 'left';
  ctx.fillText('380 nm', padX, h - 10);
  ctx.textAlign = 'right';
  ctx.fillText('700 nm', w - padX, h - 10);
}
