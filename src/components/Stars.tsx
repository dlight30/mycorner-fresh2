const STAR = "M12 2.5l2.94 5.96 6.58.96-4.76 4.64 1.12 6.55L12 17.52l-5.88 3.09 1.12-6.55L2.48 9.42l6.58-.96z";
export const StarIcon = ({ size = 24, className = "" }: { size?: number; className?: string }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className}><path d={STAR} /></svg>;
const row = (size: number) => (
  <span className="flex w-max">{[0, 1, 2, 3, 4].map((i) => <svg key={i} width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden className="shrink-0"><path d={STAR} /></svg>)}</span>
);
/** Five-star display. `value` can be fractional (4.6 fills 92% of the row). Presentational only. */
export default function Stars({ value, size = 20, className = "" }: { value: number; size?: number; className?: string }) {
  const v = Math.max(0, Math.min(5, value));
  return (
    <span role="img" aria-label={`${v} out of 5 stars`} className={`relative inline-flex ${className}`}>
      <span className="text-steel/25">{row(size)}</span>
      <span className="absolute inset-y-0 left-0 overflow-hidden text-amber-500" style={{ width: `${(v / 5) * 100}%` }}>{row(size)}</span>
    </span>
  );
}
