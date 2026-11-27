import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';

/**
 * Full-bleed background that crossfades between colours by stacking layers
 * and fading the newest one in (opacity only, so it stays on the compositor).
 */
export default function Backdrop({ color, duration = 0.6 }) {
  const id = useRef(0);
  const [layers, setLayers] = useState(() => [{ id: 0, color }]);

  useEffect(() => {
    setLayers((ls) => (ls[ls.length - 1].color === color ? ls : [...ls, { id: ++id.current, color }]));
  }, [color]);

  const settle = (layerId) =>
    setLayers((ls) => {
      const i = ls.findIndex((l) => l.id === layerId);
      return i > 0 ? ls.slice(i) : ls;
    });

  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      {layers.map((l, i) => (
        <motion.div
          key={l.id}
          className="absolute inset-0"
          style={{ backgroundColor: l.color }}
          initial={{ opacity: i === 0 ? 1 : 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration, ease: [0.22, 1, 0.36, 1] }}
          onAnimationComplete={() => settle(l.id)}
        />
      ))}
    </div>
  );
}
