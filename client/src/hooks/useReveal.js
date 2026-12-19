import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Scroll-reveal for `.reveal` elements, replacing the `public/js` behaviour of
 * the old EJS app with an IntersectionObserver.
 *
 * The stylesheet hides `.js .reveal` (opacity 0) until a `.reveal` element also
 * carries `is-visible`. Because pages render their content after their data
 * fetches resolve, a single run on mount is not enough: this hook also re-scans
 * whenever the DOM changes and guarantees content is never left hidden.
 *
 * Call it once in the shared layout so every page is covered.
 */
export default function useReveal() {
  const location = useLocation();

  useEffect(() => {
    const prefersReducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const revealAll = () => {
      document.querySelectorAll('.reveal:not(.is-visible)').forEach((el) => {
        el.classList.add('is-visible');
      });
    };

    const supportsObserver = 'IntersectionObserver' in window;

    // Reduced motion, or no IntersectionObserver: show everything immediately.
    if (prefersReducedMotion || !supportsObserver) {
      revealAll();
    }

    let observer = null;
    if (supportsObserver && !prefersReducedMotion) {
      observer = new IntersectionObserver(
        (entries, obs) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              obs.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12 }
      );
    }

    // Observe every `.reveal` element that is still hidden. `observe()` is a
    // no-op for elements already observed, so this is safe to run repeatedly.
    const observePending = () => {
      document.querySelectorAll('.reveal:not(.is-visible)').forEach((el) => {
        if (observer) {
          observer.observe(el);
        } else {
          el.classList.add('is-visible');
        }
      });
    };

    observePending();

    // Catch elements rendered later (e.g. Home after its data loads).
    const mutationObserver = new MutationObserver(observePending);
    mutationObserver.observe(document.body, { childList: true, subtree: true });

    // Failsafe: never leave content hidden if the observer never fires.
    const failsafe = window.setTimeout(revealAll, 1000);

    return () => {
      if (observer) observer.disconnect();
      mutationObserver.disconnect();
      window.clearTimeout(failsafe);
    };
  }, [location.pathname]);
}
