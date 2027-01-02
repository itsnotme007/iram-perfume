/* Sub-page cart drawer: opens the cart on the current page (fragrance, brand,
   collection, article, bottles, vials, contact, legal pages) instead of
   navigating to the home page, and offers a "Browse more collection" button. */
(function () {
  'use strict';
  var CFG = window.IRAM_CONFIG || {};
  var MIN = CFG.minCartValue || 499;
  var FREE_MIN = CFG.freeShipMin || 999;
  var FREE_QTY = CFG.freeShipMinQty || 2;
  var FLAT = CFG.shippingFlat || 100;
  var WA = '919355533509';
  var PARTNERS = {
    tirupati: { name: 'Tirupati', fee: 0 }, dtdc: { name: 'DTDC', fee: 0 },
    xpressbee: { name: 'Xpressbee', fee: 20 }, delhivery: { name: 'Delhivery', fee: 40 }
  };

  function fmt(n) { return '\u20B9' + Number(n || 0).toLocaleString('en-IN'); }
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function readCart() { try { var c = JSON.parse(localStorage.getItem('iram_cart') || '[]'); return Array.isArray(c) ? c : []; } catch (e) { return []; } }
  function writeCart(c) { try { localStorage.setItem('iram_cart', JSON.stringify(c)); } catch (e) {} try { if (window.__syncSubpageCartCount) window.__syncSubpageCartCount(); } catch (e) {} }
  function keyOf(it) { return it.key || (it.brand + '|' + it.frag + '|' + it.size); }
  function partnerId() { var id = 'tirupati'; try { var d = localStorage.getItem('iram_delivery'); if (PARTNERS[d]) id = d; } catch (e) {} return id; }

  function summary(cart) {
    var qty = 0, sub = 0;
    for (var i = 0; i < cart.length; i++) {
      var q = Math.max(0, parseInt(cart[i].qty, 10) || 0);
      qty += q; sub += q * (Number(cart[i].price) || 0);
    }
    var p = PARTNERS[partnerId()];
    var ship = sub > 0 ? ((sub >= FREE_MIN && qty >= FREE_QTY) ? 0 : FLAT) + p.fee : 0;
    return { qty: qty, sub: sub, ship: ship, total: sub + ship, partner: p };
  }

  function orderText(cart, s) {
    var lines = ['\u{1F31F} IRAM Perfume Order', ''];
    for (var i = 0; i < cart.length; i++) {
      var it = cart[i];
      lines.push(it.qty + ' \u00D7 ' + it.brand + ' \u2014 ' + it.frag + ' (' + it.size + ') \u2014 ' + fmt(it.price * it.qty));
    }
    lines.push('');
    lines.push('\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500');
    lines.push('Items: ' + s.qty);
    lines.push('Subtotal: ' + fmt(s.sub));
    lines.push('Delivery partner: ' + s.partner.name + (s.partner.fee ? ' (+' + fmt(s.partner.fee) + ')' : ' (free)'));
    lines.push('Shipping: ' + (s.ship === 0 ? 'FREE' : fmt(s.ship)));
    lines.push('Grand Total: ' + fmt(s.total));
    lines.push('');
    lines.push('Name: ');
    lines.push('Address: ');
    lines.push('Phone: ');
    return lines.join('\n');
  }

  function homeHref() {
    var dirs = Math.max(0, location.pathname.split('/').length - 2);
    return new Array(dirs + 1).join('../') + 'index.html#catalogue';
  }

  var ov = null, drawer = null, bodyEl = null, countEl = null, subEl = null, shipEl = null, totEl = null,
    minEl = null, clearBtn = null, copyBtn = null, waBtn = null, browseBtn = null;

  function build() {
    if (drawer) return;
    ov = document.createElement('div');
    ov.className = 'cart-overlay';
    ov.id = 'spCartOverlay';
    drawer = document.createElement('div');
    drawer.className = 'cart-drawer';
    drawer.id = 'spCartDrawer';
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-modal', 'true');
    drawer.setAttribute('aria-label', 'Your cart');
    drawer.innerHTML =
      '<div class="cart-drawer-header"><h3>Your Cart <span id="spCartCount" style="font-weight:400;font-size:14px;color:#7a7168"></span></h3>' +
      '<div style="display:flex;gap:8px;align-items:center"><button type="button" class="cart-clear-btn" id="spCartClear">Clear</button>' +
      '<button type="button" class="cart-close-btn" id="spCartClose" aria-label="Close cart">&times;</button></div></div>' +
      '<div class="cart-drawer-body" id="spCartBody"></div>' +
      '<div class="cart-drawer-footer">' +
      '<div class="cart-totals">' +
      '<div class="cart-total-row"><span>Subtotal</span><span id="spCartSubtotal">\u20B90</span></div>' +
      '<div class="cart-total-row"><span>Shipping</span><span id="spCartShipping">\u20B90</span></div>' +
      '<div class="cart-total-row cart-grand-total"><span>Grand Total</span><span id="spCartTotal">\u20B90</span></div>' +
      '</div>' +
      '<p class="cart-minimum-notice" id="spCartMinimum" role="status" hidden></p>' +
      '<a class="cart-browse-btn" id="spCartBrowse" href="' + homeHref() + '">Browse more collection \u2192</a>' +
      '<div class="cart-actions">' +
      '<button type="button" class="cart-action-btn cart-copy-btn" id="spCartCopy">Copy Order</button>' +
      '<button type="button" class="cart-action-btn cart-whatsapp-btn" id="spCartWa">Order on WhatsApp</button>' +
      '</div></div>';
    document.body.appendChild(ov);
    document.body.appendChild(drawer);

    bodyEl = drawer.querySelector('#spCartBody');
    countEl = drawer.querySelector('#spCartCount');
    subEl = drawer.querySelector('#spCartSubtotal');
    shipEl = drawer.querySelector('#spCartShipping');
    totEl = drawer.querySelector('#spCartTotal');
    minEl = drawer.querySelector('#spCartMinimum');
    clearBtn = drawer.querySelector('#spCartClear');
    copyBtn = drawer.querySelector('#spCartCopy');
    waBtn = drawer.querySelector('#spCartWa');
    browseBtn = drawer.querySelector('#spCartBrowse');

    drawer.querySelector('#spCartClose').addEventListener('click', close);
    ov.addEventListener('click', close);
    browseBtn.addEventListener('click', close);

    bodyEl.addEventListener('click', function (e) {
      var btn = e.target.closest('[data-sp-action]');
      if (!btn) return;
      var key = btn.getAttribute('data-key');
      var act = btn.getAttribute('data-sp-action');
      var cart = readCart();
      var idx = -1;
      for (var i = 0; i < cart.length; i++) { if (keyOf(cart[i]) === key) { idx = i; break; } }
      if (idx < 0) return;
      if (act === 'plus') { cart[idx].qty = (parseInt(cart[idx].qty, 10) || 0) + 1; }
      else if (act === 'minus') { cart[idx].qty = (parseInt(cart[idx].qty, 10) || 0) - 1; if (cart[idx].qty <= 0) cart.splice(idx, 1); }
      else if (act === 'remove') { cart.splice(idx, 1); }
      writeCart(cart);
      render();
    });

    clearBtn.addEventListener('click', function () { writeCart([]); render(); });

    copyBtn.addEventListener('click', function () {
      var cart = readCart(); var s = summary(cart);
      if (s.sub < MIN) { render(); return; }
      var text = orderText(cart, s);
      function done() { copyBtn.textContent = '\u2713 Copied!'; setTimeout(function () { copyBtn.textContent = 'Copy Order'; }, 2000); }
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(done).catch(function () { fallbackCopy(text); done(); });
      else { fallbackCopy(text); done(); }
    });
    waBtn.addEventListener('click', function () {
      var cart = readCart(); var s = summary(cart);
      if (s.sub < MIN) { render(); return; }
      window.open('https://wa.me/' + WA + '?text=' + encodeURIComponent(orderText(cart, s)), '_blank');
    });

    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && drawer.classList.contains('open')) close(); });
    window.addEventListener('storage', function (e) { if (!e.key || e.key === 'iram_cart' || e.key === 'iram_delivery') { if (drawer.classList.contains('open')) render(); } });
  }

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text; document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(ta);
  }

  function render() {
    if (!countEl) return; // drawer not built yet (built lazily on first open)
    var cart = readCart();
    var s = summary(cart);
    countEl.textContent = s.qty > 0 ? '(' + s.qty + ')' : '';
    if (!cart.length) {
      bodyEl.innerHTML = '<div class="cart-empty">Your cart is empty</div>';
      clearBtn.style.display = 'none';
    } else {
      var h = '';
      for (var i = 0; i < cart.length; i++) {
        var it = cart[i]; var k = keyOf(it);
        h += '<div class="cart-item"><div class="cart-item-info">' +
          '<div class="cart-item-brand">' + esc(it.brand) + '</div>' +
          '<div class="cart-item-name">' + esc(it.frag) + '</div>' +
          '<div class="cart-item-size">' + esc(it.size) + ' \u2014 ' + fmt(it.price) + '</div>' +
          '</div><div class="cart-item-actions">' +
          '<button type="button" class="cart-qty-btn" data-sp-action="minus" data-key="' + esc(k) + '">\u2212</button>' +
          '<span class="cart-qty-val">' + (it.qty || 1) + '</span>' +
          '<button type="button" class="cart-qty-btn" data-sp-action="plus" data-key="' + esc(k) + '">+</button>' +
          '<button type="button" class="cart-remove-btn" data-sp-action="remove" data-key="' + esc(k) + '" aria-label="Remove">\u2715</button>' +
          '</div></div>';
      }
      bodyEl.innerHTML = h;
      clearBtn.style.display = '';
    }
    subEl.textContent = fmt(s.sub);
    shipEl.textContent = s.ship === 0 ? 'FREE' : fmt(s.ship);
    totEl.textContent = fmt(s.total);
    var met = s.sub >= MIN;
    copyBtn.disabled = !met;
    waBtn.disabled = !met;
    if (minEl) {
      minEl.hidden = !cart.length || met;
      minEl.textContent = 'Minimum order value is ' + fmt(MIN) + '. Add ' + fmt(Math.max(0, MIN - s.sub)) + ' more to place your order.';
    }
    if (browseBtn) browseBtn.setAttribute('href', homeHref());
  }

  function open() {
    build();
    render();
    ov.classList.add('open');
    drawer.classList.add('open');
  }
  function close() {
    if (!drawer) return;
    drawer.classList.remove('open');
    if (ov) ov.classList.remove('open');
  }

  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href*="?cart=open"]') : null;
    if (!a) return;
    e.preventDefault();
    open();
  });

  window.__openSubpageCart = open;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { render(); });
  else render();
})();
