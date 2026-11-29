interface FateLogoProps {
  size?: number;
}

export function FateLogo({size = 36}: FateLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 44 44"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <defs>
        <linearGradient id="fateShieldGrad" x1="4" y1="4" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#3B82F6" />
          <stop offset="100%" stopColor="#06B6D4" />
        </linearGradient>
      </defs>
      {/* Chamfered gaming hex badge */}
      <path
        d="M22 2L39 10.5V33.5L22 42L5 33.5V10.5L22 2Z"
        fill="url(#fateShieldGrad)"
      />
      <path
        d="M22 5.2L36 12.2V31.8L22 38.8L8 31.8V12.2L22 5.2Z"
        fill="#0B1222"
      />
      {/* Fate wheel ring & 4-point compass star */}
      <circle cx="22" cy="22" r="10.5" stroke="#38BDF8" strokeWidth="1.6" strokeOpacity="0.65" />
      <path
        d="M22 9.5L24.8 19.2L34.5 22L24.8 24.8L22 34.5L19.2 24.8L9.5 22L19.2 19.2L22 9.5Z"
        fill="url(#fateShieldGrad)"
      />
      <circle cx="22" cy="22" r="2.6" fill="#F8FAFC" />
    </svg>
  );
}
