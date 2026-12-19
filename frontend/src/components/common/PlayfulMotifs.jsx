export function SquiggleUnderline({ color = '#60A5FA', className = 'w-full h-3' }) {
  return (
    <svg
      viewBox="0 0 180 18"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      preserveAspectRatio="none"
      className={className}
    >
      <path
        d="M3 12C24 4 44 16 66 9C88 2 108 15 132 8C152 3 166 11 177 7"
        stroke={color}
        strokeWidth="4.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function LoopHighlight({ color = '#FACC15', className = 'w-full h-full' }) {
  return (
    <svg
      viewBox="0 0 220 74"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      preserveAspectRatio="none"
      className={className}
    >
      <path
        d="M14 48C8 24 55 8 118 9C177 10 212 24 208 43C203 63 148 69 92 66C36 63 10 50 18 30"
        stroke={color}
        strokeWidth="3.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function HandDrawnArrow({ className = 'w-14 h-12 text-[#60A5FA]' }) {
  return (
    <svg
      viewBox="0 0 84 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M10 10C6 30 22 44 37 36C45 31 44 21 35 23C25 26 29 49 69 49"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M61 42L71 49L62 56"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ConcentricRings({ color = '#2563EB', className = 'w-28 h-28' }) {
  return (
    <svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" className={className}>
      <circle cx="60" cy="60" r="52" stroke={color} strokeWidth="6" />
      <circle cx="60" cy="60" r="39" stroke={color} strokeWidth="6" />
      <circle cx="60" cy="60" r="26" stroke={color} strokeWidth="6" />
      <circle cx="60" cy="60" r="13" stroke={color} strokeWidth="6" />
    </svg>
  );
}

export function WavyRibbon({ color = '#93C5FD', className = 'w-28 h-14' }) {
  return (
    <svg viewBox="0 0 140 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" className={className}>
      <path
        d="M12 42L28 16L44 46L62 14L78 46L96 14L112 46L128 20"
        stroke={color}
        strokeWidth="14"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function DotMatrixPattern({ color = '#091229', className = 'w-24 h-24 opacity-25' }) {
  const dots = [];
  for (let row = 0; row < 5; row++) {
    for (let col = 0; col < 5; col++) {
      dots.push(<circle key={`${row}-${col}`} cx={12 + col * 20} cy={12 + row * 20} r="4.5" fill={color} />);
    }
  }
  return (
    <svg viewBox="0 0 104 104" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" className={className}>
      {dots}
    </svg>
  );
}

export function ScallopBadge({ bg = '#FFFFFF', children, className = 'h-14 w-14' }) {
  return (
    <div className={`relative inline-flex items-center justify-center ${className}`}>
      <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" className="absolute inset-0 h-full w-full">
        <path
          d="M32 3L37.8 8.2L45.6 7.5L48.4 14.8L55.8 17.6L55.1 25.4L60.3 31.2L55.1 37L55.8 44.8L48.4 47.6L45.6 54.9L37.8 54.2L32 59.4L26.2 54.2L18.4 54.9L15.6 47.6L8.2 44.8L8.9 37L3.7 31.2L8.9 25.4L8.2 17.6L15.6 14.8L18.4 7.5L26.2 8.2L32 3Z"
          fill={bg}
        />
      </svg>
      <span className="relative z-10">{children}</span>
    </div>
  );
}

export function CircularStamp({ className = 'w-24 h-24' }) {
  return (
    <svg viewBox="0 0 110 110" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" className={className}>
      <circle cx="55" cy="55" r="50" stroke="var(--jilie-stamp-stroke)" strokeWidth="1.5" fill="var(--jilie-stamp-bg)" />
      <defs>
        <path id="jilie-stamp-circle" d="M 55, 55 m -36, 0 a 36,36 0 1,1 72,0 a 36,36 0 1,1 -72,0" />
      </defs>
      <text fill="var(--jilie-stamp-text)" fontSize="9.5" fontWeight="600" letterSpacing="2.4">
        <textPath href="#jilie-stamp-circle" startOffset="0%">
          JILIE • REGIONAL LIVE • 18+ SAFE •
        </textPath>
      </text>
      <circle cx="51" cy="51" r="4" fill="#1D4ED8" />
      <circle cx="59" cy="51" r="4" fill="#60A5FA" />
      <circle cx="51" cy="59" r="4" fill="#93C5FD" />
      <circle cx="59" cy="59" r="4" fill="#FACC15" />
    </svg>
  );
}

export function ArrowCircleIcon({ className = 'h-7 w-7', bgClass = 'bg-white text-[#091229]' }) {
  return (
    <span className={`inline-flex shrink-0 items-center justify-center rounded-full ${bgClass} ${className}`} aria-hidden="true">
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4.5 11.5L11.5 4.5M6 4.5H11.5V10" />
      </svg>
    </span>
  );
}
