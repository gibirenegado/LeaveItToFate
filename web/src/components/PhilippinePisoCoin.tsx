interface PhilippinePisoCoinSideProps {
  side: 'heads' | 'tails';
  className?: string;
}

export function PhilippinePisoCoinSide({side, className = 'h-full w-full'}: PhilippinePisoCoinSideProps) {
  if (side === 'heads') {
    return (
      <svg viewBox="0 0 240 240" className={className} aria-label="Philippine 1 Piso Heads — José Rizal">
        <defs>
          <linearGradient id="pisoRim" x1="18" y1="18" x2="222" y2="222" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F8FAFC" />
            <stop offset="35%" stopColor="#CBD5E1" />
            <stop offset="70%" stopColor="#94A3B8" />
            <stop offset="100%" stopColor="#E2E8F0" />
          </linearGradient>
          <linearGradient id="pisoFace" x1="36" y1="30" x2="205" y2="210" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#F1F5F9" />
            <stop offset="48%" stopColor="#CBD5E1" />
            <stop offset="78%" stopColor="#E2E8F0" />
            <stop offset="100%" stopColor="#94A3B8" />
          </linearGradient>
          <path id="republikaArc" d="M 38 140 A 84 84 0 1 1 202 140" />
        </defs>

        {/* Outer metallic bevel */}
        <circle cx="120" cy="120" r="116" fill="url(#pisoRim)" stroke="#1E1B18" strokeWidth="4.5" />
        <circle cx="120" cy="120" r="103" fill="url(#pisoFace)" stroke="#334155" strokeWidth="2.5" />

        {/* Subtle diagonal coin sheen */}
        <path
          d="M52 55 L105 26 L195 160 L150 205 Z"
          fill="#FFFFFF"
          opacity="0.28"
        />

        {/* Curved REPUBLIKA NG PILIPINAS text */}
        <text
          fill="#F8FAFC"
          stroke="#1E1B18"
          strokeWidth="2.3"
          paintOrder="stroke"
          fontSize="12.5"
          fontWeight="800"
          letterSpacing="1.0"
        >
          <textPath href="#republikaArc" startOffset="50%" textAnchor="middle">
            REPUBLIKA NG PILIPINAS
          </textPath>
        </text>

        {/* Stylized José Rizal Portrait (left) */}
        <g>
          {/* Jacket & collar */}
          <path
            d="M42 186 C48 156 68 146 92 146 C114 146 128 156 134 186 C112 198 68 198 42 186 Z"
            fill="#64748B"
            stroke="#1E1B18"
            strokeWidth="2.4"
          />
          <path d="M74 146 L88 164 L103 146" fill="#F8FAFC" stroke="#1E1B18" strokeWidth="2" />
          <path d="M84 158 L92 158 L95 186 L82 186 Z" fill="#475569" stroke="#1E1B18" strokeWidth="1.6" />
          {/* Neck */}
          <rect x="78" y="132" width="22" height="18" rx="6" fill="#F3C6A5" stroke="#1E1B18" strokeWidth="2" />
          {/* Ear */}
          <ellipse cx="64" cy="108" rx="5.5" ry="9" fill="#EBB48E" stroke="#1E1B18" strokeWidth="2" />
          {/* Face */}
          <path
            d="M65 86 C65 68 112 68 113 92 C114 114 106 138 89 138 C73 138 65 120 65 86 Z"
            fill="#FAD4B8"
            stroke="#1E1B18"
            strokeWidth="2.4"
          />
          {/* Hair */}
          <path
            d="M62 96 C58 70 76 54 98 58 C114 60 119 72 115 84 C108 75 94 74 82 78 C72 81 67 89 65 98 Z"
            fill="#475569"
            stroke="#1E1B18"
            strokeWidth="2.4"
          />
          {/* Eyes, brows, mustache */}
          <path d="M76 94 Q83 90 89 93" stroke="#1E1B18" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <path d="M97 93 Q103 90 109 94" stroke="#1E1B18" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <circle cx="83" cy="101" r="2.6" fill="#1E1B18" />
          <circle cx="102" cy="101" r="2.6" fill="#1E1B18" />
          <path d="M93 102 L95 113 L90 114" stroke="#9A5B3C" strokeWidth="1.8" fill="none" strokeLinecap="round" />
          <path d="M84 120 Q93 117 102 120" stroke="#334155" strokeWidth="2.1" fill="none" strokeLinecap="round" />
          <path d="M87 125 Q93 128 99 125" stroke="#9A5B3C" strokeWidth="1.8" fill="none" strokeLinecap="round" />
        </g>

        {/* Vertical divider line */}
        <line x1="138" y1="54" x2="138" y2="176" stroke="#1E1B18" strokeWidth="2.2" />

        {/* "1 PISO" bold stacked */}
        <text
          x="170"
          y="128"
          textAnchor="middle"
          fill="#E2E8F0"
          stroke="#1E1B18"
          strokeWidth="3.5"
          paintOrder="stroke"
          fontSize="66"
          fontWeight="900"
          fontFamily="Bricolage Grotesque, sans-serif"
        >
          1
        </text>
        <text
          x="170"
          y="156"
          textAnchor="middle"
          fill="#F8FAFC"
          stroke="#1E1B18"
          strokeWidth="2.8"
          paintOrder="stroke"
          fontSize="22"
          fontWeight="900"
          letterSpacing="1"
        >
          PISO
        </text>

        {/* 2018 Year at bottom */}
        <text
          x="120"
          y="211"
          textAnchor="middle"
          fill="#F8FAFC"
          stroke="#1E1B18"
          strokeWidth="2.6"
          paintOrder="stroke"
          fontSize="18"
          fontWeight="800"
          letterSpacing="1.8"
        >
          2018
        </text>

        {/* 4-point coin sparkles */}
        {[
          {cx: 154, cy: 58, s: 7},
          {cx: 186, cy: 74, s: 5},
          {cx: 196, cy: 118, s: 6},
          {cx: 68, cy: 196, s: 5},
        ].map((sp, i) => (
          <path
            key={i}
            d={`M ${sp.cx} ${sp.cy - sp.s} Q ${sp.cx} ${sp.cy} ${sp.cx + sp.s} ${sp.cy} Q ${sp.cx} ${sp.cy} ${sp.cx} ${sp.cy + sp.s} Q ${sp.cx} ${sp.cy} ${sp.cx - sp.s} ${sp.cy} Q ${sp.cx} ${sp.cy} ${sp.cx} ${sp.cy - sp.s} Z`}
            fill="#FDE047"
            stroke="#1E1B18"
            strokeWidth="1.2"
          />
        ))}
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 240 240" className={className} aria-label="Philippine 1 Piso Tails — Waling-Waling & BSP">
      <defs>
        <linearGradient id="pisoTailRim" x1="18" y1="18" x2="222" y2="222" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F8FAFC" />
          <stop offset="40%" stopColor="#CBD5E1" />
          <stop offset="75%" stopColor="#94A3B8" />
          <stop offset="100%" stopColor="#E2E8F0" />
        </linearGradient>
        <linearGradient id="pisoTailFace" x1="36" y1="30" x2="205" y2="210" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F8FAFC" />
          <stop offset="50%" stopColor="#CBD5E1" />
          <stop offset="85%" stopColor="#E2E8F0" />
          <stop offset="100%" stopColor="#94A3B8" />
        </linearGradient>
        <path id="bspTopArc" d="M 38 140 A 84 84 0 1 1 202 140" />
        <path id="walingArc" d="M 60 185 A 82 82 0 0 0 180 185" />
      </defs>

      {/* Outer metallic bevel */}
      <circle cx="120" cy="120" r="116" fill="url(#pisoTailRim)" stroke="#1E1B18" strokeWidth="4.5" />
      <circle cx="120" cy="120" r="103" fill="url(#pisoTailFace)" stroke="#334155" strokeWidth="2.5" />

      {/* Subtle diagonal coin sheen */}
      <path d="M55 58 L112 28 L192 152 L145 198 Z" fill="#FFFFFF" opacity="0.28" />

      {/* Top curved BANGKO SENTRAL NG PILIPINAS */}
      <text
        fill="#F8FAFC"
        stroke="#1E1B18"
        strokeWidth="2.3"
        paintOrder="stroke"
        fontSize="13.5"
        fontWeight="800"
        letterSpacing="1.1"
      >
        <textPath href="#bspTopArc" startOffset="50%" textAnchor="middle">
          BANGKO SENTRAL NG PILIPINAS
        </textPath>
      </text>

      {/* Circular BSP Seal (upper-left) */}
      <g transform="translate(86 92)">
        <circle cx="0" cy="0" r="24" fill="#E2E8F0" stroke="#1E1B18" strokeWidth="2.2" />
        <circle cx="0" cy="0" r="16" fill="none" stroke="#334155" strokeWidth="1.2" />
        {/* Stylized Eagle + 3 stars */}
        <path
          d="M-8 -4 C-2 -10 8 -8 10 0 C4 -2 -1 0 -4 5 C2 3 7 4 9 9 C2 8 -4 10 -9 6 C-6 2 -6 -1 -8 -4 Z"
          fill="#475569"
          stroke="#1E1B18"
          strokeWidth="1.2"
        />
        <circle cx="-11" cy="-9" r="1.6" fill="#1E1B18" />
        <circle cx="0" cy="-12" r="1.6" fill="#1E1B18" />
        <circle cx="11" cy="-9" r="1.6" fill="#1E1B18" />
      </g>

      {/* Waling-Waling Orchid Illustration (center/lower-right) */}
      <g transform="translate(132 138)">
        {/* Stem & leaves */}
        <path d="M-24 44 C-16 20 -6 8 6 -6" stroke="#475569" strokeWidth="4" fill="none" strokeLinecap="round" />
        <path d="M-32 42 C-34 26 -24 18 -14 26 Z" fill="#CBD5E1" stroke="#1E1B18" strokeWidth="1.8" />
        <path d="M18 44 C26 28 38 22 44 30 C34 40 24 44 18 44 Z" fill="#CBD5E1" stroke="#1E1B18" strokeWidth="1.8" />
        {/* Upper dorsal sepal */}
        <path d="M0 -12 C-10 -34 -6 -50 2 -52 C12 -48 14 -30 4 -12 Z" fill="#F8FAFC" stroke="#1E1B18" strokeWidth="2" />
        {/* Left & Right lateral petals */}
        <path d="M-6 -6 C-28 -18 -46 -12 -44 -2 C-38 8 -20 12 -6 4 Z" fill="#F1F5F9" stroke="#1E1B18" strokeWidth="2" />
        <path d="M8 -8 C26 -24 44 -22 44 -10 C40 2 24 10 8 2 Z" fill="#F1F5F9" stroke="#1E1B18" strokeWidth="2" />
        {/* Lower sepals */}
        <path d="M-4 4 C-22 18 -26 32 -14 36 C-4 34 4 20 4 6 Z" fill="#E2E8F0" stroke="#1E1B18" strokeWidth="2" />
        <path d="M8 2 C24 12 34 26 22 34 C10 34 2 20 2 6 Z" fill="#E2E8F0" stroke="#1E1B18" strokeWidth="2" />
        {/* Orchid lip center */}
        <path
          d="M-6 -4 C-10 8 -4 18 4 16 C12 14 14 4 8 -4 C4 -8 -2 -8 -6 -4 Z"
          fill="#FEF3C7"
          stroke="#1E1B18"
          strokeWidth="2"
        />
        <circle cx="2" cy="4" r="3" fill="#CBD5E1" stroke="#1E1B18" strokeWidth="1.4" />
      </g>

      {/* Bottom curved • WALING-WALING • */}
      <text
        fill="#F8FAFC"
        stroke="#1E1B18"
        strokeWidth="2.3"
        paintOrder="stroke"
        fontSize="13.5"
        fontWeight="800"
        letterSpacing="1.3"
      >
        <textPath href="#walingArc" startOffset="50%" textAnchor="middle">
          • WALING-WALING •
        </textPath>
      </text>
    </svg>
  );
}
