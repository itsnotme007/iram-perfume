(function () {
  'use strict';
  function syncCartCount() {
    var count = 0;
    try {
      var cart = JSON.parse(localStorage.getItem('iram_cart') || '[]');
      if (Array.isArray(cart)) count = cart.reduce(function (sum, item) {
        return sum + Math.max(0, parseInt(item && item.qty, 10) || 0);
      }, 0);
    } catch (e) {}
    document.querySelectorAll('[data-cart-count]').forEach(function (badge) {
      badge.textContent = String(count);
      badge.setAttribute('aria-label', count + ' items in cart');
      badge.classList.toggle('visible', count > 0);
    });
  }
  window.__syncSubpageCartCount = syncCartCount;
  syncCartCount();
  window.addEventListener('storage', function (event) {
    if (!event.key || event.key === 'iram_cart') syncCartCount();
  });
})();
