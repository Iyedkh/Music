import { useState } from 'react';
import { motion } from 'framer-motion';
import { useShop } from '../store/useShop.js';

/**
 * Fades (and optionally slides) its children in when the surrounding view was
 * mounted by a Shelf ⇄ Pile switch. On a normal page load it renders as-is.
 */
export default function MorphIn({ children, delay = 0.3, x = 0, y = 0, className, style, as = 'div' }) {
  const [entering] = useState(() => useShop.getState().morph);
  const Tag = motion[as];
  return (
    <Tag
      className={className}
      style={style}
      initial={entering ? { opacity: 0, x, y } : false}
      animate={{ opacity: 1, x: 0, y: 0, transition: { delay, duration: 0.45, ease: [0.22, 1, 0.36, 1] } }}
    >
      {children}
    </Tag>
  );
}
