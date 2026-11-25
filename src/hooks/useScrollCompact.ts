import { useEffect, useState } from 'react';

/** True while the user scrolls down (tab bar minimises), false when scrolling up or near the top. */
export function useScrollCompact(threshold = 80) {
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    let lastY = window.scrollY;
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const y = window.scrollY;
        if (y < threshold) setCompact(false);
        else if (Math.abs(y - lastY) > 8) setCompact(y > lastY);
        lastY = y;
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    };
  }, [threshold]);
  return compact;
}
