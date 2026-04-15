/* ============================================
   FRANCHISE GROWTH VSL - Page 1 v2: Quiz + Video
   ============================================ */

// ⚠️ PEGA AQUÍ la URL del webhook de Google Apps Script
const WEBHOOK_URL = 'https://script.google.com/a/macros/talent-class.com/s/AKfycbzhqgCkMykyOty9CdAyBmLNy5qjrBt3uzLX-bOhLNN1WD_H0-N2d7wcuDUMsce2AqK5/exec';

document.addEventListener('DOMContentLoaded', () => {
  initGrid();
  initScrollAnimations();
  initCounters();
  initParallax();
  init3DHover();
  checkReturningUser();
  initVideoGating();
  initQuizModal();
  initAggressivePopup();
});

// ==================== STATE ====================
const quizData = {};
let currentStep = 1;

// ==================== RETURNING USER ====================
function checkReturningUser() {
  if (localStorage.getItem('fg_vsl_unlocked') === 'true') {
    unlockVideo();
  }
}

// ==================== VIDEO GATING ====================
function initVideoGating() {
  const locked = document.getElementById('videoLocked');
  if (!locked) return;
  locked.addEventListener('click', () => {
    if (localStorage.getItem('fg_vsl_unlocked') === 'true') return;
    openQuizModal();
  });
}

// ==================== QUIZ MODAL ====================
const modal = document.getElementById('quizModal');
const modalCloseBtn = document.getElementById('modalClose');

function openQuizModal() {
  if (!modal) return;
  modal.classList.add('active');
  document.body.style.overflow = 'hidden';
  // Focus first input
  setTimeout(() => {
    const firstInput = modal.querySelector('.quiz-step.active .form-input');
    if (firstInput) firstInput.focus();
  }, 400);
}

function closeQuizModal() {
  if (!modal) return;
  modal.classList.remove('active');
  document.body.style.overflow = '';
}

function initQuizModal() {
  if (!modal) return;

  // Close
  if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeQuizModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeQuizModal();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modal.classList.contains('active')) closeQuizModal();
  });

  // Step 1: form submit → go to step 2
  const step1Form = document.getElementById('step1Form');
  if (step1Form) {
    step1Form.addEventListener('submit', (e) => {
      e.preventDefault();
      const nombre = step1Form.nombre.value.trim();
      const empresa = step1Form.empresa.value.trim();
      const locales = step1Form.locales.value.trim();
      const email = step1Form.email.value.trim();
      const telefono = step1Form.telefono.value.trim();

      if (!nombre || !empresa || !locales || !email || !telefono) return;

      quizData.nombre = nombre;
      quizData.empresa = empresa;
      quizData.locales = locales;
      quizData.email = email;
      quizData.telefono = telefono;

      goToStep(2);
    });
  }

  // Step 2: option clicks → go to step 3
  const step2Options = modal.querySelectorAll('[data-quiz-step="2"] .quiz-option');
  step2Options.forEach(opt => {
    opt.addEventListener('click', () => {
      quizData.identificacion = opt.dataset.value;
      goToStep(3);
    });
  });

  // Step 3: form submit → save & unlock
  const step3Form = document.getElementById('step3Form');
  if (step3Form) {
    step3Form.addEventListener('submit', (e) => {
      e.preventDefault();
      const objetivo = step3Form.objetivo_franquicias.value.trim();
      if (!objetivo) return;

      quizData.objetivo_franquicias = objetivo;
      quizData.timestamp = new Date().toISOString();

      saveLead(quizData);
      localStorage.setItem('fg_vsl_unlocked', 'true');
      closeQuizModal();
      unlockVideo();
    });
  }
}

function goToStep(step) {
  currentStep = step;

  // Update dots
  modal.querySelectorAll('.quiz-dot').forEach(dot => {
    const dotStep = parseInt(dot.dataset.step);
    dot.classList.remove('active', 'completed');
    if (dotStep === step) dot.classList.add('active');
    else if (dotStep < step) dot.classList.add('completed');
  });

  // Switch step
  modal.querySelectorAll('.quiz-step').forEach(s => s.classList.remove('active'));
  const nextStep = modal.querySelector(`[data-quiz-step="${step}"]`);
  if (nextStep) {
    nextStep.classList.add('active');
    // Focus first input if form step
    if (step === 3) {
      setTimeout(() => {
        const input = nextStep.querySelector('.form-input');
        if (input) input.focus();
      }, 400);
    }
  }
}

// ==================== SAVE LEAD ====================
function saveLead(data) {
  localStorage.setItem('fg_vsl_lead', JSON.stringify(data));

  // Enviar a Google Sheets via Google Apps Script
  if (WEBHOOK_URL) {
    // Método 1: fetch (funciona en la mayoría de navegadores)
    fetch(WEBHOOK_URL, {
      method: 'POST',
      mode: 'no-cors',
      body: JSON.stringify(data)
    }).catch(() => {});

    // Método 2: beacon (backup, más fiable)
    try {
      navigator.sendBeacon(WEBHOOK_URL, JSON.stringify(data));
    } catch (_) {}
  }
}

// ==================== UNLOCK VIDEO ====================
function unlockVideo() {
  const container = document.getElementById('videoContainer');
  if (container) container.classList.add('unlocked');

  // Cargar YouTube embed solo al desbloquear
  const ytPlayer = document.getElementById('ytPlayer');
  if (ytPlayer && !ytPlayer.src) {
    ytPlayer.src = 'https://www.youtube.com/embed/LlWZwF_LhcA?autoplay=1&rel=0';
  }

  // Remove aggressive popup
  if (window._aggressivePopupHandler) {
    document.removeEventListener('click', window._aggressivePopupHandler);
    window._aggressivePopupHandler = null;
  }
}

// ==================== AGGRESSIVE POPUP ====================
function initAggressivePopup() {
  if (localStorage.getItem('fg_vsl_unlocked') === 'true') return;

  function handleClick(e) {
    // Ignore clicks inside the modal or on the header
    if (e.target.closest('.modal-overlay') || e.target.closest('.site-header')) return;
    // Ignore if modal is already open
    if (modal && modal.classList.contains('active')) return;

    e.preventDefault();
    openQuizModal();
  }

  document.addEventListener('click', handleClick);
  window._aggressivePopupHandler = handleClick;
}
