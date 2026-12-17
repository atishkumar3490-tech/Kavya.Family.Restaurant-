/* ==========================================================
   UX-SHORTCUTS.JS  -  native-app feel for the customer storefront
   ----------------------------------------------------------
   Loaded AFTER data.js, ui.js and app.js. It only adds behaviour on top of them
   (wrappers + one DOM observer); no existing function is rewritten and nothing
   here reads or writes Firestore.

   1. Back-button stack (History API): Back closes the top layer first
      (popup / sheet  ->  cart or checkout  ->  search  ->  Dining/Profile), and on
      Home it asks "Press back again to exit". Every layer is detected from the DOM,
      so the buttons (X, arrows, backdrop taps, tabs) stay in sync with the history.
   2. Bottom bar: a tab tap closes the cart / checkout / popups first; tapping the
      active tab scrolls to the top.
   3. Cart: "+ Add more items", empty cart closes, "Placing Order..." busy state,
      "Add Rs X more to unlock ..." hint, address draft saved.
   4. Small things: background scroll lock, backdrop tap closes popups, search Enter
      closes the keyboard, mobile keyboard attributes.
   ========================================================== */
(function () {
    'use strict';
    if (window.__kvUx) return;
    window.__kvUx = true;

    var $ = function (id) { return document.getElementById(id); };
    var safe = function (fn) { try { return fn(); } catch (e) { if (window.console) console.warn('[ux]', e); } };

    /* ---------- styles for the few things this file draws ---------- */
    var css = document.createElement('style');
    css.textContent =
        'html.kv-lock, html.kv-lock body, html.kv-lock #home-page { overflow: hidden !important; }' +
        '#kv-exit-toast { position: fixed; left: 50%; bottom: 96px; transform: translate(-50%, 16px); opacity: 0; pointer-events: none; z-index: 99999;' +
        ' background: #1a1714; color: #F8F1E5; border: 1px solid rgba(217,168,78,.35); border-radius: 22px; padding: 9px 18px; font: 700 13px/1.2 Nunito, sans-serif; transition: opacity .2s, transform .2s; white-space: nowrap; }' +
        '#kv-exit-toast.show { opacity: 1; transform: translate(-50%, 0); }' +
        '.kv-add-more { display: flex; width: 100%; align-items: center; justify-content: center; gap: 8px; margin: -2px 0 14px; padding: 13px; border-radius: 14px;' +
        ' background: transparent; border: 1px dashed rgba(217,168,78,.55); color: #F2C97D; font: 800 14px Nunito, sans-serif; cursor: pointer; }' +
        '.kv-add-more:active { background: rgba(217,168,78,.1); }' +
        '.kv-nudge { margin: 0 0 16px; padding: 10px 12px; border-radius: 12px; background: rgba(217,168,78,.08); border: 1px solid rgba(217,168,78,.22); color: #F2C97D; font: 700 12.5px/1.4 Nunito, sans-serif; text-align: center; }';
    document.head.appendChild(css);

    /* ======================================================
       1. BACK-BUTTON STACK
       ====================================================== */
    // Every open "layer", from the DOM. Order here is only a default; real order = order of opening.
    function layerKeys() {
        var keys = [];
        var s = $('main-search');
        if (s && s.value.trim()) keys.push('search');
        ['dining-page', 'login-page', 'cart-page'].forEach(function (id) {
            var el = $(id); if (el && el.classList.contains('open')) keys.push('page:' + id);
        });
        Array.prototype.forEach.call(document.querySelectorAll('.z-overlay'), function (el) {
            if (!el.id) return;
            var open = el.id === 'dynamic-smart-modal' ? el.classList.contains('open') : !el.classList.contains('hidden');
            if (open) keys.push('pop:' + el.id);
        });
        var kd = $('kv-dialog-back'); if (kd && kd.classList.contains('open')) keys.push('kvdialog');
        var tr = $('live-tracking-screen'); if (tr && tr.style.display && tr.style.display !== 'none') keys.push('track');
        return keys;
    }
    function closeKey(k) {
        safe(function () {
            if (k === 'search') { var s = $('main-search'); if (s) { s.value = ''; s.blur(); } if (window.filterMenu) window.filterMenu(); }
            else if (k.indexOf('page:') === 0) window.closePage(k.slice(5));
            else if (k === 'pop:dynamic-smart-modal') window.closeDynamicModal();
            else if (k.indexOf('pop:') === 0) window.closePopup(k.slice(4));
            else if (k === 'kvdialog') window.closeKvDialog();
            else if (k === 'track') { var t = $('live-tracking-screen'); if (t) t.style.display = 'none'; }
        });
    }

    var order = [];          // layer keys, bottom -> top, in the order they were opened
    var pushed = 0;          // history entries we pushed for those layers
    var ignore = 0;          // our own history.go() calls whose popstate must be skipped
    var dirty = false, ignoreTimer = 0;
    var baseIsHome = false;  // true while the entry under the layers is our own "home" entry
    var armUntil = 0;        // "press back again" window

    function setLock(on) { document.documentElement.classList.toggle('kv-lock', on); }

    function sync() {
        if (ignore > 0) { dirty = true; return; }
        var keys = layerKeys();
        order = order.filter(function (k) { return keys.indexOf(k) > -1; });
        keys.forEach(function (k) { if (order.indexOf(k) < 0) order.push(k); });
        var want = order.length;
        if (want > pushed) {
            for (var i = pushed; i < want; i++) history.pushState({ kv: 'layer' }, '');
            pushed = want;
        } else if (want < pushed) {
            var n = pushed - want; pushed = want; ignore++;
            clearTimeout(ignoreTimer);
            ignoreTimer = setTimeout(function () { ignore = 0; if (dirty) { dirty = false; sync(); } }, 700);   // safety net
            history.go(-n);
        }
        setLock(order.some(function (k) { return k !== 'search'; }));
        if (pushed === 0 && !baseIsHome && Date.now() >= armUntil) { history.pushState({ kv: 'home' }, ''); baseIsHome = true; }
    }

    var exitToast;
    function showExitToast() {
        if (!exitToast) { exitToast = document.createElement('div'); exitToast.id = 'kv-exit-toast'; exitToast.textContent = 'Press back again to exit'; document.body.appendChild(exitToast); }
        exitToast.classList.add('show');
        clearTimeout(showExitToast.t);
        showExitToast.t = setTimeout(function () { exitToast.classList.remove('show'); }, 2000);
    }

    window.addEventListener('popstate', function (e) {
        if (ignore > 0) {
            ignore--; clearTimeout(ignoreTimer);
            if (ignore === 0 && dirty) { dirty = false; sync(); }
            return;
        }
        if (pushed > 0) {                      // the user pressed Back: close the top layer
            pushed--;
            var top = order[order.length - 1];
            closeKey(top);
            sync();                            // re-checks; if the layer refused to close, the entry is pushed back
            return;
        }
        // Back from Home with nothing open
        if (Date.now() < armUntil) { history.back(); return; }
        baseIsHome = false;
        armUntil = Date.now() + 2000;
        showExitToast();
        setTimeout(function () { if (pushed === 0) sync(); else sync(); }, 2050);   // arms the guard again after 2s
    });

    function initHistory() {
        var st = history.state && history.state.kv;
        if (st === 'home') baseIsHome = true;
        else if (st === 'layer') { history.replaceState({ kv: 'home' }, ''); baseIsHome = true; }
        else { history.pushState({ kv: 'home' }, ''); baseIsHome = true; }
    }

    /* ======================================================
       2. BOTTOM BAR + OVERLAY HELPERS
       ====================================================== */
    function closeOverlays() {
        safe(function () { if (window.closeKvDialog) window.closeKvDialog(); });
        safe(function () { var m = $('dynamic-smart-modal'); if (m && m.classList.contains('open')) window.closeDynamicModal(); });
        safe(function () {
            Array.prototype.forEach.call(document.querySelectorAll('.z-overlay'), function (el) {
                if (el.id && el.id !== 'dynamic-smart-modal' && !el.classList.contains('hidden')) window.closePopup(el.id);
            });
        });
    }

    var _openPage = window.openPage;
    if (typeof _openPage === 'function') {
        window.openPage = function (id) {
            if (id === 'home-page' || id === 'dining-page') {
                closeOverlays();
                if (id === 'dining-page') { window.closePage('cart-page'); window.closePage('login-page'); }
            }
            return _openPage.apply(this, arguments);
        };
    }

    // capture phase: runs before the inline onclick of the tab
    document.addEventListener('click', function (e) {
        var t = e.target; if (!t || !t.closest) return;
        // Profile / VIP button outside the cart and the profile page itself
        var prof = t.closest('[onclick*="openPage(\'login-page\')"]');
        if (prof && !prof.closest('#cart-page, #login-page')) { closeOverlays(); window.closePage('cart-page'); window.closePage('dining-page'); }
        // tapping the tab that is already active: back to the top
        var tab = t.closest('.z-nav-item');
        if (tab && tab.classList.contains('active')) {
            var open = ['cart-page', 'dining-page', 'login-page'].map($).filter(function (p) { return p && p.classList.contains('open'); })[0];
            var scroller = open || $('home-page');
            safe(function () { scroller.scrollTo({ top: 0, behavior: 'smooth' }); });
            safe(function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
        }
        // backdrop tap closes the popups that have no own handler
        if (t.classList && t.classList.contains('z-overlay') && t.id && t.id !== 'dynamic-smart-modal') safe(function () { window.closePopup(t.id); });
    }, true);

    /* ======================================================
       3. CART / CHECKOUT
       ====================================================== */
    function decorateCart() {
        var c = $('cart-items-container'); if (!c) return;
        var qty = c.querySelectorAll('.z-qty-box'); if (!qty.length) return;
        var lastRow = qty[qty.length - 1].parentElement;
        if (!lastRow || c.querySelector('.kv-add-more')) return;
        var btn = document.createElement('button');
        btn.type = 'button'; btn.className = 'kv-add-more';
        btn.innerHTML = '<i class="fa-solid fa-plus"></i> Add more items';
        btn.addEventListener('click', function () { window.openPage('home-page'); });   // closes checkout, cart items stay
        lastRow.insertAdjacentElement('afterend', btn);

        // subtle hint under the button while the first offer is still locked
        safe(function () {
            var sub = Cart.getTotals().subtotal;
            var cp = KavyaRules.couponList(StoreSettings).filter(function (x) { return x.active !== false; })[0];
            var min = cp ? Number(cp.minSubtotal) || 0 : 0;
            if (cp && sub > 0 && sub < min) {
                var what = cp.type === 'flat' ? '\u20B9' + Number(cp.value) + ' OFF' : Number(cp.value) + '% OFF';
                var d = document.createElement('div');
                d.className = 'kv-nudge';
                d.textContent = 'Add \u20B9' + (min - sub) + ' more to unlock ' + what + ' (code ' + String(cp.code).toUpperCase() + ')';
                btn.insertAdjacentElement('afterend', d);
            }
        });
    }
    var _render = window.renderCartSheet;
    if (typeof _render === 'function') {
        window.renderCartSheet = function () {
            var r = _render.apply(this, arguments);
            safe(decorateCart);
            return r;
        };
    }

    // removing the last item closes the cart (the items list is empty, nothing to show)
    safe(function () {
        var _upd = Cart.updateQty;
        Cart.updateQty = function () {
            var r = _upd.apply(this, arguments);
            if (!this.items.length) { var p = $('cart-page'); if (p && p.classList.contains('open')) setTimeout(function () { window.openPage('home-page'); }, 0); }
            return r;
        };
    });

    // "Placing Order..." busy state. The real double-tap lock stays in app.js; this one is a second guard + the visual state.
    var busy = false;
    var _place = window.placeOrder;
    if (typeof _place === 'function') {
        window.placeOrder = async function () {
            if (busy) return;
            busy = true;
            var sel = '#cart-items-container button[onclick^="placeOrder"]';
            Array.prototype.forEach.call(document.querySelectorAll(sel), function (b) {
                b.dataset.kvOrig = b.innerHTML; b.disabled = true; b.style.opacity = '.7';
                b.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Placing Order...';
            });
            try { return await _place.apply(this, arguments); }
            finally {
                busy = false;
                Array.prototype.forEach.call(document.querySelectorAll(sel), function (b) {
                    if (b.dataset.kvOrig !== undefined) { b.innerHTML = b.dataset.kvOrig; delete b.dataset.kvOrig; }
                    b.disabled = false; b.style.opacity = '';
                });
            }
        };
    }

    /* ======================================================
       4. SMALL SHORTCUTS
       ====================================================== */
    // address draft survives an accidental reload (same key app.js already reads on start)
    document.addEventListener('input', function (e) {
        var t = e.target; if (!t) return;
        if (t.id === 'cart-address') safe(function () { localStorage.setItem('kavya_address', t.value); });
        if (t.id === 'main-search') schedule();
    });

    // search: Enter / Search closes the keyboard and shows the results
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' && e.target && e.target.id === 'main-search') { e.preventDefault(); e.target.blur(); }
    });

    // mobile keyboards
    function attrs() {
        var s = $('main-search'); if (s) { s.setAttribute('enterkeyhint', 'search'); s.setAttribute('inputmode', 'search'); }
        ['user-phone', 'fix-phone'].forEach(function (id) {
            var i = $(id); if (!i) return;
            if (i.type !== 'tel') i.type = 'tel';
            i.setAttribute('inputmode', 'numeric'); i.setAttribute('autocomplete', 'tel-national');
            i.setAttribute('enterkeyhint', id === 'user-phone' ? 'done' : 'done');
        });
        var n = $('user-name'); if (n) n.setAttribute('enterkeyhint', 'next');
        var cp = $('coupon-input'); if (cp) cp.setAttribute('enterkeyhint', 'done');
        var ad = $('cart-address'); if (ad) ad.setAttribute('enterkeyhint', 'done');
    }

    /* ---------- one light observer keeps history, scroll lock and attributes in sync ---------- */
    var queued = false;
    function schedule() {
        if (queued) return; queued = true;
        requestAnimationFrame(function () { queued = false; safe(sync); safe(attrs); });
    }
    function start() {
        initHistory();
        new MutationObserver(schedule).observe(document.body, { attributes: true, attributeFilter: ['class', 'style'], subtree: true, childList: true });
        schedule();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
