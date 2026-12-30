import { useCallback, useEffect, useState } from "react";

/**
 * Measures an element's content width using a callback ref + ResizeObserver + window resize fallback.
 * Unlike a static useRef effect, this attaches reliably when the container mounts conditionally
 * (e.g., after LoginView transitions to the dashboard) and ignores transient 0px widths.
 */
export function useElementWidth() {
  const [node, setNode] = useState<HTMLElement | null>(null);
  const [width, setWidth] = useState<number>(0);

  const measure = useCallback((el: HTMLElement | null) => {
    if (!el) return;
    const style = window.getComputedStyle(el);
    const padX =
      (parseFloat(style.paddingLeft) || 0) + (parseFloat(style.paddingRight) || 0);
    const boundedClientWidth = Math.min(el.clientWidth, window.innerWidth);
    const next = Math.round(boundedClientWidth - padX);
    if (next > 0) {
      setWidth((prev) => (prev === next ? prev : next));
    }
  }, []);

  useEffect(() => {
    if (!node) return;
    measure(node);

    let rafId: number | null = null;
    const scheduleMeasure = () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        rafId = null;
        measure(node);
      });
    };

    const observer =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(scheduleMeasure) : null;
    observer?.observe(node);
    window.addEventListener("resize", scheduleMeasure);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      observer?.disconnect();
      window.removeEventListener("resize", scheduleMeasure);
    };
  }, [node, measure]);

  return {
    width,
    mounted: width > 0,
    containerRef: setNode,
  };
}
