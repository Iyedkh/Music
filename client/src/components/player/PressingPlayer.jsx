import { formatTime } from '../../lib/audio/engine.js';
import { assetUrl, coverFallback } from '../../lib/api.js';
import { usePlayer } from '../../store/usePlayer.js';

/** Built-in player for the generated pressings: cover, title, seekable progress, play/pause. */
export default function PressingPlayer({ record }) {
  const phase = usePlayer((s) => s.phase);
  const position = usePlayer((s) => s.position);
  const duration = usePlayer((s) => s.duration);
  const toggle = usePlayer((s) => s.toggle);
  const seek = usePlayer((s) => s.seek);
  const engaged = phase === 'playing' || phase === 'starting';
  const progress = duration ? position / duration : 0;

  const onSeek = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    seek((e.clientX - r.left) / r.width);
  };
  const onSeekKey = (e) => {
    const d = { ArrowLeft: -0.05, ArrowRight: 0.05, Home: -1, End: 1 }[e.key];
    if (d === undefined) return;
    e.preventDefault();
    e.stopPropagation();
    seek(Math.min(0.999, Math.max(0, progress + d)));
  };

  return (
    <div
      className="absolute inset-0 flex items-center gap-3 rounded-xl px-2.5"
      style={{ backgroundColor: 'color-mix(in srgb, var(--fg) 12%, var(--bg))' }}
    >
      <img
        src={assetUrl(record.coverUrl)}
        onError={coverFallback(record)}
        alt=""
        className="size-[60px] shrink-0 rounded-md object-cover shadow-[0_2px_8px_rgba(0,0,0,.25)]"
        draggable={false}
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[14px] leading-tight font-bold">{record.title}</p>
        <p className="truncate text-[12px] leading-tight opacity-70">{record.artist}</p>
        <div className="mt-2 flex items-center gap-2 font-mono text-[9.5px] tabular-nums opacity-80">
          <span>{formatTime(position)}</span>
          <div
            role="slider"
            tabIndex={0}
            aria-label="Seek"
            aria-valuemin={0}
            aria-valuemax={Math.round(duration / 1000)}
            aria-valuenow={Math.round(position / 1000)}
            aria-valuetext={`${formatTime(position)} of ${formatTime(duration)}`}
            onClick={onSeek}
            onKeyDown={onSeekKey}
            className="relative h-3 flex-1 cursor-pointer"
          >
            <div className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 overflow-hidden rounded-full bg-current/20">
              {/* transform-only progress */}
              <div
                className="h-full origin-left rounded-full bg-current transition-transform duration-300 ease-linear"
                style={{ transform: `scaleX(${progress})` }}
              />
            </div>
          </div>
          <span>{formatTime(duration)}</span>
        </div>
      </div>
      <button
        type="button"
        onClick={() => toggle(record)}
        aria-label={engaged ? `Pause ${record.title}` : `Play ${record.title}`}
        className="grid size-10 shrink-0 place-items-center rounded-full bg-current"
      >
        <svg viewBox="0 0 16 16" className="size-4" style={{ fill: 'var(--bg)' }} aria-hidden="true">
          {engaged ? (
            <>
              <rect x="3" y="2" width="3.5" height="12" />
              <rect x="9.5" y="2" width="3.5" height="12" />
            </>
          ) : (
            <path d="M4.5 2 L14 8 L4.5 14 Z" />
          )}
        </svg>
      </button>
    </div>
  );
}
