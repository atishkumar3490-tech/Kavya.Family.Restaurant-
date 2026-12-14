/* ==========================================================
   UI.JS - Enterprise UI Engine, Touch Physics & Observers
   ========================================================== */

class UIController {
    constructor() {
        this.toastTimer = null;
        this.initSplash();
        this.initScrollEngine();
        this.initSmartSearch();
        this.initBottomSheetPhysics();
        this.initHeroCarousel();
        this.initTimePills();
    }

    // 1. Cinematic Splash Screen
    initSplash() {
        setTimeout(() => {
            const splash = document.getElementById('splash-screen');
            if (splash) {
                splash.classList.add('fade-out');
                setTimeout(() => splash.style.display = 'none', 850);
            }
        }, 1800);
    }

    // 2. Heavy Scroll Observer (Zomato Style Lazy Fade-in)
    initScrollEngine() {
        const header = document.getElementById('main-header');
        const catMenu = document.getElementById('category-menu');
        let ticking = false;
        let isScrolled = false;

        // The home page is a fixed, scrollable <div>, so we listen in the capture phase
        // (scroll events do not bubble) and read whichever element is actually scrolling.
        document.addEventListener('scroll', (e) => {
            if (ticking) return;
            const t = e.target;
            if (t && t.id && t.id !== 'home-page' && t !== document) return; // ignore other pages / inner lists
            ticking = true;
            requestAnimationFrame(() => {
                const y = (t && t.scrollTop) || window.scrollY || document.documentElement.scrollTop || 0;
                // Two different thresholds (80 down / 30 up) so the class can never flip-flop around one scroll position
                if (!isScrolled && y > 80) isScrolled = true;
                else if (isScrolled && y < 30) isScrolled = false;
                if (header) header.classList.toggle('scrolled', isScrolled);
                if (catMenu) catMenu.classList.toggle('scrolled', isScrolled);
                ticking = false;
            });
        }, { passive: true, capture: true });
    }

    // 3. Smart Search Placeholder (Memory Optimized: pauses while the customer is typing)
    initSmartSearch() {
        const keywords = ['Search "Chicken Tikka"...', 'Search "Butter Naan"...', 'Search "Paneer"...', 'Craving Biryani?'];
        let idx = 0;
        this.searchInterval = setInterval(() => {
            const searchInput = document.getElementById('main-search');
            if (!searchInput || document.activeElement === searchInput || searchInput.value) return;
            searchInput.style.opacity = 0;
            setTimeout(() => {
                searchInput.placeholder = keywords[idx = (idx + 1) % keywords.length];
                searchInput.style.opacity = 1;
            }, 300);
        }, 3000);
    }

    // 4. Slim toast: the newest message replaces the old one, the old timer is always cleared,
    //    it closes by itself after 2.5s (a "loading" toast stays until replaced, max 12s) and one tap closes it.
    showToast(message, type = "success") {
        const toast = document.getElementById('toast-container');
        const msgEl = document.getElementById('toast-message');
        const iconEl = document.getElementById('toast-icon');
        if (!toast || !msgEl || !iconEl) return;

        clearTimeout(this.toastTimer);
        msgEl.textContent = message;
        iconEl.className = type === 'error' ? 'fa-solid fa-triangle-exclamation text-red'
            : type === 'loading' ? 'fa-solid fa-circle-notch fa-spin'
            : 'fa-solid fa-circle-check text-green';
        toast.classList.add('show');

        if (window.navigator && window.navigator.vibrate && type !== 'loading') {
            try { window.navigator.vibrate(type === 'error' ? [50, 50, 50] : 50); } catch (e) {}
        }
        this.toastTimer = setTimeout(() => this.hideToast(), type === 'loading' ? 12000 : 2500);
    }

    hideToast() {
        clearTimeout(this.toastTimer);
        const toast = document.getElementById('toast-container');
        if (toast) toast.classList.remove('show');
    }

    // Colour-morphing hero: fixed-height banners, swipe (pointer events, touch-action: pan-y keeps vertical scroll free),
    // dots, auto-advance. The whole top section changes its background colour with the slide.
    initHeroCarousel() {
        const wrap = document.getElementById('banner-slider');
        if (!wrap) return;
        const slides = Array.prototype.slice.call(wrap.querySelectorAll('.slide'));
        const bgs = Array.prototype.slice.call(document.querySelectorAll('.z-hero-bg'));
        const dots = Array.prototype.slice.call(wrap.querySelectorAll('#banner-dots button'));
        const zone = document.getElementById('hero-zone');
        if (slides.length < 2) return;
        let idx = 0, timer = null, x0 = 0, y0 = 0, down = false;

        const go = (n) => {
            idx = (n + slides.length) % slides.length;
            slides.forEach((s, i) => { s.classList.toggle('active-slide', i === idx); s.classList.toggle('before', i < idx); s.setAttribute('aria-hidden', i === idx ? 'false' : 'true'); });
            bgs.forEach((b, i) => b.classList.toggle('on', i === idx));
            dots.forEach((d, i) => d.classList.toggle('on', i === idx));
            if (zone) zone.setAttribute('data-slide', String(idx));
        };
        const stop = () => { if (timer) { clearInterval(timer); timer = null; } };
        const start = () => { stop(); timer = setInterval(() => go(idx + 1), 4000); };

        wrap.addEventListener('pointerdown', (e) => { down = true; x0 = e.clientX; y0 = e.clientY; stop(); });
        const release = (e) => {
            if (!down) return; down = false;
            const dx = e.clientX - x0, dy = e.clientY - y0;
            if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(idx + (dx < 0 ? 1 : -1));
            start();
        };
        wrap.addEventListener('pointerup', release);
        wrap.addEventListener('pointercancel', () => { down = false; start(); });
        dots.forEach((d) => d.addEventListener('click', () => { go(Number(d.getAttribute('data-i'))); start(); }));
        document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else start(); });
        this.heroGo = go;
        go(0); start();
    }

    // Highlights the pill for the current time of day (Lunch 11-16, Evening 16-19, Dinner 19-23)
    initTimePills() {
        const paint = () => {
            const h = new Date().getHours();
            const pills = document.querySelectorAll('#time-pills .z-pill');
            let active = null;
            pills.forEach((p) => {
                const on = h >= Number(p.getAttribute('data-from')) && h < Number(p.getAttribute('data-to'));
                p.classList.toggle('now', on);
                if (on) active = p;
            });
            if (active && active.scrollIntoView) { try { active.parentNode.scrollLeft = Math.max(0, active.offsetLeft - 16); } catch (e) {} }
        };
        paint();
        setInterval(paint, 60000);
    }

    // 5. Popup Managers
    openPopup(id) {
        const el = document.getElementById(id);
        if(el) el.classList.remove('hidden');
    }

    closePopup(id) {
        const el = document.getElementById(id);
        if(el) el.classList.add('hidden');
    }

    // 6. Apple iOS Style Drag-to-Dismiss Bottom Sheet Physics
    // Uses event delegation, so it also works on sheets that are created later
    // (like the spice / size popup that app.js builds when you tap ADD).
    initBottomSheetPhysics() {
        let sheet = null, startY = 0, diff = 0, dragging = false;

        document.addEventListener('touchstart', (e) => {
            const s = e.target.closest ? e.target.closest('.z-bottom-sheet') : null;
            if (!s) return;
            sheet = s;
            startY = e.touches[0].clientY;
            diff = 0;
            dragging = true;
            sheet.style.transition = 'none';
        }, { passive: true });

        document.addEventListener('touchmove', (e) => {
            if (!dragging || !sheet) return;
            diff = e.touches[0].clientY - startY;
            if (diff > 0) { // Only allow dragging downwards
                sheet.style.transform = `translateY(${diff}px)`;
            }
        }, { passive: true });

        const finish = () => {
            if (!dragging || !sheet) return;
            dragging = false;
            const s = sheet; sheet = null;
            s.style.transition = 'transform 0.3s cubic-bezier(0.16, 1, 0.3, 1)';

            if (diff > 100) {
                // Swiped down far enough: close whichever popup this sheet belongs to
                const overlay = s.closest('.z-overlay');
                if (overlay && overlay.id === 'dynamic-smart-modal' && typeof window.closeDynamicModal === 'function') {
                    window.closeDynamicModal();
                } else if (overlay && overlay.id) {
                    this.closePopup(overlay.id);
                }
                setTimeout(() => { s.style.transform = ''; s.style.transition = ''; }, 350);
            } else {
                // Snap back
                s.style.transform = 'translateY(0)';
                setTimeout(() => { s.style.transform = ''; s.style.transition = ''; }, 350);
            }
            diff = 0;
        };

        document.addEventListener('touchend', finish);
        document.addEventListener('touchcancel', finish);
    }

    // Bookmark Toggle Animation
    toggleBookmark(btn) {
        btn.classList.toggle('bookmarked');
        if (btn.classList.contains('bookmarked')) {
            btn.innerHTML = '<i class="fa-solid fa-bookmark"></i>';
            this.showToast("Saved to Favorites!");
        } else {
            btn.innerHTML = '<i class="fa-regular fa-bookmark"></i>';
            this.showToast("Removed from Favorites");
        }
    }
}

// Initialize UI Engine Globally
window.UI = new UIController();
