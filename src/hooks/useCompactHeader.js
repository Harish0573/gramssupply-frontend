import { useEffect, useState } from 'react';
export default function useCompactHeader() {
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    let previous = Math.max(0, window.scrollY), distance = 0, frame = 0;
    let collapsed = false;
    const update = () => {
      frame = 0;
      const y = Math.max(0, window.scrollY), delta = y - previous;
      previous = y;
      if (delta && Math.sign(delta) !== Math.sign(distance)) distance = 0;
      distance += delta;
      let next = collapsed;
      if (y < 32) next = false;
      else if (y > 90 && distance > 18) next = true;
      else if (distance < -24) next = false;
      if (next !== collapsed) { collapsed = next; distance = 0; setCompact(next); }
    };
    const scroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    window.addEventListener('scroll', scroll, { passive: true });
    return () => { window.removeEventListener('scroll', scroll); cancelAnimationFrame(frame); };
  }, []);
  return compact;
}
