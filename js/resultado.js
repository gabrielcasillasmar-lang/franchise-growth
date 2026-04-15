/* ============================================
   FRANCHISE GROWTH VSL - Page 2: Claims
   ============================================ */

document.addEventListener('DOMContentLoaded', () => {
  // Access control
  if (localStorage.getItem('fg_vsl_unlocked') !== 'true') {
    window.location.href = 'index.html';
    return;
  }

  initGrid();
  initScrollAnimations();
  initParallax();
  init3DHover();
});
