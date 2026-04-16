/* ============================================
   FRANCHISE GROWTH VSL - Page 1 v2: Quiz + Video
   ============================================ */

// ⚠️ Webhook Google Apps Script
const WEBHOOK_URL = 'https://script.google.com/macros/s/AKfycbyl16rZiFMQCQlUSn6WCz3La0LcXG2V_FY6aNKXNEpz9qkGw4R0-_QUeVWdTpsEIgUg/exec';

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

  // Step 1: form submit → validate → go to step 2
  const step1Form = document.getElementById('step1Form');
  if (step1Form) {
    step1Form.addEventListener('submit', (e) => {
      e.preventDefault();
      clearErrors(step1Form);

      const nombre = step1Form.nombre.value.trim();
      const empresa = step1Form.empresa.value.trim();
      const locales = step1Form.locales.value.trim();
      const email = step1Form.email.value.trim();
      const telefono = step1Form.telefono.value.trim();

      let hasError = false;

      if (!nombre) { showError(step1Form.nombre, 'Introduce tu nombre'); hasError = true; }
      if (!empresa) { showError(step1Form.empresa, 'Introduce tu empresa'); hasError = true; }
      if (!locales) { showError(step1Form.locales, 'Indica el número de locales'); hasError = true; }
      if (!email) { showError(step1Form.email, 'Introduce tu email'); hasError = true; }
      else if (!isValidEmail(email)) { showError(step1Form.email, 'Introduce un email válido'); hasError = true; }
      if (!telefono) { showError(step1Form.telefono, 'Introduce tu teléfono'); hasError = true; }
      else if (!isValidPhone(telefono)) { showError(step1Form.telefono, 'Introduce un teléfono válido'); hasError = true; }

      if (hasError) return;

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

  // Step 3: form submit → validate → save & unlock
  const step3Form = document.getElementById('step3Form');
  if (step3Form) {
    step3Form.addEventListener('submit', (e) => {
      e.preventDefault();
      clearErrors(step3Form);

      const objetivo = step3Form.objetivo_franquicias.value.trim();
      if (!objetivo || parseInt(objetivo) < 1) {
        showError(step3Form.objetivo_franquicias, 'Indica un número válido');
        return;
      }

      quizData.objetivo_franquicias = objetivo;
      quizData.timestamp = new Date().toISOString();

      saveLead(quizData);
      localStorage.setItem('fg_vsl_unlocked', 'true');
      closeQuizModal();
      unlockVideo();
    });
  }
}

// ==================== VALIDATION HELPERS ====================
function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidPhone(phone) {
  // Acepta números con o sin prefijo, mínimo 6 dígitos
  const digits = phone.replace(/[\s\-\+\(\)]/g, '');
  return /^\d{6,15}$/.test(digits);
}

function showError(input, message) {
  const wrapper = input.closest('.form-input-wrapper') || input.closest('.form-input-wrapper--large') || input.parentElement;
  wrapper.classList.add('has-error');
  // Crear mensaje de error si no existe
  let errorEl = wrapper.parentElement.querySelector('.form-error');
  if (!errorEl) {
    errorEl = document.createElement('span');
    errorEl.className = 'form-error';
    wrapper.parentElement.appendChild(errorEl);
  }
  errorEl.textContent = message;
}

function clearErrors(form) {
  form.querySelectorAll('.has-error').forEach(el => el.classList.remove('has-error'));
  form.querySelectorAll('.form-error').forEach(el => el.remove());
}

// ==================== STEP NAVIGATION ====================
function goToStep(step) {
  currentStep = step;

  modal.querySelectorAll('.quiz-dot').forEach(dot => {
    const dotStep = parseInt(dot.dataset.step);
    dot.classList.remove('active', 'completed');
    if (dotStep === step) dot.classList.add('active');
    else if (dotStep < step) dot.classList.add('completed');
  });

  modal.querySelectorAll('.quiz-step').forEach(s => s.classList.remove('active'));
  const nextStep = modal.querySelector(`[data-quiz-step="${step}"]`);
  if (nextStep) {
    nextStep.classList.add('active');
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

  if (!WEBHOOK_URL) return;

  // Método 1: GET via Image (sin restricciones CORS)
  try {
    const params = new URLSearchParams();
    Object.keys(data).forEach(key => params.append(key, data[key]));
    const img = new Image();
    img.src = WEBHOOK_URL + '?' + params.toString();
  } catch (_) {}

  // Método 2: POST via fetch (backup)
  try {
    fetch(WEBHOOK_URL, {
      method: 'POST',
      mode: 'no-cors',
      body: JSON.stringify(data)
    }).catch(() => {});
  } catch (_) {}
}

// ==================== UNLOCK VIDEO ====================
function unlockVideo() {
  const container = document.getElementById('videoContainer');
  if (container) container.classList.add('unlocked');

  // Cargar YouTube embed (forzar siempre)
  const ytPlayer = document.getElementById('ytPlayer');
  if (ytPlayer) {
    const youtubeUrl = 'https://www.youtube.com/embed/LlWZwF_LhcA?autoplay=1&rel=0&modestbranding=1';
    if (!ytPlayer.src || ytPlayer.src === '' || !ytPlayer.src.includes('youtube.com')) {
      ytPlayer.setAttribute('src', youtubeUrl);
    }
  }

  // Eliminar el locked state completamente
  const locked = document.getElementById('videoLocked');
  if (locked) locked.style.display = 'none';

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
    if (e.target.closest('.modal-overlay') || e.target.closest('.site-header')) return;
    if (modal && modal.classList.contains('active')) return;
    e.preventDefault();
    openQuizModal();
  }

  document.addEventListener('click', handleClick);
  window._aggressivePopupHandler = handleClick;
}
