/**
 * High-resolution HTML5 Canvas Lab Graph component for High School Physics experiments.
 * Supports:
 *  - Continuous theoretical curves & dashed asymptote/critical lines
 *  - Live current-state marker dot & crosshair
 *  - Interactive "Record Point" lab data table plotting & automatic OLS linear regression
 *  - Optional secondary data table (e.g. ALL diffraction grating maxima angles!)
 *  - Optional tab switch between multiple graph modes (e.g. 1/v vs 1/u and v vs u)
 *  - Optional CSV data export & PNG graph image export
 *  - Crisp Dark & Projector theme rendering
 */
import { translateText } from '../i18n/translations.js';

function computeLinearRegression(points) {
  const valid = [];
  for (const pt of points) {
    if (pt && Number.isFinite(pt.x) && Number.isFinite(pt.y)) {
      valid.push(pt);
    }
  }
  const n = valid.length;
  if (n < 2) return null;

  let sumX = 0;
  let sumY = 0;
  for (const pt of valid) {
    sumX += pt.x;
    sumY += pt.y;
  }
  const meanX = sumX / n;
  const meanY = sumY / n;

  let sxx = 0;
  let sxy = 0;
  let syy = 0;
  for (const pt of valid) {
    const dx = pt.x - meanX;
    const dy = pt.y - meanY;
    sxx += dx * dx;
    sxy += dx * dy;
    syy += dy * dy;
  }
  if (sxx < 1e-12) return null;

  const m = sxy / sxx;
  const c = meanY - m * meanX;

  let r2 = 1;
  if (syy >= 1e-12) {
    let ssRes = 0;
    for (const pt of valid) {
      const err = pt.y - (m * pt.x + c);
      ssRes += err * err;
    }
    r2 = Math.max(0, Math.min(1, 1 - ssRes / syy));
  }

  return { m, c, r2, n };
}

function formatFitCoeff(v) {
  const clean = Math.abs(v) < 1e-9 ? 0 : v;
  const abs = Math.abs(clean);
  if (abs >= 100) return clean.toFixed(1);
  if (abs >= 10) return clean.toFixed(2);
  if (abs > 0 && abs < 0.001) return clean.toExponential(1);
  return clean.toFixed(3);
}

function formatCsvNum(n) {
  if (!Number.isFinite(n)) return '';
  const clean = Math.abs(n) < 1e-12 ? 0 : n;
  if (clean === 0) return '0';
  const abs = Math.abs(clean);
  if (abs < 1e-4 || abs >= 1e7) return Number(clean.toPrecision(6)).toString();
  return Number.isInteger(clean) ? String(clean) : String(Number(clean.toFixed(6)));
}

function csvEscape(value) {
  const str = value == null ? '' : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function isNearWhiteColor(color) {
  if (typeof color !== 'string') return false;
  const c = color.trim().toLowerCase();
  if (c === 'white' || c === '#fff' || c === '#ffffff' || c === '#f8fafc' || c === '#f1f5f9') {
    return true;
  }
  if (/^rgba?\(\s*25[0-5]\s*,\s*25[0-5]\s*,\s*25[0-5]/.test(c)) return true;
  return false;
}

function drawRoundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (typeof ctx.roundRect === 'function') {
    ctx.roundRect(x, y, w, h, r);
  } else {
    ctx.rect(x, y, w, h);
  }
}

function extractSampledCurvePoints(spec) {
  if (Array.isArray(spec.series) && spec.series.length > 0) {
    let bestPts = [];
    let bestIsSolid = false;

    for (const s of spec.series) {
      if (!s || !Array.isArray(s.points)) continue;
      const finite = s.points.filter((pt) => pt && Number.isFinite(pt.x) && Number.isFinite(pt.y));
      if (finite.length === 0) continue;
      const isSolid = !s.dash;
      if (
        bestPts.length === 0 ||
        (isSolid && !bestIsSolid) ||
        (isSolid === bestIsSolid && finite.length >= bestPts.length)
      ) {
        bestPts = finite;
        bestIsSolid = isSolid;
      }
    }

    if (bestPts.length === 2) {
      const [p0, p1] = bestPts;
      const samples = [];
      const steps = 24;
      for (let i = 0; i <= steps; i += 1) {
        const t = i / steps;
        samples.push({
          x: p0.x + (p1.x - p0.x) * t,
          y: p0.y + (p1.y - p0.y) * t,
        });
      }
      return samples;
    }

    const maxRows = 250;
    if (bestPts.length > maxRows) {
      const samples = [];
      for (let i = 0; i < maxRows; i += 1) {
        const idx = Math.round((i / (maxRows - 1)) * (bestPts.length - 1));
        samples.push(bestPts[idx]);
      }
      return samples;
    }

    if (bestPts.length > 0) return bestPts;
  }

  if (Array.isArray(spec.scatter) && spec.scatter.length > 0) {
    const finite = spec.scatter.filter((pt) => pt && Number.isFinite(pt.x) && Number.isFinite(pt.y));
    if (finite.length > 0) return finite;
  }

  if (spec.currentPoint && Number.isFinite(spec.currentPoint.x) && Number.isFinite(spec.currentPoint.y)) {
    return [{ x: spec.currentPoint.x, y: spec.currentPoint.y }];
  }

  return [];
}

export function createLabGraph(elements) {
  const {
    drawer,
    canvas,
    titleEl,
    subtitleEl,
    modeSelectEl,
    tableWrapEl,
    recordBtn,
    clearBtn,
    exportCsvBtn,
    exportPngBtn,
    toggleBtn,
  } = elements;

  const ctx = canvas.getContext('2d');
  let isOpen = false;
  let currentSpec = null;
  let activeModeIndex = 0;
  const recordedPointsByExp = new Map(); // key -> Array<{ x, y, label }>
  let currentExpKey = '';

  function getActiveSpec() {
    if (!currentSpec) return null;
    const modes = Array.isArray(currentSpec.modes) ? currentSpec.modes : [currentSpec];
    return modes[activeModeIndex] || modes[0] || null;
  }

  function getRecorded() {
    const key = `${currentExpKey}:${activeModeIndex}`;
    if (!recordedPointsByExp.has(key)) recordedPointsByExp.set(key, []);
    return recordedPointsByExp.get(key);
  }

  function setOpen(open) {
    isOpen = Boolean(open);
    drawer.hidden = !isOpen;
    if (toggleBtn) toggleBtn.classList.toggle('active', isOpen);
    if (isOpen && currentSpec) render();
  }

  function toggle() {
    setOpen(!isOpen);
  }

  function setExperiment(expKey) {
    currentExpKey = expKey;
    activeModeIndex = 0;
  }

  function update(spec) {
    currentSpec = spec;
    if (!spec) {
      drawer.hidden = true;
      return;
    }

    // Support either single graph spec or { modes: [spec0, spec1, ...], table: {...} }
    const modes = Array.isArray(spec.modes) ? spec.modes : [spec];
    if (activeModeIndex >= modes.length) activeModeIndex = 0;

    if (modeSelectEl) {
      if (modes.length > 1) {
        modeSelectEl.hidden = false;
        modeSelectEl.innerHTML = '';
        modes.forEach((m, idx) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `graph-mode-btn${idx === activeModeIndex ? ' active' : ''}`;
          btn.textContent = translateText(m.tabLabel || m.title || `Graph ${idx + 1}`);
          btn.addEventListener('click', () => {
            activeModeIndex = idx;
            update(currentSpec);
          });
          modeSelectEl.appendChild(btn);
        });
      } else {
        modeSelectEl.hidden = true;
      }
    }

    const active = modes[activeModeIndex];
    if (titleEl) titleEl.textContent = translateText(active.title || 'Lab Graph');
    if (subtitleEl) subtitleEl.textContent = translateText(active.subtitle || '');

    // Optional record-point visibility
    if (recordBtn) recordBtn.hidden = !active.currentPoint;
    if (clearBtn) {
      const pts = getRecorded();
      clearBtn.hidden = pts.length === 0;
    }

    // Optional structured data table (e.g. all grating maxima angles)
    if (tableWrapEl) {
      const tbl = active.table || spec.table;
      if (tbl && Array.isArray(tbl.rows) && tbl.rows.length > 0) {
        tableWrapEl.hidden = false;
        let html = '';
        if (tbl.title) html += `<div class="graph-table-title">${translateText(tbl.title)}</div>`;
        html += '<table class="graph-table"><thead><tr>';
        for (const h of tbl.headers) html += `<th>${translateText(h)}</th>`;
        html += '</tr></thead><tbody>';
        for (const row of tbl.rows) {
          html += '<tr>';
          for (const cell of row) {
            if (cell && typeof cell === 'object') {
              html += `<td class="${cell.tone || ''}">${translateText(String(cell.text))}</td>`;
            } else {
              html += `<td>${translateText(String(cell))}</td>`;
            }
          }
          html += '</tr>';
        }
        html += '</tbody></table>';
        tableWrapEl.innerHTML = html;
      } else {
        tableWrapEl.hidden = true;
        tableWrapEl.innerHTML = '';
      }
    }

    if (isOpen) render();
  }

  function render() {
    if (!currentSpec || !canvas) return;
    const spec = getActiveSpec();
    if (!spec) return;

    const isProjector =
      typeof document !== 'undefined' && document.documentElement?.dataset?.theme === 'projector';

    const theme = isProjector
      ? {
          bg: '#f8fafc',
          grid: 'rgba(15, 23, 42, 0.12)',
          tickText: '#334155',
          zeroAxis: 'rgba(15, 23, 42, 0.45)',
          border: 'rgba(15, 23, 42, 0.30)',
          axisTitle: '#0f172a',
          pointOutline: '#f8fafc',
          crosshair: 'rgba(15, 23, 42, 0.32)',
          halo: 'rgba(2, 132, 199, 0.22)',
          defaultSeries: '#0284c7',
          defaultGuide: 'rgba(217, 119, 6, 0.80)',
          guideText: '#0f172a',
          badgeBg: 'rgba(255, 255, 255, 0.92)',
          badgeBorder: 'rgba(2, 132, 199, 0.42)',
          badgeText: '#0f172a',
          emerald: '#059669',
          fitBadgeBg: 'rgba(255, 255, 255, 0.94)',
          fitBadgeBorder: 'rgba(5, 150, 105, 0.52)',
          fitBadgeText: '#0f172a',
        }
      : {
          bg: '#070c16',
          grid: 'rgba(148, 163, 184, 0.12)',
          tickText: '#64748b',
          zeroAxis: 'rgba(148, 163, 184, 0.42)',
          border: 'rgba(148, 163, 184, 0.28)',
          axisTitle: '#cbd5e1',
          pointOutline: '#070c16',
          crosshair: 'rgba(255, 255, 255, 0.25)',
          halo: 'rgba(56, 189, 248, 0.28)',
          defaultSeries: '#38bdf8',
          defaultGuide: 'rgba(251, 191, 36, 0.7)',
          guideText: null,
          badgeBg: 'rgba(15, 23, 42, 0.86)',
          badgeBorder: 'rgba(56, 189, 248, 0.35)',
          badgeText: '#7dd3fc',
          emerald: '#34d399',
          fitBadgeBg: 'rgba(15, 23, 42, 0.88)',
          fitBadgeBorder: 'rgba(52, 211, 153, 0.45)',
          fitBadgeText: '#6ee7b7',
        };

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(240, rect.width || 330);
    const cssH = Math.max(150, rect.height || 185);
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Background
    ctx.fillStyle = theme.bg;
    ctx.fillRect(0, 0, cssW, cssH);

    const pad = { top: 16, right: 16, bottom: 32, left: 44 };
    const pw = cssW - pad.left - pad.right;
    const ph = cssH - pad.top - pad.bottom;

    const xMin = spec.xMin ?? 0;
    const xMax = spec.xMax ?? 1;
    const yMin = spec.yMin ?? 0;
    const yMax = spec.yMax ?? 1;
    const xSpan = xMax - xMin || 1;
    const ySpan = yMax - yMin || 1;

    const toPxX = (x) => pad.left + ((x - xMin) / xSpan) * pw;
    const toPxY = (y) => pad.top + ph - ((y - yMin) / ySpan) * ph;

    // Subtle graph paper grid
    const xTicks = spec.xTicks ?? 5;
    const yTicks = spec.yTicks ?? 4;

    ctx.strokeStyle = theme.grid;
    ctx.lineWidth = 1;
    ctx.font = "10px 'JetBrains Mono', monospace";
    ctx.fillStyle = theme.tickText;

    // Vertical grid & X tick labels
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let i = 0; i <= xTicks; i += 1) {
      const val = xMin + (i / xTicks) * xSpan;
      const px = toPxX(val);
      ctx.beginPath();
      ctx.moveTo(px, pad.top);
      ctx.lineTo(px, pad.top + ph);
      ctx.stroke();
      const fmt = spec.formatX ? spec.formatX(val) : Math.abs(val) >= 10 ? val.toFixed(0) : val.toFixed(2);
      ctx.fillText(fmt, px, pad.top + ph + 4);
    }

    // Horizontal grid & Y tick labels
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let i = 0; i <= yTicks; i += 1) {
      const val = yMin + (i / yTicks) * ySpan;
      const py = toPxY(val);
      ctx.beginPath();
      ctx.moveTo(pad.left, py);
      ctx.lineTo(pad.left + pw, py);
      ctx.stroke();
      const fmt = spec.formatY ? spec.formatY(val) : Math.abs(val) >= 10 ? val.toFixed(0) : val.toFixed(2);
      ctx.fillText(fmt, pad.left - 5, py);
    }

    // Zero axes highlighted if within bounds
    ctx.strokeStyle = theme.zeroAxis;
    ctx.lineWidth = 1.2;
    if (yMin <= 0 && yMax >= 0) {
      const y0 = toPxY(0);
      ctx.beginPath();
      ctx.moveTo(pad.left, y0);
      ctx.lineTo(pad.left + pw, y0);
      ctx.stroke();
    }
    if (xMin <= 0 && xMax >= 0) {
      const x0 = toPxX(0);
      ctx.beginPath();
      ctx.moveTo(x0, pad.top);
      ctx.lineTo(x0, pad.top + ph);
      ctx.stroke();
    }

    // Plot area border
    ctx.strokeStyle = theme.border;
    ctx.lineWidth = 1;
    ctx.strokeRect(pad.left, pad.top, pw, ph);

    const recorded = getRecorded();
    const regression = computeLinearRegression(recorded);

    // Clip to plot area for curves/markers
    ctx.save();
    ctx.beginPath();
    ctx.rect(pad.left, pad.top, pw, ph);
    ctx.clip();

    // Vertical/horizontal guide lines (e.g. critical angle, acceptance angle, asymptotes)
    if (Array.isArray(spec.guides)) {
      for (const g of spec.guides) {
        ctx.save();
        ctx.strokeStyle =
          isProjector && isNearWhiteColor(g.color)
            ? theme.axisTitle
            : g.color || theme.defaultGuide;
        ctx.lineWidth = g.width || 1.2;
        ctx.setLineDash(g.dash || [4, 3]);
        ctx.beginPath();
        if (g.x !== undefined && Number.isFinite(g.x)) {
          const px = toPxX(g.x);
          ctx.moveTo(px, pad.top);
          ctx.lineTo(px, pad.top + ph);
          ctx.stroke();
          if (g.label) {
            ctx.setLineDash([]);
            ctx.fillStyle = theme.guideText || g.color || '#fcd34d';
            ctx.font = "600 9.5px 'JetBrains Mono', sans-serif";
            ctx.textAlign = px > pad.left + pw * 0.68 ? 'right' : 'left';
            ctx.textBaseline = 'top';
            ctx.fillText(translateText(g.label), px + (px > pad.left + pw * 0.68 ? -4 : 4), pad.top + 3);
          }
        } else if (g.y !== undefined && Number.isFinite(g.y)) {
          const py = toPxY(g.y);
          ctx.moveTo(pad.left, py);
          ctx.lineTo(pad.left + pw, py);
          ctx.stroke();
          if (g.label) {
            ctx.setLineDash([]);
            ctx.fillStyle = theme.guideText || g.color || '#fcd34d';
            ctx.font = "600 9.5px 'JetBrains Mono', sans-serif";
            ctx.textAlign = 'left';
            ctx.textBaseline = 'bottom';
            ctx.fillText(translateText(g.label), pad.left + 4, py - 2);
          }
        }
        ctx.restore();
      }
    }

    // Curves
    if (Array.isArray(spec.series)) {
      for (const s of spec.series) {
        if (!s.points || s.points.length < 2) continue;
        ctx.save();
        ctx.strokeStyle =
          isProjector && isNearWhiteColor(s.color)
            ? theme.axisTitle
            : s.color || theme.defaultSeries;
        ctx.lineWidth = s.width || 1.8;
        if (s.dash) ctx.setLineDash(s.dash);
        ctx.beginPath();
        let started = false;
        let prevY = 0;
        for (const pt of s.points) {
          if (!Number.isFinite(pt.x) || !Number.isFinite(pt.y)) {
            started = false;
            continue;
          }
          const px = toPxX(pt.x);
          const py = toPxY(pt.y);
          if (!started || (s.breakOnJump && Math.abs(pt.y - prevY) > s.breakOnJump)) {
            ctx.moveTo(px, py);
            started = true;
          } else {
            ctx.lineTo(px, py);
          }
          prevY = pt.y;
        }
        ctx.stroke();

        // Optional translucent fill under curve
        if (s.fill) {
          ctx.lineTo(toPxX(s.points[s.points.length - 1].x), toPxY(Math.max(yMin, 0)));
          ctx.lineTo(toPxX(s.points[0].x), toPxY(Math.max(yMin, 0)));
          ctx.closePath();
          ctx.fillStyle = s.fill;
          ctx.fill();
        }
        ctx.restore();
      }
    }

    // Discrete marker series (e.g. grating orders)
    if (Array.isArray(spec.scatter)) {
      for (const pt of spec.scatter) {
        if (!Number.isFinite(pt.x) || !Number.isFinite(pt.y)) continue;
        const px = toPxX(pt.x);
        const py = toPxY(pt.y);
        ctx.fillStyle =
          isProjector && isNearWhiteColor(pt.color)
            ? theme.axisTitle
            : pt.color || theme.defaultSeries;
        ctx.beginPath();
        ctx.arc(px, py, pt.r || 3.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = theme.pointOutline;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }

    // Automatic OLS linear regression best-fit line across recorded points (>= 2 points)
    if (regression) {
      let xa = xMin;
      let xb = xMax;
      let visible = true;
      if (Math.abs(regression.m) > 1e-12) {
        const xAtYMin = (yMin - regression.c) / regression.m;
        const xAtYMax = (yMax - regression.c) / regression.m;
        xa = Math.max(xMin, Math.min(xAtYMin, xAtYMax));
        xb = Math.min(xMax, Math.max(xAtYMin, xAtYMax));
        visible = xa <= xb;
      } else {
        visible = regression.c >= yMin && regression.c <= yMax;
      }

      if (visible) {
        const ya = regression.m * xa + regression.c;
        const yb = regression.m * xb + regression.c;
        if (Number.isFinite(ya) && Number.isFinite(yb)) {
          ctx.save();
          ctx.strokeStyle = theme.emerald;
          ctx.lineWidth = isProjector ? 2.0 : 1.8;
          ctx.setLineDash([5, 3]);
          ctx.beginPath();
          ctx.moveTo(toPxX(xa), toPxY(ya));
          ctx.lineTo(toPxX(xb), toPxY(yb));
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    // Recorded lab data points (student clicks "Record Point")
    for (const pt of recorded) {
      if (!Number.isFinite(pt.x) || !Number.isFinite(pt.y)) continue;
      const px = toPxX(pt.x);
      const py = toPxY(pt.y);
      ctx.strokeStyle = theme.emerald;
      ctx.lineWidth = isProjector ? 1.8 : 1.6;
      ctx.beginPath();
      ctx.moveTo(px - 4, py - 4);
      ctx.lineTo(px + 4, py + 4);
      ctx.moveTo(px + 4, py - 4);
      ctx.lineTo(px - 4, py + 4);
      ctx.stroke();
    }

    // Current live point + subtle crosshair
    if (spec.currentPoint && Number.isFinite(spec.currentPoint.x) && Number.isFinite(spec.currentPoint.y)) {
      const cp = spec.currentPoint;
      const px = toPxX(cp.x);
      const py = toPxY(cp.y);
      ctx.save();
      ctx.strokeStyle = theme.crosshair;
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      ctx.moveTo(px, pad.top);
      ctx.lineTo(px, pad.top + ph);
      ctx.moveTo(pad.left, py);
      ctx.lineTo(pad.left + pw, py);
      ctx.stroke();
      ctx.restore();

      // Halo + bright core
      ctx.fillStyle = theme.halo;
      ctx.beginPath();
      ctx.arc(px, py, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle =
        isProjector && (!cp.color || isNearWhiteColor(cp.color))
          ? theme.axisTitle
          : cp.color || '#f8fafc';
      ctx.beginPath();
      ctx.arc(px, py, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = theme.pointOutline;
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }

    ctx.restore();

    // Axis titles
    ctx.fillStyle = theme.axisTitle;
    ctx.font = "600 10px 'Inter', 'Noto Sans TC', 'Noto Sans SC', sans-serif";
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    if (spec.xLabel) ctx.fillText(translateText(spec.xLabel), pad.left + pw / 2, cssH - 2);

    ctx.save();
    ctx.translate(11, pad.top + ph / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    if (spec.yLabel) ctx.fillText(translateText(spec.yLabel), 0, -2);
    ctx.restore();

    // Slope/info annotation badge inside top-left if provided
    if (spec.badgeText) {
      const bText = translateText(spec.badgeText);
      ctx.font = "600 9.5px 'JetBrains Mono', sans-serif";
      const tw = ctx.measureText(bText).width;
      const bx = pad.left + 6;
      const by = pad.top + 5;
      ctx.fillStyle = theme.badgeBg;
      ctx.strokeStyle = theme.badgeBorder;
      ctx.lineWidth = 1;
      drawRoundRect(ctx, bx, by, tw + 10, 16, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = theme.badgeText;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(bText, bx + 5, by + 8.5);
    }

    // Linear regression fit badge in bottom-right of plot area
    if (regression) {
      const mStr = formatFitCoeff(regression.m);
      const cClean = Math.abs(regression.c) < 1e-9 ? 0 : regression.c;
      const cSign = cClean < 0 ? '-' : '+';
      const cAbsStr = formatFitCoeff(Math.abs(cClean));
      const r2Str = regression.r2.toFixed(3);
      const rawFitText = `Fit: y = ${mStr}x ${cSign} ${cAbsStr} (R²=${r2Str})`;
      const translatedFull = translateText(rawFitText);
      const fitText =
        translatedFull !== rawFitText
          ? translatedFull
          : `${translateText('Fit')}: y = ${mStr}x ${cSign} ${cAbsStr} (R²=${r2Str})`;

      ctx.font = "600 9.5px 'JetBrains Mono', sans-serif";
      let padX = 5;
      let bw = ctx.measureText(fitText).width + padX * 2;
      if (bw > pw - 12) {
        ctx.font = "600 8.5px 'JetBrains Mono', sans-serif";
        padX = 4;
        bw = ctx.measureText(fitText).width + padX * 2;
      }
      const bh = 16;
      const bx = Math.max(pad.left + 4, pad.left + pw - bw - 6);
      const by = pad.top + ph - bh - 5;

      ctx.fillStyle = theme.fitBadgeBg;
      ctx.strokeStyle = theme.fitBadgeBorder;
      ctx.lineWidth = 1;
      drawRoundRect(ctx, bx, by, bw, bh, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = theme.fitBadgeText;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(fitText, bx + padX, by + bh / 2 + 0.5);
    }
  }

  function exportCsv() {
    const active = getActiveSpec();
    if (!active) return;

    const expSlug = (currentExpKey || 'experiment').replace(/[^a-zA-Z0-9_-]+/g, '-');
    const rows = [];
    const xCol = translateText(active.xLabel || 'x');
    const yCol = translateText(active.yLabel || 'y');
    const recorded = getRecorded().filter((pt) => pt && Number.isFinite(pt.x) && Number.isFinite(pt.y));
    const tbl = active.table || currentSpec.table;

    if (recorded.length > 0) {
      rows.push([xCol, yCol]);
      for (const pt of recorded) {
        rows.push([formatCsvNum(pt.x), formatCsvNum(pt.y)]);
      }
      const reg = computeLinearRegression(recorded);
      if (reg) {
        rows.push([]);
        rows.push([translateText('Linear Fit'), 'm', 'c', 'R²']);
        rows.push(['y = mx + c', formatCsvNum(reg.m), formatCsvNum(reg.c), reg.r2.toFixed(6)]);
      }
    } else if (tbl && Array.isArray(tbl.rows) && tbl.rows.length > 0) {
      if (Array.isArray(tbl.headers) && tbl.headers.length > 0) {
        rows.push(tbl.headers.map((h) => translateText(String(h))));
      }
      for (const row of tbl.rows) {
        rows.push(
          row.map((cell) => {
            const raw = cell && typeof cell === 'object' ? cell.text : cell;
            return translateText(String(raw ?? ''));
          }),
        );
      }
    } else {
      const sampled = extractSampledCurvePoints(active);
      rows.push([xCol, yCol]);
      for (const pt of sampled) {
        rows.push([formatCsvNum(pt.x), formatCsvNum(pt.y)]);
      }
    }

    if (rows.length === 0) return;

    const csvContent = rows.map((r) => r.map(csvEscape).join(',')).join('\r\n');
    const blob = new Blob([`\uFEFF${csvContent}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `waves-lab-${expSlug}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportPng() {
    if (!canvas || !currentSpec) return;
    const expSlug = (currentExpKey || 'experiment').replace(/[^a-zA-Z0-9_-]+/g, '-');
    render();
    const link = document.createElement('a');
    link.href = canvas.toDataURL('image/png');
    link.download = `waves-lab-${expSlug}-graph.png`;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  if (recordBtn) {
    recordBtn.addEventListener('click', () => {
      if (!currentSpec) return;
      const active = getActiveSpec();
      if (!active || !active.currentPoint) return;
      const cp = active.currentPoint;
      if (!Number.isFinite(cp.x) || !Number.isFinite(cp.y)) return;
      getRecorded().push({ x: cp.x, y: cp.y });
      if (clearBtn) clearBtn.hidden = false;
      render();
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      getRecorded().length = 0;
      clearBtn.hidden = true;
      render();
    });
  }

  if (exportCsvBtn) {
    exportCsvBtn.addEventListener('click', () => {
      exportCsv();
    });
  }

  if (exportPngBtn) {
    exportPngBtn.addEventListener('click', () => {
      exportPng();
    });
  }

  // Re-render automatically if theme switches (e.g. Dark <-> Projector) while open
  if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined' && document.documentElement) {
    const themeObserver = new MutationObserver(() => {
      if (isOpen && currentSpec) render();
    });
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme'],
    });
  }

  return {
    setOpen,
    toggle,
    isOpen: () => isOpen,
    setExperiment,
    update,
    render,
    exportCsv,
    exportPng,
  };
}
