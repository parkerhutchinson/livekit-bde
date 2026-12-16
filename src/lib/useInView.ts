'use client';

import { useEffect, useState, type RefObject } from 'react';

/**
 * Whether any part of the element is on screen. Starts as `false`. Use it to stop work
 * nobody can see.
 *
 * @example
 * const ref = useRef<HTMLDivElement>(null);
 * const inView = useInView(ref);
 */
export function useInView(ref: RefObject<Element | null>) {
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting));
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);

  return inView;
}
