import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { LAB_CONSTANTS, createLabTable, disposeObject3D, wavelengthToRGB } from './utils/waveMath.js';
import { createWaveAudio } from './utils/waveAudio.js';
import { createLabGraph } from './components/labGraph.js';
import { THEORY_GUIDES } from './data/theoryGuides.js';
import { THEORY_GUIDES_ZH_HANT } from './data/theoryGuidesZhHant.js';
import { THEORY_GUIDES_ZH_HANS } from './data/theoryGuidesZhHans.js';
import { CONCEPT_QUIZZES } from './data/conceptQuizzes.js';
import { NUMERICAL_CHALLENGES } from './data/numericalChallenges.js';
import { getLang, setLang, onLangChange, translateText, translateExpDesc } from './i18n/translations.js';

function getActiveTheoryGuides() {
  const lang = getLang();
  if (lang === 'zh-Hant') return THEORY_GUIDES_ZH_HANT;
  if (lang === 'zh-Hans') return THEORY_GUIDES_ZH_HANS;
  return THEORY_GUIDES;
}

// ─── Group 1: Wave Fundamentals & Superposition ──────────────────────
import transverseLongitudinalExp from './experiments/transverseLongitudinal.js';
import waveGraphsExp from './experiments/waveGraphs.js';
import waveSpeedStringExp from './experiments/waveSpeedString.js';
import pulseSuperpositionExp from './experiments/pulseSuperposition.js';

// ─── Group 2: 2D Wavefronts & Standing Waves ─────────────────────────
import rippleTankWavefrontsExp from './experiments/rippleTankWavefronts.js';
import rippleDiffractionExp from './experiments/rippleDiffraction.js';
import rippleInterferenceExp from './experiments/rippleInterference.js';
import standingStringExp from './experiments/standingString.js';
import airColumnsExp from './experiments/airColumns.js';
import musicalHarmonicsExp from './experiments/musicalHarmonics.js';

// ─── Group 3: Sound Waves & Acoustics ────────────────────────────────
import audibleRangeExp from './experiments/audibleRange.js';
import croWaveformsExp from './experiments/croWaveforms.js';
import speedOfSoundExp from './experiments/speedOfSound.js';
import twoSpeakersExp from './experiments/twoSpeakers.js';
import acousticBeatsExp from './experiments/acousticBeats.js';
import dopplerEffectExp from './experiments/dopplerEffect.js';
import soundIntensityExp from './experiments/soundIntensity.js';

// ─── Group 4: EM Waves & Real-World Applications ─────────────────────
import emWaveSpectrumExp from './experiments/emWaveSpectrum.js';
import microwaveBenchExp from './experiments/microwaveBench.js';
import ultrasoundAScanExp from './experiments/ultrasoundAScan.js';
import ultrasoundBScanExp from './experiments/ultrasoundBScan.js';
import soundRefractionExp from './experiments/soundRefraction.js';
import activeNoiseCancelExp from './experiments/activeNoiseCancel.js';
import seismicWavesExp from './experiments/seismicWaves.js';

const EXPERIMENT_GROUPS = [
  {
    label: 'Wave Fundamentals & Superposition',
    items: [
      transverseLongitudinalExp,
      waveGraphsExp,
      waveSpeedStringExp,
      pulseSuperpositionExp,
    ],
  },
  {
    label: '2D Wavefronts & Standing Waves',
    items: [
      rippleTankWavefrontsExp,
      rippleDiffractionExp,
      rippleInterferenceExp,
      standingStringExp,
      airColumnsExp,
      musicalHarmonicsExp,
    ],
  },
  {
    label: 'Sound Waves & Acoustics',
    items: [
      audibleRangeExp,
      croWaveformsExp,
      speedOfSoundExp,
      twoSpeakersExp,
      acousticBeatsExp,
      dopplerEffectExp,
      soundIntensityExp,
    ],
  },
  {
    label: 'EM Waves & Real-World Applications',
    items: [
      emWaveSpectrumExp,
      microwaveBenchExp,
      ultrasoundAScanExp,
      ultrasoundBScanExp,
      soundRefractionExp,
      activeNoiseCancelExp,
      seismicWavesExp,
    ],
  },
];

const SOUND_EXPERIMENT_IDS = new Set([
  'audibleRange',
  'croWaveforms',
  'speedOfSound',
  'twoSpeakers',
  'acousticBeats',
  'dopplerEffect',
  'soundIntensity',
  'soundRefraction',
  'activeNoiseCancel',
  'standingString',
  'airColumns',
  'musicalHarmonics',
]);

const EXPERIMENTS = EXPERIMENT_GROUPS.flatMap((g) => g.items);

// ─── DOM References ──────────────────────────────────────────────────
const container = document.getElementById('canvas-container');
const tabsEl = document.getElementById('experiment-tabs');
const controlsEl = document.getElementById('controls-container');
const panelTitleEl = document.getElementById('panel-exp-title');
const panelDescEl = document.getElementById('panel-exp-desc');
const topbarNameEl = document.getElementById('topbar-exp-name');
const resetBtn = document.getElementById('reset-btn');
const hudFormulaEl = document.getElementById('hud-formula');
const hudMetricsEl = document.getElementById('hud-metrics');
const hudBadgeEl = document.getElementById('hud-badge');
const hudNoteEl = document.getElementById('hud-note');
const cam3dBtn = document.getElementById('cam-3d-btn');
const cam2dBtn = document.getElementById('cam-2d-btn');
const cam2dLabel = document.getElementById('cam-2d-label');
const quick3dBtn = document.getElementById('quick-3d-btn');
const quick2dBtn = document.getElementById('quick-2d-btn');
const quickRecenterBtn = document.getElementById('quick-recenter-btn');
const viewBadgeText = document.getElementById('view-badge-text');
const loadingEl = document.getElementById('viewport-loading');
const errorBannerEl = document.getElementById('error-banner');
const leftSidebar = document.getElementById('left-sidebar');
const rightSidebar = document.getElementById('right-sidebar');
const toggleLeftBtn = document.getElementById('toggle-left-btn');
const toggleRightBtn = document.getElementById('toggle-right-btn');
const expCountBadge = document.getElementById('exp-count-badge');
const expSearchInput = document.getElementById('exp-search-input');
const shareLinkBtn = document.getElementById('share-link-btn');
const themeToggleBtn = document.getElementById('theme-toggle-btn');
const audioToggleBtn = document.getElementById('audio-toggle-btn');
const audioMuteX1 = document.getElementById('audio-mute-x1');
const audioMuteX2 = document.getElementById('audio-mute-x2');
const audioWave1 = document.getElementById('audio-wave-1');
const audioWave2 = document.getElementById('audio-wave-2');
const benchChipText = document.getElementById('bench-chip-text');

const previewCardEl = document.getElementById('image-preview-card');
const previewTitleEl = document.getElementById('preview-title');
const previewBadgeEl = document.getElementById('preview-badge');
const previewCanvasEl = document.getElementById('preview-canvas');
const previewCaptionEl = document.getElementById('preview-caption');

const graphToggleBtn = document.getElementById('graph-toggle-btn');
const graphCloseBtn = document.getElementById('graph-close-btn');
const graphCsvBtn = document.getElementById('graph-csv-btn');
const graphPngBtn = document.getElementById('graph-png-btn');

const theoryToggleBtn = document.getElementById('theory-toggle-btn');
const quizToggleBtn = document.getElementById('quiz-toggle-btn');
const subtabTheoryBtn = document.getElementById('subtab-theory');
const subtabQuizBtn = document.getElementById('subtab-quiz');
const subtabCalcBtn = document.getElementById('subtab-calc');
const theoryModalEl = document.getElementById('theory-modal');
const theoryBackdropEl = document.getElementById('theory-backdrop');
const theoryCloseBtn = document.getElementById('theory-close-btn');
const theoryTitleEl = document.getElementById('theory-title');
const theoryCategoryEl = document.getElementById('theory-category');
const theoryBodyEl = document.getElementById('theory-body');
const theoryExpSelectEl = document.getElementById('theory-exp-select');

// ─── Web Audio Synthesizer (Muted by Default) ────────────────────────
const waveAudio = createWaveAudio();

function updateAudioButton() {
  const on = waveAudio.isEnabled();
  if (audioToggleBtn) {
    audioToggleBtn.classList.toggle('active', on);
    const span = audioToggleBtn.querySelector('span');
    if (span) span.textContent = translateText(on ? 'Audio On' : 'Audio Off');
  }
  if (audioMuteX1) audioMuteX1.hidden = on;
  if (audioMuteX2) audioMuteX2.hidden = on;
  if (audioWave1) audioWave1.hidden = !on;
  if (audioWave2) audioWave2.hidden = !on;
}
waveAudio.onChange(updateAudioButton);

// ─── Theory / Quiz / Calculation Modal State ─────────────────────────
let activeModalTab = 'theory';
let searchQuery = '';
const quizAnswers = new Map();
const calcState = new Map();

function renderConceptQuiz(expId) {
  const questions = CONCEPT_QUIZZES[expId];
  const guides = getActiveTheoryGuides();
  const guide = guides[expId] || THEORY_GUIDES[expId];
  if (!questions || !theoryBodyEl) return;

  const lang = getLang();
  if (theoryTitleEl) theoryTitleEl.textContent = `${guide?.title || translateText(expId)} — ${translateText('T/F Quiz')}`;
  if (theoryCategoryEl) theoryCategoryEl.textContent = guide?.category || translateText('Wave Fundamentals & Superposition');
  if (theoryExpSelectEl) theoryExpSelectEl.value = expId;

  theoryBodyEl.innerHTML = '';

  let answered = 0;
  let correct = 0;
  questions.forEach((item, idx) => {
    const key = `${expId}:${idx}`;
    if (quizAnswers.has(key)) {
      answered += 1;
      if (quizAnswers.get(key) === item.answer) correct += 1;
    }
  });

  const bar = document.createElement('div');
  bar.className = 'quiz-progress-bar';
  const tip = document.createElement('span');
  tip.textContent = translateText('Verify each statement directly in the simulator before checking.');
  const rightWrap = document.createElement('div');
  rightWrap.style.display = 'inline-flex';
  rightWrap.style.alignItems = 'center';
  rightWrap.style.gap = '10px';
  const score = document.createElement('span');
  score.className = 'quiz-score';
  score.textContent = `${correct} / ${questions.length}`;
  const rst = document.createElement('button');
  rst.type = 'button';
  rst.className = 'quiz-reset-btn';
  rst.textContent = translateText('Reset Quiz');
  rst.hidden = answered === 0;
  rst.addEventListener('click', () => {
    questions.forEach((_, idx) => quizAnswers.delete(`${expId}:${idx}`));
    renderConceptQuiz(expId);
  });
  rightWrap.append(score, rst);
  bar.append(tip, rightWrap);
  theoryBodyEl.appendChild(bar);

  const list = document.createElement('div');
  list.className = 'quiz-list';

  questions.forEach((item, idx) => {
    const key = `${expId}:${idx}`;
    const hasChoice = quizAnswers.has(key);
    const chosen = quizAnswers.get(key);
    const isCorrect = hasChoice && chosen === item.answer;

    const card = document.createElement('div');
    card.className = `quiz-card${hasChoice ? (isCorrect ? ' correct' : ' wrong') : ''}`;

    const qRow = document.createElement('div');
    qRow.className = 'quiz-q-row';
    const num = document.createElement('span');
    num.className = 'quiz-q-num';
    num.textContent = `Q${idx + 1}`;
    const qText = document.createElement('div');
    qText.className = 'quiz-q-text';
    qText.textContent = item.q[lang] || item.q.en;
    qRow.append(num, qText);

    const verify = document.createElement('div');
    verify.className = 'quiz-verify-hint';
    verify.textContent = item.verify[lang] || item.verify.en;

    const btnRow = document.createElement('div');
    btnRow.className = 'quiz-btn-row';
    for (const val of [true, false]) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'quiz-tf-btn';
      btn.textContent = translateText(val ? 'True' : 'False');
      if (hasChoice && chosen === val) {
        btn.classList.add(val === item.answer ? 'selected-correct' : 'selected-wrong');
      }
      btn.addEventListener('click', () => {
        quizAnswers.set(key, val);
        renderConceptQuiz(expId);
      });
      btnRow.appendChild(btn);
    }

    card.append(qRow, verify, btnRow);

    if (hasChoice) {
      const fb = document.createElement('div');
      fb.className = 'quiz-feedback';
      const tag = document.createElement('span');
      tag.className = `quiz-feedback-tag ${isCorrect ? 'ok' : 'no'}`;
      tag.textContent = translateText(isCorrect ? 'Correct!' : 'Not quite.');
      fb.append(tag, document.createTextNode(item.explain[lang] || item.explain.en));
      card.appendChild(fb);
    }

    list.appendChild(card);
  });

  theoryBodyEl.appendChild(list);
}

function renderCalculationPractice(expId) {
  const items = NUMERICAL_CHALLENGES[expId];
  const guides = getActiveTheoryGuides();
  const guide = guides[expId] || THEORY_GUIDES[expId];
  if (!theoryBodyEl) return;

  const lang = getLang();
  if (theoryTitleEl) {
    theoryTitleEl.textContent = `${guide?.title || translateText(expId)} — ${translateText('Calculation Practice')}`;
  }
  if (theoryCategoryEl) theoryCategoryEl.textContent = guide?.category || translateText('Wave Fundamentals & Superposition');
  if (theoryExpSelectEl) theoryExpSelectEl.value = expId;

  theoryBodyEl.innerHTML = '';

  if (!Array.isArray(items) || items.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'sidebar-empty-msg';
    empty.textContent = translateText('No calculation problems available yet.');
    theoryBodyEl.appendChild(empty);
    return;
  }

  let attempted = 0;
  let correct = 0;
  items.forEach((_, idx) => {
    const st = calcState.get(`${expId}:${idx}`);
    if (st && st.checked) {
      attempted += 1;
      if (st.isCorrect) correct += 1;
    }
  });

  const bar = document.createElement('div');
  bar.className = 'quiz-progress-bar';
  const tip = document.createElement('span');
  tip.textContent = translateText('Solve each numerical problem and check your answer against the simulator.');
  const rightWrap = document.createElement('div');
  rightWrap.style.display = 'inline-flex';
  rightWrap.style.alignItems = 'center';
  rightWrap.style.gap = '10px';
  const score = document.createElement('span');
  score.className = 'quiz-score';
  score.textContent = `${correct} / ${items.length}`;
  const rst = document.createElement('button');
  rst.type = 'button';
  rst.className = 'quiz-reset-btn';
  rst.textContent = translateText('Reset Quiz');
  rst.hidden = attempted === 0;
  rst.addEventListener('click', () => {
    items.forEach((_, idx) => calcState.delete(`${expId}:${idx}`));
    renderCalculationPractice(expId);
  });
  rightWrap.append(score, rst);
  bar.append(tip, rightWrap);
  theoryBodyEl.appendChild(bar);

  const list = document.createElement('div');
  list.className = 'quiz-list';

  items.forEach((item, idx) => {
    const key = `${expId}:${idx}`;
    const st = calcState.get(key) || {
      raw: '',
      checked: false,
      isCorrect: false,
      showHint: false,
      showSolution: false,
    };

    const card = document.createElement('div');
    card.className = `quiz-card${st.checked ? (st.isCorrect ? ' correct' : ' wrong') : ''}`;

    const qRow = document.createElement('div');
    qRow.className = 'quiz-q-row';
    const num = document.createElement('span');
    num.className = 'quiz-q-num';
    num.textContent = `P${idx + 1}`;
    const qText = document.createElement('div');
    qText.className = 'quiz-q-text';
    qText.textContent = item.prompt?.[lang] || item.prompt?.en || '';
    qRow.append(num, qText);

    const inputRow = document.createElement('div');
    inputRow.className = 'calc-input-row';

    const answerBox = document.createElement('div');
    answerBox.className = 'calc-answer-box';
    const numInput = document.createElement('input');
    numInput.type = 'number';
    numInput.step = 'any';
    numInput.className = 'calc-answer-input';
    numInput.placeholder = translateText('Enter value');
    numInput.value = st.raw;
    numInput.addEventListener('input', () => {
      st.raw = numInput.value;
      calcState.set(key, st);
    });
    const unitSpan = document.createElement('span');
    unitSpan.className = 'calc-unit';
    unitSpan.textContent = item.unit || '';
    answerBox.append(numInput, unitSpan);

    const doCheck = () => {
      const parsed = parseFloat(numInput.value);
      st.raw = numInput.value;
      if (!Number.isFinite(parsed)) {
        st.checked = true;
        st.isCorrect = false;
      } else {
        st.checked = true;
        st.isCorrect = Math.abs(parsed - item.answer) <= item.tolerance;
      }
      calcState.set(key, st);
      renderCalculationPractice(expId);
    };

    numInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') doCheck();
    });

    const checkBtn = document.createElement('button');
    checkBtn.type = 'button';
    checkBtn.className = 'calc-check-btn';
    checkBtn.textContent = translateText('Check Answer');
    checkBtn.addEventListener('click', doCheck);

    const hintBtn = document.createElement('button');
    hintBtn.type = 'button';
    hintBtn.className = 'calc-aux-btn';
    hintBtn.textContent = translateText(st.showHint ? 'Hide Hint' : 'Show Hint');
    hintBtn.addEventListener('click', () => {
      st.showHint = !st.showHint;
      calcState.set(key, st);
      renderCalculationPractice(expId);
    });

    const solBtn = document.createElement('button');
    solBtn.type = 'button';
    solBtn.className = 'calc-aux-btn';
    solBtn.textContent = translateText(st.showSolution ? 'Hide Solution' : 'Show Solution');
    solBtn.addEventListener('click', () => {
      st.showSolution = !st.showSolution;
      calcState.set(key, st);
      renderCalculationPractice(expId);
    });

    inputRow.append(answerBox, checkBtn, hintBtn, solBtn);
    card.append(qRow, inputRow);

    if (st.showHint) {
      const hintEl = document.createElement('div');
      hintEl.className = 'quiz-verify-hint';
      hintEl.textContent = item.hint?.[lang] || item.hint?.en || '';
      card.appendChild(hintEl);
    }

    if (st.checked) {
      const fb = document.createElement('div');
      fb.className = 'quiz-feedback';
      const tag = document.createElement('span');
      tag.className = `quiz-feedback-tag ${st.isCorrect ? 'ok' : 'no'}`;
      tag.textContent = translateText(st.isCorrect ? 'Correct!' : 'Not quite.');
      const unitTxt = item.unit ? ` ${item.unit}` : '';
      const tolTxt = item.tolerance > 0 ? ` (±${item.tolerance})` : '';
      const msg = st.isCorrect
        ? `${translateText('Expected')}: ${item.answer}${unitTxt}${tolTxt}`
        : translateText('Check your formula, units, and significant figures, or reveal the hint / worked solution.');
      fb.append(tag, document.createTextNode(msg));
      card.appendChild(fb);
    }

    if (st.showSolution) {
      const solEl = document.createElement('div');
      solEl.className = 'calc-solution-box';
      solEl.textContent = item.solution?.[lang] || item.solution?.en || '';
      card.appendChild(solEl);
    }

    list.appendChild(card);
  });

  theoryBodyEl.appendChild(list);
}

function renderActiveModalTab(expId) {
  if (subtabTheoryBtn) subtabTheoryBtn.classList.toggle('active', activeModalTab === 'theory');
  if (subtabQuizBtn) subtabQuizBtn.classList.toggle('active', activeModalTab === 'quiz');
  if (subtabCalcBtn) subtabCalcBtn.classList.toggle('active', activeModalTab === 'calc');
  if (activeModalTab === 'quiz') {
    renderConceptQuiz(expId);
  } else if (activeModalTab === 'calc') {
    renderCalculationPractice(expId);
  } else {
    renderTheoryGuide(expId);
  }
}

function populateTheorySelect() {
  if (!theoryExpSelectEl) return;
  const prev = theoryExpSelectEl.value;
  theoryExpSelectEl.innerHTML = '';
  for (const exp of EXPERIMENTS) {
    const opt = document.createElement('option');
    opt.value = exp.id;
    opt.textContent = translateText(exp.title);
    theoryExpSelectEl.appendChild(opt);
  }
  if (prev) theoryExpSelectEl.value = prev;
}

function renderTheoryGuide(expId) {
  const guides = getActiveTheoryGuides();
  const guide = guides[expId] || THEORY_GUIDES[expId];
  if (!guide || !theoryBodyEl) return;
  if (theoryTitleEl) theoryTitleEl.textContent = guide.title;
  if (theoryCategoryEl) theoryCategoryEl.textContent = guide.category || translateText('Wave Fundamentals & Superposition');
  if (theoryExpSelectEl) theoryExpSelectEl.value = expId;

  theoryBodyEl.innerHTML = '';

  const summary = document.createElement('p');
  summary.className = 'theory-summary';
  summary.textContent = guide.summary;
  theoryBodyEl.appendChild(summary);

  if (Array.isArray(guide.equations) && guide.equations.length > 0) {
    const sec = document.createElement('section');
    sec.className = 'theory-section';
    const h = document.createElement('h3');
    h.className = 'theory-section-title';
    h.textContent = translateText('Key Equations');
    const grid = document.createElement('div');
    grid.className = 'theory-eq-grid';
    for (const eq of guide.equations) {
      const card = document.createElement('div');
      card.className = 'theory-eq-card';
      const lbl = document.createElement('div');
      lbl.className = 'theory-eq-label';
      lbl.textContent = eq.label;
      const math = document.createElement('div');
      math.className = 'theory-eq-math';
      if (window.katex && typeof window.katex.render === 'function') {
        try {
          window.katex.render(eq.latex, math, { displayMode: false, throwOnError: false, strict: 'ignore' });
        } catch {
          math.textContent = eq.latex;
        }
      } else {
        math.textContent = eq.latex;
      }
      card.append(lbl, math);
      if (eq.note) {
        const note = document.createElement('div');
        note.className = 'theory-eq-note';
        note.textContent = eq.note;
        card.appendChild(note);
      }
      grid.appendChild(card);
    }
    sec.append(h, grid);
    theoryBodyEl.appendChild(sec);
  }

  if (Array.isArray(guide.concepts) && guide.concepts.length > 0) {
    const sec = document.createElement('section');
    sec.className = 'theory-section';
    const h = document.createElement('h3');
    h.className = 'theory-section-title';
    h.textContent = translateText('Theory & Physical Intuition');
    const ul = document.createElement('ul');
    ul.className = 'theory-list';
    for (const c of guide.concepts) {
      const li = document.createElement('li');
      li.textContent = c;
      ul.appendChild(li);
    }
    sec.append(h, ul);
    theoryBodyEl.appendChild(sec);
  }

  if (Array.isArray(guide.walkthrough) && guide.walkthrough.length > 0) {
    const sec = document.createElement('section');
    sec.className = 'theory-section';
    const h = document.createElement('h3');
    h.className = 'theory-section-title';
    h.textContent = translateText('Interactive Walkthrough');
    const wrap = document.createElement('div');
    wrap.className = 'theory-walkthrough';
    guide.walkthrough.forEach((w, idx) => {
      const row = document.createElement('div');
      row.className = 'theory-step';
      const num = document.createElement('span');
      num.className = 'theory-step-num';
      num.textContent = String(idx + 1);
      const body = document.createElement('div');
      body.className = 'theory-step-content';
      const strong = document.createElement('strong');
      strong.textContent = `${w.step}: `;
      body.append(strong, document.createTextNode(w.instruction));
      row.append(num, body);
      wrap.appendChild(row);
    });
    sec.append(h, wrap);
    theoryBodyEl.appendChild(sec);
  }

  if (Array.isArray(guide.examTips) && guide.examTips.length > 0) {
    const sec = document.createElement('section');
    sec.className = 'theory-section';
    const h = document.createElement('h3');
    h.className = 'theory-section-title';
    h.textContent = translateText('Exam Tips & Common Pitfalls');
    const wrap = document.createElement('div');
    wrap.className = 'theory-tips';
    for (const tip of guide.examTips) {
      const item = document.createElement('div');
      item.className = 'theory-tip-item';
      item.textContent = tip;
      wrap.appendChild(item);
    }
    sec.append(h, wrap);
    theoryBodyEl.appendChild(sec);
  }
}

function setTheoryOpen(open, expId = null, tab = null) {
  if (!theoryModalEl) return;
  if (tab) activeModalTab = tab;
  theoryModalEl.hidden = !open;
  if (theoryToggleBtn) theoryToggleBtn.classList.toggle('active', open && activeModalTab === 'theory');
  if (quizToggleBtn) quizToggleBtn.classList.toggle('active', open && (activeModalTab === 'quiz' || activeModalTab === 'calc'));
  if (open) {
    renderActiveModalTab(expId || activeExp?.id || EXPERIMENTS[0].id);
  }
}

populateTheorySelect();
const labGraph = createLabGraph({
  drawer: document.getElementById('lab-graph-drawer'),
  canvas: document.getElementById('graph-canvas'),
  titleEl: document.getElementById('graph-title'),
  subtitleEl: document.getElementById('graph-subtitle'),
  modeSelectEl: document.getElementById('graph-mode-select'),
  tableWrapEl: document.getElementById('graph-table-wrap'),
  recordBtn: document.getElementById('graph-record-btn'),
  clearBtn: document.getElementById('graph-clear-btn'),
  exportCsvBtn: graphCsvBtn,
  exportPngBtn: graphPngBtn,
  toggleBtn: graphToggleBtn,
});

if (expCountBadge) expCountBadge.textContent = String(EXPERIMENTS.length);

// Cache preview header metadata so live tick() redraws do zero unnecessary DOM updates
let lastPreviewMeta = '';
function setImagePreview(spec) {
  if (!spec || !previewCardEl) {
    if (previewCardEl) previewCardEl.hidden = true;
    lastPreviewMeta = '';
    return;
  }
  previewCardEl.hidden = false;
  const metaKey = `${spec.title || ''}|${spec.badge || ''}|${spec.badgeTone || ''}|${spec.caption || ''}|${getLang()}`;
  if (metaKey !== lastPreviewMeta) {
    lastPreviewMeta = metaKey;
    if (previewTitleEl) previewTitleEl.textContent = translateText(spec.title || 'Live Monitor');
    if (previewBadgeEl) {
      previewBadgeEl.textContent = translateText(spec.badge || '');
      previewBadgeEl.className = `preview-badge ${spec.badgeTone || ''}`;
    }
    if (previewCaptionEl) previewCaptionEl.textContent = translateText(spec.caption || '');
  }
  if (typeof spec.draw === 'function' && previewCanvasEl) {
    spec.draw(previewCanvasEl.getContext('2d'), previewCanvasEl.width, previewCanvasEl.height);
  }
}

function setBenchChip(text) {
  if (benchChipText && text) {
    benchChipText.textContent = translateText(text);
  }
}

// ─── Three.js Core Setup ─────────────────────────────────────────────
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(container.clientWidth || 800, container.clientHeight || 600, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x060a13);
scene.fog = new THREE.Fog(0x060a13, 42, 105);

const pmremGenerator = new THREE.PMREMGenerator(renderer);
const envRT = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
scene.environment = envRT.texture;
scene.environmentIntensity = 0.65;

const aspect = (container.clientWidth || 800) / Math.max(1, container.clientHeight || 600);
const perspCamera = new THREE.PerspectiveCamera(40, aspect, 0.1, 240);
perspCamera.position.set(2.5, 9.0, 18.5);

let orthoFrustumHeight = 12;
const orthoCamera = new THREE.OrthographicCamera(
  (-orthoFrustumHeight * aspect) / 2,
  (orthoFrustumHeight * aspect) / 2,
  orthoFrustumHeight / 2,
  -orthoFrustumHeight / 2,
  0.1,
  160
);

let activeCamera = perspCamera;
let cameraMode = '3d';

const controls = new OrbitControls(perspCamera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.maxDistance = 64;
controls.minDistance = 4;
controls.target.set(0, LAB_CONSTANTS.AXIS_Y, 0);

const camTransition = {
  active: false,
  startTime: 0,
  duration: 550,
  startPos: new THREE.Vector3(),
  endPos: new THREE.Vector3(),
  startTarget: new THREE.Vector3(),
  endTarget: new THREE.Vector3(),
  startUp: new THREE.Vector3(0, 1, 0),
  endUp: new THREE.Vector3(0, 1, 0),
  startZoom: 1,
  endZoom: 1,
  targetMode: '3d',
};

// Studio Lighting
const hemiLight = new THREE.HemisphereLight(0xcbe8ff, 0x162032, 0.78);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xfff4e6, 1.75);
keyLight.position.set(11, 18, 12);
keyLight.castShadow = true;
keyLight.shadow.mapSize.set(2048, 2048);
keyLight.shadow.camera.near = 2;
keyLight.shadow.camera.far = 60;
keyLight.shadow.camera.left = -16;
keyLight.shadow.camera.right = 16;
keyLight.shadow.camera.top = 13;
keyLight.shadow.camera.bottom = -13;
keyLight.shadow.bias = -0.0005;
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.92);
rimLight.position.set(-14, 10, -10);
scene.add(rimLight);

// Floor below lab table
const floorY = -2.62;
const floorPlane = new THREE.Mesh(
  new THREE.PlaneGeometry(140, 140),
  new THREE.MeshStandardMaterial({ color: 0x050911, roughness: 0.9, metalness: 0.15 })
);
floorPlane.rotation.x = -Math.PI / 2;
floorPlane.position.y = floorY;
floorPlane.receiveShadow = true;
scene.add(floorPlane);

const gridHelper = new THREE.GridHelper(64, 64, 0x1e3a5f, 0x0f1b2e);
gridHelper.position.y = floorY + 0.01;
gridHelper.material.transparent = true;
gridHelper.material.opacity = 0.5;
scene.add(gridHelper);

// Shared lab table group (hidden for standalone outdoor/tank/globe scenes)
const tableGroup = new THREE.Group();
tableGroup.add(createLabTable());
scene.add(tableGroup);

// Active experiment container
const experimentGroup = new THREE.Group();
experimentGroup.name = 'activeExperimentGroup';
scene.add(experimentGroup);

// ─── Runtime State ───────────────────────────────────────────────────
let activeExp = null;
let activeParams = {};
let switchToken = 0;
let playSpeed = 1.0;
let simElapsed = 0;
let sidebarSoundBtn = null;
let speedSliderEl = null;
let speedNumEl = null;
let speedPillEls = [];

function syncPlaySpeedUI() {
  if (speedSliderEl) speedSliderEl.value = String(playSpeed);
  if (speedNumEl && document.activeElement !== speedNumEl) {
    speedNumEl.value = playSpeed.toFixed(2);
  }
  for (const btn of speedPillEls) {
    btn.classList.toggle('active', Math.abs(Number(btn.dataset.speed) - playSpeed) < 0.015);
  }
}

function setPlaySpeed(nextSpeed) {
  const n = Number(nextSpeed);
  if (!Number.isFinite(n)) return;
  playSpeed = Math.max(0.1, Math.min(2.5, Math.round(n * 20) / 20));
  syncPlaySpeedUI();
  scheduleHashSync();
}

function syncSidebarSoundBtn() {
  if (!sidebarSoundBtn) return;
  const on = waveAudio.isEnabled();
  sidebarSoundBtn.classList.toggle('active', on);
  sidebarSoundBtn.textContent = on
    ? `🔊 ${translateText('Sound Effect: ON (Click to Mute)')}`
    : `🔈 ${translateText('Play Sound Effect')}`;
}
waveAudio.onChange(() => {
  syncSidebarSoundBtn();
  if (waveAudio.isEnabled() && activeExp && typeof activeExp.onAudioEnabled === 'function') {
    activeExp.onAudioEnabled({ ...activeParams });
  }
});

// ─── Theme System (Dark Lab <-> Projector) ───────────────────────────
const THEME_STORAGE_KEY = 'waves-lab-theme';
let activeTheme = 'dark';
try {
  const savedTheme = window.localStorage.getItem(THEME_STORAGE_KEY);
  if (savedTheme === 'projector') activeTheme = 'projector';
} catch {}

function applySceneAtmosphere(exp) {
  const isProjector = activeTheme === 'projector';
  const hideTable = Boolean(exp?.hideLabTable);
  tableGroup.visible = !hideTable;
  floorPlane.visible = !hideTable;
  gridHelper.visible = !hideTable;

  let bgHex;
  if (isProjector) {
    bgHex = !hideTable ? 0xdbe5f0 : (exp?.projectorBackground ?? exp?.sceneBackground ?? 0x1e293b);
  } else {
    bgHex = exp?.sceneBackground ?? (hideTable ? 0x0a1324 : 0x060a13);
  }

  scene.background = new THREE.Color(bgHex);
  scene.fog.color.set(bgHex);
  floorPlane.material.color.setHex(isProjector ? 0xcad6e4 : 0x050911);
  gridHelper.material.opacity = isProjector ? 0.34 : 0.5;
  hemiLight.intensity = isProjector ? 1.08 : 0.78;
}

function updateThemeButton() {
  const isProjector = activeTheme === 'projector';
  if (isProjector) {
    document.documentElement.dataset.theme = 'projector';
  } else {
    delete document.documentElement.dataset.theme;
  }
  if (themeToggleBtn) {
    themeToggleBtn.classList.toggle('active', isProjector);
    const span = themeToggleBtn.querySelector('span');
    if (span) span.textContent = translateText(isProjector ? 'Dark Lab' : 'Projector');
  }
}

function setTheme(nextTheme, persist = true) {
  activeTheme = nextTheme === 'projector' ? 'projector' : 'dark';
  if (persist) {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, activeTheme);
    } catch {}
  }
  updateThemeButton();
  applySceneAtmosphere(activeExp);
  scheduleHashSync();
}

// ─── Shareable Deep Links (URL Hash Sync) ────────────────────────────
let hashSyncTimer = 0;
let suppressHashSync = true;

function buildShareHash() {
  if (!activeExp) return '';
  const qp = new URLSearchParams();
  qp.set('exp', activeExp.id);
  if (cameraMode !== '3d') qp.set('cam', cameraMode);
  const lang = getLang();
  if (lang !== 'en') qp.set('lang', lang);
  if (activeTheme !== 'dark') qp.set('theme', activeTheme);
  if (Math.abs(playSpeed - 1.0) > 0.01) qp.set('speed', playSpeed.toFixed(2));
  const diff = {};
  const defaults = activeExp.defaultParams || {};
  for (const [k, v] of Object.entries(activeParams)) {
    if (defaults[k] !== v) diff[k] = v;
  }
  if (Object.keys(diff).length > 0) qp.set('p', JSON.stringify(diff));
  return qp.toString();
}

function buildShareUrl() {
  const hash = buildShareHash();
  const base = `${window.location.origin}${window.location.pathname}${window.location.search}`;
  return hash ? `${base}#${hash}` : base;
}

function scheduleHashSync() {
  if (suppressHashSync || !activeExp) return;
  clearTimeout(hashSyncTimer);
  hashSyncTimer = window.setTimeout(() => {
    const hash = buildShareHash();
    if (!hash) return;
    try {
      window.history.replaceState(null, '', `#${hash}`);
    } catch {}
  }, 220);
}

function parseHashState() {
  const raw = window.location.hash.replace(/^#/, '');
  if (!raw) return null;
  try {
    const qp = new URLSearchParams(raw);
    let params = null;
    const pRaw = qp.get('p');
    if (pRaw) {
      const parsed = JSON.parse(pRaw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) params = parsed;
    }
    return {
      exp: qp.get('exp'),
      cam: qp.get('cam'),
      lang: qp.get('lang'),
      theme: qp.get('theme'),
      speed: qp.get('speed') ? Number(qp.get('speed')) : null,
      params,
    };
  } catch {
    return null;
  }
}

function sanitizeParamsForExp(exp, rawParams) {
  const clean = { ...(exp.defaultParams || {}) };
  if (!rawParams || typeof rawParams !== 'object') return clean;
  const ctrlMap = new Map((exp.controls || []).map((c) => [c.key, c]));
  for (const [k, val] of Object.entries(rawParams)) {
    if (!(k in clean)) continue;
    const defVal = clean[k];
    const ctrl = ctrlMap.get(k);
    if (typeof defVal === 'boolean') {
      clean[k] = Boolean(val);
    } else if (typeof defVal === 'number') {
      const n = Number(val);
      if (Number.isFinite(n)) {
        clean[k] = ctrl && Number.isFinite(ctrl.min) && Number.isFinite(ctrl.max)
          ? Math.max(ctrl.min, Math.min(ctrl.max, n))
          : n;
      }
    } else if (typeof defVal === 'string') {
      const s = String(val);
      if (!ctrl || !Array.isArray(ctrl.options) || ctrl.options.some((o) => String(o.value) === s)) {
        clean[k] = s;
      }
    }
  }
  return clean;
}

// ─── HUD Rendering ───────────────────────────────────────────────────
function setHUD({ formulaLatex = '', formulaText = '', metrics = [], badge = null, note = '' }) {
  if (formulaLatex && window.katex && typeof window.katex.render === 'function') {
    try {
      window.katex.render(formulaLatex, hudFormulaEl, {
        displayMode: false,
        throwOnError: false,
        strict: 'ignore',
      });
    } catch {
      hudFormulaEl.textContent = formulaText || formulaLatex;
    }
  } else {
    hudFormulaEl.textContent = formulaText || formulaLatex;
  }

  if (badge && badge.text) {
    hudBadgeEl.hidden = false;
    hudBadgeEl.textContent = translateText(badge.text);
    hudBadgeEl.className = `hud-badge ${badge.tone || 'info'}`;
  } else {
    hudBadgeEl.hidden = true;
  }

  hudMetricsEl.innerHTML = '';
  for (const m of metrics) {
    const item = document.createElement('div');
    item.className = 'metric-item';
    const label = document.createElement('span');
    label.className = 'metric-label';
    label.textContent = translateText(m.label);
    const val = document.createElement('span');
    val.className = `metric-value ${m.tone || ''}`;
    val.textContent = translateText(String(m.value));
    item.append(label, val);
    hudMetricsEl.appendChild(item);
  }

  if (note) {
    hudNoteEl.hidden = false;
    hudNoteEl.textContent = translateText(note);
  } else {
    hudNoteEl.hidden = true;
  }
}

// ─── Camera System ───────────────────────────────────────────────────
function getPreset(exp) {
  return (
    exp?.cameraPreset || {
      pos3D: [2, 8.5, 18],
      target3D: [0, LAB_CONSTANTS.AXIS_Y, 0],
      view2D: 'side',
      orthoHeight: 11,
      target2D: [0, LAB_CONSTANTS.AXIS_Y, 0],
    }
  );
}

function updateOrthoBounds() {
  const w = container.clientWidth || 800;
  const h = Math.max(1, container.clientHeight || 600);
  const a = w / h;
  orthoCamera.left = (-orthoFrustumHeight * a) / 2;
  orthoCamera.right = (orthoFrustumHeight * a) / 2;
  orthoCamera.top = orthoFrustumHeight / 2;
  orthoCamera.bottom = -orthoFrustumHeight / 2;
  orthoCamera.updateProjectionMatrix();
}

function configureControlsForMode(mode) {
  controls.object = mode === '2d' ? orthoCamera : perspCamera;
  if (mode === '2d') {
    controls.enableRotate = false;
    controls.enablePan = true;
    controls.enableZoom = true;
    controls.minZoom = 0.5;
    controls.maxZoom = 4.0;
    controls.screenSpacePanning = true;
  } else {
    controls.enableRotate = true;
    controls.enablePan = true;
    controls.enableZoom = true;
    controls.minDistance = 4;
    controls.maxDistance = 64;
  }
  controls.update();
}

function updateCameraUI(mode, preset) {
  const is2D = mode === '2d';
  cam3dBtn.classList.toggle('active', !is2D);
  cam2dBtn.classList.toggle('active', is2D);
  quick3dBtn.classList.toggle('active', !is2D);
  quick2dBtn.classList.toggle('active', is2D);

  const viewPlaneEn = preset.view2D === 'top' ? 'Top-Down' : 'Side View';
  cam2dLabel.textContent = '2D';
  cam2dBtn.title = translateText(`2D Schematic (${viewPlaneEn})`);
  viewBadgeText.textContent = is2D
    ? translateText(`2D Orthographic · ${viewPlaneEn} Wave Diagram`)
    : translateText('3D Lab Perspective · Orbit Active');
}

function transitionCamera(mode, instant = false) {
  const preset = getPreset(activeExp);
  const targetMode = mode === '2d' ? '2d' : '3d';
  const prevMode = cameraMode;
  cameraMode = targetMode;
  updateCameraUI(targetMode, preset);

  const vw = container.clientWidth || 800;
  const vh = Math.max(1, container.clientHeight || 600);
  const viewAspect = vw / vh;
  const narrowScale = viewAspect < 1.35 ? Math.min(1.65, 1.35 / Math.max(0.72, viewAspect)) : 1.0;

  orthoFrustumHeight = (preset.orthoHeight ?? 11.5) * narrowScale;
  updateOrthoBounds();

  const endTarget = new THREE.Vector3(
    ...(targetMode === '2d' ? preset.target2D ?? preset.target3D : preset.target3D)
  );
  let endPos;
  const endUp = new THREE.Vector3(0, 1, 0);

  if (targetMode === '2d') {
    if (preset.view2D === 'top') {
      endPos = new THREE.Vector3(endTarget.x, endTarget.y + 26, endTarget.z + 0.001);
      endUp.set(0, 0, -1);
    } else {
      endPos = new THREE.Vector3(endTarget.x, endTarget.y, endTarget.z + 26);
      endUp.set(0, 1, 0);
    }
  } else {
    const baseOffset = new THREE.Vector3(...preset.pos3D).sub(endTarget);
    endPos = endTarget.clone().addScaledVector(baseOffset, narrowScale);
    endUp.set(0, 1, 0);
  }

  if (instant) {
    camTransition.active = false;
    activeCamera = targetMode === '2d' ? orthoCamera : perspCamera;
    activeCamera.position.copy(endPos);
    activeCamera.up.copy(endUp);
    if (targetMode === '2d') {
      orthoCamera.zoom = 1;
      orthoCamera.updateProjectionMatrix();
    }
    controls.target.copy(endTarget);
    configureControlsForMode(targetMode);
    activeCamera.lookAt(endTarget);
    return;
  }

  const sourcePos = activeCamera.position.clone();
  const sourceTarget = controls.target.clone();
  const sourceUp = activeCamera.up.clone();

  camTransition.active = true;
  camTransition.startTime = performance.now();
  camTransition.duration = prevMode === targetMode ? 480 : 560;
  camTransition.startPos.copy(sourcePos);
  camTransition.endPos.copy(endPos);
  camTransition.startTarget.copy(sourceTarget);
  camTransition.endTarget.copy(endTarget);
  camTransition.startUp.copy(sourceUp);
  camTransition.endUp.copy(endUp);
  camTransition.startZoom = orthoCamera.zoom;
  camTransition.endZoom = 1;
  camTransition.targetMode = targetMode;

  if (targetMode === '3d') {
    activeCamera = perspCamera;
    perspCamera.position.copy(sourcePos);
    perspCamera.up.copy(sourceUp);
    configureControlsForMode('3d');
  } else {
    orthoCamera.zoom = 1;
    orthoCamera.updateProjectionMatrix();
  }
}

function stepCameraTransition(now) {
  if (!camTransition.active) return;
  const elapsed = now - camTransition.startTime;
  const tRaw = Math.min(1, elapsed / camTransition.duration);
  const t = tRaw < 0.5 ? 4 * tRaw * tRaw * tRaw : 1 - Math.pow(-2 * tRaw + 2, 3) / 2;

  activeCamera.position.lerpVectors(camTransition.startPos, camTransition.endPos, t);
  controls.target.lerpVectors(camTransition.startTarget, camTransition.endTarget, t);
  activeCamera.up.lerpVectors(camTransition.startUp, camTransition.endUp, t).normalize();
  activeCamera.lookAt(controls.target);

  if (activeCamera === orthoCamera) {
    orthoCamera.zoom = THREE.MathUtils.lerp(camTransition.startZoom, camTransition.endZoom, t);
    orthoCamera.updateProjectionMatrix();
  }

  if (tRaw >= 1) {
    camTransition.active = false;
    activeCamera = camTransition.targetMode === '2d' ? orthoCamera : perspCamera;
    activeCamera.position.copy(camTransition.endPos);
    activeCamera.up.copy(camTransition.endUp);
    if (activeCamera === orthoCamera) {
      orthoCamera.zoom = 1;
      orthoCamera.updateProjectionMatrix();
    }
    controls.target.copy(camTransition.endTarget);
    configureControlsForMode(camTransition.targetMode);
    activeCamera.lookAt(controls.target);
  }
}

// ─── Direct 3D Raycast Drag Handles & Clickable 3D Buttons ───────────
const dragRaycaster = new THREE.Raycaster();
const dragNdc = new THREE.Vector2();
const dragIntersectPt = new THREE.Vector3();
const dragCamDir = new THREE.Vector3();
const dragWorldTarget = new THREE.Vector3();
let activeDrag = null;
let pendingClick = null;

function setPointerNdc(e) {
  const rect = renderer.domElement.getBoundingClientRect();
  dragNdc.x = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
  dragNdc.y = -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
}

function findClickTargetHit(e) {
  if (!activeExp || typeof activeExp.getClickTargets !== 'function' || typeof activeExp.onClick !== 'function') {
    return null;
  }
  const targets = activeExp.getClickTargets();
  if (!Array.isArray(targets) || targets.length === 0) return null;

  const valid = targets.filter((t) => {
    const obj = t?.object || t?.mesh;
    return obj && obj.visible;
  });
  if (valid.length === 0) return null;

  setPointerNdc(e);
  dragRaycaster.setFromCamera(dragNdc, activeCamera);

  const roots = valid.map((t) => t.object || t.mesh);
  const hits = dragRaycaster.intersectObjects(roots, true);
  if (hits.length === 0) return null;

  const hitObj = hits[0].object;
  for (const t of valid) {
    const rootObj = t.object || t.mesh;
    let cur = hitObj;
    while (cur) {
      if (cur === rootObj) return { target: t, hitPoint: hits[0].point.clone() };
      cur = cur.parent;
    }
  }
  return null;
}

function findDragHandleHit(e) {
  if (!activeExp || typeof activeExp.getDragHandles !== 'function' || typeof activeExp.onDrag !== 'function') {
    return null;
  }
  const handles = activeExp.getDragHandles();
  if (!Array.isArray(handles) || handles.length === 0) return null;

  const validHandles = handles.filter((h) => {
    const obj = h?.object || h?.mesh;
    return obj && obj.visible;
  });
  if (validHandles.length === 0) return null;

  setPointerNdc(e);
  dragRaycaster.setFromCamera(dragNdc, activeCamera);

  const targets = validHandles.map((h) => h.object || h.mesh);
  const hits = dragRaycaster.intersectObjects(targets, true);
  if (hits.length === 0) return null;

  const hitObj = hits[0].object;
  for (const h of validHandles) {
    const rootObj = h.object || h.mesh;
    let cur = hitObj;
    while (cur) {
      if (cur === rootObj) return { handle: h, hitPoint: hits[0].point.clone() };
      cur = cur.parent;
    }
  }
  return null;
}

function buildDragPlane(handle, anchor) {
  activeCamera.getWorldDirection(dragCamDir);
  const normal = new THREE.Vector3();
  if (handle.plane === 'xz') {
    if (Math.abs(dragCamDir.y) >= 0.16) normal.set(0, 1, 0);
    else if (handle.axis === 'z') normal.set(1, 0, 0);
    else normal.set(0, 0, 1);
  } else {
    if (Math.abs(dragCamDir.z) >= 0.16) normal.set(0, 0, 1);
    else normal.set(0, 1, 0);
  }
  return new THREE.Plane().setFromNormalAndCoplanarPoint(normal, anchor);
}

renderer.domElement.addEventListener(
  'pointerdown',
  (e) => {
    if (camTransition.active) {
      camTransition.active = false;
      configureControlsForMode(cameraMode);
    }
    if (e.button !== 0) return;

    const clickHit = findClickTargetHit(e);
    if (clickHit) {
      pendingClick = {
        target: clickHit.target,
        startX: e.clientX,
        startY: e.clientY,
        pointerId: e.pointerId,
      };
      controls.enabled = false;
      renderer.domElement.style.cursor = 'pointer';
      try {
        renderer.domElement.setPointerCapture(e.pointerId);
      } catch {}
      e.stopImmediatePropagation();
      e.preventDefault();
      return;
    }

    const hit = findDragHandleHit(e);
    if (!hit) return;

    const handleObj = hit.handle.object || hit.handle.mesh;
    const anchor = new THREE.Vector3();
    handleObj.getWorldPosition(anchor);
    const plane = buildDragPlane(hit.handle, anchor);

    const startPlaneHit = new THREE.Vector3();
    const ok = dragRaycaster.ray.intersectPlane(plane, startPlaneHit);
    const offset = ok ? anchor.clone().sub(startPlaneHit) : new THREE.Vector3();

    activeDrag = { handle: hit.handle, plane, offset, pointerId: e.pointerId };
    controls.enabled = false;
    renderer.domElement.style.cursor = 'grabbing';
    try {
      renderer.domElement.setPointerCapture(e.pointerId);
    } catch {}
    e.stopImmediatePropagation();
    e.preventDefault();
  },
  { capture: true }
);

renderer.domElement.addEventListener('pointermove', (e) => {
  if (activeDrag) {
    setPointerNdc(e);
    dragRaycaster.setFromCamera(dragNdc, activeCamera);
    if (dragRaycaster.ray.intersectPlane(activeDrag.plane, dragIntersectPt)) {
      dragWorldTarget.copy(dragIntersectPt).add(activeDrag.offset);
      activeExp?.onDrag?.(activeDrag.handle.id, dragWorldTarget);
    }
    return;
  }
  if (pendingClick) return;
  if (e.buttons !== 0) return;
  const clickHover = findClickTargetHit(e);
  if (clickHover) {
    renderer.domElement.style.cursor = clickHover.target.cursor || 'pointer';
    return;
  }
  const hover = findDragHandleHit(e);
  renderer.domElement.style.cursor = hover ? (hover.handle.cursor || 'grab') : '';
});

function endActiveDrag(e) {
  if (pendingClick) {
    const pc = pendingClick;
    pendingClick = null;
    try {
      if (e && pc.pointerId != null) renderer.domElement.releasePointerCapture(pc.pointerId);
    } catch {}
    controls.enabled = true;
    renderer.domElement.style.cursor = '';
    if (e && e.type === 'pointerup') {
      const dist = Math.hypot(e.clientX - pc.startX, e.clientY - pc.startY);
      if (dist <= 10) {
        activeExp?.onClick?.(pc.target.id);
        scheduleHashSync();
      }
    }
    return;
  }
  if (!activeDrag) return;
  try {
    if (e && activeDrag.pointerId != null) renderer.domElement.releasePointerCapture(activeDrag.pointerId);
  } catch {}
  activeDrag = null;
  controls.enabled = true;
  renderer.domElement.style.cursor = '';
  scheduleHashSync();
}

renderer.domElement.addEventListener('pointerup', endActiveDrag);
renderer.domElement.addEventListener('pointercancel', endActiveDrag);

// ─── Declarative Right Sidebar Control Builder ───────────────────────
const controlRefs = new Map();

function syncControlsVisibility() {
  for (const [key, ref] of controlRefs.entries()) {
    if (typeof ref.ctrl.enabledWhen === 'function') {
      const enabled = Boolean(ref.ctrl.enabledWhen(activeParams));
      ref.wrapper.classList.toggle('disabled', !enabled);
    }
    if (ref.ctrl.type === 'range' && ref.numInput) {
      const decimals = ref.ctrl.decimals ?? (ref.ctrl.step < 0.01 ? 3 : ref.ctrl.step < 0.1 ? 2 : ref.ctrl.step < 1 ? 1 : 0);
      if (document.activeElement !== ref.numInput) {
        ref.numInput.value = Number(activeParams[key]).toFixed(decimals);
      }
      ref.input.value = activeParams[key];
      if (ref.swatchEl) {
        const rgb = wavelengthToRGB(activeParams[key]);
        ref.swatchEl.style.background = rgb.css;
        ref.swatchEl.style.color = rgb.css;
        ref.input.style.setProperty('--slider-accent', rgb.css);
      }
    } else if (ref.ctrl.type === 'toggle' && ref.input) {
      ref.input.checked = Boolean(activeParams[key]);
    } else if (ref.ctrl.type === 'segmented' && ref.buttons) {
      for (const b of ref.buttons) {
        b.classList.toggle('active', String(b.dataset.value) === String(activeParams[key]));
      }
    }
  }
}

function buildControls(exp) {
  controlsEl.innerHTML = '';
  controlRefs.clear();
  sidebarSoundBtn = null;
  speedSliderEl = null;
  speedNumEl = null;
  speedPillEls = [];
  panelTitleEl.textContent = translateText(exp.title);
  panelDescEl.textContent = translateExpDesc(exp.id, exp.description || '');
  topbarNameEl.textContent = translateText(exp.title);

  // Prominent 1-click Sound Effect toggle for all sound/acoustics experiments
  if (exp.hasAudio || SOUND_EXPERIMENT_IDS.has(exp.id)) {
    const soundWrap = document.createElement('div');
    soundWrap.className = 'control-group';
    const sBtn = document.createElement('button');
    sBtn.type = 'button';
    sBtn.className = 'sound-panel-btn';
    sBtn.addEventListener('click', () => waveAudio.toggle());
    sidebarSoundBtn = sBtn;
    syncSidebarSoundBtn();
    soundWrap.appendChild(sBtn);
    controlsEl.appendChild(soundWrap);
  }

  for (const ctrl of exp.controls || []) {
    const wrapper = document.createElement('div');
    wrapper.className = 'control-group';

    if (ctrl.type === 'range') {
      const top = document.createElement('div');
      top.className = 'control-top';

      const label = document.createElement('label');
      label.className = 'control-label';
      label.htmlFor = `ctrl-${ctrl.key}`;

      let swatchEl = null;
      if (ctrl.isWavelength) {
        swatchEl = document.createElement('span');
        swatchEl.className = 'wavelength-swatch';
        label.appendChild(swatchEl);
      }
      label.appendChild(document.createTextNode(translateText(ctrl.label)));

      const inputWrap = document.createElement('div');
      inputWrap.className = 'control-input-wrap';

      const numInput = document.createElement('input');
      numInput.type = 'number';
      numInput.className = 'control-num-input';
      numInput.min = ctrl.min;
      numInput.max = ctrl.max;
      numInput.step = ctrl.step;
      numInput.setAttribute('aria-label', `${ctrl.label} value`);

      const decimals = ctrl.decimals ?? (ctrl.step < 0.01 ? 3 : ctrl.step < 0.1 ? 2 : ctrl.step < 1 ? 1 : 0);
      numInput.value = Number(activeParams[ctrl.key]).toFixed(decimals);
      inputWrap.appendChild(numInput);

      if (ctrl.unit) {
        const unitSpan = document.createElement('span');
        unitSpan.className = 'control-unit';
        unitSpan.textContent = ctrl.unit;
        inputWrap.appendChild(unitSpan);
      }

      top.append(label, inputWrap);

      const input = document.createElement('input');
      input.type = 'range';
      input.id = `ctrl-${ctrl.key}`;
      input.className = `lab-slider${ctrl.isWavelength ? ' spectrum-slider' : ''}`;
      input.min = ctrl.min;
      input.max = ctrl.max;
      input.step = ctrl.step;
      input.value = activeParams[ctrl.key];

      const bounds = document.createElement('div');
      bounds.className = 'slider-bounds';
      bounds.innerHTML = `<span>${ctrl.min}${ctrl.unit ? ' ' + ctrl.unit : ''}</span><span>${ctrl.max}${ctrl.unit ? ' ' + ctrl.unit : ''}</span>`;

      const applyNumericValue = (raw, clampVal = false) => {
        const parsed = parseFloat(raw);
        if (!Number.isFinite(parsed)) return;
        const val = clampVal ? Math.max(ctrl.min, Math.min(ctrl.max, parsed)) : parsed;
        if (val < ctrl.min || val > ctrl.max) return;
        activeParams[ctrl.key] = val;
        syncControlsVisibility();
        if (activeExp) activeExp.update({ ...activeParams });
        scheduleHashSync();
      };

      input.addEventListener('input', () => {
        activeParams[ctrl.key] = Number(input.value);
        numInput.value = Number(input.value).toFixed(decimals);
        syncControlsVisibility();
        if (activeExp) activeExp.update({ ...activeParams });
        scheduleHashSync();
      });

      numInput.addEventListener('input', () => applyNumericValue(numInput.value, false));
      numInput.addEventListener('change', () => {
        applyNumericValue(numInput.value, true);
        numInput.value = Number(activeParams[ctrl.key]).toFixed(decimals);
      });
      numInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          applyNumericValue(numInput.value, true);
          numInput.value = Number(activeParams[ctrl.key]).toFixed(decimals);
          numInput.blur();
        }
      });

      wrapper.append(top, input, bounds);
      if (ctrl.hint) {
        const hint = document.createElement('span');
        hint.className = 'control-hint';
        hint.textContent = translateText(ctrl.hint);
        wrapper.appendChild(hint);
      }
      controlRefs.set(ctrl.key, { ctrl, wrapper, input, numInput, swatchEl });
    } else if (ctrl.type === 'segmented') {
      const label = document.createElement('span');
      label.className = 'control-label';
      label.textContent = translateText(ctrl.label);

      const seg = document.createElement('div');
      seg.className = 'segmented';
      const buttons = [];
      for (const opt of ctrl.options) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'seg-btn';
        btn.dataset.value = opt.value;
        btn.textContent = translateText(opt.label);
        btn.addEventListener('click', () => {
          activeParams[ctrl.key] = opt.value;
          syncControlsVisibility();
          if (activeExp) activeExp.update({ ...activeParams });
          scheduleHashSync();
        });
        seg.appendChild(btn);
        buttons.push(btn);
      }

      wrapper.append(label, seg);
      if (ctrl.hint) {
        const hint = document.createElement('span');
        hint.className = 'control-hint';
        hint.textContent = translateText(ctrl.hint);
        wrapper.appendChild(hint);
      }
      controlRefs.set(ctrl.key, { ctrl, wrapper, buttons });
    } else if (ctrl.type === 'toggle') {
      const row = document.createElement('label');
      row.className = 'toggle-row';

      const textWrap = document.createElement('div');
      textWrap.style.display = 'flex';
      textWrap.style.flexDirection = 'column';
      textWrap.style.gap = '2px';

      const label = document.createElement('span');
      label.className = 'control-label';
      label.textContent = translateText(ctrl.label);
      textWrap.appendChild(label);

      if (ctrl.hint) {
        const hint = document.createElement('span');
        hint.className = 'control-hint';
        hint.textContent = translateText(ctrl.hint);
        textWrap.appendChild(hint);
      }

      const sw = document.createElement('span');
      sw.className = 'switch';
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.checked = Boolean(activeParams[ctrl.key]);
      const track = document.createElement('span');
      track.className = 'switch-track';
      sw.append(input, track);

      input.addEventListener('change', () => {
        activeParams[ctrl.key] = input.checked;
        syncControlsVisibility();
        if (activeExp) activeExp.update({ ...activeParams });
        scheduleHashSync();
      });

      row.append(textWrap, sw);
      wrapper.appendChild(row);
      controlRefs.set(ctrl.key, { ctrl, wrapper, input });
    } else if (ctrl.type === 'button') {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'action-btn';
      btn.textContent = translateText(ctrl.label);
      btn.addEventListener('click', () => {
        if (activeExp && typeof activeExp.onAction === 'function') {
          activeExp.onAction(ctrl.key, { ...activeParams });
        }
      });
      wrapper.appendChild(btn);
      if (ctrl.hint) {
        const hint = document.createElement('span');
        hint.className = 'control-hint';
        hint.textContent = translateText(ctrl.hint);
        wrapper.appendChild(hint);
      }
      controlRefs.set(ctrl.key, { ctrl, wrapper, button: btn });
    }

    controlsEl.appendChild(wrapper);
  }

  // Automatic Animation Playback Speed control for every animated experiment
  if (typeof exp.tick === 'function' && exp.disablePlaySpeed !== true) {
    const card = document.createElement('div');
    card.className = 'speed-control-card';

    const top = document.createElement('div');
    top.className = 'control-top';
    const lbl = document.createElement('label');
    lbl.className = 'control-label';
    lbl.htmlFor = 'ctrl-global-play-speed';
    lbl.textContent = translateText('Animation Speed');

    const inputWrap = document.createElement('div');
    inputWrap.className = 'control-input-wrap';
    const numInput = document.createElement('input');
    numInput.type = 'number';
    numInput.className = 'control-num-input';
    numInput.min = '0.1';
    numInput.max = '2.5';
    numInput.step = '0.05';
    numInput.value = playSpeed.toFixed(2);
    numInput.setAttribute('aria-label', 'Animation speed multiplier');
    const unit = document.createElement('span');
    unit.className = 'control-unit';
    unit.textContent = '×';
    inputWrap.append(numInput, unit);
    top.append(lbl, inputWrap);

    const slider = document.createElement('input');
    slider.type = 'range';
    slider.id = 'ctrl-global-play-speed';
    slider.className = 'lab-slider';
    slider.min = '0.1';
    slider.max = '2.5';
    slider.step = '0.05';
    slider.value = String(playSpeed);

    const presets = document.createElement('div');
    presets.className = 'speed-presets';
    const pillEls = [];
    for (const spd of [0.25, 0.5, 1.0, 1.5, 2.0]) {
      const pBtn = document.createElement('button');
      pBtn.type = 'button';
      pBtn.className = 'speed-pill';
      pBtn.dataset.speed = String(spd);
      pBtn.textContent = `${spd === 1 ? '1' : spd}×`;
      pBtn.addEventListener('click', () => setPlaySpeed(spd));
      presets.appendChild(pBtn);
      pillEls.push(pBtn);
    }

    slider.addEventListener('input', () => setPlaySpeed(slider.value));
    numInput.addEventListener('change', () => {
      setPlaySpeed(numInput.value);
      numInput.value = playSpeed.toFixed(2);
    });
    numInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        setPlaySpeed(numInput.value);
        numInput.value = playSpeed.toFixed(2);
        numInput.blur();
      }
    });

    card.append(top, slider, presets);
    controlsEl.appendChild(card);
    speedSliderEl = slider;
    speedNumEl = numInput;
    speedPillEls = pillEls;
    syncPlaySpeedUI();
  }

  syncControlsVisibility();
}

// ─── Left Sidebar Experiment Switcher ────────────────────────────────
function buildTabs() {
  tabsEl.innerHTML = '';
  const q = searchQuery.trim().toLowerCase();
  let matchedCount = 0;

  for (const group of EXPERIMENT_GROUPS) {
    const groupTrans = translateText(group.label).toLowerCase();
    const groupEn = group.label.toLowerCase();
    const visibleItems = q
      ? group.items.filter((exp) => {
          const fields = [
            exp.id,
            exp.title || '',
            exp.shortTitle || '',
            translateText(exp.title || ''),
            translateText(exp.shortTitle || exp.title || ''),
            exp.formulaPreview || '',
            groupEn,
            groupTrans,
          ];
          return fields.some((f) => String(f).toLowerCase().includes(q));
        })
      : group.items;

    if (visibleItems.length === 0) continue;

    const header = document.createElement('div');
    header.className = 'exp-group-label';
    header.textContent = translateText(group.label);
    tabsEl.appendChild(header);

    for (const exp of visibleItems) {
      matchedCount += 1;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'exp-tab';
      btn.dataset.id = exp.id;
      btn.setAttribute('role', 'tab');

      const icon = document.createElement('span');
      icon.className = 'exp-tab-icon';
      icon.innerHTML = exp.iconSvg || '';

      const meta = document.createElement('span');
      meta.className = 'exp-tab-meta';
      const title = document.createElement('span');
      title.className = 'exp-tab-title';
      title.textContent = translateText(exp.shortTitle || exp.title);
      const sub = document.createElement('span');
      sub.className = 'exp-tab-sub';
      sub.textContent = exp.formulaPreview || '';
      meta.append(title, sub);

      btn.append(icon, meta);
      btn.addEventListener('click', () => {
        switchExperiment(exp.id);
        leftSidebar.classList.remove('open');
      });
      tabsEl.appendChild(btn);
    }
  }

  if (matchedCount === 0) {
    const empty = document.createElement('div');
    empty.className = 'sidebar-empty-msg';
    empty.textContent = translateText('No experiments match');
    tabsEl.appendChild(empty);
  }

  if (expCountBadge) {
    expCountBadge.textContent = q ? `${matchedCount}/${EXPERIMENTS.length}` : String(EXPERIMENTS.length);
  }
}

function highlightActiveTab(id) {
  for (const btn of tabsEl.querySelectorAll('.exp-tab')) {
    const isAct = btn.dataset.id === id;
    btn.classList.toggle('active', isAct);
    btn.setAttribute('aria-selected', isAct ? 'true' : 'false');
  }
}

// ─── Experiment Switching & Leak-Free Disposal ───────────────────────
async function switchExperiment(id, instantCamera = false, options = {}) {
  const next = EXPERIMENTS.find((e) => e.id === id);
  if (!next) return;
  if (activeExp && activeExp.id === next.id && !instantCamera && !options.forceReload) return;

  const preservedParams = options.preserveParams ? { ...activeParams } : null;
  const keepCamera = Boolean(options.keepCamera);
  const token = ++switchToken;
  loadingEl.hidden = false;
  waveAudio.silence();

  if (activeExp) {
    try {
      activeExp.dispose(experimentGroup);
    } catch (err) {
      console.warn('Dispose warning:', err);
    }
    while (experimentGroup.children.length > 0) {
      const child = experimentGroup.children[0];
      experimentGroup.remove(child);
      disposeObject3D(child);
    }
  }

  activeExp = next;
  simElapsed = 0;
  activeParams = options.initialParams
    ? sanitizeParamsForExp(next, options.initialParams)
    : preservedParams || { ...next.defaultParams };
  applySceneAtmosphere(next);

  highlightActiveTab(next.id);
  buildControls(next);
  setBenchChip(next.benchChip || 'Wave Bench: -8 to +8 m');
  labGraph.setExperiment(next.id);
  if (!options.preserveParams) labGraph.update(null);
  if (!options.preserveParams) setImagePreview(null);

  const uiBridge = {
    setHUD,
    setGraph: (spec) => labGraph.update(spec),
    setImagePreview,
    setBenchChip,
    getCameraMode: () => cameraMode,
    getParams: () => ({ ...activeParams }),
    setParams: (partial) => {
      Object.assign(activeParams, partial);
      syncControlsVisibility();
      if (activeExp === next) next.update({ ...activeParams });
      scheduleHashSync();
    },
    audio: waveAudio,
  };

  try {
    await next.init(experimentGroup, uiBridge);
    if (token !== switchToken) {
      try { next.dispose(experimentGroup); } catch {}
      return;
    }
    next.update({ ...activeParams });
    if (!keepCamera) transitionCamera(options.cameraMode || cameraMode, instantCamera);
    scheduleHashSync();
  } catch (err) {
    console.error(`Failed to initialize experiment "${next.id}":`, err);
    errorBannerEl.hidden = false;
    errorBannerEl.textContent = `Error loading ${next.title}: ${err.message}`;
  } finally {
    if (token === switchToken) {
      loadingEl.hidden = true;
    }
  }
}

// ─── Event Wiring ────────────────────────────────────────────────────
resetBtn.addEventListener('click', () => {
  if (!activeExp) return;
  activeParams = { ...activeExp.defaultParams };
  setPlaySpeed(1.0);
  syncControlsVisibility();
  activeExp.update({ ...activeParams });
  scheduleHashSync();
});

if (audioToggleBtn) {
  audioToggleBtn.addEventListener('click', () => waveAudio.toggle());
}

cam3dBtn.addEventListener('click', () => {
  transitionCamera('3d');
  scheduleHashSync();
});
cam2dBtn.addEventListener('click', () => {
  transitionCamera('2d');
  scheduleHashSync();
});
quick3dBtn.addEventListener('click', () => {
  transitionCamera('3d');
  scheduleHashSync();
});
quick2dBtn.addEventListener('click', () => {
  transitionCamera('2d');
  scheduleHashSync();
});
quickRecenterBtn.addEventListener('click', () => transitionCamera(cameraMode));

if (expSearchInput) {
  expSearchInput.addEventListener('input', () => {
    searchQuery = expSearchInput.value || '';
    buildTabs();
    if (activeExp) highlightActiveTab(activeExp.id);
  });
}

if (themeToggleBtn) {
  themeToggleBtn.addEventListener('click', () => {
    setTheme(activeTheme === 'projector' ? 'dark' : 'projector');
  });
}

let shareResetTimer = 0;
if (shareLinkBtn) {
  shareLinkBtn.addEventListener('click', async () => {
    const url = buildShareUrl();
    try {
      window.history.replaceState(null, '', `#${buildShareHash()}`);
    } catch {}

    let copied = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(url);
        copied = true;
      }
    } catch {}
    if (!copied) {
      try {
        const ta = document.createElement('textarea');
        ta.value = url;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
        copied = true;
      } catch {}
    }

    const span = shareLinkBtn.querySelector('span');
    shareLinkBtn.classList.add('active');
    if (span) span.textContent = translateText(copied ? 'Copied!' : 'Link Updated');
    clearTimeout(shareResetTimer);
    shareResetTimer = window.setTimeout(() => {
      shareLinkBtn.classList.remove('active');
      if (span) span.textContent = translateText('Share Link');
    }, 1800);
  });
}

toggleLeftBtn.addEventListener('click', () => {
  leftSidebar.classList.toggle('open');
  rightSidebar.classList.remove('open');
});
toggleRightBtn.addEventListener('click', () => {
  rightSidebar.classList.toggle('open');
  leftSidebar.classList.remove('open');
});

if (graphToggleBtn) graphToggleBtn.addEventListener('click', () => labGraph.toggle());
if (graphCloseBtn) graphCloseBtn.addEventListener('click', () => labGraph.setOpen(false));
if (theoryToggleBtn) {
  theoryToggleBtn.addEventListener('click', () => {
    const shouldOpen = theoryModalEl.hidden || activeModalTab !== 'theory';
    setTheoryOpen(shouldOpen, activeExp?.id, 'theory');
  });
}
if (quizToggleBtn) {
  quizToggleBtn.addEventListener('click', () => {
    const shouldOpen = theoryModalEl.hidden || activeModalTab !== 'quiz';
    setTheoryOpen(shouldOpen, activeExp?.id, 'quiz');
  });
}
if (subtabTheoryBtn) {
  subtabTheoryBtn.addEventListener('click', () => {
    activeModalTab = 'theory';
    if (theoryToggleBtn) theoryToggleBtn.classList.add('active');
    if (quizToggleBtn) quizToggleBtn.classList.remove('active');
    renderActiveModalTab(theoryExpSelectEl?.value || activeExp?.id || EXPERIMENTS[0].id);
  });
}
if (subtabQuizBtn) {
  subtabQuizBtn.addEventListener('click', () => {
    activeModalTab = 'quiz';
    if (theoryToggleBtn) theoryToggleBtn.classList.remove('active');
    if (quizToggleBtn) quizToggleBtn.classList.add('active');
    renderActiveModalTab(theoryExpSelectEl?.value || activeExp?.id || EXPERIMENTS[0].id);
  });
}
if (subtabCalcBtn) {
  subtabCalcBtn.addEventListener('click', () => {
    activeModalTab = 'calc';
    if (theoryToggleBtn) theoryToggleBtn.classList.remove('active');
    if (quizToggleBtn) quizToggleBtn.classList.add('active');
    renderActiveModalTab(theoryExpSelectEl?.value || activeExp?.id || EXPERIMENTS[0].id);
  });
}
if (theoryCloseBtn) theoryCloseBtn.addEventListener('click', () => setTheoryOpen(false));
if (theoryBackdropEl) theoryBackdropEl.addEventListener('click', () => setTheoryOpen(false));
if (theoryExpSelectEl) theoryExpSelectEl.addEventListener('change', () => renderActiveModalTab(theoryExpSelectEl.value));

window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
  if (e.key === 'Escape' && theoryModalEl && !theoryModalEl.hidden) {
    setTheoryOpen(false);
    return;
  }
  if (e.key === 'v' || e.key === 'V') {
    transitionCamera(cameraMode === '3d' ? '2d' : '3d');
    scheduleHashSync();
  } else if (e.key === 'r' || e.key === 'R') {
    transitionCamera(cameraMode);
  } else if (e.key === 'g' || e.key === 'G') {
    labGraph.toggle();
  } else if (e.key === 'm' || e.key === 'M') {
    waveAudio.toggle();
  } else if (e.key === 't' || e.key === 'T') {
    setTheoryOpen(theoryModalEl.hidden || activeModalTab !== 'theory', activeExp?.id, 'theory');
  } else if (e.key === 'q' || e.key === 'Q') {
    setTheoryOpen(theoryModalEl.hidden || activeModalTab !== 'quiz', activeExp?.id, 'quiz');
  } else if (e.key === 'c' || e.key === 'C') {
    setTheoryOpen(theoryModalEl.hidden || activeModalTab !== 'calc', activeExp?.id, 'calc');
  }
});

const resizeObserver = new ResizeObserver(() => {
  const w = container.clientWidth || 800;
  const h = Math.max(1, container.clientHeight || 600);
  renderer.setSize(w, h, false);
  perspCamera.aspect = w / h;
  perspCamera.updateProjectionMatrix();
  updateOrthoBounds();
  if (labGraph.isOpen()) labGraph.render();
});
resizeObserver.observe(container);

// ─── Animation Loop ──────────────────────────────────────────────────
const clock = new THREE.Clock();
let rafId = 0;

function animate(now) {
  rafId = requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  const scaledDt = dt * playSpeed;
  simElapsed += scaledDt;

  if (camTransition.active) {
    stepCameraTransition(now);
  } else {
    controls.update();
  }

  if (activeExp && typeof activeExp.tick === 'function') {
    activeExp.tick(simElapsed, scaledDt);
  }

  renderer.render(scene, activeCamera);
}

// ─── Static UI Translation & Language Switcher ───────────────────────
function applyStaticTranslations() {
  const lang = getLang();
  for (const btn of document.querySelectorAll('.lang-pill')) {
    btn.classList.toggle('active', btn.dataset.lang === lang);
  }

  const brandTitle = document.querySelector('.brand-title');
  if (brandTitle && brandTitle.firstChild) {
    brandTitle.firstChild.textContent = `${translateText('WAVES LAB')} `;
  }
  const cam3dText = cam3dBtn?.lastChild;
  if (cam3dText) cam3dText.textContent = ' 3D';
  if (cam3dBtn) cam3dBtn.title = translateText('3D Lab View');

  updateAudioButton();

  const theorySpan = theoryToggleBtn?.querySelector('span');
  if (theorySpan) theorySpan.textContent = translateText('Theory & Guide');
  const quizSpan = quizToggleBtn?.querySelector('span');
  if (quizSpan) quizSpan.textContent = translateText('T/F Quiz');
  if (subtabTheoryBtn) subtabTheoryBtn.textContent = translateText('Theory & Walkthrough');
  if (subtabQuizBtn) subtabQuizBtn.textContent = translateText('Concept Check (T/F)');
  if (subtabCalcBtn) subtabCalcBtn.textContent = translateText('Calculation Practice');

  const graphSpan = graphToggleBtn?.querySelector('span');
  if (graphSpan) graphSpan.textContent = translateText('Lab Graph');
  const shareSpan = shareLinkBtn?.querySelector('span');
  if (shareSpan && !shareLinkBtn.classList.contains('active')) {
    shareSpan.textContent = translateText('Share Link');
  }
  updateThemeButton();

  if (expSearchInput) expSearchInput.placeholder = translateText('Search experiments…');
  if (activeExp) setBenchChip(activeExp.benchChip || 'Wave Bench: -8 to +8 m');

  const leftEyebrow = document.querySelector('#left-sidebar .section-eyebrow');
  if (leftEyebrow) leftEyebrow.textContent = translateText('Experiments');

  const rightEyebrow = document.querySelector('#right-sidebar .section-eyebrow');
  if (rightEyebrow) rightEyebrow.textContent = translateText('Parameters');

  const resetText = resetBtn?.lastChild;
  if (resetText) resetText.textContent = ` ${translateText('Reset Defaults')}`;

  const hudLabel = document.querySelector('.hud-label');
  if (hudLabel) hudLabel.textContent = translateText('Governing Equation');

  const quickLabel = document.querySelector('.camera-quick-card .section-eyebrow');
  if (quickLabel) quickLabel.textContent = translateText('Quick View');
  if (quick3dBtn) quick3dBtn.textContent = translateText('3D Perspective');
  if (quick2dBtn) quick2dBtn.textContent = translateText('2D Schematic');
  if (quickRecenterBtn) quickRecenterBtn.textContent = translateText('Recenter');

  const recBtn = document.getElementById('graph-record-btn');
  if (recBtn) recBtn.textContent = translateText('+ Point');
  const clrBtn = document.getElementById('graph-clear-btn');
  if (clrBtn) clrBtn.textContent = translateText('Clear');
  if (graphCsvBtn) graphCsvBtn.textContent = translateText('CSV');
  if (graphPngBtn) graphPngBtn.textContent = translateText('PNG');

  const loadingSpan = loadingEl?.querySelector('span');
  if (loadingSpan) loadingSpan.textContent = translateText('Loading wave apparatus…');

  const footerRows = document.querySelectorAll('.sidebar-footer-note .footer-note-row');
  if (footerRows[0]) {
    footerRows[0].innerHTML = `<span class="kbd">${translateText('Drag')}</span><span>${translateText('Orbit')}</span><span class="kbd">${translateText('Scroll')}</span><span>${translateText('Zoom')}</span>`;
  }
  if (footerRows[1]) {
    footerRows[1].innerHTML = `<span class="kbd">V</span><span>2D/3D</span><span class="kbd">G</span><span>${translateText('Graph')}</span><span class="kbd">M</span><span>${translateText('Audio')}</span>`;
  }

  buildTabs();
  populateTheorySelect();
  if (activeExp) {
    highlightActiveTab(activeExp.id);
    updateCameraUI(cameraMode, getPreset(activeExp));
  }
}

const langSwitcherEl = document.getElementById('lang-switcher');
if (langSwitcherEl) {
  langSwitcherEl.addEventListener('click', (e) => {
    const btn = e.target.closest('.lang-pill');
    if (btn && btn.dataset.lang) setLang(btn.dataset.lang);
  });
}

onLangChange(() => {
  applyStaticTranslations();
  if (activeExp) {
    switchExperiment(activeExp.id, false, { forceReload: true, preserveParams: true, keepCamera: true });
  }
  if (theoryModalEl && !theoryModalEl.hidden) {
    renderActiveModalTab(theoryExpSelectEl?.value || activeExp?.id || EXPERIMENTS[0].id);
  }
  scheduleHashSync();
});

// ─── Boot ────────────────────────────────────────────────────────────
async function boot() {
  const hashInit = parseHashState();
  if (hashInit?.theme === 'projector' || hashInit?.theme === 'dark') {
    activeTheme = hashInit.theme;
  }
  if (hashInit?.lang && (hashInit.lang === 'en' || hashInit.lang === 'zh-Hant' || hashInit.lang === 'zh-Hans')) {
    setLang(hashInit.lang);
  }
  if (hashInit?.speed && Number.isFinite(hashInit.speed)) {
    playSpeed = Math.max(0.1, Math.min(2.5, hashInit.speed));
  }

  updateThemeButton();
  applyStaticTranslations();

  const startExpId =
    hashInit?.exp && EXPERIMENTS.some((e) => e.id === hashInit.exp)
      ? hashInit.exp
      : EXPERIMENTS[0].id;
  const startCam = hashInit?.cam === '2d' ? '2d' : '3d';

  await switchExperiment(startExpId, true, {
    initialParams: hashInit?.params || null,
    cameraMode: startCam,
  });
  suppressHashSync = false;

  window.__wavesLab = {
    switchExperiment,
    setCameraMode: (m, instant = false) => transitionCamera(m, instant),
    setGraphOpen: (open) => labGraph.setOpen(open),
    setModalTab: (tab, open = true) => setTheoryOpen(open, activeExp?.id, tab),
    setTheme,
    getTheme: () => activeTheme,
    setAudioEnabled: (on) => waveAudio.setEnabled(on),
    setPlaySpeed,
    getPlaySpeed: () => playSpeed,
    buildShareUrl,
    setLang,
    getLang,
    getState: () => ({
      activeId: activeExp?.id,
      lang: getLang(),
      theme: activeTheme,
      cameraMode,
      playSpeed,
      graphOpen: labGraph.isOpen(),
      audioEnabled: waveAudio.isEnabled(),
      params: { ...activeParams },
      rendererInfo: renderer.info.memory,
    }),
    experiments: EXPERIMENTS.map((e) => e.id),
  };
  requestAnimationFrame(animate);
}

boot();

window.addEventListener('beforeunload', () => {
  cancelAnimationFrame(rafId);
  waveAudio.silence();
  resizeObserver.disconnect();
  envRT.dispose();
  pmremGenerator.dispose();
  disposeObject3D(tableGroup);
  disposeObject3D(experimentGroup);
  renderer.dispose();
});
