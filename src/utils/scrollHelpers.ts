/**
 * Resetea instantáneamente el scroll a la parte superior (top: 0) en window,
 * documentElement, <main> y cualquier contenedor con overflow-y-auto pasado por ref.
 */
export function scrollContainersToTop(
  ...containers: Array<HTMLElement | null | undefined>
): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  const resetNow = () => {
    try {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    } catch {
      window.scrollTo(0, 0);
    }

    document.documentElement.scrollTop = 0;
    if (document.body) {
      document.body.scrollTop = 0;
    }

    const mainEl = document.querySelector('main');
    if (mainEl instanceof HTMLElement) {
      mainEl.scrollTop = 0;
      if (typeof mainEl.scrollTo === 'function') {
        try {
          mainEl.scrollTo({ top: 0, left: 0, behavior: 'auto' });
        } catch {
          mainEl.scrollTop = 0;
        }
      }
    }

    containers.forEach(el => {
      if (!el) return;
      el.scrollTop = 0;
      if (typeof el.scrollTo === 'function') {
        try {
          el.scrollTo({ top: 0, left: 0, behavior: 'auto' });
        } catch {
          el.scrollTop = 0;
        }
      }
    });
  };

  resetNow();
  if (typeof window.requestAnimationFrame === 'function') {
    window.requestAnimationFrame(() => {
      resetNow();
    });
  }
}
