/* ============================================
   FRANCHISE GROWTH - VISUAL CONSOLE
   Calculation Engine + UI Controller
   ============================================ */

// ==================== STATE ====================
const state = {
  clientName: '',
  canon: 15000,
  budget: 2015,
  feeFijo: 6000,
  feeVar: 20,
  months: 3,
  results: null
};

// ==================== CALCULATION ENGINE ====================
// Replicates exact formulas from the Google Sheets model

function calculate(canon, budget, feeFijo, feeVarPct, numMonths) {
  const growthRate = 0.03;
  const leadConversion = 10;       // Leads = Inversion / 10
  const bookingRate = 0.30;        // 30% of leads become bookings
  const qualificationRate = 0.75;  // 75% of bookings are qualified
  const closingRate = 0.05;        // 5% closing rate

  const monthly = [];
  for (let m = 0; m < numMonths; m++) {
    const growth = m === 0 ? 0 : growthRate;
    const inversion = m === 0 ? budget : monthly[m - 1].inversion * (1 + growth);
    const leads = inversion / leadConversion;
    const bookings = leads * bookingRate;
    const qualified = bookings * qualificationRate;
    const ventas = qualified * closingRate;
    const revenue = ventas * canon;

    monthly.push({
      inversion,
      leads,
      bookings,
      qualified,
      ventas,
      revenue,
      cpl: inversion / leads,
      cpBooking: inversion / bookings,
      cpQualified: inversion / qualified,
      cac: inversion / ventas,
      roas: revenue / inversion
    });
  }

  const totals = monthly.reduce((acc, m) => ({
    inversion: acc.inversion + m.inversion,
    leads: acc.leads + m.leads,
    bookings: acc.bookings + m.bookings,
    qualified: acc.qualified + m.qualified,
    ventas: acc.ventas + m.ventas,
    revenue: acc.revenue + m.revenue,
  }), { inversion: 0, leads: 0, bookings: 0, qualified: 0, ventas: 0, revenue: 0 });

  const totalIngresos = totals.ventas * canon;
  const totalPublicidad = totals.inversion;
  const totalFeeFijo = feeFijo; // Fee fijo is total for the period, not monthly
  const totalCostes = totalPublicidad + totalFeeFijo;
  const feeExito = (canon * (feeVarPct / 100)) * totals.ventas;
  const resultadoBruto = totalIngresos - totalCostes - feeExito;

  const avgCPL = totals.inversion / totals.leads;
  const avgCPB = totals.inversion / totals.bookings;
  const avgCAC = totals.inversion / totals.ventas;
  const avgROAS = totalIngresos / totals.inversion;

  return {
    monthly,
    totals,
    totalIngresos,
    totalPublicidad,
    totalFeeFijo,
    totalCostes,
    feeExito,
    resultadoBruto,
    avgCPL,
    avgCPB,
    avgCAC,
    avgROAS
  };
}

// ==================== FORMATTING ====================
function formatEUR(n) {
  return new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  }).format(Math.round(n));
}

function formatNum(n, decimals = 0) {
  return new Intl.NumberFormat('es-ES', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  }).format(n);
}

function formatSliderValue(val) {
  return new Intl.NumberFormat('es-ES').format(val);
}

// ==================== COUNTER-UP ANIMATION ====================
function animateCounter(el, target, opts = {}) {
  const { duration = 1500, prefix = '', suffix = '', decimals = 0 } = opts;
  const start = 0;
  const startTime = performance.now();

  function update(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = start + (target - start) * eased;

    if (decimals > 0) {
      el.textContent = prefix + formatNum(current, decimals) + suffix;
    } else {
      el.textContent = prefix + formatNum(Math.round(current)) + suffix;
    }

    if (progress < 1) {
      requestAnimationFrame(update);
    }
  }

  requestAnimationFrame(update);
}

function animateCounterEUR(el, target, duration = 1500) {
  const startTime = performance.now();

  function update(currentTime) {
    const elapsed = currentTime - startTime;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = target * eased;
    el.textContent = formatEUR(current);

    if (progress < 1) {
      requestAnimationFrame(update);
    }
  }

  requestAnimationFrame(update);
}

// ==================== SCREEN NAVIGATION ====================
function showScreen(id) {
  const screens = document.querySelectorAll('.screen');
  const target = document.getElementById(id);

  screens.forEach(s => {
    if (s.classList.contains('active')) {
      s.classList.remove('active');
      s.classList.add('exit');
      setTimeout(() => s.classList.remove('exit'), 600);
    }
  });

  setTimeout(() => {
    target.classList.add('active');

    // Update client name across screens
    document.querySelectorAll('.screen-client-name').forEach(el => {
      el.textContent = state.clientName || '';
    });

    // Update period label
    document.querySelectorAll('.screen-period').forEach(el => {
      el.textContent = `Proyeccion a ${state.months} meses`;
    });

    // Trigger screen-specific animations
    if (id === 'inputs') animateInputCards();
    if (id === 'funnel') animateFunnel();
    if (id === 'results') animateResults();
  }, 400);
}

// ==================== INPUT CARD ANIMATIONS ====================
function animateInputCards() {
  const cards = document.querySelectorAll('.input-card');
  cards.forEach((card, i) => {
    card.classList.remove('visible');
    setTimeout(() => card.classList.add('visible'), 150 * i);
  });
}

// ==================== SLIDER SETUP ====================
function setupSliders() {
  const sliders = [
    { id: 'canonSlider', display: 'canonDisplay', key: 'canon' },
    { id: 'budgetSlider', display: 'budgetDisplay', key: 'budget' },
    { id: 'feeFixSlider', display: 'feeFixDisplay', key: 'feeFijo' },
    { id: 'feeVarSlider', display: 'feeVarDisplay', key: 'feeVar' },
  ];

  sliders.forEach(({ id, display, key }) => {
    const slider = document.getElementById(id);
    const displayEl = document.getElementById(display);

    // Update slider track fill
    function updateTrack() {
      const pct = (slider.value - slider.min) / (slider.max - slider.min) * 100;
      slider.style.background = `linear-gradient(to right, var(--accent) 0%, var(--accent) ${pct}%, rgba(255,255,255,0.08) ${pct}%)`;
    }

    slider.addEventListener('input', () => {
      state[key] = parseFloat(slider.value);
      displayEl.textContent = formatSliderValue(slider.value);
      updateTrack();
    });

    updateTrack();
  });
}

// ==================== PERIOD SLIDER ====================
function setupPeriodSlider() {
  const slider = document.getElementById('periodSlider');
  const display = document.getElementById('periodDisplay');

  function updateTrack() {
    const pct = (slider.value - slider.min) / (slider.max - slider.min) * 100;
    slider.style.background = `linear-gradient(to right, var(--accent) 0%, var(--accent) ${pct}%, rgba(255,255,255,0.08) ${pct}%)`;
  }

  slider.addEventListener('input', () => {
    state.months = parseInt(slider.value);
    display.textContent = slider.value + ' meses';
    updateTrack();
  });

  updateTrack();
}

// ==================== FUNNEL ANIMATION ====================
function animateFunnel() {
  const r = state.results;
  if (!r) return;

  const stages = document.querySelectorAll('.funnel-stage');
  const metrics = document.querySelectorAll('.metric-card');

  // Reset
  stages.forEach(s => { s.classList.remove('visible'); s.querySelector('.stage-fill').style.width = '0%'; });
  metrics.forEach(m => m.classList.remove('visible'));

  const stageData = [
    { id: 'funnelInversion', value: r.totals.inversion, format: 'eur' },
    { id: 'funnelLeads', value: r.totals.leads, format: 'num' },
    { id: 'funnelBookings', value: r.totals.bookings, format: 'num' },
    { id: 'funnelQualified', value: r.totals.qualified, format: 'num' },
    { id: 'funnelVentas', value: r.totals.ventas, format: 'num2' },
  ];

  stages.forEach((stage, i) => {
    setTimeout(() => {
      stage.classList.add('visible');
      stage.querySelector('.stage-fill').style.width = '100%';

      const el = document.getElementById(stageData[i].id);
      if (stageData[i].format === 'eur') {
        animateCounterEUR(el, stageData[i].value);
      } else if (stageData[i].format === 'num2') {
        animateCounter(el, stageData[i].value, { decimals: 2 });
      } else {
        animateCounter(el, stageData[i].value);
      }
    }, 300 * i);
  });

  // Metrics with delay
  const metricData = [
    { id: 'metricCPL', value: r.avgCPL, format: 'eur' },
    { id: 'metricCPB', value: r.avgCPB, format: 'eur' },
    { id: 'metricCAC', value: r.avgCAC, format: 'eur' },
    { id: 'metricROAS', value: r.avgROAS, suffix: 'x', decimals: 1 },
  ];

  metrics.forEach((metric, i) => {
    setTimeout(() => {
      metric.classList.add('visible');
      const el = document.getElementById(metricData[i].id);
      if (metricData[i].format === 'eur') {
        animateCounterEUR(el, metricData[i].value);
      } else {
        animateCounter(el, metricData[i].value, {
          suffix: metricData[i].suffix || '',
          decimals: metricData[i].decimals || 0
        });
      }
    }, 800 + 200 * i);
  });
}

// ==================== RESULTS ANIMATION ====================
function animateResults() {
  const r = state.results;
  if (!r) return;

  const cards = document.querySelectorAll('.result-card');
  const brutoContainer = document.querySelector('.resultado-bruto-container');

  // Reset
  cards.forEach(c => c.classList.remove('visible'));
  brutoContainer.classList.remove('visible');
  document.getElementById('roasBar').style.width = '0%';

  // Animate cards in sequence
  cards.forEach((card, i) => {
    setTimeout(() => card.classList.add('visible'), 300 * i);
  });

  // Ingresos
  setTimeout(() => {
    animateCounter(document.getElementById('resNuevos'), r.totals.ventas, { decimals: 2 });
    animateCounterEUR(document.getElementById('resIngresos'), r.totalIngresos);
    animateCounterEUR(document.getElementById('resTotalIngresos'), r.totalIngresos);
  }, 400);

  // Costes
  setTimeout(() => {
    animateCounterEUR(document.getElementById('resPublicidad'), r.totalPublicidad);
    animateCounterEUR(document.getElementById('resFeeFijo'), r.totalFeeFijo);
    animateCounterEUR(document.getElementById('resTotalCostes'), r.totalCostes);
  }, 700);

  // Fee Exito
  setTimeout(() => {
    animateCounterEUR(document.getElementById('resFeeExito'), r.feeExito);
  }, 1000);

  // Resultado Bruto (big reveal)
  setTimeout(() => {
    brutoContainer.classList.add('visible');
    animateCounterEUR(document.getElementById('resResultadoBruto'), r.resultadoBruto, 2000);
    animateCounter(document.getElementById('resROAS'), r.avgROAS, { suffix: 'x', decimals: 1, duration: 2000 });

    // ROAS bar (cap at 100% visually for values > 20x)
    const roasPercent = Math.min((r.avgROAS / 25) * 100, 100);
    setTimeout(() => {
      document.getElementById('roasBar').style.width = roasPercent + '%';
    }, 300);
  }, 1400);
}

// ==================== GRID BACKGROUND ====================
function initGrid() {
  const canvas = document.getElementById('gridCanvas');
  const ctx = canvas.getContext('2d');
  let w, h;

  function resize() {
    w = canvas.width = window.innerWidth;
    h = canvas.height = window.innerHeight;
  }

  resize();
  window.addEventListener('resize', resize);

  const gridSize = 60;
  let offset = 0;

  function draw() {
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(243, 71, 96, 0.06)';
    ctx.lineWidth = 0.5;

    // Vertical lines
    for (let x = (offset % gridSize); x < w; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }

    // Horizontal lines
    for (let y = (offset % gridSize); y < h; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    // Intersection dots
    ctx.fillStyle = 'rgba(243, 71, 96, 0.12)';
    for (let x = (offset % gridSize); x < w; x += gridSize) {
      for (let y = (offset % gridSize); y < h; y += gridSize) {
        ctx.beginPath();
        ctx.arc(x, y, 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    offset += 0.15;
    requestAnimationFrame(draw);
  }

  draw();
}

// ==================== EVENT LISTENERS ====================
function init() {
  initGrid();
  setupSliders();
  setupPeriodSlider();

  // Splash -> Inputs
  document.getElementById('btnStart').addEventListener('click', () => {
    state.clientName = document.getElementById('clientName').value.trim();
    showScreen('inputs');
  });

  // Also allow Enter key on client name
  document.getElementById('clientName').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      document.getElementById('btnStart').click();
    }
  });

  // Inputs -> Funnel
  document.getElementById('btnCalculate').addEventListener('click', () => {
    state.results = calculate(state.canon, state.budget, state.feeFijo, state.feeVar, state.months);
    showScreen('funnel');
  });

  // Funnel -> Results
  document.getElementById('btnResults').addEventListener('click', () => {
    showScreen('results');
  });

  // Restart
  document.getElementById('btnRestart').addEventListener('click', () => {
    showScreen('inputs');
  });
}

document.addEventListener('DOMContentLoaded', init);
