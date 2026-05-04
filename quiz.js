/* ====================================================
   COLOR VISION TEST - quiz.js
   by Agus Satria Adhitama
   Ishihara plate generator + quiz engine
   ==================================================== */

'use strict';

/* ── QUESTION BANK (20 soal) ─────────────────────── */
const QUESTIONS = [
  // Protan (kesulitan merah)
  { number: 12, type: 'protan', fg: [210,55,55],   bg: [175,175,55],  distractors: ['6','8','14'] },
  { number: 8,  type: 'protan', fg: [220,70,50],   bg: [70,160,70],   distractors: ['3','6','9'] },
  { number: 29, type: 'protan', fg: [195,60,60],   bg: [165,165,60],  distractors: ['6','20','70'] },
  { number: 5,  type: 'protan', fg: [205,65,65],   bg: [75,195,75],   distractors: ['2','3','7'] },
  { number: 3,  type: 'protan', fg: [215,55,55],   bg: [180,180,55],  distractors: ['5','8','9'] },
  { number: 15, type: 'protan', fg: [200,60,60],   bg: [160,160,60],  distractors: ['1','6','17'] },
  { number: 74, type: 'protan', fg: [210,65,50],   bg: [75,185,75],   distractors: ['14','21','77'] },
  // Deutan (kesulitan hijau)
  { number: 6,  type: 'deutan', fg: [60,170,60],   bg: [165,100,55],  distractors: ['5','8','9'] },
  { number: 45, type: 'deutan', fg: [55,175,55],   bg: [170,105,55],  distractors: ['4','9','54'] },
  { number: 16, type: 'deutan', fg: [65,165,65],   bg: [160,100,55],  distractors: ['1','6','19'] },
  { number: 73, type: 'deutan', fg: [60,170,60],   bg: [170,105,55],  distractors: ['17','37','76'] },
  { number: 35, type: 'deutan', fg: [55,180,55],   bg: [175,110,55],  distractors: ['3','5','55'] },
  { number: 96, type: 'deutan', fg: [65,170,65],   bg: [165,100,60],  distractors: ['6','69','99'] },
  // Tritan (kesulitan biru-kuning)
  { number: 2,  type: 'tritan', fg: [70,115,210],  bg: [205,135,75],  distractors: ['3','5','8'] },
  { number: 17, type: 'tritan', fg: [75,120,215],  bg: [210,140,80],  distractors: ['1','7','71'] },
  { number: 38, type: 'tritan', fg: [65,110,205],  bg: [200,130,70],  distractors: ['3','8','83'] },
  { number: 4,  type: 'tritan', fg: [70,120,210],  bg: [205,135,75],  distractors: ['1','7','9'] },
  { number: 26, type: 'tritan', fg: [75,115,215],  bg: [210,140,80],  distractors: ['2','6','62'] },
  // Mixed / control
  { number: 42, type: 'protan', fg: [215,60,55],   bg: [75,180,75],   distractors: ['2','4','24'] },
  { number: 57, type: 'deutan', fg: [60,175,60],   bg: [170,105,55],  distractors: ['5','7','75'] },
];

/* ── STATE ───────────────────────────────────────── */
let current     = 0;
let score       = 0;
let answered    = false;
let a11yMode    = false;
let dots        = [];
let answers     = []; // { type, correct }

const typeCounts = { protan: 0, deutan: 0, tritan: 0 };
const typeCorrect = { protan: 0, deutan: 0, tritan: 0 };

/* ── PLATE GENERATOR ─────────────────────────────── */
function noise(v, amt) {
  return Math.max(0, Math.min(255, Math.round(v + (Math.random() - 0.5) * amt)));
}

function rgb(r, g, b) {
  return `rgb(${r},${g},${b})`;
}

function getDigitMask(num, cx, cy, size, canvasW) {
  const off = document.createElement('canvas');
  off.width = canvasW; off.height = canvasW;
  const ctx = off.getContext('2d');
  ctx.font = `900 ${size}px 'Georgia', serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';
  ctx.fillText(String(num), cx, cy);
  const data = ctx.getImageData(0, 0, canvasW, canvasW).data;
  const pts = [];
  for (let y = 0; y < canvasW; y += 2) {
    for (let x = 0; x < canvasW; x += 2) {
      if (data[(y * canvasW + x) * 4 + 3] > 60) pts.push({ x, y });
    }
  }
  return pts;
}

function drawPlate(canvas, question, noiseAmt = 38) {
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const cx = W / 2, cy = W / 2;
  const R = W / 2 - 4;

  ctx.clearRect(0, 0, W, W);
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.clip();

  // pack circles
  const packed = [];
  const attempts = 2800;
  for (let i = 0; i < attempts && packed.length < 900; i++) {
    const r = 3.5 + Math.random() * 9.5;
    const angle = Math.random() * Math.PI * 2;
    const dist = Math.random() * (R - r - 2);
    const x = cx + Math.cos(angle) * dist;
    const y = cy + Math.sin(angle) * dist;
    let ok = true;
    for (const d of packed) {
      const dx = d.x - x, dy = d.y - y;
      if (dx * dx + dy * dy < (d.r + r + 1.5) * (d.r + r + 1.5)) { ok = false; break; }
    }
    if (ok) packed.push({ x, y, r });
  }

  const fontSize = Math.round(W * 0.52);
  const mask = getDigitMask(question.number, cx, cy, fontSize, W);

  packed.forEach(d => {
    const isFg = mask.some(pt => {
      const dx = pt.x - d.x, dy = pt.y - d.y;
      return dx * dx + dy * dy < (d.r + 4) * (d.r + 4);
    });
    const base = isFg ? question.fg : question.bg;
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fillStyle = rgb(noise(base[0], noiseAmt), noise(base[1], noiseAmt), noise(base[2], noiseAmt));
    ctx.fill();
  });

  ctx.restore();
  // rim
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,255,255,0.07)';
  ctx.lineWidth = 2;
  ctx.stroke();
}

/* ── SHUFFLE ─────────────────────────────────────── */
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/* ── DOM REFS ────────────────────────────────────── */
const screenIntro  = document.getElementById('screen-intro');
const screenQuiz   = document.getElementById('screen-quiz');
const screenResult = document.getElementById('screen-result');

const btnStart  = document.getElementById('btn-start');
const btnNext   = document.getElementById('btn-next');
const btnShare  = document.getElementById('btn-share');
const btnRetry  = document.getElementById('btn-retry');

const quizPlate       = document.getElementById('quiz-plate');
const previewPlate    = document.getElementById('preview-plate');
const optionsGrid     = document.getElementById('options-grid');
const progressFill    = document.getElementById('progress-fill');
const progressLabel   = document.getElementById('progress-label');
const liveScore       = document.getElementById('live-score');
const questionMeta    = document.getElementById('question-meta');
const feedbackText    = document.getElementById('feedback-text');
const feedbackIcon    = document.getElementById('feedback-icon');
const plateA11y       = document.getElementById('plate-a11y');
const plateTypeBadge  = document.getElementById('plate-type');
const dotNav          = document.getElementById('dot-nav');
const toggleA11y      = document.getElementById('toggle-a11y');
const toast           = document.getElementById('toast');

/* ── INTRO PREVIEW ───────────────────────────────── */
drawPlate(previewPlate, QUESTIONS[0], 35);

/* ── SHOW SCREEN ─────────────────────────────────── */
function showScreen(el) {
  [screenIntro, screenQuiz, screenResult].forEach(s => {
    s.classList.remove('active');
    s.style.display = 'none';
  });
  el.style.display = 'flex';
  el.classList.add('active');
}

/* ── DOT NAV ─────────────────────────────────────── */
function buildDots() {
  dotNav.innerHTML = '';
  dots = QUESTIONS.map((_, i) => {
    const d = document.createElement('div');
    d.className = 'dot' + (i === 0 ? ' active' : '');
    d.setAttribute('role', 'listitem');
    d.setAttribute('aria-label', `Soal ${i + 1}`);
    dotNav.appendChild(d);
    return d;
  });
}

function updateDot(index, state) {
  dots[index].className = 'dot ' + state;
}

/* ── RENDER QUESTION ─────────────────────────────── */
function renderQuestion() {
  const q = QUESTIONS[current];
  answered = false;

  // plate
  quizPlate.style.animation = 'none';
  quizPlate.offsetHeight; // reflow
  quizPlate.style.animation = '';
  drawPlate(quizPlate, q, 36);

  // a11y
  plateA11y.textContent = a11yMode
    ? `Piring uji warna - angka yang tersembunyi adalah: ${q.number}`
    : '';

  // type badge (hidden until answered)
  plateTypeBadge.textContent = q.type === 'protan' ? 'Merah · Protan'
    : q.type === 'deutan' ? 'Hijau · Deutan'
    : 'Biru-Kuning · Tritan';
  plateTypeBadge.className = 'plate-type-badge';

  // progress
  const pct = Math.round((current / QUESTIONS.length) * 100);
  progressFill.style.width = pct + '%';
  progressLabel.textContent = `${current} / ${QUESTIONS.length}`;
  questionMeta.textContent = `Soal ${current + 1} dari ${QUESTIONS.length}`;

  // feedback reset
  feedbackIcon.textContent = '';
  feedbackText.textContent = '';
  feedbackText.className = 'feedback-text';

  // options
  const opts = shuffle([String(q.number), ...q.distractors]);
  optionsGrid.innerHTML = '';
  opts.forEach(val => {
    const btn = document.createElement('button');
    btn.className = 'opt-btn';
    btn.textContent = val;
    btn.setAttribute('aria-label', `Pilih ${val}`);
    btn.addEventListener('click', () => handleAnswer(val, btn, q));
    optionsGrid.appendChild(btn);
  });

  // next btn
  btnNext.style.display = 'none';

  // dot
  if (current > 0) updateDot(current - 1, answers[current - 1]?.correct ? 'correct' : 'wrong');
  if (dots[current]) dots[current].className = 'dot active';
}

/* ── HANDLE ANSWER ───────────────────────────────── */
function handleAnswer(val, clickedBtn, q) {
  if (answered) return;
  answered = true;

  const isCorrect = val === String(q.number);
  if (isCorrect) {
    score++;
    liveScore.textContent = score;
    typeCorrect[q.type]++;
  }
  typeCounts[q.type]++;
  answers.push({ type: q.type, correct: isCorrect });

  // button states
  document.querySelectorAll('.opt-btn').forEach(b => {
    b.classList.add('disabled');
    if (b.textContent === String(q.number)) b.classList.add('correct');
    else if (b === clickedBtn && !isCorrect) b.classList.add('wrong');
  });

  // feedback
  if (isCorrect) {
    feedbackIcon.textContent = '✓';
    feedbackIcon.style.color = 'var(--success)';
    feedbackText.textContent = 'Benar! Kamu berhasil mengenali warna ini.';
    feedbackText.className = 'feedback-text correct';
  } else {
    feedbackIcon.textContent = '✗';
    feedbackIcon.style.color = 'var(--error)';
    const typeLabel = q.type === 'protan' ? 'merah–hijau' : q.type === 'deutan' ? 'hijau' : 'biru–kuning';
    feedbackText.textContent = `Jawaban tepat: ${q.number}. Mungkin ada kesulitan mengenali warna ${typeLabel}.`;
    feedbackText.className = 'feedback-text error';
  }

  // show type badge
  plateTypeBadge.classList.add('visible');

  // next / finish
  if (current < QUESTIONS.length - 1) {
    btnNext.style.display = 'flex';
  } else {
    // last question
    updateDot(current, isCorrect ? 'correct' : 'wrong');
    setTimeout(showResult, 900);
  }
}

/* ── NEXT ────────────────────────────────────────── */
btnNext.addEventListener('click', () => {
  current++;
  if (dots[current]) {
    dots.forEach((d, i) => {
      if (i !== current && !answers[i]) d.className = 'dot';
    });
  }
  renderQuestion();
});

/* ── RESULT ──────────────────────────────────────── */
function showResult() {
  showScreen(screenResult);

  // ring animation
  const pct = score / QUESTIONS.length;
  const circumference = 314;
  const offset = circumference - pct * circumference;
  setTimeout(() => {
    document.getElementById('ring-fill').style.strokeDashoffset = offset;
    // ring color by score
    const color = pct >= 0.85 ? 'var(--accent)' : pct >= 0.6 ? 'var(--tritan)' : 'var(--protan)';
    document.getElementById('ring-fill').style.stroke = color;
  }, 200);

  document.getElementById('ring-num').textContent = score;
  progressFill.style.width = '100%';
  progressLabel.textContent = `${QUESTIONS.length} / ${QUESTIONS.length}`;

  // title & subtitle
  const titleEl    = document.getElementById('result-title');
  const subtitleEl = document.getElementById('result-subtitle');
  const adviceEl   = document.getElementById('result-advice');

  let title, subtitle, advice;
  if (pct >= 0.9) {
    title    = 'Penglihatan Warna Normal';
    subtitle = 'Kamu berhasil mengenali hampir semua warna dengan baik. Tidak ada indikasi signifikan buta warna dari tes ini.';
    advice   = '💡 Tetap lakukan pemeriksaan mata rutin setidaknya sekali setahun. Tes ini bukan pengganti diagnosis klinis.';
  } else if (pct >= 0.7) {
    title    = 'Kemungkinan Buta Warna Ringan';
    subtitle = 'Kamu kesulitan pada beberapa piring. Ada kemungkinan sensitivitas warna yang sedikit berkurang.';
    advice   = '💡 Disarankan melakukan tes Ishihara lengkap (38 piring) bersama dokter mata untuk konfirmasi lebih lanjut.';
  } else if (pct >= 0.4) {
    title    = 'Kemungkinan Buta Warna Sedang';
    subtitle = 'Banyak piring yang sulit dikenali. Kemungkinan ada defisiensi warna yang perlu diperiksa lebih lanjut.';
    advice   = '⚠️ Sangat disarankan konsultasi ke dokter mata. Kondisi ini umum dan bisa dikelola dengan bantuan lensa atau filter warna.';
  } else {
    title    = 'Kemungkinan Buta Warna Berat';
    subtitle = 'Hampir semua piring sulit dikenali. Ini merupakan indikasi kuat adanya defisiensi warna yang signifikan.';
    advice   = '🏥 Segera konsultasikan ke dokter spesialis mata (oftalmologi). Buta warna bisa memengaruhi keselamatan dan pilihan karir tertentu.';
  }

  titleEl.textContent    = title;
  subtitleEl.textContent = subtitle;
  adviceEl.textContent   = advice;

  // breakdown bars
  setTimeout(() => {
    ['protan', 'deutan', 'tritan'].forEach(type => {
      const total   = typeCounts[type] || 1;
      const correct = typeCorrect[type];
      const pctType = Math.round((correct / total) * 100);
      document.getElementById(`bar-${type}`).style.width = pctType + '%';
      document.getElementById(`score-${type}`).textContent = `${correct}/${typeCounts[type] || 0}`;
    });
  }, 400);
}

/* ── SHARE ───────────────────────────────────────── */
btnShare.addEventListener('click', () => {
  const pct = Math.round((score / QUESTIONS.length) * 100);
  const protanPct = typeCounts.protan ? Math.round((typeCorrect.protan / typeCounts.protan) * 100) : 0;
  const deutanPct = typeCounts.deutan ? Math.round((typeCorrect.deutan / typeCounts.deutan) * 100) : 0;
  const tritanPct = typeCounts.tritan ? Math.round((typeCorrect.tritan / typeCounts.tritan) * 100) : 0;
  const text = `🎯 Hasil Tes Buta Warna saya:\n${score}/20 benar (${pct}%)\n\nProtan: ${protanPct}% | Deutan: ${deutanPct}% | Tritan: ${tritanPct}%\n\nCoba juga di: ${location.href}`;
  navigator.clipboard.writeText(text).then(() => showToast());
});

function showToast() {
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2500);
}

/* ── RETRY ───────────────────────────────────────── */
function resetGame() {
  current      = 0;
  score        = 0;
  answered     = false;
  answers      = [];
  typeCounts.protan  = 0;
  typeCounts.deutan  = 0;
  typeCounts.tritan  = 0;
  typeCorrect.protan = 0;
  typeCorrect.deutan = 0;
  typeCorrect.tritan = 0;

  liveScore.textContent = '0';
  document.getElementById('ring-fill').style.strokeDashoffset = '314';
  document.getElementById('bar-protan').style.width = '0%';
  document.getElementById('bar-deutan').style.width = '0%';
  document.getElementById('bar-tritan').style.width = '0%';

  buildDots();
  renderQuestion();
  showScreen(screenQuiz);
}

btnRetry.addEventListener('click', resetGame);

/* ── ACCESSIBILITY TOGGLE ────────────────────────── */
toggleA11y.addEventListener('change', () => {
  a11yMode = toggleA11y.checked;
  if (a11yMode && current === 0) {
    plateA11y.textContent = `Piring uji warna - angka yang tersembunyi adalah: ${QUESTIONS[0].number}`;
  }
});

/* ── START ───────────────────────────────────────── */
btnStart.addEventListener('click', () => {
  buildDots();
  renderQuestion();
  showScreen(screenQuiz);
});

/* ── KEYBOARD NAV ────────────────────────────────── */
document.addEventListener('keydown', (e) => {
  if (screenQuiz.classList.contains('active')) {
    const opts = document.querySelectorAll('.opt-btn:not(.disabled)');
    const map = { '1': 0, '2': 1, '3': 2, '4': 3 };
    if (map[e.key] !== undefined && opts[map[e.key]]) opts[map[e.key]].click();
    if ((e.key === 'Enter' || e.key === ' ') && btnNext.style.display !== 'none') btnNext.click();
  }
});
