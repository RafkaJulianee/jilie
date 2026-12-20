import jilieIcon from '../icons/jilie.png';

export function BrandMark({ compact = false, size = 32 }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <img
        src={jilieIcon}
        alt="Jilie"
        width={size}
        height={size}
        className="shrink-0 rounded-lg border border-[var(--jilie-ink)]/20 object-cover"
        style={{ width: size, height: size }}
      />
      {!compact && (
        <span className="text-lg font-extrabold tracking-tight text-[var(--jilie-text)]">
          Jilie
        </span>
      )}
    </span>
  );
}
