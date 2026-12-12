// ===========================
// Navigation
// ===========================
const navbar    = document.getElementById('navbar');
const navToggle = document.getElementById('navToggle');
const navMenu   = document.getElementById('navMenu');
const navLinks  = navMenu.querySelectorAll('a');
const mobileNav = window.matchMedia('(max-width: 860px)');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
// Position the menu below the actual sticky header, including wrapped text.
function syncNavHeight() {
    navbar.style.setProperty('--nav-height', `${navbar.offsetHeight}px`);
}
syncNavHeight();
if ('ResizeObserver' in window) new ResizeObserver(syncNavHeight).observe(navbar);
else window.addEventListener('resize', syncNavHeight);
function closeMobileNav(restoreFocus = false) {
    navMenu.classList.remove('active');
    navToggle.setAttribute('aria-expanded', 'false');
    closeAllDropdowns();
    if (restoreFocus && mobileNav.matches) navToggle.focus();
}

window.addEventListener('scroll', () => {
    navbar.classList.toggle('scrolled', window.scrollY > 50);
}, { passive: true });

navToggle.addEventListener('click', () => {
    const open = navMenu.classList.toggle('active');
    navToggle.setAttribute('aria-expanded', String(open));
    if (!open) closeAllDropdowns();
});

navLinks.forEach(link => link.addEventListener('click', () => {
    closeMobileNav(mobileNav.matches && link.target === '_blank');
}));
mobileNav.addEventListener('change', () => closeMobileNav());

document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !event.defaultPrevented && navMenu.classList.contains('active')) {
        closeMobileNav(true);
    }
});

// ===========================
// Dropdown Navigation
// ===========================
const dropdownToggles = document.querySelectorAll('.nav-dropdown-toggle');
const dropdownItems = document.querySelectorAll('.nav-item-dropdown');

dropdownToggles.forEach(toggle => {
    toggle.addEventListener('click', (e) => {
        e.preventDefault();
        const parent = toggle.closest('.nav-item-dropdown');
        const isOpen = toggle.getAttribute('aria-expanded') === 'true';
        closeAllDropdowns();
        if (!isOpen) {
            parent.classList.add('active');
            toggle.setAttribute('aria-expanded', 'true');
            parent.querySelector('.nav-dropdown').classList.add('active');
        }
    });

    toggle.addEventListener('keydown', (e) => {
        const parent = toggle.closest('.nav-item-dropdown');
        const dropdown = parent.querySelector('.nav-dropdown');
        const links = dropdown.querySelectorAll('a');

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            const isOpen = toggle.getAttribute('aria-expanded') === 'true';
            if (!isOpen) {
                closeAllDropdowns();
                parent.classList.add('active');
                toggle.setAttribute('aria-expanded', 'true');
                dropdown.classList.add('active');
            }
            if (links.length > 0) links[0].focus();
        } else if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
            e.preventDefault();
            closeAllDropdowns();
            toggle.focus();
        }
    });
});

document.querySelectorAll('.nav-dropdown-link').forEach(link => {
    link.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            e.preventDefault();
            closeAllDropdowns();
            const toggle = link.closest('.nav-item-dropdown').querySelector('.nav-dropdown-toggle');
            toggle.focus();
        }
    });

});

function closeAllDropdowns() {
    dropdownItems.forEach(item => {
        item.classList.remove('active');
        const toggle = item.querySelector('.nav-dropdown-toggle');
        const dropdown = item.querySelector('.nav-dropdown');
        toggle.setAttribute('aria-expanded', 'false');
        dropdown.classList.remove('active');
    });
}

document.addEventListener('click', (e) => {
    if (!e.target.closest('.nav-item-dropdown') && !e.target.closest('.nav-dropdown-toggle')) {
        closeAllDropdowns();
    }
});

// Native fragment navigation preserves keyboard focus, URL history and
// browser accessibility behavior. CSS handles sticky-header offsets.
document.querySelectorAll('a[href="#main-content"]').forEach(anchor => {
    anchor.addEventListener('click', () => {
        const target = document.getElementById('main-content');
        if (target) target.focus({ preventScroll: true });
    });
});

// ===========================
// Homepage Chart, Reveal & Counter Animations
// ===========================
(function(){
  var root = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var trend = document.getElementById('trend');
  if (trend && trend.getTotalLength) {
    trend.style.setProperty('--len', Math.ceil(trend.getTotalLength()));
  }

  if (reduce || !('IntersectionObserver' in window)) return;
  root.classList.add('motion');

  // Section reveal: only items still below the fold start hidden, so the first view is always complete.
  var items = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  var vh = window.innerHeight;
  items.forEach(function(el){
    if (el.getBoundingClientRect().top > vh) el.classList.add('pending');
  });
  var cards = document.querySelectorAll('.card.reveal');
  Array.prototype.forEach.call(cards, function(c, i){
    c.style.transitionDelay = (i * 100) + 'ms';
  });
  var io = new IntersectionObserver(function(entries){
    entries.forEach(function(e){
      if (e.isIntersecting){
        e.target.classList.remove('pending');
        e.target.classList.add('active');
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.15 });
  items.forEach(function(el){
    if (el.classList.contains('pending')) io.observe(el);
    else el.classList.add('active');
  });

  // Count up once when the number scrolls into view.
  var counters = document.querySelectorAll('.count');
  var co = new IntersectionObserver(function(entries){
    entries.forEach(function(e){
      if (!e.isIntersecting) return;
      co.unobserve(e.target);
      var el = e.target, to = +el.getAttribute('data-to'), start = null, dur = 1200;
      function step(t){
        if (start === null) start = t;
        var p = Math.min((t - start) / dur, 1);
        el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      }
      el.textContent = '0';
      requestAnimationFrame(step);
    });
  }, { threshold: 0.6 });
  Array.prototype.forEach.call(counters, function(c){ co.observe(c); });
})();

// ===========================
// Counter Animation
// ===========================
function animateCounter(el) {
    const target = parseInt(el.dataset.target, 10);
    const suffix = el.dataset.suffix || '';
    if (isNaN(target)) return;

    const duration = 1800;
    const start = performance.now();

    function update(now) {
        const progress = Math.min((now - start) / duration, 1);
        const eased    = 1 - Math.pow(1 - progress, 3);
        el.textContent = Math.round(eased * target) + suffix;
        if (progress < 1) requestAnimationFrame(update);
    }
    requestAnimationFrame(update);
}

// Observe the metrics strip (new dashboard counters)
const metricsStrip = document.querySelector('.metrics-strip');
if (metricsStrip && !reducedMotion.matches && 'IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.querySelectorAll('.metric-number[data-target]').forEach(animateCounter);
            }
        });
    }, { threshold: 0.4 }).observe(metricsStrip);
}

// ===========================
// Project Filter Tabs
// ===========================
const filterBtns   = document.querySelectorAll('.filter-btn');
const projectCards = document.querySelectorAll('.project-card');

filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        filterBtns.forEach(b => {
            b.classList.toggle('active', b === btn);
            b.setAttribute('aria-pressed', String(b === btn));
        });

        const filter = btn.dataset.filter;
        projectCards.forEach(card => {
            const categories = (card.dataset.category || '').toLowerCase().split(/\s+/);
            const matches = filter === 'all' || categories.includes(filter.toLowerCase());
            card.classList.toggle('hidden', !matches);
        });
    });
});

// ===========================
// Read More / Less (Publications)
// ===========================
document.querySelectorAll('.read-more-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        const fullDetails = btn.previousElementSibling;
        if (!fullDetails) return;
        const summary = fullDetails.previousElementSibling;
        const isCollapsed = fullDetails.classList.contains('collapsed');
        fullDetails.classList.toggle('collapsed', !isCollapsed);
        fullDetails.classList.toggle('expanded', isCollapsed);
        if (summary && summary.classList.contains('pub-summary')) {
            summary.style.display = isCollapsed ? 'none' : '';
        }
        btn.textContent = isCollapsed ? 'Read less ▴' : 'Read more ▾';
        btn.setAttribute('aria-expanded', isCollapsed ? 'true' : 'false');
    });
});

// ===========================
// Accessible Book Card Flip
// ===========================
document.querySelectorAll('.book-flip-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const card = btn.closest('.flip-card');
        if (card) card.classList.add('flipped');
    });
});

document.querySelectorAll('.book-flip-back-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const card = btn.closest('.flip-card');
        if (card) card.classList.remove('flipped');
    });
});

// ===========================
// Timeline hover
// ===========================
document.querySelectorAll('.timeline-item').forEach(item => {
    const marker = item.querySelector('.timeline-marker');
    if (!marker) return;
    item.addEventListener('mouseenter', () => marker.style.transform = 'scale(1.3)');
    item.addEventListener('mouseleave', () => marker.style.transform = '');
});

// ===========================
// Footer Year
// ===========================
const footerYear = document.getElementById('footer-year');
if (footerYear) footerYear.textContent = new Date().getFullYear();

