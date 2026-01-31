const navbar = document.querySelector(".navbar");

function setNavbarOpacityFromScroll(scrollY) {
  const limit = window.innerHeight || 800;
  const ratio = Math.max(0, Math.min(1, scrollY / limit));
  const opacity = Math.max(0, 1 - ratio);
  navbar.style.opacity = opacity;
  navbar.style.pointerEvents = opacity <= 0.03 ? 'none' : 'auto';
}

window.addEventListener("scroll", () => {
  setNavbarOpacityFromScroll(window.scrollY);
});

document.addEventListener('DOMContentLoaded', () => {
  const scrollContainer = document.querySelector('[data-scroll-container]');
  const isTouchDevice = (('ontouchstart' in window) || (navigator.maxTouchPoints && navigator.maxTouchPoints > 0));
  if (isTouchDevice) {
    return;
  }

  if (!scrollContainer || typeof LocomotiveScroll === 'undefined') {
    return;
  }

  const locoScroll = new LocomotiveScroll({
    el: scrollContainer,
    smooth: true,
    multiplier: 1,
    tablet: { smooth: true },
    smartphone: { smooth: true }
  });

  if (typeof locoScroll.on === 'function') {
    locoScroll.on('scroll', (obj) => {
      const y = obj && obj.scroll && typeof obj.scroll.y === 'number' ? obj.scroll.y : 0;
      setNavbarOpacityFromScroll(y);
    });
  }

  const sections = Array.from(document.querySelectorAll('section[data-scroll-section]'));
  if (!sections.length) return;

  let isSnapping = false;
  let ready = false;
  let lastWheelTime = 0;
  const SNAP_TIMEOUT = 900;

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  function snapTo(index) {
    index = clamp(index, 0, sections.length - 1);
    isSnapping = true;
    locoScroll.scrollTo(sections[index], { offset: 0, duration: 700, easing: [0.25, 0.0, 0.35, 1.0] });
    lastWheelTime = Date.now();
    setTimeout(() => { isSnapping = false; }, SNAP_TIMEOUT);
  }

  function currentSectionIndex() {
    const scrollY = locoScroll.scroll && locoScroll.scroll.instance ? locoScroll.scroll.instance.scroll.y : 0;
    let closest = 0;
    let minDist = Infinity;
    sections.forEach((sec, i) => {
      const top = sec.offsetTop || 0;
      const dist = Math.abs(top - scrollY);
      if (dist < minDist) { minDist = dist; closest = i; }
    });
    return closest;
  }

  const wheelHandler = (e) => {
    if (isSnapping) {
      e.preventDefault();
      return;
    }

    if (!ready) {
      e.preventDefault();
      return;
    }

    if (Math.abs(e.deltaY) < 8) return;

    e.preventDefault();
    const dir = e.deltaY > 0 ? 1 : -1;
    const idx = currentSectionIndex();
    const target = clamp(idx + dir, 0, sections.length - 1);
    if (target !== idx) snapTo(target);
  };

  scrollContainer.addEventListener('wheel', wheelHandler, { passive: false });

  let touchStartY = null;
  scrollContainer.addEventListener('touchstart', (e) => { touchStartY = e.touches[0].clientY; }, { passive: true });
  scrollContainer.addEventListener('touchend', (e) => {
    if (isSnapping || touchStartY === null || !ready) return;
    const touchEndY = (e.changedTouches && e.changedTouches[0]) ? e.changedTouches[0].clientY : null;
    if (touchEndY === null) return;
    const delta = touchStartY - touchEndY;
    if (Math.abs(delta) < 40) return;
    const dir = delta > 0 ? 1 : -1;
    const idx = currentSectionIndex();
    const target = clamp(idx + dir, 0, sections.length - 1);
    if (target !== idx) snapTo(target);
    touchStartY = null;
  }, { passive: true });

  window.addEventListener('keydown', (e) => {
    if (isSnapping || !ready) return;
    const idx = currentSectionIndex();
    if (e.key === 'ArrowDown' || e.key === 'PageDown' || e.key === ' ') {
      e.preventDefault(); snapTo(clamp(idx + 1, 0, sections.length - 1));
    } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
      e.preventDefault(); snapTo(clamp(idx - 1, 0, sections.length - 1));
    }
  }, { passive: false });

  document.querySelectorAll('.navbar a[href^="#"]').forEach(a => {
    a.addEventListener('click', (ev) => {
      const href = a.getAttribute('href');
      if (!href || !href.startsWith('#')) return;
      const id = href.slice(1);
      const target = document.getElementById(id);
      if (target) {
        ev.preventDefault();
        locoScroll.scrollTo(target, { offset: 0, duration: 700, easing: [0.25,0,0.35,1.0] });
      }
    });
  });

  locoScroll.update();
  setTimeout(() => { ready = true; }, 120);

  window.addEventListener('resize', () => locoScroll.update());
});