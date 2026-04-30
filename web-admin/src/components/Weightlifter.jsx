/**
 * Animated weightlifter SVG.
 * Doing rep-style barbell lifts with subtle squat motion.
 */
export default function Weightlifter({ size = 80, color = 'white', opacity = 1 }) {
  return (
    <svg
      viewBox="0 0 100 120"
      width={size}
      height={size * 1.2}
      style={{ display: 'block', opacity, overflow: 'visible' }}
      aria-hidden="true"
    >
      <style>{`
        @keyframes lifterSquat {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(4px); }
        }
        @keyframes barbellLift {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-12px); }
        }
        @keyframes armPump {
          0%, 100% { transform: scaleY(1); }
          50% { transform: scaleY(0.85); }
        }
        @keyframes pulseDot {
          0%, 100% { opacity: 0.4; }
          50% { opacity: 1; }
        }
        .lf-body { animation: lifterSquat 1.6s ease-in-out infinite; transform-origin: center; }
        .lf-arms { animation: armPump 1.6s ease-in-out infinite; transform-origin: 50px 45px; }
        .lf-bar { animation: barbellLift 1.6s ease-in-out infinite; transform-origin: center; }
        .lf-sweat { animation: pulseDot 1.6s ease-in-out infinite; }
      `}</style>

      <g className="lf-body">
        {/* Head */}
        <circle cx="50" cy="22" r="9" fill={color} />
        {/* Hair line */}
        <path d="M 41 18 Q 50 14 59 18" fill="none" stroke="rgba(0,0,0,0.15)" strokeWidth="1.5" strokeLinecap="round"/>

        {/* Torso (chest, slightly angular for muscle vibe) */}
        <path
          d="M 41 32 Q 38 36 38 42 L 38 60 Q 38 65 42 65 L 58 65 Q 62 65 62 60 L 62 42 Q 62 36 59 32 Z"
          fill={color}
        />

        {/* Legs (slight squat stance) */}
        <path d="M 42 64 L 40 88 Q 40 92 43 92 L 47 92 Q 49 92 49 88 L 49 65 Z" fill={color} />
        <path d="M 51 65 L 51 88 Q 51 92 53 92 L 57 92 Q 60 92 60 88 L 58 64 Z" fill={color} />

        {/* Feet base */}
        <ellipse cx="44" cy="92" rx="5" ry="2" fill={color} opacity="0.85" />
        <ellipse cx="56" cy="92" rx="5" ry="2" fill={color} opacity="0.85" />
      </g>

      {/* Arms + barbell group */}
      <g className="lf-bar">
        {/* Arms (raised overhead, holding bar) */}
        <g className="lf-arms">
          <rect x="34" y="20" width="5" height="22" rx="2" fill={color} />
          <rect x="61" y="20" width="5" height="22" rx="2" fill={color} />
        </g>

        {/* Barbell shaft */}
        <rect x="14" y="14" width="72" height="4" rx="1.5" fill={color} />

        {/* Left weight plates */}
        <rect x="6" y="6" width="6" height="20" rx="1.5" fill={color} />
        <rect x="0" y="9" width="4" height="14" rx="1" fill={color} opacity="0.85" />

        {/* Right weight plates */}
        <rect x="88" y="6" width="6" height="20" rx="1.5" fill={color} />
        <rect x="96" y="9" width="4" height="14" rx="1" fill={color} opacity="0.85" />
      </g>

      {/* Sweat drops */}
      <g className="lf-sweat">
        <circle cx="36" cy="28" r="1.4" fill={color} opacity="0.6" />
        <circle cx="65" cy="30" r="1.2" fill={color} opacity="0.6" />
      </g>
    </svg>
  );
}
