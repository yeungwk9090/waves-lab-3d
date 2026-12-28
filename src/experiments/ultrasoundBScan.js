import * as THREE from 'three';
import {
  LAB_CONSTANTS,
  clamp,
  lerp,
  acousticImpedance,
  acousticReflectionCoeff,
  makeAnodizedMat,
  makeMetalMat,
  makeBrassMat,
  makeGlassMat,
  makeEmissiveMat,
  createDragHandle,
  setDynamicLabel,
  disposeObject3D,
} from '../utils/waveMath.js';

// ─── Layout & Scale Constants ────────────────────────────────────────
const PHANTOM_CX = -2.0;
const PHANTOM_W = 6.0; // maps x_cm in [-5.0, +5.0] (0.60 u/cm)
const PHANTOM_D = 2.0;
const PHANTOM_BOT_Y = 0.40;
const PHANTOM_TOP_Y = 3.80;
const PHANTOM_H = PHANTOM_TOP_Y - PHANTOM_BOT_Y; // 3.40 u = 10.0 cm (0.34 u/cm)
const FIELD_W_CM = 10.0;
const FIELD_H_CM = 10.0;

const BSCAN_W = 180;
const BSCAN_H = 180;
const BEAM_RAY_COUNT = 9;
const HIT_SPARK_COUNT = 12;
const WAVE_BAR_COUNT = 4;

const SPEED_SOFT_TISSUE = 1540; // m/s

function cmToWorldX(xCm) {
  return PHANTOM_CX + (xCm / (FIELD_W_CM * 0.5)) * (PHANTOM_W * 0.5);
}

function worldXToCm(wx) {
  return ((wx - PHANTOM_CX) / (PHANTOM_W * 0.5)) * (FIELD_W_CM * 0.5);
}

function depthToWorldY(dCm) {
  return PHANTOM_TOP_Y - (clamp(dCm, 0, FIELD_H_CM) / FIELD_H_CM) * PHANTOM_H;
}

// ─── Acoustic Tissue Properties (Z = rho * c) ────────────────────────
const Z_GEL = acousticImpedance(1020, 1500);       // 1.53 MRayl
const Z_AIR = acousticImpedance(1.29, 333);        // 0.00043 MRayl
const Z_FAT = acousticImpedance(950, 1450);        // 1.38 MRayl
const Z_SOFT = acousticImpedance(1058, 1540);      // 1.63 MRayl
const Z_FLUID = acousticImpedance(1000, 1480);     // 1.48 MRayl
const Z_ORGAN = acousticImpedance(1110, 1600);     // 1.78 MRayl
const Z_STONE = acousticImpedance(1750, 3540);     // 6.20 MRayl
const Z_BONE = acousticImpedance(1912, 4080);      // 7.80 MRayl
const Z_FETAL_SKULL = acousticImpedance(1620, 2900); // 4.70 MRayl

function getAxialResolutionMm(freqMHz) {
  const f = clamp(Number(freqMHz) || 5.0, 2.0, 12.0);
  // lambda = c / f = (1540 m/s) / (f * 1e6 Hz) = 1.54 / f mm; delta_d_min = lambda / 2
  return (SPEED_SOFT_TISSUE / (f * 1e6)) * 1000 * 0.5;
}

function getPenetrationDepthCm(freqMHz) {
  const f = clamp(Number(freqMHz) || 5.0, 2.0, 12.0);
  // ~55 dB clinical dynamic range / (2 * 0.55 dB/(cm*MHz) * f) = 50 / f cm
  return clamp(50.0 / f, 2.5, 25.0);
}

// ─── Deterministic Ultrasonic Speckle Generator (One-Time Init) ──────
function createSpeckleField(w, h) {
  const arr = new Float32Array(w * h);
  // Deterministic PRNG (Mulberry32)
  let seed = 0x51a7b3c9;
  const rand = () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const raw = new Float32Array(w * h);
  for (let i = 0; i < raw.length; i += 1) {
    // Rayleigh-like ultrasonic speckle distribution
    const u = Math.max(1e-4, rand());
    raw[i] = clamp(Math.sqrt(-2 * Math.log(u)) * 0.52, 0, 1.35);
  }
  // Slight lateral coherence blur (authentic transducer lateral beamwidth)
  for (let y = 0; y < h; y += 1) {
    const row = y * w;
    for (let x = 0; x < w; x += 1) {
      const xm = Math.max(0, x - 1);
      const xp = Math.min(w - 1, x + 1);
      const ym = Math.max(0, y - 1);
      const yp = Math.min(h - 1, y + 1);
      arr[row + x] =
        0.34 * raw[row + x] +
        0.22 * (raw[row + xm] + raw[row + xp]) +
        0.11 * (raw[ym * w + x] + raw[yp * w + x]);
    }
  }
  return arr;
}

// ─── Phantom Cross-Section Evaluator ─────────────────────────────────
function ellipseNorm(x, y, cx, cy, rx, ry) {
  const dx = (x - cx) / rx;
  const dy = (y - cy) / ry;
  return dx * dx + dy * dy;
}

/**
 * Sample anatomical acoustic medium at (xCm in [-5, 5], dCm in [0, 10]).
 * Writes directly into a reused `out` object (ZERO GC!).
 */
function samplePhantomMedium(phantom, xCm, dCm, out) {
  // Default background soft tissue parenchyma
  out.z = Z_SOFT;
  out.atten = 0.55; // dB / (cm * MHz)
  out.speckle = 0.44;
  out.kind = 0; // 0 = tissue, 1 = fluid, 2 = dense shadow-caster

  // Superficial skin + subcutaneous fat fascia band
  if (dCm < 0.35) {
    out.z = Z_SOFT * 1.04;
    out.atten = 0.65;
    out.speckle = 0.52;
    return;
  }
  if (dCm < 1.05) {
    out.z = Z_FAT;
    out.atten = 0.52;
    out.speckle = 0.30;
    return;
  }

  if (phantom === 'obstetric') {
    // Posterior/anterior uterine wall & placenta outside amniotic sac
    const sacR2 = ellipseNorm(xCm, dCm, 0.0, 5.45, 4.35, 3.55);
    if (sacR2 < 1.0) {
      // Inside amniotic fluid sac
      out.z = Z_FLUID;
      out.atten = 0.025;
      out.speckle = 0.015;
      out.kind = 1;

      // Placenta pad along upper-right inner wall
      if (ellipseNorm(xCm, dCm, 2.35, 2.75, 1.85, 0.68) < 1.0 && dCm > 1.85) {
        out.z = Z_ORGAN;
        out.atten = 0.58;
        out.speckle = 0.66;
        out.kind = 0;
        return;
      }

      // Fetal head cranium (calcified bone ring + soft fetal brain + midline falx)
      const headR2 = ellipseNorm(xCm, dCm, -1.45, 4.75, 1.32, 1.12);
      if (headR2 < 1.0) {
        if (headR2 > 0.74) {
          // Bright fetal skull rim
          out.z = Z_FETAL_SKULL;
          out.atten = 2.6;
          out.speckle = 0.92;
          out.kind = 2;
        } else {
          // Fetal brain interior
          out.z = Z_SOFT;
          out.atten = 0.32;
          out.speckle = 0.24;
          out.kind = 0;
          // Bright horizontal intracranial midline falx echo
          if (Math.abs(dCm - 4.75) < 0.09 && Math.abs(xCm + 1.45) < 0.85) {
            out.z = 2.15e6;
            out.speckle = 0.78;
          }
        }
        return;
      }

      // Fetal torso & segmented spine
      const torsoR2 = ellipseNorm(xCm, dCm, 1.25, 5.65, 1.68, 1.06);
      if (torsoR2 < 1.0) {
        out.z = Z_ORGAN;
        out.atten = 0.48;
        out.speckle = 0.46;
        out.kind = 0;

        // Anechoic fetal heart chamber
        if (ellipseNorm(xCm, dCm, 0.68, 5.85, 0.34, 0.28) < 1.0) {
          out.z = Z_FLUID;
          out.atten = 0.03;
          out.speckle = 0.02;
          out.kind = 1;
          return;
        }

        // Bright fetal spine beads along upper-rear curve
        for (let b = 0; b < 5; b += 1) {
          const sx = 0.25 + b * 0.52;
          const sy = 4.92 + Math.pow((b - 2) * 0.28, 2) * 0.55;
          if (ellipseNorm(xCm, dCm, sx, sy, 0.20, 0.16) < 1.0) {
            out.z = Z_FETAL_SKULL;
            out.atten = 4.2;
            out.speckle = 0.95;
            out.kind = 2;
            return;
          }
        }
        return;
      }
    }
    return;
  }

  if (phantom === 'vessels') {
    // Internal jugular vein (upper left anechoic ellipse)
    if (ellipseNorm(xCm, dCm, -3.45, 2.65, 0.68, 0.46) < 1.0) {
      out.z = Z_FLUID;
      out.atten = 0.03;
      out.speckle = 0.02;
      out.kind = 1;
      return;
    }

    // Carotid artery (circular anechoic lumen with posterior enhancement)
    if (ellipseNorm(xCm, dCm, -2.05, 3.85, 0.88, 0.88) < 1.0) {
      out.z = Z_FLUID;
      out.atten = 0.025;
      out.speckle = 0.015;
      out.kind = 1;
      return;
    }

    // Thyroid lobe with internal hypoechoic benign nodule
    if (ellipseNorm(xCm, dCm, 0.25, 4.05, 1.38, 1.22) < 1.0) {
      if (ellipseNorm(xCm, dCm, 0.45, 4.25, 0.54, 0.46) < 1.0) {
        out.z = 1.54e6;
        out.atten = 0.42;
        out.speckle = 0.22;
        out.kind = 0;
      } else {
        out.z = Z_ORGAN;
        out.atten = 0.55;
        out.speckle = 0.56;
        out.kind = 0;
      }
      return;
    }

    // Calcified rib / tracheal ring on right -> strong acoustic shadow
    if (ellipseNorm(xCm, dCm, 2.65, 3.70, 1.02, 0.62) < 1.0) {
      out.z = Z_BONE;
      out.atten = 18.0;
      out.speckle = 0.95;
      out.kind = 2;
      return;
    }

    // Deep cervical vertebra
    if (ellipseNorm(xCm, dCm, -0.20, 8.25, 1.85, 0.72) < 1.0) {
      out.z = Z_BONE;
      out.atten = 18.0;
      out.speckle = 0.95;
      out.kind = 2;
      return;
    }
    return;
  }

  // Default: 'abdomen' (Cyst & Gallstone)
  // Left: Simple fluid cyst (anechoic black interior + bright posterior enhancement)
  if (ellipseNorm(xCm, dCm, -2.35, 3.95, 1.24, 1.04) < 1.0) {
    out.z = Z_FLUID;
    out.atten = 0.025;
    out.speckle = 0.012;
    out.kind = 1;
    return;
  }

  // Center: Soft tissue organ parenchyma + tiny internal portal vessel
  if (ellipseNorm(xCm, dCm, 0.15, 5.15, 1.34, 1.42) < 1.0) {
    if (ellipseNorm(xCm, dCm, 0.35, 4.95, 0.30, 0.26) < 1.0) {
      out.z = Z_FLUID;
      out.atten = 0.03;
      out.speckle = 0.015;
      out.kind = 1;
    } else {
      out.z = Z_ORGAN;
      out.atten = 0.56;
      out.speckle = 0.56;
      out.kind = 0;
    }
    return;
  }

  // Right-upper: Calcified gallstone -> bright white specular crescent + dark acoustic shadow
  if (ellipseNorm(xCm, dCm, 2.50, 3.60, 0.86, 0.56) < 1.0) {
    out.z = Z_STONE;
    out.atten = 15.0;
    out.speckle = 0.95;
    out.kind = 2;
    return;
  }

  // Deep rib / spine bone on lower right-center
  if (ellipseNorm(xCm, dCm, 1.05, 8.25, 1.55, 0.68) < 1.0) {
    out.z = Z_BONE;
    out.atten = 18.0;
    out.speckle = 0.95;
    out.kind = 2;
    return;
  }
}

// ─── Physics-Based 2D B-Scan Field Reconstructor ─────────────────────
function computeBScanField(st, params) {
  const phantom = params.phantom || 'abdomen';
  const freqMHz = clamp(Number(params.freqMHz) || 5.0, 2.0, 12.0);
  const couplingGel = Boolean(params.couplingGel);
  const tgc = Boolean(params.tgc);

  const {
    speckleNoise,
    baseIntensity,
    tempCol,
    colBlockDepth,
    colHitDepths,
    colFeature,
  } = st;

  const dStep = FIELD_H_CM / BSCAN_H;
  const penDepthCm = getPenetrationDepthCm(freqMHz);
  const sample = { z: Z_SOFT, atten: 0.55, speckle: 0.44, kind: 0 };

  // Axial blur sigma in pixels inversely proportional to frequency (higher f -> sharper axial resolution!)
  const blurSigmaPx = clamp(5.8 / freqMHz, 0.45, 2.9);
  const blurRad = Math.min(5, Math.ceil(blurSigmaPx * 2.0));

  for (let cx = 0; cx < BSCAN_W; cx += 1) {
    const xCm = ((cx + 0.5) / BSCAN_W - 0.5) * FIELD_W_CM;
    colBlockDepth[cx] = FIELD_H_CM;
    colHitDepths[cx * 2] = -1;
    colHitDepths[cx * 2 + 1] = -1;

    if (!couplingGel) {
      // 99.9% Air-Gap Reflection: intense reverberation white-out bands at top 0-1.6 cm, black below!
      colBlockDepth[cx] = 0.12;
      colHitDepths[cx * 2] = 0.08;
      colFeature[cx] = 3; // Air Artifact
      for (let cy = 0; cy < BSCAN_H; cy += 1) {
        const dCm = (cy + 0.5) * dStep;
        const sp = speckleNoise[cy * BSCAN_W + cx];
        let v = 0;
        if (dCm < 1.85) {
          const ring = 0.5 + 0.5 * Math.cos(dCm * 17.5);
          v = Math.exp(-dCm * 1.65) * (0.68 + 0.32 * ring) + 0.06 * sp;
        } else {
          v = 0.025 * sp;
        }
        baseIntensity[cy * BSCAN_W + cx] = clamp(v, 0, 1);
      }
      continue;
    }

    let beamTrans = 1.0 - acousticReflectionCoeff(Z_GEL, Z_SOFT);
    let cumDbOneWay = 0;
    let prevZ = Z_GEL;
    let sawFluid = false;
    let sawShadow = false;
    let hitCount = 0;

    for (let cy = 0; cy < BSCAN_H; cy += 1) {
      const dCm = (cy + 0.5) * dStep;
      samplePhantomMedium(phantom, xCm, dCm, sample);

      const alpha = acousticReflectionCoeff(prevZ, sample.z);
      const isStrongBoundary = alpha > 0.0028;

      if (sample.kind === 1 && !sawShadow) sawFluid = true;
      if (sample.kind === 2) {
        if (!sawShadow && dCm < 7.5) {
          sawShadow = true;
          colBlockDepth[cx] = dCm;
        } else if (colBlockDepth[cx] >= FIELD_H_CM - 0.1) {
          colBlockDepth[cx] = dCm;
        }
      }

      if (isStrongBoundary && hitCount < 2 && dCm > 1.2 && beamTrans > 0.12) {
        colHitDepths[cx * 2 + hitCount] = dCm;
        hitCount += 1;
      }

      // Round-trip attenuation from cumulative path dB loss
      const roundTripAtten = Math.pow(10, -(2 * cumDbOneWay) / 10);

      // TGC compensates nominal soft tissue (0.55 dB/cm/MHz) up to electronic noise-floor ceiling
      const nomDbTwoWay = 2 * 0.55 * freqMHz * dCm;
      const tgcGain = tgc ? Math.pow(10, Math.min(nomDbTwoWay, 38) / 20) : 1.0;

      // High-frequency deep penetration roll-off (electronic SNR noise floor past penetration depth)
      const snrRoll = dCm > penDepthCm * 0.72
        ? Math.exp(-Math.pow((dCm - penDepthCm * 0.72) / Math.max(1.2, penDepthCm * 0.42), 1.85))
        : 1.0;

      // Specular boundary echo (pressure amplitude ~ sqrt(alpha)) + diffuse tissue backscatter speckle
      const sp = speckleNoise[cy * BSCAN_W + cx];
      const specAmp = isStrongBoundary ? Math.sqrt(alpha) * 2.35 : 0;
      const scatterAmp = sample.speckle * (0.34 + 0.66 * sp) * 0.46;

      // Exact amplitude reaching receiver: beamTrans * sqrt(roundTripAtten) * tgcGain
      const pathAmp = beamTrans * Math.sqrt(roundTripAtten) * tgcGain * snrRoll;

      // Authentic dynamic range log-like compression for clinical B-mode grayscale readability
      const rawSig = (specAmp + scatterAmp) * pathAmp;
      const compressed = rawSig > 0 ? Math.log1p(rawSig * 4.8) / Math.log1p(4.8) : 0;

      tempCol[cy] = clamp(compressed, 0, 1);

      // Update forward transmission & path dB attenuation
      beamTrans *= Math.max(0.08, 1 - alpha * 1.15);
      cumDbOneWay += sample.atten * freqMHz * dStep;
      prevZ = sample.z;
    }

    colFeature[cx] = sawShadow ? 2 : sawFluid ? 1 : 0;

    // Apply frequency-dependent vertical axial PSF blur (lower freq -> blurrier vertical echoes)
    for (let cy = 0; cy < BSCAN_H; cy += 1) {
      let sum = 0;
      let wSum = 0;
      for (let k = -blurRad; k <= blurRad; k += 1) {
        const yy = clamp(cy + k, 0, BSCAN_H - 1);
        const w = Math.exp(-(k * k) / (2 * blurSigmaPx * blurSigmaPx));
        sum += tempCol[yy] * w;
        wSum += w;
      }
      baseIntensity[cy * BSCAN_W + cx] = clamp(sum / (wSum || 1), 0, 1);
    }
  }
}

// ─── Grayscale B-Scan Image & Console Canvas Renderer (Zero-GC!) ─────
function updateBScanImageBuffer(st, probeXCm, beamHalfWidthCm) {
  const { baseIntensity, colFreshness, bscanImageData, bscanCtx } = st;
  const data = bscanImageData.data;

  for (let cx = 0; cx < BSCAN_W; cx += 1) {
    const xCm = ((cx + 0.5) / BSCAN_W - 0.5) * FIELD_W_CM;
    const dist = Math.abs(xCm - probeXCm);
    const inBeam = dist <= beamHalfWidthCm;
    const fresh = colFreshness[cx];
    const colMul = inBeam ? 1.06 : fresh;

    for (let cy = 0; cy < BSCAN_H; cy += 1) {
      const idx = cy * BSCAN_W + cx;
      const v = clamp(baseIntensity[idx] * colMul, 0, 1);
      const lum = Math.round(v * 255);
      const p = idx * 4;
      // Subtle clinical cool-blue tint on dark gray, crisp white on bright echoes
      data[p] = Math.round(lum * 0.94);
      data[p + 1] = Math.round(lum * 0.98);
      data[p + 2] = Math.min(255, Math.round(lum * 1.03 + (inBeam ? 8 : 0)));
      data[p + 3] = 255;
    }
  }
  bscanCtx.putImageData(bscanImageData, 0, 0);
}

function getPhantomAnnotations(phantom) {
  if (phantom === 'obstetric') {
    return [
      { xCm: -1.45, dCm: 3.1, text: 'Cranium', color: '#e2e8f0' },
      { xCm: 1.55, dCm: 4.35, text: 'Spine', color: '#fde68a' },
      { xCm: -2.8, dCm: 7.4, text: 'Amniotic Fluid', color: '#7dd3fc' },
      { xCm: 0.0, dCm: 9.3, text: 'Enhancement', color: '#34d399' },
    ];
  }
  if (phantom === 'vessels') {
    return [
      { xCm: -2.05, dCm: 3.85, text: 'Artery', color: '#7dd3fc' },
      { xCm: -2.05, dCm: 6.45, text: 'Enhancement', color: '#34d399' },
      { xCm: 0.25, dCm: 2.35, text: 'Thyroid', color: '#e2e8f0' },
      { xCm: 2.65, dCm: 6.8, text: 'Rib Shadow', color: '#fca5a5' },
    ];
  }
  return [
    { xCm: -2.35, dCm: 3.95, text: 'Fluid Cyst', color: '#7dd3fc' },
    { xCm: -2.35, dCm: 6.75, text: 'Enhancement', color: '#34d399' },
    { xCm: 2.50, dCm: 2.55, text: 'Gallstone', color: '#fde68a' },
    { xCm: 2.50, dCm: 6.45, text: 'Shadow', color: '#fca5a5' },
  ];
}

function drawConsoleScreen(ctx, w, h, bscanCanvas, params, probeXCm) {
  ctx.fillStyle = '#050b14';
  ctx.fillRect(0, 0, w, h);

  // Top clinical status bar
  ctx.fillStyle = '#0c1828';
  ctx.fillRect(0, 0, w, 44);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(0, 44);
  ctx.lineTo(w, 44);
  ctx.stroke();

  const freq = Number(params.freqMHz) || 5.0;
  ctx.font = "700 16px 'JetBrains Mono', monospace";
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#38bdf8';
  ctx.fillText(`B-MODE  ${freq.toFixed(1)} MHz`, 14, 22);

  ctx.font = "600 13px 'JetBrains Mono', monospace";
  ctx.textAlign = 'center';
  ctx.fillStyle = params.tgc ? '#34d399' : '#94a3b8';
  ctx.fillText(params.tgc ? 'TGC ON' : 'TGC OFF', w * 0.56, 22);

  ctx.textAlign = 'right';
  ctx.fillStyle = params.couplingGel ? '#34d399' : '#f87171';
  ctx.fillText(params.couplingGel ? 'GEL OK' : 'NO GEL!', w - 14, 22);

  // Image frame layout
  const pad = { left: 32, right: 54, top: 56, bottom: 28 };
  const imgW = w - pad.left - pad.right;
  const imgH = h - pad.top - pad.bottom;

  // Grayscale ramp bar on far left
  const barX = 10;
  const barW = 12;
  const grad = ctx.createLinearGradient(0, pad.top, 0, pad.top + imgH);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.5, '#64748b');
  grad.addColorStop(1, '#020617');
  ctx.fillStyle = grad;
  ctx.fillRect(barX, pad.top, barW, imgH);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(barX, pad.top, barW, imgH);

  // Blit live 2D grayscale B-Scan image
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(bscanCanvas, pad.left, pad.top, imgW, imgH);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(pad.left, pad.top, imgW, imgH);

  // Active sweeping beam cursor line
  const normX = clamp((probeXCm + FIELD_W_CM * 0.5) / FIELD_W_CM, 0, 1);
  const beamPx = pad.left + normX * imgW;
  const beamHalfPx = (0.78 / FIELD_W_CM) * imgW;

  ctx.fillStyle = 'rgba(56, 189, 248, 0.09)';
  ctx.fillRect(
    Math.max(pad.left, beamPx - beamHalfPx),
    pad.top,
    Math.min(pad.left + imgW, beamPx + beamHalfPx) - Math.max(pad.left, beamPx - beamHalfPx),
    imgH
  );

  ctx.strokeStyle = 'rgba(56, 189, 248, 0.85)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([4, 4]);
  ctx.beginPath();
  ctx.moveTo(beamPx, pad.top);
  ctx.lineTo(beamPx, pad.top + imgH);
  ctx.stroke();
  ctx.setLineDash([]);

  // Top probe marker triangle
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.moveTo(beamPx, pad.top + 3);
  ctx.lineTo(beamPx - 6, pad.top - 7);
  ctx.lineTo(beamPx + 6, pad.top - 7);
  ctx.closePath();
  ctx.fill();

  // Right-side calibrated depth scale ruler (0 to 10 cm)
  ctx.strokeStyle = '#94a3b8';
  ctx.fillStyle = '#94a3b8';
  ctx.font = "600 12px 'JetBrains Mono', monospace";
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  for (let cm = 0; cm <= 10; cm += 1) {
    const py = pad.top + (cm / 10) * imgH;
    const major = cm % 2 === 0;
    ctx.beginPath();
    ctx.moveTo(pad.left + imgW + 2, py);
    ctx.lineTo(pad.left + imgW + (major ? 10 : 6), py);
    ctx.stroke();
    if (major) {
      ctx.fillText(`${cm}cm`, pad.left + imgW + 13, py);
    }
  }

  // Clinical annotations or Air-Gap warning
  if (!params.couplingGel) {
    ctx.fillStyle = 'rgba(127, 29, 29, 0.88)';
    ctx.strokeStyle = '#f87171';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(pad.left + 32, pad.top + imgH * 0.44, imgW - 64, 62, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fecaca';
    ctx.font = "700 16px 'JetBrains Mono', monospace";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('AIR-GAP WHITE-OUT ARTIFACT', pad.left + imgW * 0.5, pad.top + imgH * 0.44 + 22);
    ctx.fillStyle = '#fca5a5';
    ctx.font = "600 12px 'Inter', sans-serif";
    ctx.fillText('99.9% reflected at skin — apply Coupling Gel', pad.left + imgW * 0.5, pad.top + imgH * 0.44 + 44);
  } else {
    const notes = getPhantomAnnotations(params.phantom);
    ctx.font = "700 11.5px 'JetBrains Mono', monospace";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < notes.length; i += 1) {
      const n = notes[i];
      const nx = pad.left + ((n.xCm + FIELD_W_CM * 0.5) / FIELD_W_CM) * imgW;
      const ny = pad.top + (n.dCm / FIELD_H_CM) * imgH;
      const tw = ctx.measureText(n.text).width + 8;
      ctx.fillStyle = 'rgba(5, 11, 20, 0.72)';
      ctx.fillRect(nx - tw * 0.5, ny - 8, tw, 16);
      ctx.fillStyle = n.color;
      ctx.fillText(n.text, nx, ny);
    }
  }

  // Bottom position readout
  ctx.fillStyle = '#cbd5e1';
  ctx.font = "600 12px 'JetBrains Mono', monospace";
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`x = ${probeXCm >= 0 ? '+' : ''}${probeXCm.toFixed(1)} cm`, pad.left, h - 13);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#7dd3fc';
  ctx.fillText(`Δd ≈ ${getAxialResolutionMm(freq).toFixed(2)} mm`, pad.left + imgW, h - 13);
}

function drawPipPreview(ctx, w, h, bscanCanvas, params, probeXCm) {
  ctx.fillStyle = '#050b14';
  ctx.fillRect(0, 0, w, h);

  const pad = { left: 6, right: 32, top: 8, bottom: 10 };
  const imgW = w - pad.left - pad.right;
  const imgH = h - pad.top - pad.bottom;

  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(bscanCanvas, pad.left, pad.top, imgW, imgH);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
  ctx.lineWidth = 1;
  ctx.strokeRect(pad.left, pad.top, imgW, imgH);

  // Active scanline cursor
  const normX = clamp((probeXCm + FIELD_W_CM * 0.5) / FIELD_W_CM, 0, 1);
  const bx = pad.left + normX * imgW;
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.9)';
  ctx.lineWidth = 1.2;
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.moveTo(bx, pad.top);
  ctx.lineTo(bx, pad.top + imgH);
  ctx.stroke();
  ctx.setLineDash([]);

  // Top marker triangle
  ctx.fillStyle = '#fbbf24';
  ctx.beginPath();
  ctx.moveTo(bx, pad.top + 3);
  ctx.lineTo(bx - 4, pad.top - 4);
  ctx.lineTo(bx + 4, pad.top - 4);
  ctx.closePath();
  ctx.fill();

  // Right depth ruler (0 to 10 cm)
  ctx.strokeStyle = '#94a3b8';
  ctx.fillStyle = '#94a3b8';
  ctx.font = "600 8.5px 'JetBrains Mono', monospace";
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  for (let cm = 0; cm <= 10; cm += 2) {
    const py = pad.top + (cm / 10) * imgH;
    ctx.beginPath();
    ctx.moveTo(pad.left + imgW + 1, py);
    ctx.lineTo(pad.left + imgW + 5, py);
    ctx.stroke();
    ctx.fillText(`${cm}`, pad.left + imgW + 7, py);
  }
  ctx.fillStyle = '#64748b';
  ctx.fillText('cm', pad.left + imgW + 17, pad.top + 4);

  // Artifact callouts
  if (!params.couplingGel) {
    ctx.fillStyle = 'rgba(127, 29, 29, 0.88)';
    ctx.fillRect(pad.left + 12, pad.top + imgH * 0.42, imgW - 24, 30);
    ctx.strokeStyle = '#f87171';
    ctx.strokeRect(pad.left + 12, pad.top + imgH * 0.42, imgW - 24, 30);
    ctx.fillStyle = '#fecaca';
    ctx.font = "700 9.5px 'JetBrains Mono', monospace";
    ctx.textAlign = 'center';
    ctx.fillText('AIR ARTIFACT (99.9%)', pad.left + imgW * 0.5, pad.top + imgH * 0.42 + 15);
  } else {
    const notes = getPhantomAnnotations(params.phantom);
    ctx.font = "700 8.5px 'JetBrains Mono', monospace";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (let i = 0; i < notes.length; i += 1) {
      const n = notes[i];
      const nx = pad.left + ((n.xCm + FIELD_W_CM * 0.5) / FIELD_W_CM) * imgW;
      const ny = pad.top + (n.dCm / FIELD_H_CM) * imgH;
      const tw = ctx.measureText(n.text).width + 6;
      ctx.fillStyle = 'rgba(5, 11, 20, 0.74)';
      ctx.fillRect(clamp(nx - tw * 0.5, pad.left + 2, pad.left + imgW - tw - 2), ny - 6, tw, 12);
      ctx.fillStyle = n.color;
      ctx.fillText(n.text, clamp(nx, pad.left + tw * 0.5 + 2, pad.left + imgW - tw * 0.5 - 2), ny);
    }
  }
}

function getFeatureInfo(code) {
  if (code === 3) return { label: 'Air Artifact', tone: 'rose' };
  if (code === 2) return { label: 'Acoustic Shadow', tone: 'amber' };
  if (code === 1) return { label: 'Fluid Enhancement', tone: 'emerald' };
  return { label: 'Normal Tissue', tone: 'accent' };
}

// ─── Experiment Module Export ────────────────────────────────────────
export default {
  id: 'ultrasoundBScan',
  title: 'Ultrasound B-Scan (2D Brightness Imaging)',
  shortTitle: 'Ultrasound B-Scan',
  formulaPreview: 'Brightness ∝ Echo Amplitude',
  description:
    'Sweep a multi-element ultrasound array across a 3D tissue phantom to construct a 2D grayscale brightness cross-section (B-Scan), observing acoustic shadows behind stones/bone and posterior enhancement behind fluid cysts.',
  benchChip: 'B-Scan Field: 10 × 10 cm',
  hideLabTable: false,
  iconSvg: `<svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="2" width="6" height="2.4" rx="0.8"/><path d="M6.6 4.4 L2.5 14.5 A11 11 0 0 0 15.5 14.5 L11.4 4.4"/><circle cx="7" cy="10.2" r="1.4"/><path d="M10.4 9.6 Q11.8 8.8 12.6 10.2" stroke-width="1.8"/></svg>`,
  cameraPreset: {
    pos3D: [0.85, 5.4, 15.3],
    target3D: [0.65, 2.28, 0.0],
    view2D: 'side',
    orthoHeight: 9.2,
    target2D: [0.65, 2.28, 0.0],
  },
  defaultParams: {
    phantom: 'abdomen',
    scanMode: 'auto',
    probeX: 0.0,
    couplingGel: true,
    freqMHz: 5.0,
    tgc: true,
    paused: false,
  },
  controls: [
    {
      type: 'segmented',
      key: 'phantom',
      label: 'Anatomical Phantom',
      options: [
        { value: 'abdomen', label: 'Cyst & Gallstone' },
        { value: 'obstetric', label: 'Obstetric Scan' },
        { value: 'vessels', label: 'Vessels & Rib' },
      ],
      hint: 'Compare fluid cysts, calcified stones, obstetric scan, and neck vessels',
    },
    {
      type: 'segmented',
      key: 'scanMode',
      label: 'Probe Sweep Mode',
      options: [
        { value: 'auto', label: 'Auto Sweep' },
        { value: 'manual', label: 'Manual Probe' },
      ],
      hint: 'Auto-sweep linear array or drag probe manually across the skin',
    },
    {
      type: 'range',
      key: 'probeX',
      label: 'Probe Position x',
      min: -4.0,
      max: 4.0,
      step: 0.1,
      unit: 'cm',
      decimals: 1,
      enabledWhen: (p) => p.scanMode === 'manual',
      hint: 'Slide array laterally (or drag yellow handle on the 3D probe!)',
    },
    {
      type: 'toggle',
      key: 'couplingGel',
      label: 'Apply Coupling Gel',
      hint: 'Remove gel to observe 99.9% air-gap white-out reverberation artifact',
    },
    {
      type: 'range',
      key: 'freqMHz',
      label: 'Array Frequency f',
      min: 2.0,
      max: 12.0,
      step: 0.5,
      unit: 'MHz',
      decimals: 1,
      hint: 'Higher frequency sharpens axial resolution (λ/2) but limits deep penetration',
    },
    {
      type: 'toggle',
      key: 'tgc',
      label: 'Time-Gain Compensation (TGC)',
      hint: 'Boosts deeper echo brightness to equalize attenuation across depth',
    },
    {
      type: 'toggle',
      key: 'paused',
      label: 'Pause Scan',
      hint: 'Freeze probe sweep and live B-scan refresh',
    },
  ],

  _state: null,

  init(parentGroup, ui) {
    const root = new THREE.Group();
    root.name = 'ultrasoundBScanRoot';
    parentGroup.add(root);

    const labels = new Map();
    const darkMat = makeAnodizedMat(0x182234, 0.42, 0.72);
    const slateMat = makeAnodizedMat(0x25344b, 0.36, 0.62);
    const chromeMat = makeMetalMat(0xcbd5e1, 0.22, 0.90);
    const brassMat = makeBrassMat(0xd4a950);
    const whiteMedicalMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.30, metalness: 0.18 });
    const glassMat = makeGlassMat({ color: 0xbce8ff, opacity: 0.20, roughness: 0.08, transmission: 0.78 });

    // ─── 1. Wide 3D Cutaway Tissue Phantom Tank (x in [-5.0, +1.0]) ───
    const tankBase = new THREE.Mesh(new THREE.BoxGeometry(PHANTOM_W + 0.55, 0.24, PHANTOM_D + 0.48), darkMat);
    tankBase.position.set(PHANTOM_CX, 0.12, 0);
    tankBase.castShadow = true;
    tankBase.receiveShadow = true;
    root.add(tankBase);

    const tankPad = new THREE.Mesh(new THREE.BoxGeometry(PHANTOM_W + 0.16, 0.16, PHANTOM_D + 0.16), slateMat);
    tankPad.position.set(PHANTOM_CX, 0.32, 0);
    root.add(tankPad);

    // Translucent soft-tissue gelatin block (back + sides so internal 3D organs shine crisply!)
    const tissueBlockMat = new THREE.MeshStandardMaterial({
      color: 0xc27b72,
      roughness: 0.58,
      metalness: 0.04,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
    });
    const tissueBlock = new THREE.Mesh(new THREE.BoxGeometry(PHANTOM_W, PHANTOM_H, PHANTOM_D), tissueBlockMat);
    tissueBlock.position.set(PHANTOM_CX, (PHANTOM_TOP_Y + PHANTOM_BOT_Y) * 0.5, 0);
    root.add(tissueBlock);

    // Subcutaneous skin/fat layer along top of phantom (0 to 1.05 cm)
    const fatLayerH = (1.05 / FIELD_H_CM) * PHANTOM_H;
    const fatBlock = new THREE.Mesh(
      new THREE.BoxGeometry(PHANTOM_W - 0.04, fatLayerH, PHANTOM_D - 0.04),
      new THREE.MeshStandardMaterial({
        color: 0xe6b96a,
        roughness: 0.55,
        transparent: true,
        opacity: 0.30,
        depthWrite: false,
      })
    );
    fatBlock.position.set(PHANTOM_CX, PHANTOM_TOP_Y - fatLayerH * 0.5, 0);
    root.add(fatBlock);

    // Subtle dark-tinted backing wall behind phantom for vivid contrast
    const backWall = new THREE.Mesh(
      new THREE.PlaneGeometry(PHANTOM_W, PHANTOM_H),
      new THREE.MeshStandardMaterial({ color: 0x2a1c22, roughness: 0.82, metalness: 0.08 })
    );
    backWall.position.set(PHANTOM_CX, (PHANTOM_TOP_Y + PHANTOM_BOT_Y) * 0.5, -PHANTOM_D * 0.5 - 0.01);
    root.add(backWall);

    // Sleek acrylic corner frame posts & overhead linear gantry rail
    const postGeom = new THREE.CylinderGeometry(0.055, 0.055, PHANTOM_H + 1.45, 14);
    for (const sx of [-1, 1]) {
      const post = new THREE.Mesh(postGeom, chromeMat);
      post.position.set(PHANTOM_CX + sx * (PHANTOM_W * 0.5 + 0.16), 2.84, -PHANTOM_D * 0.45);
      post.castShadow = true;
      root.add(post);

      const frontFrame = new THREE.Mesh(new THREE.BoxGeometry(0.07, PHANTOM_H, 0.07), glassMat);
      frontFrame.position.set(PHANTOM_CX + sx * (PHANTOM_W * 0.5 + 0.02), (PHANTOM_TOP_Y + PHANTOM_BOT_Y) * 0.5, PHANTOM_D * 0.5);
      root.add(frontFrame);
    }

    // Overhead horizontal precision rail for scanning transducer carriage
    const topRail = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, PHANTOM_W + 0.5, 16), chromeMat);
    topRail.rotation.z = Math.PI / 2;
    topRail.position.set(PHANTOM_CX, 5.15, -PHANTOM_D * 0.45);
    root.add(topRail);

    // Calibrated depth & width ruler ticks on phantom front frame
    const tickMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, toneMapped: false });
    const hTickGeom = new THREE.BoxGeometry(0.14, 0.024, 0.04);
    for (let cm = 0; cm <= 10; cm += 2) {
      const t = new THREE.Mesh(hTickGeom, tickMat);
      t.position.set(PHANTOM_CX - PHANTOM_W * 0.5 - 0.08, depthToWorldY(cm), PHANTOM_D * 0.5 + 0.03);
      root.add(t);
    }
    const vTickGeom = new THREE.BoxGeometry(0.024, 0.12, 0.04);
    for (let xCm = -4; xCm <= 4; xCm += 2) {
      const t = new THREE.Mesh(vTickGeom, tickMat);
      t.position.set(cmToWorldX(xCm), 0.28, PHANTOM_D * 0.5 + 0.10);
      root.add(t);
    }

    // ─── 2. Three Pre-Allocated 3D Internal Anatomical Groups ─────────
    const fluidMat = new THREE.MeshPhysicalMaterial({
      color: 0x0ea5e9,
      roughness: 0.08,
      metalness: 0.02,
      transmission: 0.62,
      transparent: true,
      opacity: 0.72,
      clearcoat: 1.0,
    });
    const organMat = new THREE.MeshStandardMaterial({ color: 0x9f3b49, roughness: 0.48, metalness: 0.06 });
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0xf1e8cf, roughness: 0.34, metalness: 0.14 });
    const boneMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.36, metalness: 0.12 });
    const vesselArteryMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.1 });
    const vesselVeinMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.38, metalness: 0.1 });

    // (a) Abdomen Group: Cyst + Liver Organ + Calcified Gallstone + Deep Bone Rib
    const abdomenGroup = new THREE.Group();
    root.add(abdomenGroup);

    const cystMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), fluidMat);
    cystMesh.scale.set(1.24 * 0.60, 1.04 * 0.34, 0.68);
    cystMesh.position.set(cmToWorldX(-2.35), depthToWorldY(3.95), 0);
    abdomenGroup.add(cystMesh);

    const liverMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), organMat);
    liverMesh.scale.set(1.34 * 0.60, 1.42 * 0.34, 0.74);
    liverMesh.position.set(cmToWorldX(0.15), depthToWorldY(5.15), -0.05);
    abdomenGroup.add(liverMesh);

    const portalVein = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 1.55, 16), vesselVeinMat);
    portalVein.rotation.x = Math.PI / 2;
    portalVein.position.set(cmToWorldX(0.35), depthToWorldY(4.95), 0.04);
    abdomenGroup.add(portalVein);

    const stoneMesh = new THREE.Mesh(new THREE.DodecahedronGeometry(1, 1), stoneMat);
    stoneMesh.scale.set(0.86 * 0.60, 0.56 * 0.34, 0.44);
    stoneMesh.position.set(cmToWorldX(2.50), depthToWorldY(3.60), 0.05);
    stoneMesh.castShadow = true;
    abdomenGroup.add(stoneMesh);

    const spineBone = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.72, 20), boneMat);
    spineBone.rotation.x = Math.PI / 2;
    spineBone.scale.set(3.8, 1.0, 0.95);
    spineBone.position.set(cmToWorldX(1.05), depthToWorldY(8.25), 0);
    abdomenGroup.add(spineBone);

    // (b) Obstetric Group: Amniotic Fluid Sac + Fetal Head, Torso, Spine & Beating Heart
    const obstetricGroup = new THREE.Group();
    root.add(obstetricGroup);

    const sacMesh = new THREE.Mesh(
      new THREE.SphereGeometry(1, 32, 24),
      new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        roughness: 0.12,
        transmission: 0.72,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
      })
    );
    sacMesh.scale.set(4.35 * 0.60, 3.55 * 0.34, 0.85);
    sacMesh.position.set(cmToWorldX(0.0), depthToWorldY(5.45), -0.06);
    obstetricGroup.add(sacMesh);

    const placentaMesh = new THREE.Mesh(new THREE.SphereGeometry(1, 22, 16), organMat);
    placentaMesh.scale.set(1.85 * 0.60, 0.64 * 0.34, 0.55);
    placentaMesh.position.set(cmToWorldX(2.35), depthToWorldY(2.75), -0.05);
    obstetricGroup.add(placentaMesh);

    const fetalHead = new THREE.Mesh(
      new THREE.SphereGeometry(1, 26, 20),
      new THREE.MeshStandardMaterial({ color: 0xe7c6b8, roughness: 0.42, metalness: 0.08 })
    );
    fetalHead.scale.set(1.30 * 0.60, 1.10 * 0.34, 0.56);
    fetalHead.position.set(cmToWorldX(-1.45), depthToWorldY(4.75), 0.04);
    obstetricGroup.add(fetalHead);

    const fetalSkullRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.60, 0.045, 10, 32),
      boneMat
    );
    fetalSkullRing.scale.set(1.30, 0.62, 1);
    fetalSkullRing.position.set(cmToWorldX(-1.45), depthToWorldY(4.75), 0.25);
    obstetricGroup.add(fetalSkullRing);

    const fetalTorso = new THREE.Mesh(
      new THREE.SphereGeometry(1, 26, 20),
      new THREE.MeshStandardMaterial({ color: 0xdda89c, roughness: 0.48, metalness: 0.06 })
    );
    fetalTorso.scale.set(1.65 * 0.60, 1.04 * 0.34, 0.52);
    fetalTorso.position.set(cmToWorldX(1.25), depthToWorldY(5.65), 0.02);
    obstetricGroup.add(fetalTorso);

    const spineBeadGeom = new THREE.SphereGeometry(0.08, 12, 12);
    for (let b = 0; b < 5; b += 1) {
      const sx = 0.25 + b * 0.52;
      const sy = 4.92 + Math.pow((b - 2) * 0.28, 2) * 0.55;
      const bead = new THREE.Mesh(spineBeadGeom, boneMat);
      bead.position.set(cmToWorldX(sx), depthToWorldY(sy), 0.28);
      obstetricGroup.add(bead);
    }

    const fetalHeartMat = makeEmissiveMat(0xf43f5e, 1.0, 0.2);
    const fetalHeart = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 14), fetalHeartMat);
    fetalHeart.position.set(cmToWorldX(0.68), depthToWorldY(5.85), 0.34);
    obstetricGroup.add(fetalHeart);

    // (c) Vessels & Rib Group: Carotid Artery + Jugular Vein + Thyroid + Rib + Vertebra
    const vesselsGroup = new THREE.Group();
    root.add(vesselsGroup);

    const jugularMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.82, 22), vesselVeinMat);
    jugularMesh.rotation.x = Math.PI / 2;
    jugularMesh.scale.set(1.68, 1.0, 0.68);
    jugularMesh.position.set(cmToWorldX(-3.45), depthToWorldY(2.65), 0);
    vesselsGroup.add(jugularMesh);

    const carotidMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 1.84, 24), vesselArteryMat);
    carotidMesh.rotation.x = Math.PI / 2;
    carotidMesh.scale.set(1.62, 1.0, 0.94);
    carotidMesh.position.set(cmToWorldX(-2.05), depthToWorldY(3.85), 0);
    vesselsGroup.add(carotidMesh);

    const thyroidMesh = new THREE.Mesh(
      new THREE.SphereGeometry(1, 26, 20),
      new THREE.MeshStandardMaterial({ color: 0xb85c68, roughness: 0.45, metalness: 0.06 })
    );
    thyroidMesh.scale.set(1.38 * 0.60, 1.22 * 0.34, 0.62);
    thyroidMesh.position.set(cmToWorldX(0.25), depthToWorldY(4.05), -0.02);
    vesselsGroup.add(thyroidMesh);

    const noduleMesh = new THREE.Mesh(
      new THREE.SphereGeometry(1, 18, 16),
      new THREE.MeshStandardMaterial({ color: 0x6b3240, roughness: 0.5 })
    );
    noduleMesh.scale.set(0.54 * 0.60, 0.46 * 0.34, 0.36);
    noduleMesh.position.set(cmToWorldX(0.45), depthToWorldY(4.25), 0.25);
    vesselsGroup.add(noduleMesh);

    const ribArch = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 1.80, 22), boneMat);
    ribArch.rotation.x = Math.PI / 2;
    ribArch.scale.set(2.75, 1.0, 0.92);
    ribArch.position.set(cmToWorldX(2.65), depthToWorldY(3.70), 0);
    vesselsGroup.add(ribArch);

    const vertebraBone = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.72, 20), boneMat);
    vertebraBone.rotation.x = Math.PI / 2;
    vertebraBone.scale.set(4.5, 1.0, 1.0);
    vertebraBone.position.set(cmToWorldX(-0.20), depthToWorldY(8.25), 0);
    vesselsGroup.add(vertebraBone);

    // ─── 3. Coupling Gel Film vs. Air-Gap Strip on Top of Phantom ────
    const gelSheet = new THREE.Mesh(
      new THREE.BoxGeometry(PHANTOM_W - 0.04, 0.11, PHANTOM_D - 0.12),
      makeGlassMat({ color: 0x38bdf8, opacity: 0.52, roughness: 0.06, transmission: 0.72 })
    );
    gelSheet.position.set(PHANTOM_CX, PHANTOM_TOP_Y + 0.055, 0);
    root.add(gelSheet);

    const airStripMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.44,
      toneMapped: false,
      depthWrite: false,
    });
    const airStrip = new THREE.Mesh(
      new THREE.BoxGeometry(PHANTOM_W - 0.04, 0.11, PHANTOM_D - 0.12),
      airStripMat
    );
    airStrip.position.set(PHANTOM_CX, PHANTOM_TOP_Y + 0.055, 0);
    root.add(airStrip);

    // ─── 4. Sweeping Multi-Element Linear Array Probe & Drag Handle ──
    const probeRig = new THREE.Group();
    probeRig.position.set(cmToWorldX(0), PHANTOM_TOP_Y + 0.11, 0);
    root.add(probeRig);

    // Sliding gantry carriage on top rail
    const carriage = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.24, 0.28), darkMat);
    carriage.position.set(0, 5.15 - (PHANTOM_TOP_Y + 0.11), -PHANTOM_D * 0.45);
    probeRig.add(carriage);

    const dropBracket = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.65, 1.0), slateMat);
    dropBracket.position.set(0, 0.96, -PHANTOM_D * 0.22);
    probeRig.add(dropBracket);

    // Multi-element array footprint & ergonomic clinical probe housing
    const arrayFace = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.10, 0.36), darkMat);
    arrayFace.position.y = 0.05;
    probeRig.add(arrayFace);

    // 10 glowing piezoelectric array elements along the transducer face
    const elemMat = makeEmissiveMat(0x38bdf8, 0.95, 0.2);
    const elemGeom = new THREE.BoxGeometry(0.065, 0.05, 0.28);
    for (let e = 0; e < 10; e += 1) {
      const ex = -0.45 + (e / 9) * 0.90;
      const el = new THREE.Mesh(elemGeom, elemMat);
      el.position.set(ex, 0.015, 0.04);
      probeRig.add(el);
    }

    const probeNeck = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.34, 0.34), whiteMedicalMat);
    probeNeck.position.y = 0.27;
    probeNeck.castShadow = true;
    probeRig.add(probeNeck);

    const probeHandle = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.56, 0.30), slateMat);
    probeHandle.position.y = 0.70;
    probeHandle.castShadow = true;
    probeRig.add(probeHandle);

    const probeLedMat = makeEmissiveMat(0x34d399, 1.0, 0.2);
    const probeLed = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.045, 0.32), probeLedMat);
    probeLed.position.y = 0.46;
    probeRig.add(probeLed);

    const strainBoot = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.24, 14), darkMat);
    strainBoot.position.y = 1.08;
    probeRig.add(strainBoot);

    // Draggable 3D Probe Handle mounted right on front of probe carriage
    const dragHandleObj = createDragHandle(0xfbbf24, 0.21);
    dragHandleObj.position.set(0, 0.72, 0.36);
    probeRig.add(dragHandleObj);

    // ─── 5. Pooled Sweeping Beam Curtain, Wave Bars & Hit-Sparks ─────
    const beamCurtainGroup = new THREE.Group();
    root.add(beamCurtainGroup);

    const beamRays = [];
    const rayGeom = new THREE.PlaneGeometry(0.115, 1.0);
    for (let r = 0; r < BEAM_RAY_COUNT; r += 1) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.24,
        side: THREE.DoubleSide,
        depthWrite: false,
        toneMapped: false,
      });
      const mesh = new THREE.Mesh(rayGeom, mat);
      mesh.position.set(PHANTOM_CX, PHANTOM_TOP_Y - 1.0, 0.55);
      beamCurtainGroup.add(mesh);
      beamRays.push({ mesh, mat });
    }

    // Traveling wavefront pulse bars sweeping down through the active beam curtain
    const waveBars = [];
    const barGeom = new THREE.BoxGeometry(0.94, 0.042, 0.06);
    for (let b = 0; b < WAVE_BAR_COUNT; b += 1) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0.72,
        toneMapped: false,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(barGeom, mat);
      mesh.position.set(PHANTOM_CX, PHANTOM_TOP_Y, 0.62);
      beamCurtainGroup.add(mesh);
      waveBars.push({ mesh, mat });
    }

    // Pooled glowing hit-sparks at acoustic boundary intersections
    const hitSparks = [];
    const sparkGeom = new THREE.SphereGeometry(0.068, 12, 12);
    for (let s = 0; s < HIT_SPARK_COUNT; s += 1) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.9,
        toneMapped: false,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(sparkGeom, mat);
      mesh.visible = false;
      beamCurtainGroup.add(mesh);
      hitSparks.push({ mesh, mat });
    }

    // ─── 6. Right-Side 3D Hospital B-Scan Ultrasound Console (x=+4.15) ─
    const conX = 4.15;
    const consoleGroup = new THREE.Group();
    consoleGroup.position.set(conX, LAB_CONSTANTS.TABLE_Y, 0);
    root.add(consoleGroup);

    // Clinical workstation lower deck
    const conBase = new THREE.Mesh(new THREE.BoxGeometry(4.45, 0.78, 2.35), slateMat);
    conBase.position.set(0, 0.39, 0.05);
    conBase.castShadow = true;
    conBase.receiveShadow = true;
    consoleGroup.add(conBase);

    // Angled keyboard & TGC control surface
    const keyDeck = new THREE.Mesh(new THREE.BoxGeometry(4.15, 0.14, 1.42), darkMat);
    keyDeck.position.set(0, 0.84, 0.45);
    keyDeck.rotation.x = 0.16;
    consoleGroup.add(keyDeck);

    // Glowing ultrasound trackball + 6 mini TGC slider faders + rotary gain dial
    const trackball = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 18, 16),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.18, metalness: 0.25 })
    );
    trackball.position.set(0.0, 0.94, 0.70);
    consoleGroup.add(trackball);

    const tgcSliderGeom = new THREE.BoxGeometry(0.14, 0.07, 0.06);
    const tgcKnobs = [];
    for (let t = 0; t < 6; t += 1) {
      const k = new THREE.Mesh(tgcSliderGeom, chromeMat);
      k.position.set(0.95 + (t - 2.5) * 0.09, 0.98 - t * 0.015, 0.16 + t * 0.13);
      consoleGroup.add(k);
      tgcKnobs.push(k);
    }

    const gainDial = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.14, 18), brassMat);
    gainDial.position.set(-1.35, 0.98, 0.60);
    consoleGroup.add(gainDial);

    // Monitor support neck
    const monArm = new THREE.Mesh(new THREE.BoxGeometry(0.76, 1.05, 0.48), darkMat);
    monArm.position.set(0, 1.24, -0.52);
    consoleGroup.add(monArm);

    // Large angled glowing B-Scan screen housing
    const screenHousing = new THREE.Group();
    screenHousing.position.set(0, 2.95, -0.35);
    screenHousing.rotation.x = -0.06;
    consoleGroup.add(screenHousing);

    const frameMesh = new THREE.Mesh(new THREE.BoxGeometry(4.55, 3.55, 0.34), slateMat);
    frameMesh.castShadow = true;
    screenHousing.add(frameMesh);

    const innerBezel = new THREE.Mesh(new THREE.BoxGeometry(4.32, 3.30, 0.06), darkMat);
    innerBezel.position.z = 0.16;
    screenHousing.add(innerBezel);

    // Offscreen B-Scan grayscale canvas (180x180) + Console CanvasTexture (512x400)
    const bscanCanvas = document.createElement('canvas');
    bscanCanvas.width = BSCAN_W;
    bscanCanvas.height = BSCAN_H;
    const bscanCtx = bscanCanvas.getContext('2d');
    const bscanImageData = bscanCtx.createImageData(BSCAN_W, BSCAN_H);

    const consoleCanvas = document.createElement('canvas');
    consoleCanvas.width = 512;
    consoleCanvas.height = 400;
    const consoleCtx = consoleCanvas.getContext('2d');
    const consoleTexture = new THREE.CanvasTexture(consoleCanvas);
    consoleTexture.colorSpace = THREE.SRGBColorSpace;
    consoleTexture.minFilter = THREE.LinearFilter;

    const screenPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(4.12, 3.16),
      new THREE.MeshBasicMaterial({ map: consoleTexture, toneMapped: false })
    );
    screenPlane.position.z = 0.205;
    screenHousing.add(screenPlane);

    // Pre-allocated typed arrays (ZERO GC in update & tick!)
    const speckleNoise = createSpeckleField(BSCAN_W, BSCAN_H);
    const baseIntensity = new Float32Array(BSCAN_W * BSCAN_H);
    const tempCol = new Float32Array(BSCAN_H);
    const colBlockDepth = new Float32Array(BSCAN_W);
    const colHitDepths = new Float32Array(BSCAN_W * 2);
    const colFeature = new Uint8Array(BSCAN_W);
    const colFreshness = new Float32Array(BSCAN_W);
    colFreshness.fill(0.78);

    this._state = {
      root,
      ui,
      labels,
      params: { ...this.defaultParams },
      abdomenGroup,
      obstetricGroup,
      vesselsGroup,
      fetalHeart,
      fetalHeartMat,
      carotidMesh,
      gelSheet,
      airStrip,
      airStripMat,
      probeRig,
      dragHandleObj,
      elemMat,
      probeLedMat,
      tgcKnobs,
      beamRays,
      waveBars,
      hitSparks,
      bscanCanvas,
      bscanCtx,
      bscanImageData,
      consoleCanvas,
      consoleCtx,
      consoleTexture,
      speckleNoise,
      baseIntensity,
      tempCol,
      colBlockDepth,
      colHitDepths,
      colFeature,
      colFreshness,
      sweepPhase: 0.15,
      activeProbeXCm: 0.0,
      lastHudProbeX: -999,
      lastHudFeature: -1,
      waveScroll: 0,
    };
  },

  _refreshHUDAndPreview(probeXCm) {
    const st = this._state;
    if (!st) return;
    const { params } = st;
    const freqMHz = clamp(Number(params.freqMHz) || 5.0, 2.0, 12.0);
    const axialResMm = getAxialResolutionMm(freqMHz);
    const penCm = getPenetrationDepthCm(freqMHz);
    const colIdx = clamp(Math.floor(((probeXCm + FIELD_W_CM * 0.5) / FIELD_W_CM) * BSCAN_W), 0, BSCAN_W - 1);
    const featCode = st.colFeature[colIdx];
    const feat = getFeatureInfo(featCode);

    st.lastHudProbeX = probeXCm;
    st.lastHudFeature = featCode;

    let badge;
    if (!params.couplingGel) {
      badge = { text: 'Air-Gap White-Out!', tone: 'alert' };
    } else if (freqMHz >= 8.5) {
      badge = { text: `${freqMHz.toFixed(1)} MHz · High Res / Shallow`, tone: 'info' };
    } else if (freqMHz <= 3.5) {
      badge = { text: `${freqMHz.toFixed(1)} MHz · Deep Penetration`, tone: 'good' };
    } else {
      badge = { text: `${freqMHz.toFixed(1)} MHz · Balanced Scan`, tone: 'good' };
    }

    let note = '';
    if (!params.couplingGel) {
      note = 'Air trapped under the array reflects 99.9% of sound, producing bright white-out reverberation stripes and hiding anatomy.';
    } else if (featCode === 2) {
      note = 'Acoustic Shadow: dense bone / calcified stone reflects & absorbs the beam, leaving a dark shadow column behind it.';
    } else if (featCode === 1) {
      note = 'Posterior Acoustic Enhancement: low-attenuation fluid transmits more ultrasound energy, brightening tissue behind the cyst/vessel.';
    } else {
      note = `Sweeping beam maps echo amplitude to pixel brightness; λ/2 = ${axialResMm.toFixed(2)} mm resolution vs. ${penCm.toFixed(1)} cm penetration.`;
    }

    st.ui.setHUD({
      formulaLatex: '\\text{Brightness}(x, y) \\propto I_{\\text{echo}},\\quad \\Delta d_{\\min} \\approx \\frac{\\lambda}{2}',
      formulaText: 'Brightness(x, y) ∝ I_echo, Δd_min ≈ λ / 2',
      metrics: [
        { label: 'Axial Resolution λ/2', value: `${axialResMm.toFixed(2)} mm`, tone: 'accent' },
        { label: 'Penetration Depth', value: `${penCm.toFixed(1)} cm`, tone: penCm < 6 ? 'amber' : 'emerald' },
        { label: 'Probe Position x', value: `${probeXCm >= 0 ? '+' : ''}${probeXCm.toFixed(1)} cm` },
        { label: 'Active Beam Feature', value: feat.label, tone: feat.tone },
      ],
      badge,
      note,
    });

    st.ui.setImagePreview({
      title: '2D Grayscale B-Scan Monitor',
      badge: `${freqMHz.toFixed(1)} MHz · ${params.couplingGel ? (params.tgc ? 'TGC On' : 'TGC Off') : 'No Gel'}`,
      badgeTone: params.couplingGel ? 'real' : 'virtual',
      caption: `${feat.label} · x = ${probeXCm >= 0 ? '+' : ''}${probeXCm.toFixed(1)} cm · Δd ≈ ${axialResMm.toFixed(2)} mm`,
      draw: (ctx, w, h) => {
        drawPipPreview(ctx, w, h, st.bscanCanvas, params, probeXCm);
      },
    });
  },

  update(params) {
    const st = this._state;
    if (!st) return;
    st.params = { ...params };

    const freqMHz = clamp(Number(params.freqMHz) || 5.0, 2.0, 12.0);
    const couplingGel = Boolean(params.couplingGel);
    const tgc = Boolean(params.tgc);

    // 1. Toggle active 3D anatomical phantom group
    st.abdomenGroup.visible = params.phantom === 'abdomen';
    st.obstetricGroup.visible = params.phantom === 'obstetric';
    st.vesselsGroup.visible = params.phantom === 'vessels';

    // 2. Coupling Gel vs. Air-Gap visuals
    st.gelSheet.visible = couplingGel;
    st.airStrip.visible = !couplingGel;
    st.probeLedMat.color.setHex(couplingGel ? 0x34d399 : 0xf87171);
    st.probeLedMat.emissive.setHex(couplingGel ? 0x34d399 : 0xf87171);
    st.elemMat.color.setHex(couplingGel ? 0x38bdf8 : 0xf87171);
    st.elemMat.emissive.setHex(couplingGel ? 0x38bdf8 : 0xf87171);

    // Position physical TGC fader knobs on 3D console
    for (let t = 0; t < st.tgcKnobs.length; t += 1) {
      st.tgcKnobs[t].position.x = tgc ? 0.72 + t * 0.14 : 0.92;
    }

    // Sync probe position in manual mode
    if (params.scanMode === 'manual') {
      st.activeProbeXCm = clamp(Number(params.probeX) || 0, -4.0, 4.0);
    }

    // 3. Recompute full 2D physics B-Scan field & boost freshness slightly
    computeBScanField(st, params);
    for (let c = 0; c < BSCAN_W; c += 1) {
      st.colFreshness[c] = Math.max(st.colFreshness[c], 0.76);
    }

    updateBScanImageBuffer(st, st.activeProbeXCm, 0.75);
    drawConsoleScreen(st.consoleCtx, 512, 400, st.bscanCanvas, params, st.activeProbeXCm);
    st.consoleTexture.needsUpdate = true;

    // 4. Crisp 3D Labels
    const phantomTitle =
      params.phantom === 'obstetric'
        ? 'Obstetric Ultrasound Phantom'
        : params.phantom === 'vessels'
          ? 'Neck Vessels & Rib Phantom'
          : 'Abdominal Phantom (Cyst & Stone)';

    setDynamicLabel(
      st.labels,
      st.root,
      'phantomTitle',
      phantomTitle,
      new THREE.Vector3(PHANTOM_CX + 0.9, 0.14, 1.38),
      { fontSize: 23, color: '#cbd5e1', scale: 0.0088 }
    );
    setDynamicLabel(
      st.labels,
      st.root,
      'probeTitle',
      `Linear Array (${freqMHz.toFixed(1)} MHz)`,
      new THREE.Vector3(cmToWorldX(st.activeProbeXCm), 5.56, 0.25),
      { fontSize: 25, color: '#7dd3fc', scale: 0.0098 }
    );
    setDynamicLabel(
      st.labels,
      st.root,
      'consoleTitle',
      '2D B-Scan Ultrasound Console',
      new THREE.Vector3(4.15, 5.02, -0.1),
      { fontSize: 26, color: '#e2e8f0', scale: 0.0102 }
    );
    if (!couplingGel) {
      setDynamicLabel(
        st.labels,
        st.root,
        'gelWarn',
        'AIR GAP! 99.9% Reflection',
        new THREE.Vector3(PHANTOM_CX, PHANTOM_TOP_Y + 0.34, 1.15),
        { fontSize: 26, color: '#fca5a5', borderColor: 'rgba(248,113,113,0.75)', scale: 0.010 }
      );
    } else if (st.labels.has('gelWarn')) {
      st.labels.get('gelWarn').visible = false;
    }

    // 5. HUD & PiP Preview
    this._refreshHUDAndPreview(st.activeProbeXCm);

    // 6. Lab Graph: Dual-Curve Trade-off + Exact Axial Resolution Tab + Echogenicity Guide Table
    const depthPts = [];
    const resPowerPts = [];
    const axialPts = [];
    for (let f = 2.0; f <= 12.01; f += 0.25) {
      const fClamped = clamp(f, 2.0, 12.0);
      const dCm = getPenetrationDepthCm(fClamped);
      const resMm = getAxialResolutionMm(fClamped);
      const resPower = 1.0 / Math.max(1e-4, resMm); // lines/mm (2.6 to 15.6 mm^-1)
      depthPts.push({ x: fClamped, y: dCm });
      resPowerPts.push({ x: fClamped, y: resPower });
      axialPts.push({ x: fClamped, y: resMm });
    }

    const curPen = getPenetrationDepthCm(freqMHz);
    const curResMm = getAxialResolutionMm(freqMHz);
    const curResPower = 1.0 / Math.max(1e-4, curResMm);

    st.ui.setGraph({
      modes: [
        {
          tabLabel: 'Depth vs Resolution',
          title: 'Penetration Depth & Resolution vs. Frequency',
          subtitle: 'Trade-off: higher f improves sharpness (1/Δd) but cuts penetration depth',
          xLabel: 'Ultrasound Frequency f (MHz)',
          yLabel: 'Depth (cm) / Sharpness (mm⁻¹)',
          xMin: 2,
          xMax: 12,
          yMin: 0,
          yMax: 26,
          xTicks: 5,
          yTicks: 5,
          formatX: (v) => `${v.toFixed(0)}`,
          formatY: (v) => `${v.toFixed(0)}`,
          series: [
            { points: depthPts, color: '#38bdf8', width: 2.2, fill: 'rgba(56, 189, 248, 0.12)' },
            { points: resPowerPts, color: '#fbbf24', width: 2.0 },
          ],
          guides: [
            { x: freqMHz, label: `${freqMHz.toFixed(1)} MHz`, color: 'rgba(148, 163, 184, 0.55)', dash: [3, 3] },
          ],
          scatter: [
            { x: freqMHz, y: curResPower, r: 4.5, color: '#fbbf24' },
          ],
          currentPoint: { x: freqMHz, y: curPen, color: '#38bdf8' },
          badgeText: `Cyan: Depth ${curPen.toFixed(1)}cm · Amber: 1/Δd ${curResPower.toFixed(1)}mm⁻¹`,
        },
        {
          tabLabel: 'Axial Resolution (mm)',
          title: 'Axial Resolution Δd_min = λ / 2 vs. Frequency',
          subtitle: 'Shorter wavelength λ = c/f resolves finer anatomical boundaries',
          xLabel: 'Ultrasound Frequency f (MHz)',
          yLabel: 'Axial Resolution λ/2 (mm)',
          xMin: 2,
          xMax: 12,
          yMin: 0,
          yMax: 0.45,
          xTicks: 5,
          yTicks: 4,
          formatX: (v) => `${v.toFixed(0)}`,
          formatY: (v) => v.toFixed(2),
          series: [
            { points: axialPts, color: '#fbbf24', width: 2.2, fill: 'rgba(251, 191, 36, 0.14)' },
          ],
          guides: [
            { y: curResMm, label: `λ/2 = ${curResMm.toFixed(2)} mm`, color: '#fbbf24', dash: [4, 3] },
          ],
          currentPoint: { x: freqMHz, y: curResMm, color: '#fbbf24' },
          badgeText: `f = ${freqMHz.toFixed(1)} MHz → λ = ${(curResMm * 2).toFixed(2)} mm`,
        },
      ],
      table: {
        title: 'B-Scan Echogenicity & Artifact Guide',
        headers: ['Echogenicity', 'Echo Level', 'Clinical Example'],
        rows: [
          [{ text: 'Anechoic (Black)', tone: 'accent' }, 'No internal echo', 'Fluid cyst, blood, amniotic fluid'],
          ['Hypoechoic (Dark Gray)', 'Weak echoes', 'Soft tissue parenchyma, nodules'],
          [{ text: 'Hyperechoic (Bright White)', tone: 'amber' }, 'Strong reflection', 'Bone cortex, gallstone, capsule'],
          [{ text: 'Acoustic Shadow', tone: 'rose' }, 'Dark band behind', 'Beam blocked by bone / stone'],
          [{ text: 'Posterior Enhancement', tone: 'emerald' }, 'Bright band behind', 'Low attenuation in fluid cyst'],
        ],
      },
    });
  },

  tick(elapsed, dt) {
    const st = this._state;
    if (!st) return;
    const safeDt = Number.isFinite(dt) ? Math.min(dt, 0.05) : 0;
    const { params } = st;

    // 1. Advance sweeping probe in Auto Sweep mode (smooth sinusoidal ping-pong across [-3.85, +3.85] cm)
    if (!params.paused) {
      st.waveScroll = (st.waveScroll + safeDt * 1.45) % 1;
      if (params.scanMode === 'auto') {
        st.sweepPhase += safeDt * 0.72;
        st.activeProbeXCm = Math.sin(st.sweepPhase) * 3.85;
      } else {
        st.activeProbeXCm = clamp(Number(params.probeX) || 0, -4.0, 4.0);
      }
    } else if (params.scanMode === 'manual') {
      st.activeProbeXCm = clamp(Number(params.probeX) || 0, -4.0, 4.0);
    }

    const probeXCm = st.activeProbeXCm;
    const probeWorldX = cmToWorldX(probeXCm);
    st.probeRig.position.x = probeWorldX;

    // Keep probe floating label tracking above probe smoothly
    const probeLbl = st.labels.get('probeTitle');
    if (probeLbl) {
      probeLbl.position.x = probeWorldX;
    }

    // Subtle organic heartbeat / arterial pulsation inside 3D phantom
    if (!params.paused) {
      const hb = 1.0 + 0.14 * Math.pow(0.5 + 0.5 * Math.sin(elapsed * 7.5), 4);
      st.fetalHeart.scale.setScalar(hb);
      st.fetalHeartMat.emissiveIntensity = 0.65 + 0.75 * (hb - 1.0) * 6;
      const pulse = 1.0 + 0.05 * Math.sin(elapsed * 5.2);
      st.carotidMesh.scale.set(1.62 * pulse, 1.0, 0.94 * pulse);
    }

    // Pulsing air-gap alarm strip when coupling gel is OFF
    if (!params.couplingGel) {
      st.airStripMat.opacity = 0.28 + 0.34 * (0.5 + 0.5 * Math.sin(elapsed * 8.0));
    }

    // 2. Update column freshness (beam-by-beam reconstruction persistence trail!)
    const beamHalfCm = 0.76;
    for (let c = 0; c < BSCAN_W; c += 1) {
      const xCm = ((c + 0.5) / BSCAN_W - 0.5) * FIELD_W_CM;
      if (Math.abs(xCm - probeXCm) <= beamHalfCm) {
        st.colFreshness[c] = 1.0;
      } else if (!params.paused) {
        st.colFreshness[c] = Math.max(0.70, st.colFreshness[c] - safeDt * 0.08);
      }
    }

    // 3. Update 3D translucent sweeping ultrasonic beam curtain & hit-sparks (ZERO GC!)
    const penCm = getPenetrationDepthCm(params.freqMHz);
    let sparkIdx = 0;
    let avgBeamDepthCm = 0;

    for (let r = 0; r < BEAM_RAY_COUNT; r += 1) {
      const ray = st.beamRays[r];
      const frac = r / (BEAM_RAY_COUNT - 1) - 0.5; // -0.5 to +0.5
      const rayXCm = clamp(probeXCm + frac * 1.45, -4.95, 4.95);
      const col = clamp(Math.floor(((rayXCm + FIELD_W_CM * 0.5) / FIELD_W_CM) * BSCAN_W), 0, BSCAN_W - 1);

      const blockCm = params.couplingGel ? Math.min(st.colBlockDepth[col], Math.min(FIELD_H_CM, penCm * 1.15)) : 0.14;
      avgBeamDepthCm += blockCm;

      const beamLenWorld = Math.max(0.06, (blockCm / FIELD_H_CM) * PHANTOM_H);
      ray.mesh.position.set(cmToWorldX(rayXCm), PHANTOM_TOP_Y - beamLenWorld * 0.5, 0.52);
      ray.mesh.scale.set(1, beamLenWorld, 1);

      const feat = st.colFeature[col];
      if (!params.couplingGel) {
        ray.mat.color.setHex(0xf87171);
        ray.mat.opacity = 0.55;
      } else if (feat === 1) {
        // Fluid enhancement shimmer!
        ray.mat.color.setHex(0x67e8f9);
        ray.mat.opacity = 0.30;
      } else if (feat === 2) {
        // Blocked by stone/bone!
        ray.mat.color.setHex(0xfbbf24);
        ray.mat.opacity = 0.28;
      } else {
        ray.mat.color.setHex(0x38bdf8);
        ray.mat.opacity = 0.20;
      }

      // Place glowing hit-sparks at acoustic boundaries along alternating rays
      if (r % 2 === 0 && sparkIdx < HIT_SPARK_COUNT) {
        const hit1 = st.colHitDepths[col * 2];
        if (hit1 > 0 && hit1 <= blockCm + 0.35) {
          const sp = st.hitSparks[sparkIdx++];
          sp.mesh.visible = true;
          sp.mesh.position.set(cmToWorldX(rayXCm), depthToWorldY(hit1), 0.66);
          const sPulse = 0.78 + 0.32 * Math.sin(elapsed * 12 + r);
          sp.mesh.scale.setScalar(sPulse);
          sp.mat.color.setHex(!params.couplingGel ? 0xf87171 : feat === 2 ? 0xfde047 : 0x7dd3fc);
          sp.mat.opacity = 0.92;
        }
        const hit2 = st.colHitDepths[col * 2 + 1];
        if (params.couplingGel && hit2 > 0 && hit2 <= blockCm + 0.35 && sparkIdx < HIT_SPARK_COUNT) {
          const sp2 = st.hitSparks[sparkIdx++];
          sp2.mesh.visible = true;
          sp2.mesh.position.set(cmToWorldX(rayXCm), depthToWorldY(hit2), 0.66);
          sp2.mesh.scale.setScalar(0.68);
          sp2.mat.color.setHex(0x34d399);
          sp2.mat.opacity = 0.75;
        }
      }
    }
    for (let s = sparkIdx; s < HIT_SPARK_COUNT; s += 1) {
      st.hitSparks[s].mesh.visible = false;
    }

    // Animated wavefront pulse bars traveling downward inside active beam curtain
    avgBeamDepthCm /= BEAM_RAY_COUNT;
    for (let b = 0; b < WAVE_BAR_COUNT; b += 1) {
      const wb = st.waveBars[b];
      if (!params.couplingGel) {
        wb.mesh.visible = false;
        continue;
      }
      const u = (st.waveScroll + b / WAVE_BAR_COUNT) % 1;
      const dCm = u * Math.max(0.8, avgBeamDepthCm);
      wb.mesh.visible = true;
      wb.mesh.position.set(probeWorldX, depthToWorldY(dCm), 0.60);
      wb.mat.opacity = Math.sin(u * Math.PI) * 0.68;
    }

    // 4. Redraw 2D grayscale B-Scan buffer + 3D hospital console texture
    updateBScanImageBuffer(st, probeXCm, beamHalfCm);
    drawConsoleScreen(st.consoleCtx, 512, 400, st.bscanCanvas, params, probeXCm);
    st.consoleTexture.needsUpdate = true;

    // 5. Smoothly refresh HUD & PiP preview whenever beam moves appreciably or feature changes
    const curCol = clamp(Math.floor(((probeXCm + FIELD_W_CM * 0.5) / FIELD_W_CM) * BSCAN_W), 0, BSCAN_W - 1);
    const curFeat = st.colFeature[curCol];
    if (Math.abs(probeXCm - st.lastHudProbeX) >= 0.14 || curFeat !== st.lastHudFeature) {
      this._refreshHUDAndPreview(probeXCm);
    }
  },

  getDragHandles() {
    const st = this._state;
    if (!st) return [];
    return [
      {
        id: 'probeX',
        object: st.dragHandleObj,
        plane: 'xy',
        cursor: 'ew-resize',
      },
    ];
  },

  onDrag(handleId, worldPos) {
    const st = this._state;
    if (!st || handleId !== 'probeX') return;
    const rawCm = worldXToCm(worldPos.x);
    const nextX = clamp(Math.round(rawCm * 10) / 10, -4.0, 4.0);
    const needsModeSwitch = st.params.scanMode !== 'manual';
    if (needsModeSwitch || Math.abs(nextX - Number(st.params.probeX)) >= 0.05) {
      st.activeProbeXCm = nextX;
      st.ui.setParams({ scanMode: 'manual', probeX: nextX });
    }
  },

  dispose(parentGroup) {
    const st = this._state;
    if (!st) return;
    parentGroup.remove(st.root);
    disposeObject3D(st.root);
    this._state = null;
  },
};
