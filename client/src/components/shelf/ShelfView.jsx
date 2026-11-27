import { AnimatePresence, motion } from 'framer-motion';
import { useSelected, useShop } from '../../store/useShop.js';
import StoreQR from '../StoreQR.jsx';
import MorphIn from '../MorphIn.jsx';
import RecordStage from './RecordStage.jsx';
import RecordInfo from './RecordInfo.jsx';
import SpineRail from './SpineRail.jsx';

export default function ShelfView() {
  const record = useSelected();
  const currency = useShop((s) => s.store.currency);
  if (!record) return null;

  return (
    // Geometry lives in index.css (.shelf, .shelf-stage, .shelf-info) per breakpoint.
    <div className="shelf absolute inset-0">
      <section aria-label="Now showing" className="shelf-top relative">
        {/* On a phone you're already holding the device the QR would open. */}
        <MorphIn delay={0.4} className="absolute top-[76px] left-10 z-20 max-desk:hidden">
          <StoreQR slug={record.slug} />
        </MorphIn>

        <RecordStage record={record} />

        <MorphIn delay={0.45} y={14} className="shelf-info z-20">
          <AnimatePresence initial={false} mode="popLayout">
            <motion.div
              key={record.slug}
              aria-live="polite"
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0, transition: { delay: 0.12, duration: 0.5, ease: [0.22, 1, 0.36, 1] } }}
              exit={{ opacity: 0, y: -10, transition: { duration: 0.2 } }}
            >
              <RecordInfo record={record} currency={currency} />
            </motion.div>
          </AnimatePresence>
        </MorphIn>
      </section>

      <SpineRail />
    </div>
  );
}
