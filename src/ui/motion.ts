const TRANSITION_EASING = 'cubic-bezier(0.2, 0, 0, 1)';

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function animateCardEntrance(card: HTMLElement): void {
  if (prefersReducedMotion()) return;
  card.animate(
    [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }],
    { duration: 520, easing: TRANSITION_EASING },
  );
}

/** Smoothly reveals updated result sections inside the card. */
export function animateResultReveal(container: HTMLElement): void {
  if (prefersReducedMotion()) return;
  [...container.children].forEach((child, index) => {
    (child as HTMLElement).animate(
      [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }],
      { duration: 360, delay: index * 30, easing: TRANSITION_EASING, fill: 'backwards' },
    );
  });
}
