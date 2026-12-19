export function BrandMark({ compact = false }) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width="32"
        height="32"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <circle cx="11.5" cy="11.5" r="5.5" fill="#1D4ED8" />
        <circle cx="20.5" cy="11.5" r="5.5" fill="#60A5FA" />
        <circle cx="11.5" cy="20.5" r="5.5" fill="#93C5FD" />
        <circle cx="20.5" cy="20.5" r="5.5" fill="#FACC15" />
      </svg>
      {!compact && (
        <span className="text-lg font-extrabold tracking-tight text-[var(--jilie-text)]">
          Jilie
        </span>
      )}
    </span>
  );
}
