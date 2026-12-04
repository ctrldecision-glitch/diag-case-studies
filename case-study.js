// Original CTRLSEQ Navbar with case-study-only scroll hysteresis.
(() => {
  const navbar = document.querySelector('.diag-navbar');
  const setIsHidden = hidden => navbar.classList.toggle('is-hidden', hidden);
  let lastY = Math.max(0, window.scrollY);
  let accumulatedDelta = 0;
  let direction = 0;
  let frame = 0;

  const handleScroll = () => {
    if (frame) return;
    frame = window.requestAnimationFrame(() => {
      frame = 0;
      const currentY = Math.max(0, window.scrollY);
      const delta = currentY - lastY;
      lastY = currentY;
      if (currentY <= 12) {
        direction = 0;
        accumulatedDelta = 0;
        setIsHidden(false);
        return;
      }
      if (Math.abs(delta) < 1) return;
      const nextDirection = Math.sign(delta);
      if (nextDirection !== direction) {
        direction = nextDirection;
        accumulatedDelta = 0;
      }
      accumulatedDelta += Math.abs(delta);
      const threshold = nextDirection > 0 ? 32 : 24;
      if (accumulatedDelta < threshold) return;
      accumulatedDelta = 0;
      if (nextDirection > 0) {
        if (currentY > 96) setIsHidden(true);
      } else {
        setIsHidden(false);
      }
    });
  };
  window.addEventListener('scroll', handleScroll, { passive: true });
  navbar.querySelector('a').addEventListener('click', event => {
    event.preventDefault();
    setIsHidden(false);
    const hero = document.querySelector('.diag-signal-hero');
    const navbarHeight = navbar.getBoundingClientRect().height;
    const targetTop = hero
      ? Math.max(0, window.scrollY + hero.getBoundingClientRect().top - navbarHeight)
      : 0;
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'instant' : 'smooth';
    window.scrollTo({ top: targetTop, behavior });
  });

  // Promote only images actually visible at startup. Inactive responsive images
  // stay lazy, so mobile visitors never download the desktop artwork.
  const prioritizeVisibleArtwork = () => {
    document.querySelectorAll('.pricing-image img').forEach(image => {
      if (getComputedStyle(image).display === 'none') return;
      const box = image.getBoundingClientRect();
      if (box.top < innerHeight && box.bottom > 0) {
        image.fetchPriority = 'high';
        image.loading = 'eager';
      }
    });
  };
  prioritizeVisibleArtwork();
  window.addEventListener('resize', prioritizeVisibleArtwork, { passive: true });
})();
