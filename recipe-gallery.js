(() => {
  const strip = document.querySelector('.recipe-strip');
  const control = document.querySelector('.recipe-motion');
  const cards = Array.from(strip.children);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let playing = !motion.matches;
  let visible = false;
  let touching = false;
  let resumeAfter = 0;
  let cycle = 0;
  let position = 0;
  let lastWrite = 0;
  let previousTime = 0;

  // The central six cards remain the only keyboard and screen-reader targets.
  function copyCards() {
    return cards.map(card => {
      const copy = card.cloneNode(true);
      copy.setAttribute('aria-hidden', 'true');
      const button = copy.querySelector('button');
      button.tabIndex = -1;
      button.addEventListener('click', () => card.querySelector('button').click());
      return copy;
    });
  }
  strip.prepend(...copyCards());
  strip.append(...copyCards());

  function reposition(value) {
    position = value;
    strip.scrollLeft = position;
    lastWrite = strip.scrollLeft;
  }
  function measure() {
    const phase = cycle ? strip.scrollLeft / cycle : 1;
    cycle = cards[0].getBoundingClientRect().left - strip.firstElementChild.getBoundingClientRect().left;
    reposition(cycle * phase);
  }
  measure();
  new ResizeObserver(measure).observe(strip);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }).observe(strip);

  function updateControl() {
    control.textContent = playing ? 'Bildlauf pausieren' : 'Bildlauf starten';
  }
  control.hidden = false;
  updateControl();
  control.addEventListener('click', () => {
    playing = !playing;
    updateControl();
  });
  motion.addEventListener('change', () => {
    playing = !motion.matches;
    updateControl();
  });

  strip.addEventListener('touchstart', () => { touching = true; }, { passive: true });
  function release() {
    touching = false;
    resumeAfter = performance.now() + 1000;
  }
  strip.addEventListener('touchend', release, { passive: true });
  strip.addEventListener('touchcancel', release, { passive: true });
  strip.addEventListener('wheel', release, { passive: true });

  function animate(now) {
    const elapsed = Math.min(now - previousTime, 50);
    previousTime = now;
    if (visible && cycle) {
      if (Math.abs(strip.scrollLeft - lastWrite) > 0.1) {
        position = lastWrite = strip.scrollLeft;
        resumeAfter = now + 650;
      }
      const reading = document.querySelector('dialog[open]') || strip.querySelector(':focus-visible');
      if (playing && !touching && !reading && now >= resumeAfter) {
        position -= elapsed * 0.032;
      }
      if (!touching) {
        // Equivalent positions in adjacent copies have exactly the same pixels.
        if (position < cycle * 0.5) position += cycle;
        if (position >= cycle * 1.5) position -= cycle;
        if (Math.abs(position - strip.scrollLeft) >= 0.5) reposition(position);
      }
    }
    requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
})();
