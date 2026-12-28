import * as THREE from 'three';
import {
  LAB_CONSTANTS,
  clamp,
  lerp,
  radToDeg,
  makeAnodizedMat,
  makeMetalMat,
  makeEmissiveMat,
  createDashedLine,
  createDragHandle,
  setDynamicLabel,
  disposeObject3D,
} from '../utils/waveMath.js';

const SPEED_SOUND = 343.0; // m/s at 20 °C
const SCALE = 1.46; // isotropic world units per meter
const SPK_SRC_X = -3.4;
const DOOR_WALL_X = -1.8;
const ROOM_SPK_X = -5.4;

function evalTwoSpeakerAt(y, D, d, lambda, reversed) {
  const r1 = Math.hypot(D, y - d * 0.5);
  const r2 = Math.hypot(D, y + d * 0.5);
  const dr = Math.abs(r1 - r2);
  const deltaPhi = (2 * Math.PI * dr) / lambda + (reversed ? Math.PI : 0);
  const ampRel = Math.abs(Math.cos(deltaPhi * 0.5));
  const intensity = ampRel * ampRel;
  return { r1, r2, dr, deltaPhi, ampRel, intensity };
}

function evalDoorwayAt(y, D, a, lambda) {
  const dist = Math.hypot(D, y);
  const sinTheta = dist > 1e-6 ? y / dist : 0;
  const beta = (Math.PI * a * sinTheta) / Math.max(1e-4, lambda);
  const ampRel = Math.abs(beta) < 1e-4 ? 1.0 : Math.abs(Math.sin(beta) / beta);
  const intensity = ampRel * ampRel;
  return { thetaDeg: radToDeg(Math.atan2(y, D)), sinTheta, ampRel, intensity };
}

const FIELD_VERT = `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const FIELD_FRAG = `
  precision highp float;
  varying vec3 vWorldPos;

  uniform float uMode;        // 0.0 = twoSpeakers, 1.0 = doorway
  uniform float uTime;
  uniform float uLambda;      // wavelength in world units
  uniform float uSrcX;
  uniform float uHalfD;       // half speaker spacing in world units
  uniform float uPolarity;    // +1.0 inPhase, -1.0 reversed
  uniform float uWallX;
  uniform float uDoorHalfA;   // half doorway width in world units
  uniform float uRoomSrcX;

  void main() {
    float k = 6.2831853 / max(0.12, uLambda);
    float x = vWorldPos.x;
    float z = vWorldPos.z;
    float wave = 0.0;
    float env = 0.0;

    if (uMode < 0.5) {
      // Two coherent loudspeakers at (uSrcX, +-uHalfD)
      if (x < uSrcX - 0.15) {
        discard;
      }
      float r1 = length(vec2(x - uSrcX, z - uHalfD));
      float r2 = length(vec2(x - uSrcX, z + uHalfD));
      float atten1 = 1.0 / sqrt(max(0.45, r1));
      float atten2 = 1.0 / sqrt(max(0.45, r2));
      float w1 = sin(k * r1 - uTime) * atten1;
      float w2 = uPolarity * sin(k * r2 - uTime) * atten2;
      wave = (w1 + w2) * 0.92;
      float dphi = k * (r1 - r2) + (uPolarity < 0.0 ? 3.1415926 : 0.0);
      env = abs(cos(dphi * 0.5)) * clamp(1.35 / sqrt(max(0.6, 0.5 * (r1 + r2))), 0.18, 1.0);
    } else {
      // Doorway diffraction: incident room wave for x < uWallX, Huygens sum for x >= uWallX
      if (x < uWallX) {
        float r0 = length(vec2(x - uRoomSrcX, z));
        float att = 1.0 / sqrt(max(0.5, r0));
        wave = sin(k * r0 - uTime) * att * 1.15;
        env = 0.6 * att;
      } else {
        float sumRe = 0.0;
        float sumIm = 0.0;
        const int N = 11;
        for (int i = 0; i < N; i++) {
          float fi = float(i) / float(N - 1) - 0.5;
          float sz = fi * 2.0 * uDoorHalfA;
          float rRoom = length(vec2(uWallX - uRoomSrcX, sz));
          float rOut = length(vec2(x - uWallX, z - sz));
          float phase = k * (rRoom + rOut) - uTime;
          float w = 1.0 / sqrt(max(0.45, rOut));
          sumRe += cos(phase) * w;
          sumIm += sin(phase) * w;
        }
        float norm = 1.45 / float(N);
        wave = sumIm * norm * 1.85;
        env = length(vec2(sumRe, sumIm)) * norm * 1.25;
      }
    }

    // Color map: constructive peaks cyan/emerald, troughs deep blue, nodal bands dark navy
    float pos = clamp(wave, 0.0, 1.0);
    float neg = clamp(-wave, 0.0, 1.0);
    vec3 baseCol = vec3(0.03, 0.07, 0.15);
    vec3 crestCol = vec3(0.18, 0.85, 0.98);
    vec3 troughCol = vec3(0.10, 0.24, 0.58);
    vec3 glowCol = vec3(0.16, 0.84, 0.62);

    vec3 col = baseCol + crestCol * pos * 0.85 + troughCol * neg * 0.55 + glowCol * clamp(env, 0.0, 1.0) * 0.22;
    float alpha = clamp(0.28 + 0.48 * (pos + neg * 0.5) + 0.22 * env, 0.16, 0.88);
    gl_FragColor = vec4(col, alpha);
  }
`;

export default {
  id: 'twoSpeakers',
  title: 'Two-Loudspeaker Interference & Diffraction',
  shortTitle: 'Two-Speaker Interference',
  formulaPreview: 'Δy ≈ λD / d',
  description:
    'Roll a microphone cart along a parallel track in front of two coherent loudspeakers to map constructive (loud) and destructive (quiet) interference fringes, or compare bass vs. treble diffraction through an open doorway.',
  benchChip: 'Acoustic Field: 14 × 7.8 m (Top / 3D)',
  hideLabTable: false,
  hasAudio: true,
  iconSvg: `<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="4" cy="5.5" r="1.5"/><circle cx="4" cy="12.5" r="1.5"/><path d="M7.5 3.5a6.5 6.5 0 0 1 0 9"/><path d="M7.5 5.5a6.5 6.5 0 0 1 0 9"/><line x1="14.5" y1="2.5" x2="14.5" y2="15.5"/></svg>`,
  cameraPreset: {
    pos3D: [0.2, 9.6, 10.6],
    target3D: [0.0, 0.4, 0.1],
    view2D: 'top',
    orthoHeight: 9.8,
    target2D: [0.0, 0.4, 0.0],
  },
  defaultParams: {
    mode: 'twoSpeakers',
    freq: 680,
    spacingD: 1.0,
    trackDist: 3.0,
    listenerY: 0.0,
    polarity: 'inPhase',
    paused: false,
  },
  controls: [
    {
      type: 'segmented',
      key: 'mode',
      label: 'Acoustic Scenario',
      options: [
        { value: 'twoSpeakers', label: 'Two Loudspeakers' },
        { value: 'doorway', label: 'Doorway Diffraction' },
      ],
    },
    {
      type: 'range',
      key: 'freq',
      label: 'Sound Frequency f',
      min: 340,
      max: 2040,
      step: 20,
      unit: 'Hz',
      decimals: 0,
      hint: '340 Hz bass (λ ≈ 1.0 m) spreads much wider than 2040 Hz treble',
    },
    {
      type: 'range',
      key: 'spacingD',
      label: 'Spacing d / Door Width a',
      min: 0.4,
      max: 2.0,
      step: 0.05,
      unit: 'm',
      decimals: 2,
      hint: 'Speaker separation d (or doorway gap width a)',
    },
    {
      type: 'range',
      key: 'trackDist',
      label: 'Track Distance D',
      min: 1.5,
      max: 4.5,
      step: 0.1,
      unit: 'm',
      decimals: 1,
      hint: 'Perpendicular distance from speakers / doorway to listener rail',
    },
    {
      type: 'range',
      key: 'listenerY',
      label: 'Listener Position y',
      min: -2.5,
      max: 2.5,
      step: 0.05,
      unit: 'm',
      decimals: 2,
      hint: 'Drag the amber listener cart along the rail to hear loud & quiet spots!',
    },
    {
      type: 'segmented',
      key: 'polarity',
      label: 'Speaker Polarity',
      options: [
        { value: 'inPhase', label: 'In Phase (0)' },
        { value: 'reversed', label: 'Reversed (π)' },
      ],
      enabledWhen: (p) => p.mode === 'twoSpeakers',
      hint: 'Reversing wiring swaps maxima & minima (center becomes quiet!)',
    },
    {
      type: 'toggle',
      key: 'paused',
      label: 'Pause Wavefronts',
    },
  ],

  _state: null,

  init(parentGroup, ui) {
    const root = new THREE.Group();
    root.name = 'twoSpeakersRoot';
    parentGroup.add(root);

    const labels = new Map();
    const darkMat = makeAnodizedMat(0x182234, 0.4, 0.72);
    const slateMat = makeAnodizedMat(0x27354c, 0.36, 0.65);
    const chromeMat = makeMetalMat(0xcbd5e1, 0.24, 0.88);
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.72, metalness: 0.14 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x8b5e3c, roughness: 0.6, metalness: 0.1 });

    // ─── Horizontal GLSL Acoustic Sound-Field Heatmap Floor ──────────
    const uniforms = {
      uMode: { value: 0.0 },
      uTime: { value: 0.0 },
      uLambda: { value: 0.75 },
      uSrcX: { value: SPK_SRC_X },
      uHalfD: { value: 0.73 },
      uPolarity: { value: 1.0 },
      uWallX: { value: DOOR_WALL_X },
      uDoorHalfA: { value: 0.73 },
      uRoomSrcX: { value: ROOM_SPK_X },
    };

    const fieldMat = new THREE.ShaderMaterial({
      vertexShader: FIELD_VERT,
      fragmentShader: FIELD_FRAG,
      uniforms,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const fieldPlane = new THREE.Mesh(new THREE.PlaneGeometry(14.0, 7.8), fieldMat);
    fieldPlane.rotation.x = -Math.PI / 2;
    fieldPlane.position.set(0.4, 0.035, 0);
    root.add(fieldPlane);

    // ─── Helper: Compact 3D Benchtop Loudspeaker ─────────────────────
    function buildSpeakerBox(accentHex) {
      const g = new THREE.Group();
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.72, 1.08, 0.76), darkMat);
      box.position.y = 0.56;
      box.castShadow = true;
      g.add(box);

      const trim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.032, 10, 26), chromeMat);
      trim.rotation.y = Math.PI / 2;
      trim.position.set(0.37, 0.62, 0);
      g.add(trim);

      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.16, 20), slateMat);
      cone.rotation.z = Math.PI / 2;
      cone.position.set(0.32, 0.62, 0);
      g.add(cone);

      const ledMat = makeEmissiveMat(accentHex, 1.0, 0.2);
      const led = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), ledMat);
      led.position.set(0.37, 0.96, 0.24);
      g.add(led);

      return { group: g, cone, ledMat };
    }

    // ─── Two-Speakers Sub-Group ──────────────────────────────────────
    const twoSpkGroup = new THREE.Group();
    root.add(twoSpkGroup);

    const spk1 = buildSpeakerBox(0x38bdf8);
    const spk2 = buildSpeakerBox(0xfbbf24);
    twoSpkGroup.add(spk1.group, spk2.group);

    // Shared Signal Generator behind the speakers (x = -6.1)
    const sigGen = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.85, 1.8), slateMat);
    sigGen.position.set(-6.1, 0.43, 0);
    sigGen.castShadow = true;
    twoSpkGroup.add(sigGen);

    const sigLedMat = makeEmissiveMat(0x22c55e, 1.1, 0.2);
    const sigLed = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 12), sigLedMat);
    sigLed.position.set(-5.39, 0.68, 0.65);
    twoSpkGroup.add(sigLed);

    // Wiring lines from Signal Generator to S1 & S2
    const wire1 = createDashedLine(new THREE.Vector3(-5.4, 0.18, -0.4), new THREE.Vector3(SPK_SRC_X - 0.3, 0.18, -0.7), 0x38bdf8, 0.16, 0.08);
    const wire2 = createDashedLine(new THREE.Vector3(-5.4, 0.18, 0.4), new THREE.Vector3(SPK_SRC_X - 0.3, 0.18, 0.7), 0xfbbf24, 0.16, 0.08);
    twoSpkGroup.add(wire1, wire2);

    // Path difference ray lines S1 -> P and S2 -> P
    const pathLine1 = createDashedLine(new THREE.Vector3(SPK_SRC_X, 0.62, -0.7), new THREE.Vector3(1.0, 0.62, 0), 0x38bdf8, 0.22, 0.14, 0.85);
    const pathLine2 = createDashedLine(new THREE.Vector3(SPK_SRC_X, 0.62, 0.7), new THREE.Vector3(1.0, 0.62, 0), 0xfbbf24, 0.22, 0.14, 0.85);
    twoSpkGroup.add(pathLine1, pathLine2);

    // ─── Doorway Diffraction Sub-Group ───────────────────────────────
    const doorGroup = new THREE.Group();
    doorGroup.visible = false;
    root.add(doorGroup);

    const roomSpk = buildSpeakerBox(0x38bdf8);
    roomSpk.group.position.set(ROOM_SPK_X, 0, 0);
    doorGroup.add(roomSpk.group);

    // Two sliding wall segments forming the adjustable doorway at x = DOOR_WALL_X
    const wallTop = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.55, 3.6), wallMat);
    const wallBot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.55, 3.6), wallMat);
    wallTop.castShadow = true;
    wallBot.castShadow = true;
    doorGroup.add(wallTop, wallBot);

    // Wood door jamb posts framing the opening
    const jambTop = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.62, 0.12), woodMat);
    const jambBot = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.62, 0.12), woodMat);
    doorGroup.add(jambTop, jambBot);

    // Direct geometric shadow boundary rays from room speaker through doorway edges
    const shadowRay1 = createDashedLine(new THREE.Vector3(DOOR_WALL_X, 0.2, -0.7), new THREE.Vector3(4, 0.2, -1.6), 0x94a3b8, 0.2, 0.15, 0.55);
    const shadowRay2 = createDashedLine(new THREE.Vector3(DOOR_WALL_X, 0.2, 0.7), new THREE.Vector3(4, 0.2, 1.6), 0x94a3b8, 0.2, 0.15, 0.55);
    doorGroup.add(shadowRay1, shadowRay2);

    // ─── Shared Parallel Listener Track & Draggable Mic Cart ─────────
    const trackGroup = new THREE.Group();
    root.add(trackGroup);

    const trackLen = 2.5 * 2 * SCALE + 0.6;
    const trackBar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, trackLen), chromeMat);
    trackBar.position.y = 0.04;
    trackGroup.add(trackBar);

    // Tick markers every 0.5 m along track
    const tickGeom = new THREE.BoxGeometry(0.34, 0.09, 0.03);
    for (let m = -2.5; m <= 2.51; m += 0.5) {
      const tick = new THREE.Mesh(tickGeom, Math.abs(m) < 0.01 ? makeEmissiveMat(0x38bdf8, 0.8, 0.2) : darkMat);
      tick.position.set(0, 0.045, m * SCALE);
      trackGroup.add(tick);
    }

    // Draggable Listener / Microphone Cart
    const cartGroup = new THREE.Group();
    trackGroup.add(cartGroup);

    const cartChassis = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.18, 0.64), darkMat);
    cartChassis.position.y = 0.17;
    cartChassis.castShadow = true;
    cartGroup.add(cartChassis);

    const cartPole = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.045, 0.68, 12), chromeMat);
    cartPole.position.y = 0.55;
    cartGroup.add(cartPole);

    const cartMic = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.34, 14), slateMat);
    cartMic.rotation.z = Math.PI / 2;
    cartMic.position.set(-0.08, 0.88, 0);
    cartGroup.add(cartMic);

    const cartCap = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 14), chromeMat);
    cartCap.position.set(-0.26, 0.88, 0);
    cartGroup.add(cartCap);

    // Amplitude LED Halo Ring around mic cart (emerald at loud max, rose at quiet min!)
    const cartHaloMat = makeEmissiveMat(0x34d399, 1.2, 0.2);
    const cartHalo = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.045, 12, 32), cartHaloMat);
    cartHalo.rotation.x = Math.PI / 2;
    cartHalo.position.y = 0.3;
    cartGroup.add(cartHalo);

    const listenerHandle = createDragHandle(0xfbbf24, 0.25);
    listenerHandle.position.set(0, 1.42, 0);
    cartGroup.add(listenerHandle);

    this._state = {
      root,
      ui,
      labels,
      params: { ...this.defaultParams },
      uniforms,
      twoSpkGroup,
      doorGroup,
      spk1,
      spk2,
      roomSpk,
      sigLedMat,
      wire1,
      wire2,
      pathLine1,
      pathLine2,
      wallTop,
      wallBot,
      jambTop,
      jambBot,
      shadowRay1,
      shadowRay2,
      trackGroup,
      cartGroup,
      cartHaloMat,
      listenerHandle,
      waveTime: 0,
      lastAmpRel: 1,
      lastDeltaPhi: 0,
    };
  },

  onAudioEnabled(params) {
    this.update(params);
  },

  getDragHandles() {
    const st = this._state;
    if (!st) return [];
    return [{ id: 'listener', object: st.listenerHandle, plane: 'xz', axis: 'z', cursor: 'ns-resize' }];
  },

  onDrag(handleId, worldPos) {
    const st = this._state;
    if (!st || handleId !== 'listener') return;
    const nextY = clamp(Math.round((worldPos.z / SCALE) * 20) / 20, -2.5, 2.5);
    st.ui.setParams({ listenerY: nextY });
  },

  update(params) {
    const st = this._state;
    if (!st) return;
    st.params = { ...params };

    const isDoor = params.mode === 'doorway';
    const freq = clamp(Number(params.freq) || 680, 340, 2040);
    const spacingD = clamp(Number(params.spacingD) || 1.0, 0.4, 2.0);
    const trackDist = clamp(Number(params.trackDist) || 3.0, 1.5, 4.5);
    const listenerY = clamp(Number(params.listenerY) || 0, -2.5, 2.5);
    const reversed = params.polarity === 'reversed';

    const lambda = SPEED_SOUND / freq;
    const halfDWorld = spacingD * 0.5 * SCALE;

    // Toggle sub-groups
    st.twoSpkGroup.visible = !isDoor;
    st.doorGroup.visible = isDoor;

    // Update shader uniforms
    st.uniforms.uMode.value = isDoor ? 1.0 : 0.0;
    st.uniforms.uLambda.value = lambda * SCALE;
    st.uniforms.uHalfD.value = halfDWorld;
    st.uniforms.uPolarity.value = reversed ? -1.0 : 1.0;
    st.uniforms.uDoorHalfA.value = halfDWorld;

    // Position track and listener cart
    const originX = isDoor ? DOOR_WALL_X : SPK_SRC_X;
    const trackX = originX + trackDist * SCALE;
    st.trackGroup.position.x = trackX;
    const cartZ = listenerY * SCALE;
    st.cartGroup.position.z = cartZ;

    // Clear stale labels
    for (const spr of st.labels.values()) spr.visible = false;

    let ampRel = 1.0;
    let intensity = 1.0;
    let deltaPhi = 0;

    if (!isDoor) {
      // Position speakers S1 & S2 symmetrically
      st.spk1.group.position.set(SPK_SRC_X, 0, -halfDWorld);
      st.spk2.group.position.set(SPK_SRC_X, 0, halfDWorld);
      st.wire1.setEndpoints(new THREE.Vector3(-5.4, 0.18, -0.45), new THREE.Vector3(SPK_SRC_X - 0.34, 0.18, -halfDWorld));
      st.wire2.setEndpoints(new THREE.Vector3(-5.4, 0.18, 0.45), new THREE.Vector3(SPK_SRC_X - 0.34, 0.18, halfDWorld));

      st.pathLine1.setEndpoints(
        new THREE.Vector3(SPK_SRC_X + 0.36, 0.62, -halfDWorld),
        new THREE.Vector3(trackX - 0.22, 0.88, cartZ)
      );
      st.pathLine2.setEndpoints(
        new THREE.Vector3(SPK_SRC_X + 0.36, 0.62, halfDWorld),
        new THREE.Vector3(trackX - 0.22, 0.88, cartZ)
      );

      st.sigLedMat.color.setHex(reversed ? 0xf59e0b : 0x22c55e);
      st.sigLedMat.emissive.setHex(reversed ? 0xf59e0b : 0x22c55e);

      const res = evalTwoSpeakerAt(listenerY, trackDist, spacingD, lambda, reversed);
      ampRel = res.ampRel;
      intensity = res.intensity;
      deltaPhi = res.deltaPhi;

      const fringeDy = (lambda * trackDist) / spacingD;
      const drLambda = res.dr / lambda;
      const isLoud = ampRel >= 0.72;
      const isQuiet = ampRel <= 0.28;

      setDynamicLabel(st.labels, st.root, 's1', 'S₁', new THREE.Vector3(SPK_SRC_X, 1.5, -halfDWorld), { color: '#7dd3fc', scale: 0.009 });
      setDynamicLabel(st.labels, st.root, 's2', 'S₂', new THREE.Vector3(SPK_SRC_X, 1.5, halfDWorld), { color: '#fde68a', scale: 0.009 });
      setDynamicLabel(
        st.labels,
        st.root,
        'ear',
        `Mic y = ${listenerY >= 0 ? '+' : ''}${listenerY.toFixed(2)} m (${isLoud ? 'LOUD' : isQuiet ? 'QUIET' : 'MID'})`,
        new THREE.Vector3(trackX, 1.98, cartZ),
        {
          color: isLoud ? '#6ee7b7' : isQuiet ? '#fda4af' : '#fde68a',
          borderColor: isLoud ? 'rgba(52,211,153,0.65)' : isQuiet ? 'rgba(244,63,94,0.6)' : 'rgba(251,191,36,0.5)',
          scale: 0.0092,
        }
      );

      st.ui.setHUD({
        formulaLatex: '\\Delta r = |S_1 P - S_2 P|,\\quad \\Delta y \\approx \\frac{\\lambda D}{d}',
        formulaText: 'Δr = |S1P − S2P|, Δy ≈ λD / d',
        badge: isLoud
          ? { text: 'Constructive Interference · Loud Maximum', tone: 'good' }
          : isQuiet
            ? { text: 'Destructive Interference · Quiet Minimum', tone: 'alert' }
            : { text: 'Intermediate Superposition', tone: 'info' },
        metrics: [
          { label: 'Wavelength λ', value: `${lambda.toFixed(3)} m`, tone: 'accent' },
          { label: 'Path Diff Δr / λ', value: `${drLambda.toFixed(2)} λ (${res.dr.toFixed(2)} m)`, tone: 'amber' },
          { label: 'Fringe Spacing Δy', value: `${fringeDy.toFixed(2)} m`, tone: 'emerald' },
          { label: 'Local Sound Level', value: `${isLoud ? 'Loud' : isQuiet ? 'Quiet' : 'Moderate'} (${Math.round(intensity * 100)}%)`, tone: isLoud ? 'emerald' : isQuiet ? 'rose' : 'amber' },
          { label: 'Polarity', value: reversed ? 'Reversed (π shift)' : 'In Phase (0)', tone: reversed ? 'amber' : 'accent' },
        ],
        note: reversed
          ? 'Reversed polarity adds a π phase shift: Δr = 0 at y = 0 now produces a QUIET destructive minimum!'
          : 'Drag the listener cart along the track: maxima occur every Δr = nλ (approx. Δy = λD/d apart).',
      });
    } else {
      // Doorway diffraction geometry
      const wallHalfLen = 3.85;
      const segLen = Math.max(0.4, wallHalfLen - halfDWorld);
      st.wallTop.scale.z = segLen / 3.6;
      st.wallBot.scale.z = segLen / 3.6;
      st.wallTop.position.set(DOOR_WALL_X, 0.78, -(halfDWorld + segLen * 0.5));
      st.wallBot.position.set(DOOR_WALL_X, 0.78, halfDWorld + segLen * 0.5);
      st.jambTop.position.set(DOOR_WALL_X, 0.81, -halfDWorld);
      st.jambBot.position.set(DOOR_WALL_X, 0.81, halfDWorld);

      // Geometric shadow edge projection
      const roomDist = DOOR_WALL_X - ROOM_SPK_X;
      const edgeSlope = halfDWorld / Math.max(0.5, roomDist);
      const projZ = halfDWorld + edgeSlope * (trackDist * SCALE);
      st.shadowRay1.setEndpoints(
        new THREE.Vector3(DOOR_WALL_X, 0.2, -halfDWorld),
        new THREE.Vector3(trackX, 0.2, -clamp(projZ, 0.2, 3.8))
      );
      st.shadowRay2.setEndpoints(
        new THREE.Vector3(DOOR_WALL_X, 0.2, halfDWorld),
        new THREE.Vector3(trackX, 0.2, clamp(projZ, 0.2, 3.8))
      );

      const res = evalDoorwayAt(listenerY, trackDist, spacingD, lambda);
      ampRel = res.ampRel;
      intensity = res.intensity;
      const ratio = lambda / spacingD;
      const isLoud = ampRel >= 0.65;
      const isQuiet = ampRel <= 0.22;

      setDynamicLabel(st.labels, st.root, 'rspk', `Room Speaker (${freq} Hz)`, new THREE.Vector3(ROOM_SPK_X, 1.55, 0), {
        color: '#7dd3fc',
        scale: 0.0088,
      });
      setDynamicLabel(st.labels, st.root, 'door', `Doorway a = ${spacingD.toFixed(2)} m`, new THREE.Vector3(DOOR_WALL_X, 2.05, 0), {
        color: '#fde68a',
        scale: 0.0088,
      });
      setDynamicLabel(
        st.labels,
        st.root,
        'ear',
        `Listener θ = ${res.thetaDeg.toFixed(1)}° (${Math.round(intensity * 100)}%)`,
        new THREE.Vector3(trackX, 1.98, cartZ),
        { color: isLoud ? '#6ee7b7' : isQuiet ? '#fda4af' : '#fde68a', scale: 0.009 }
      );

      st.ui.setHUD({
        formulaLatex: '\\sin\\theta_1 = \\frac{\\lambda}{a},\\quad I(\\theta) = I_0\\left(\\frac{\\sin\\beta}{\\beta}\\right)^2',
        formulaText: 'sin θ₁ = λ / a, I(θ) = I₀ (sin β / β)²',
        badge:
          ratio >= 0.65
            ? { text: 'Strong Diffraction (λ ≈ a · Wide Bass Spread)', tone: 'good' }
            : ratio <= 0.25
              ? { text: 'Weak Diffraction (λ ≪ a · Narrow Treble Beam)', tone: 'warn' }
              : { text: 'Moderate Doorway Diffraction', tone: 'info' },
        metrics: [
          { label: 'Wavelength λ', value: `${lambda.toFixed(3)} m`, tone: 'accent' },
          { label: 'Ratio λ / a', value: `${ratio.toFixed(2)}`, tone: ratio >= 0.65 ? 'emerald' : 'amber' },
          { label: 'Listener Angle θ', value: `${res.thetaDeg.toFixed(1)}°`, tone: 'amber' },
          { label: 'Local Sound Level', value: `${isLoud ? 'Loud' : isQuiet ? 'Quiet Shadow' : 'Audible'} (${Math.round(intensity * 100)}%)`, tone: isLoud ? 'emerald' : isQuiet ? 'rose' : 'accent' },
        ],
        note: 'Compare 340 Hz (λ ≈ 1 m, audible around corners) with 2040 Hz (λ ≈ 0.17 m, strongly shadowed outside doorway)!',
      });
    }

    // Update cart glowing amplitude indicator ring
    const haloColor = ampRel >= 0.7 ? 0x34d399 : ampRel <= 0.3 ? 0xf43f5e : 0xfbbf24;
    st.cartHaloMat.color.setHex(haloColor);
    st.cartHaloMat.emissive.setHex(haloColor);
    st.cartHaloMat.emissiveIntensity = 0.35 + 1.25 * ampRel;
    st.lastAmpRel = ampRel;
    st.lastDeltaPhi = deltaPhi;

    // Audio modulated live with listener position (loud maxima, near-silent minima, bass bends around doorway corners!)
    if (params.paused) {
      st.ui.audio.silence();
    } else {
      const gain = clamp(0.003 + 0.48 * Math.pow(ampRel, 1.15), 0.002, 0.50);
      st.ui.audio.setTone({
        freq,
        gain,
        type: 'sine',
      });
    }

    // PiP Preview
    this._updatePreview(params, lambda, ampRel, deltaPhi);

    // Lab Graph: Relative Sound Intensity vs Listener Position y
    const pts = [];
    const steps = 160;
    for (let i = 0; i <= steps; i += 1) {
      const y = lerp(-2.5, 2.5, i / steps);
      const val = isDoor
        ? evalDoorwayAt(y, trackDist, spacingD, lambda).intensity
        : evalTwoSpeakerAt(y, trackDist, spacingD, lambda, reversed).intensity;
      pts.push({ x: y, y: val });
    }

    const guides = [{ x: 0, label: 'Center y=0', color: 'rgba(148, 163, 184, 0.55)' }];
    if (!isDoor) {
      const dy = (lambda * trackDist) / spacingD;
      if (dy <= 2.35) {
        guides.push({ x: dy, label: `+Δy=${dy.toFixed(2)}m`, color: 'rgba(52, 211, 153, 0.7)' });
      }
    } else if (lambda < spacingD) {
      const sinT1 = lambda / spacingD;
      const y1 = trackDist * (sinT1 / Math.sqrt(Math.max(0.01, 1 - sinT1 * sinT1)));
      if (y1 <= 2.4) {
        guides.push({ x: y1, label: '1st Min', color: 'rgba(244, 63, 94, 0.7)' });
        guides.push({ x: -y1, color: 'rgba(244, 63, 94, 0.5)' });
      }
    }

    st.ui.setGraph({
      title: isDoor ? 'Doorway Diffraction Intensity vs. Position y' : 'Two-Speaker Interference Intensity vs. Position y',
      subtitle: `f = ${freq} Hz (λ = ${lambda.toFixed(2)} m) · D = ${trackDist.toFixed(1)} m`,
      xLabel: 'Listener Position y (m)',
      yLabel: 'Relative Intensity I / I₀',
      xMin: -2.5,
      xMax: 2.5,
      yMin: 0,
      yMax: 1.12,
      xTicks: 5,
      yTicks: 4,
      formatX: (v) => v.toFixed(1),
      formatY: (v) => v.toFixed(2),
      series: [{ points: pts, color: '#38bdf8', width: 2.0, fill: 'rgba(56, 189, 248, 0.14)' }],
      guides,
      currentPoint: { x: listenerY, y: intensity, color: '#fbbf24' },
      badgeText: `I(y) = ${Math.round(intensity * 100)}% max`,
    });
  },

  _updatePreview(params, lambda, ampRel, deltaPhi) {
    const st = this._state;
    if (!st) return;
    const isDoor = params.mode === 'doorway';
    st.ui.setImagePreview({
      title: isDoor ? 'Diffraction Wave at Listener' : 'Superposition at Listener Ear',
      badge: `${Math.round(ampRel * ampRel * 100)}% Power`,
      badgeTone: ampRel >= 0.7 ? 'real' : ampRel <= 0.3 ? 'infinity' : 'virtual',
      caption: isDoor
        ? `λ/a = ${(lambda / params.spacingD).toFixed(2)} · Resultant amplitude = ${Math.round(ampRel * 100)}%`
        : 'Cyan: Wave 1 · Amber: Wave 2 · Emerald: Resultant (y₁ + y₂)',
      draw: (ctx, w, h) => {
        if (isDoor) {
          drawDoorwayPip(ctx, w, h, ampRel, st.waveTime);
        } else {
          drawTwoWaveSuperPip(ctx, w, h, deltaPhi, st.waveTime);
        }
      },
    });
  },

  tick(elapsed, dt) {
    const st = this._state;
    if (!st) return;
    const safeDt = Number.isFinite(dt) ? Math.min(dt, 0.05) : 0;
    const { params } = st;

    if (!params.paused) {
      st.waveTime += safeDt * 6.5;
      st.uniforms.uTime.value = st.waveTime;

      // Subtle speaker cone pulsation
      const pulse = 0.04 * Math.sin(st.waveTime * 2.0);
      const pol = params.polarity === 'reversed' ? -1 : 1;
      st.spk1.cone.position.x = 0.32 + pulse;
      st.spk2.cone.position.x = 0.32 + pulse * pol;
      st.roomSpk.cone.position.x = 0.32 + pulse;

      // Animate PiP live wave trace
      const lambda = SPEED_SOUND / clamp(Number(params.freq) || 680, 340, 2040);
      this._updatePreview(params, lambda, st.lastAmpRel, st.lastDeltaPhi);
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

function drawTwoWaveSuperPip(ctx, w, h, deltaPhi, t) {
  ctx.fillStyle = '#050d18';
  ctx.fillRect(0, 0, w, h);

  const mid = h * 0.52;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, mid);
  ctx.lineTo(w, mid);
  ctx.stroke();

  const amp = h * 0.19;
  const cycles = 3.0;

  // Wave 1 (Cyan)
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.72)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let x = 0; x <= w; x += 2) {
    const th = (x / w) * Math.PI * 2 * cycles - t;
    const y = mid - amp * Math.sin(th);
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Wave 2 (Amber)
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let x = 0; x <= w; x += 2) {
    const th = (x / w) * Math.PI * 2 * cycles - t - deltaPhi;
    const y = mid - amp * Math.sin(th);
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Resultant y1 + y2 (Bright Emerald)
  ctx.strokeStyle = '#34d399';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let x = 0; x <= w; x += 2) {
    const th = (x / w) * Math.PI * 2 * cycles - t;
    const y = mid - amp * (Math.sin(th) + Math.sin(th - deltaPhi));
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  ctx.font = "600 9px 'JetBrains Mono', monospace";
  ctx.textAlign = 'left';
  ctx.fillStyle = '#7dd3fc';
  ctx.fillText('y₁', 6, 13);
  ctx.fillStyle = '#fde68a';
  ctx.fillText('y₂', 28, 13);
  ctx.fillStyle = '#6ee7b7';
  ctx.fillText('y₁+y₂', 52, 13);
}

function drawDoorwayPip(ctx, w, h, ampRel, t) {
  ctx.fillStyle = '#050d18';
  ctx.fillRect(0, 0, w, h);

  const mid = h * 0.54;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, mid);
  ctx.lineTo(w, mid);
  ctx.stroke();

  const maxAmp = h * 0.34;
  // Reference 100% envelope
  ctx.setLineDash([3, 3]);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.beginPath();
  ctx.moveTo(0, mid - maxAmp);
  ctx.lineTo(w, mid - maxAmp);
  ctx.moveTo(0, mid + maxAmp);
  ctx.lineTo(w, mid + maxAmp);
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.strokeStyle = ampRel >= 0.65 ? '#34d399' : ampRel <= 0.25 ? '#f43f5e' : '#fbbf24';
  ctx.lineWidth = 2.3;
  ctx.beginPath();
  for (let x = 0; x <= w; x += 2) {
    const th = (x / w) * Math.PI * 6 - t;
    const y = mid - maxAmp * ampRel * Math.sin(th);
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  ctx.fillStyle = '#e2e8f0';
  ctx.font = "600 9.5px 'JetBrains Mono', monospace";
  ctx.textAlign = 'left';
  ctx.fillText(`Received Amp: ${Math.round(ampRel * 100)}%`, 8, 14);
}
