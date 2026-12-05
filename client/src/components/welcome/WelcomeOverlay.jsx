import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useShop } from '../../store/useShop.js';
import Flowers from './Flowers.jsx';

const SEEN_KEY = 'bc:welcomed'; // once per browser session
const NAME_KEY = 'bc:name'; // remembered to prefill next time

const read = (store, key) => {
  try {
    return window[store].getItem(key);
  } catch {
    return null;
  }
};
const write = (store, key, value) => {
  try {
    window[store].setItem(key, value);
  } catch {
    /* private mode etc.: the overlay just shows again next time */
  }
};

/** "Imen", "imen ", "IMEN", "Imèn"… all count. */
const isImen = (name) =>
  name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .trim()
    .toLowerCase() === 'imen';

const EASE = [0.22, 1, 0.36, 1];

/**
 * Opens with the shop: thanks the visitor and asks their name. Imen gets
 * flowers. Shown once per browser session; the name is kept only in this
 * browser (localStorage) to prefill the field next time.
 */
export default function WelcomeOverlay() {
  const store = useShop((s) => s.store);
  const [open, setOpen] = useState(() => read('sessionStorage', SEEN_KEY) !== '1');
  const [name, setName] = useState(() => read('localStorage', NAME_KEY) ?? '');
  const [stage, setStage] = useState('ask'); // ask | thanks | love
  const inputRef = useRef(null);
  const enterRef = useRef(null);

  useEffect(() => {
    if (open && stage === 'ask') inputRef.current?.focus();
    if (stage !== 'ask') enterRef.current?.focus();
  }, [open, stage]);

  const close = () => {
    write('sessionStorage', SEEN_KEY, '1');
    setOpen(false);
  };

  const submit = (e) => {
    e.preventDefault();
    const n = name.trim();
    if (!n) return;
    write('localStorage', NAME_KEY, n);
    setStage(isImen(n) ? 'love' : 'thanks');
  };

  // Esc skips the overlay at any step.
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  const love = stage === 'love';
  const firstName = name.trim();

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="welcome"
          role="dialog"
          aria-modal="true"
          aria-labelledby="welcome-title"
          className="fixed inset-0 z-[200] grid place-items-center overflow-hidden px-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.45 } }}
        >
          {/* backdrop: dark for everyone, rose for Imen */}
          <motion.div
            className="absolute inset-0 bg-ink/80 backdrop-blur-md"
            animate={{ opacity: love ? 0 : 1 }}
            transition={{ duration: 0.8 }}
          />
          <motion.div
            className="absolute inset-0"
            style={{ background: 'radial-gradient(ellipse at 50% 70%, #FFD6E0 0%, #FF8FAB 45%, #C9184A 100%)' }}
            initial={{ opacity: 0 }}
            animate={{ opacity: love ? 1 : 0 }}
            transition={{ duration: 0.8 }}
          />

          <AnimatePresence mode="wait">
            {stage === 'ask' && (
              <motion.form
                key="ask"
                onSubmit={submit}
                className="relative w-full max-w-md rounded-3xl bg-cream p-8 text-ink shadow-[0_30px_80px_-20px_rgba(0,0,0,.6)] max-desk:p-6"
                initial={{ opacity: 0, y: 24, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1, transition: { duration: 0.5, ease: EASE } }}
                exit={{ opacity: 0, y: -16, transition: { duration: 0.25 } }}
              >
                <div className="mb-6 flex items-center gap-2.5">
                  <svg viewBox="0 0 24 24" className="size-7" aria-hidden="true">
                    <circle cx="12" cy="12" r="11" fill="currentColor" />
                    <circle cx="12" cy="12" r="3.2" fill="none" stroke="var(--color-signal)" strokeWidth="2.4" />
                  </svg>
                  <span className="text-[20px] leading-none font-black tracking-[-0.04em] uppercase">{store.name}</span>
                </div>
                <h2 id="welcome-title" className="text-[34px] leading-[0.95] font-black tracking-[-0.04em] max-desk:text-[28px]">
                  Thanks for dropping by.
                </h2>
                <p className="mt-3 text-[15px] leading-snug opacity-75">
                  Every record here is real, with its original cover and songs to play. What should we call you?
                </p>
                <label htmlFor="welcome-name" className="mt-6 block font-mono text-[10px] tracking-[0.18em] uppercase opacity-70">
                  Your name
                </label>
                <input
                  id="welcome-name"
                  ref={inputRef}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={40}
                  autoComplete="given-name"
                  placeholder="Type your name"
                  className="mt-2 w-full rounded-xl border-2 border-ink/15 bg-white/60 px-4 py-3 text-[18px] font-semibold outline-none placeholder:font-normal placeholder:opacity-50 focus:border-ink"
                />
                <div className="mt-6 flex items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={close}
                    className="font-mono text-[11px] tracking-[0.14em] uppercase underline-offset-4 opacity-60 hover:underline"
                  >
                    Skip
                  </button>
                  <button
                    type="submit"
                    disabled={!name.trim()}
                    className="rounded-full bg-ink px-6 py-3 font-mono text-[12px] tracking-[0.16em] text-cream uppercase transition-opacity disabled:opacity-30"
                  >
                    Continue
                  </button>
                </div>
              </motion.form>
            )}

            {stage === 'thanks' && (
              <motion.div
                key="thanks"
                className="relative w-full max-w-md rounded-3xl bg-cream p-8 text-center text-ink shadow-[0_30px_80px_-20px_rgba(0,0,0,.6)]"
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0, transition: { duration: 0.5, ease: EASE } }}
                exit={{ opacity: 0, transition: { duration: 0.2 } }}
              >
                <p className="font-mono text-[11px] tracking-[0.18em] uppercase opacity-60">Welcome to {store.name}</p>
                <h2 id="welcome-title" className="mt-3 text-[36px] leading-[0.95] font-black tracking-[-0.04em] break-words">
                  Thank you, {firstName}!
                </h2>
                <p className="mt-3 text-[15px] leading-snug opacity-75">Pull a record from the shelf and drop the needle.</p>
                <button
                  ref={enterRef}
                  type="button"
                  onClick={close}
                  className="mt-7 rounded-full bg-ink px-7 py-3 font-mono text-[12px] tracking-[0.16em] text-cream uppercase"
                >
                  Enter the shop
                </button>
              </motion.div>
            )}

            {love && (
              <motion.div
                key="love"
                className="relative flex flex-col items-center text-center"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1, transition: { duration: 0.6 } }}
                exit={{ opacity: 0 }}
              >
                <Flowers />
                <motion.h2
                  id="welcome-title"
                  className="mt-4 px-2 text-[clamp(34px,7vw,68px)] leading-[0.95] font-black tracking-[-0.04em] text-white"
                  style={{ textShadow: '0 4px 24px rgba(201,24,74,.55)' }}
                  initial={{ opacity: 0, y: 20, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ delay: 1.9, type: 'spring', stiffness: 140, damping: 14 }}
                >
                  I love you so much honeyyy{' '}
                  <motion.span
                    className="inline-block"
                    animate={{ scale: [1, 1.25, 1] }}
                    transition={{ delay: 2.6, duration: 1.1, repeat: Infinity, ease: 'easeInOut' }}
                    aria-hidden="true"
                  >
                    ♥
                  </motion.span>
                </motion.h2>
                <motion.button
                  ref={enterRef}
                  type="button"
                  onClick={close}
                  className="mt-8 rounded-full bg-white px-7 py-3 font-mono text-[12px] tracking-[0.16em] text-[#C9184A] uppercase shadow-[0_10px_30px_-10px_rgba(0,0,0,.4)]"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 2.6 }}
                >
                  Enter the shop ♥
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
