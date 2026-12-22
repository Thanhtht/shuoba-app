/** Up and down buttons that change the display order (a visible button for every action, EXPERIENCE.md "Taps, not gestures"). */
export function OrderButtons({
  name,
  upLabel,
  downLabel,
  canMoveUp,
  canMoveDown,
  onMove,
}: {
  name: string;
  upLabel: string;
  downLabel: string;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMove: (delta: -1 | 1) => void;
}) {
  const base = 'inline-flex size-8 items-center justify-center rounded-xs border border-admin-divider bg-surface text-admin-ink-table disabled:opacity-40';
  return (
    <span className="inline-flex gap-1">
      <button type="button" className={base} aria-label={`${upLabel} ${name}`} disabled={!canMoveUp} onClick={() => onMove(-1)}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 15l6-6 6 6" />
        </svg>
      </button>
      <button type="button" className={base} aria-label={`${downLabel} ${name}`} disabled={!canMoveDown} onClick={() => onMove(1)}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
    </span>
  );
}
