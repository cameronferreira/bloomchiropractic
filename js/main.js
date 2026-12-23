/* ============================================================
   BLOOM CHIROPRACTIC — main.js
   Animations: scroll reveals, hover micro-interactions,
   hero entrance, scroll progress bar,
   button ripple, image scale on scroll
   All animations respect prefers-reduced-motion
   ============================================================ */

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ── Year ── */
document.getElementById('year').textContent = new Date().getFullYear();

/* ── Holiday closure notice (21 Dec 2026 – 3 Jan 2027) ──
   Hides itself from 4 January (Cape Town time); delete this block after that.
   Shown once per visitor, closed with the button, ✕, Esc or a click outside. */
(() => {
  const KEY = 'bloom-holiday-2026';
  const now = Date.now();
  if (now < Date.parse('2026-12-21T00:00:00+02:00') || now >= Date.parse('2027-01-04T00:00:00+02:00')) return;
  try { if (localStorage.getItem(KEY)) return; } catch (e) {}

  const bookHref = document.getElementById('book') ? '#book' : '/#book';
  const wa = 'https://wa.me/27733075189?text=Hi%20Dr.%20Melissa%2C%20I%27d%20like%20to%20book%20an%20appointment%20from%204%20January.';
  const wrap = document.createElement('div');
  wrap.className = 'holiday';
  wrap.innerHTML = `
    <div class="holiday__dialog" role="dialog" aria-modal="true" aria-labelledby="holidayTitle">
      <button type="button" class="holiday__close" aria-label="Close">×</button>
      <p class="section__eyebrow">Needle-ss to say, we&#39;re closed</p>
      <h2 class="holiday__title" id="holidayTitle">See you <em>neck-st year.</em></h2>
      <p class="holiday__text">We're spine-ding the holidays with family and will be back at the crack of dawn on <strong>Monday, 4 January</strong>. You can still book online or WhatsApp us for 4 January onwards.</p>
      <div class="holiday__actions">
        <a href="${bookHref}" class="btn btn--primary">Book online</a>
        <a href="${wa}" class="btn btn--ghost" target="_blank" rel="noopener">Send us a WhatsApp</a>
      </div>
    </div>`;
  document.body.appendChild(wrap);

  // Hide now, remove after the tap has finished: mobile Safari can drop a link's
  // action if the link is taken out of the page while its tap is being handled
  let closed = false;
  const close = () => {
    closed = true;
    wrap.classList.remove('is-visible');
    wrap.style.pointerEvents = 'none';
    setTimeout(() => wrap.remove(), 300);
    document.removeEventListener('keydown', onKey);
    try { localStorage.setItem(KEY, '1'); } catch (e) {}
  };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  wrap.addEventListener('click', (e) => { if (e.target === wrap || e.target.closest('.holiday__close, .holiday__actions a')) close(); });
  // Reveal once the web fonts are in (max 1 s), so the text doesn't flash in the fallback font first
  let shown = false;
  const show = () => {
    if (shown || closed) return;
    shown = true;
    wrap.classList.add('is-visible');
    // Keyboard users start on the Book button; skipped on touch screens, where it can swallow the first tap
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      wrap.querySelector('.holiday__actions .btn--primary').focus({ preventScroll: true });
    }
  };
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(show);
  setTimeout(show, 1000);
})();

/* ── Scroll progress bar ── */
const progressBar = document.createElement('div');
progressBar.id = 'scroll-progress';
progressBar.style.cssText = `
  position:fixed;top:0;left:0;height:3px;width:0%;
  background:var(--gold);z-index:200;
  transition:width .1s linear;
  pointer-events:none;
`;
document.body.prepend(progressBar);

window.addEventListener('scroll', () => {
  const scrolled = window.scrollY;
  const total    = document.documentElement.scrollHeight - window.innerHeight;
  progressBar.style.width = total > 0 ? `${(scrolled / total) * 100}%` : '0%';
}, { passive: true });

/* ── Nav scroll shadow ── */
const nav = document.getElementById('nav');
window.addEventListener('scroll', () => {
  nav.classList.toggle('scrolled', window.scrollY > 10);
}, { passive: true });

/* ── Mobile menu ── */
const toggle   = document.getElementById('navToggle');
const navLinks = document.getElementById('navLinks');

toggle.addEventListener('click', () => {
  const isOpen = navLinks.classList.toggle('open');
  toggle.setAttribute('aria-expanded', isOpen);
});
navLinks.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => {
    navLinks.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
  });
});
document.addEventListener('click', (e) => {
  if (!nav.contains(e.target)) {
    navLinks.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
  }
});

/* ── Smooth scroll ── */
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', (e) => {
    // Use .hash, not getAttribute('href'): the Bookem widget rewrites clicked
    // link hrefs to absolute URLs, which breaks querySelector.
    const target = anchor.hash && document.querySelector(anchor.hash);
    if (!target) return;
    e.preventDefault();
    const navH = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--nav-h'));
    // Sections carry their own top padding, so stop exactly under the nav (no strip of the section above)
    const top  = target.getBoundingClientRect().top + window.scrollY - navH;
    window.scrollTo({ top, behavior: 'smooth' });
  });
});

/* ── Active nav link ── */
const navAnchors = document.querySelectorAll('.nav__links a[href^="#"]');
const sections   = document.querySelectorAll('section[id]');
const activeStyle = document.createElement('style');
activeStyle.textContent = `.nav__links a.active{color:var(--sage)}`;
document.head.appendChild(activeStyle);

window.addEventListener('scroll', () => {
  const scrollY = window.scrollY + 100;
  sections.forEach(section => {
    const top    = section.offsetTop;
    const bottom = top + section.offsetHeight;
    if (scrollY >= top && scrollY < bottom) {
      const id = section.getAttribute('id');
      navAnchors.forEach(a => {
        a.classList.toggle('active', a.hash === `#${id}`);
      });
    }
  });
}, { passive: true });

/* ── Scroll-triggered animations ── */
if ('IntersectionObserver' in window && !reducedMotion) {

  // Inject animation styles
  const animStyle = document.createElement('style');
  animStyle.textContent = `
    /* Fade up — default for most elements */
    .anim-fade-up {
      opacity: 0;
      transform: translateY(32px);
      transition: opacity 0.6s cubic-bezier(.22,1,.36,1),
                  transform 0.6s cubic-bezier(.22,1,.36,1);
    }
    .anim-fade-up.visible { opacity: 1; transform: translateY(0); }

    /* Fade in — for images */
    .anim-fade-in {
      opacity: 0;
      transition: opacity 0.8s ease;
    }
    .anim-fade-in.visible { opacity: 1; }

    /* Scale up — for hero image */
    .anim-scale {
      opacity: 0;
      transform: scale(0.96);
      transition: opacity 0.8s ease, transform 0.8s cubic-bezier(.22,1,.36,1);
    }
    .anim-scale.visible { opacity: 1; transform: scale(1); }

    /* Slide in from left */
    .anim-slide-left {
      opacity: 0;
      transform: translateX(-32px);
      transition: opacity 0.7s cubic-bezier(.22,1,.36,1),
                  transform 0.7s cubic-bezier(.22,1,.36,1);
    }
    .anim-slide-left.visible { opacity: 1; transform: translateX(0); }

    /* Slide in from right */
    .anim-slide-right {
      opacity: 0;
      transform: translateX(32px);
      transition: opacity 0.7s cubic-bezier(.22,1,.36,1),
                  transform 0.7s cubic-bezier(.22,1,.36,1);
    }
    .anim-slide-right.visible { opacity: 1; transform: translateX(0); }

    /* Section headings — fade up with slight scale */
    .anim-heading {
      opacity: 0;
      transform: translateY(20px);
      transition: opacity 0.7s ease, transform 0.7s cubic-bezier(.22,1,.36,1);
    }
    .anim-heading.visible { opacity: 1; transform: translateY(0); }

    /* Stagger delays for grids */
    .stagger-1 { transition-delay: 0ms !important; }
    .stagger-2 { transition-delay: 80ms !important; }
    .stagger-3 { transition-delay: 160ms !important; }
    .stagger-4 { transition-delay: 240ms !important; }
    .stagger-5 { transition-delay: 320ms !important; }
    .stagger-6 { transition-delay: 400ms !important; }
  `;
  document.head.appendChild(animStyle);

  // Helper: add class and observe
  function animateEl(selector, animClass, stagger = false) {
    const els = document.querySelectorAll(selector);
    els.forEach((el, i) => {
      el.classList.add(animClass);
      if (stagger) {
        el.classList.add(`stagger-${(i % 6) + 1}`);
      }
      observer.observe(el);
    });
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

  // Hero image — scale in
  animateEl('.hero__frame', 'anim-scale');

  // Hero content — fade up
  animateEl('.hero__eyebrow', 'anim-fade-up');
  animateEl('.hero__heading', 'anim-heading');
  animateEl('.hero__sub',     'anim-fade-up');
  animateEl('.hero__actions', 'anim-fade-up');
  animateEl('.hero__trust',   'anim-fade-up');

  // Section headings
  document.querySelectorAll('.section__eyebrow, .section__heading, .section__sub').forEach(el => {
    el.classList.add('anim-heading');
    observer.observe(el);
  });

  // About — image from left, content from right
  animateEl('.about__image-wrap',  'anim-slide-left');
  animateEl('.about__lead',        'anim-fade-up');
  animateEl('.about__value',       'anim-fade-up', true);

  // Service cards — staggered
  animateEl('.service-card', 'anim-fade-up', true);

  // Condition pills — staggered
  animateEl('.condition-pill', 'anim-fade-up', true);
  animateEl('.condition-card', 'anim-fade-up', true);

  // Why items — staggered
  animateEl('.why__item', 'anim-fade-up', true);

  // Pricing cards — staggered
  animateEl('.pricing-card', 'anim-scale', true);

  // Testimonials — staggered
  animateEl('.testimonial-card', 'anim-fade-up', true);

  // FAQ items
  animateEl('.faq__item', 'anim-fade-up', true);

  // Contact details
  animateEl('.contact__detail', 'anim-fade-up', true);
  animateEl('.map-placeholder, .contact__map', 'anim-slide-right');

  // Condition pages
  animateEl('.breadcrumb, .page-hero__lead, .page-hero__actions, .page-facts', 'anim-fade-up', true);
  animateEl('.page-hero__heading', 'anim-heading');
  animateEl('.page-hero__media', 'anim-slide-right');
  animateEl('.check-list li', 'anim-fade-up', true);
  animateEl('.cause, .treat', 'anim-fade-up', true);
  animateEl('.steps li', 'anim-slide-left', true);
  animateEl('.page-review', 'anim-fade-up');
  animateEl('.cta-band__inner', 'anim-fade-up');
}

/* ── Button ripple effect ── */
document.querySelectorAll('.btn').forEach(btn => {
  btn.style.position = 'relative';
  btn.style.overflow = 'hidden';

  btn.addEventListener('click', function(e) {
    if (reducedMotion) return;
    const rect   = this.getBoundingClientRect();
    const x      = e.clientX - rect.left;
    const y      = e.clientY - rect.top;
    const ripple = document.createElement('span');
    const size   = Math.max(rect.width, rect.height) * 2;

    ripple.style.cssText = `
      position:absolute;
      width:${size}px;height:${size}px;
      left:${x - size/2}px;top:${y - size/2}px;
      background:rgba(255,255,255,0.25);
      border-radius:50%;
      transform:scale(0);
      animation:ripple-anim 0.5s ease-out forwards;
      pointer-events:none;
    `;
    this.appendChild(ripple);
    setTimeout(() => ripple.remove(), 600);
  });
});

// Ripple keyframe
const rippleStyle = document.createElement('style');
rippleStyle.textContent = `@keyframes ripple-anim { to { transform:scale(1); opacity:0; } }`;
document.head.appendChild(rippleStyle);

/* ── Card hover enhancement — image zoom on about photo ── */
if (!reducedMotion) {
  const aboutImg = document.querySelector('.about__image');
  if (aboutImg) {
    aboutImg.style.transition = 'transform 0.6s cubic-bezier(.22,1,.36,1)';
    aboutImg.closest('.about__image-wrap').addEventListener('mouseenter', () => {
      aboutImg.style.transform = 'scale(1.03)';
    });
    aboutImg.closest('.about__image-wrap').addEventListener('mouseleave', () => {
      aboutImg.style.transform = 'scale(1)';
    });
  }
}

/* ── Sticky Book Now ── */
if ('IntersectionObserver' in window) {
  const mobileBar  = document.querySelector('.book-sticky-mobile');
  const desktopBtn = document.querySelector('.book-sticky-desktop');

  // Watch ALL buttons linking to #book (excluding footer and sticky itself)
  const allBookBtns = [...document.querySelectorAll('a[href="#book"], a[href="/#book"]')]
    .filter(el => !el.closest('.footer') && !el.classList.contains('book-sticky-desktop') && !el.closest('.book-sticky-mobile') && !el.closest('.nav__links'));

  const watchTargets = [
    ...allBookBtns,
    document.querySelector('#book')
  ].filter(Boolean);

  // Use a Set instead of a counter — immune to multi-entry desync bugs
  const visibleSet = new Set();

  const bookObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) visibleSet.add(entry.target);
      else visibleSet.delete(entry.target);
    });
    const hide = visibleSet.size > 0;
    if (mobileBar) mobileBar.classList.toggle('hidden', hide);
  }, { threshold: 0.15 });

  watchTargets.forEach(el => bookObserver.observe(el));

  // Desktop pill stays hidden while the hero's own Book button is on screen
  const heroBookBtn = document.querySelector('.hero__actions .btn--primary');
  if (desktopBtn && heroBookBtn) {
    new IntersectionObserver(([entry]) => {
      desktopBtn.classList.toggle('in-hero', entry.isIntersecting);
    }).observe(heroBookBtn);
  }
}

/* ── Bookem widget: load only when the booking section gets close ──
   The widget pulls in ~1.5 MB (Stripe, reCAPTCHA), so it waits until the
   visitor scrolls near #book or taps a Book link. */
const bookemWidget = document.querySelector('bookem-widget');
if (bookemWidget) {
  let bookemLoaded = false;
  const loadBookem = () => {
    if (bookemLoaded) return;
    bookemLoaded = true;
    const s = document.createElement('script');
    s.src = 'https://embed.bookem.com/embed.js';
    document.body.appendChild(s);
  };
  if ('IntersectionObserver' in window) {
    const bookemObserver = new IntersectionObserver((entries) => {
      if (entries.some(e => e.isIntersecting)) {
        bookemObserver.disconnect();
        loadBookem();
      }
    }, { rootMargin: '1200px 0px' });
    bookemObserver.observe(bookemWidget);
  } else {
    loadBookem();
  }
  document.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (a && a.hash === '#book') loadBookem();
  }, true);
}
