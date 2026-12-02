export type MateMood =
  | 'happy'
  | 'excited'
  | 'worried'
  | 'proud'
  | 'thinking'
  | 'sleepy';

interface MateProps {
  mood?: MateMood;
  size?: number;
  className?: string;
  animated?: boolean;
  label?: string;
}

/**
 * Reusable "Mate" mascot component — a living ID badge on a coral lanyard.
 * Base design uses viewBox="0 0 240 320" with gentle sway and blink animations
 * that automatically respect `prefers-reduced-motion`.
 */
export function Mate({
  mood = 'happy',
  size = 180,
  className = '',
  animated = true,
  label = 'Mate, your PlaceMate placement buddy',
}: MateProps) {
  const height = Math.round((size * 320) / 240);
  const canBlink =
    animated && (mood === 'happy' || mood === 'excited' || mood === 'thinking');

  return (
    <svg
      viewBox="0 0 240 320"
      width={size}
      height={height}
      role="img"
      aria-label={label}
      className={`inline-block shrink-0 overflow-visible select-none ${className}`}
    >
      <g className={animated ? 'mate-sway' : undefined}>
        {/* Coral Lanyard Straps */}
        <path
          d="M68 0 L112 72 M172 0 L128 72"
          stroke="#FF7A66"
          strokeWidth="14"
          strokeLinecap="round"
          fill="none"
        />

        {/* Ink Lanyard Clip */}
        <rect x="100" y="62" width="40" height="22" rx="6" fill="#14213D" />

        {/* Forest ID Badge Body */}
        <rect
          x="40"
          y="80"
          width="160"
          height="220"
          rx="30"
          fill="#1F7A5C"
          stroke="#14213D"
          strokeWidth="6"
        />

        {/* Cream Nameplate */}
        <rect
          x="60"
          y="102"
          width="120"
          height="44"
          rx="12"
          fill="#FFF8EC"
          stroke="#14213D"
          strokeWidth="3"
        />
        <text
          x="120"
          y="132"
          textAnchor="middle"
          fontWeight="800"
          fontSize="24"
          fill="#14213D"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          MATE
        </text>

        {/* Mood-specific Eyes */}
        {mood === 'proud' ? (
          <g fill="none" stroke="#14213D" strokeWidth="5.5" strokeLinecap="round">
            <path d="M77 201 Q92 184 107 201" />
            <path d="M133 201 Q148 184 163 201" />
          </g>
        ) : mood === 'sleepy' ? (
          <g>
            {/* Base whites */}
            <circle cx="92" cy="198" r="15" fill="#FFFFFF" stroke="#14213D" strokeWidth="3" />
            <circle cx="148" cy="198" r="15" fill="#FFFFFF" stroke="#14213D" strokeWidth="3" />
            {/* Relaxed lower pupils */}
            <circle cx="92" cy="203" r="6" fill="#14213D" />
            <circle cx="148" cy="203" r="6" fill="#14213D" />
            {/* Half-closed forest eyelids */}
            <path
              d="M76 196 A16 16 0 0 1 108 196 Z"
              fill="#1F7A5C"
              stroke="#14213D"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <path
              d="M132 196 A16 16 0 0 1 164 196 Z"
              fill="#1F7A5C"
              stroke="#14213D"
              strokeWidth="3"
              strokeLinejoin="round"
            />
          </g>
        ) : (
          <g className={canBlink ? 'mate-blink' : undefined}>
            <circle cx="92" cy="198" r="15" fill="#FFFFFF" stroke="#14213D" strokeWidth="3" />
            <circle cx="148" cy="198" r="15" fill="#FFFFFF" stroke="#14213D" strokeWidth="3" />
            <circle
              cx={mood === 'thinking' ? 97 : 95}
              cy={mood === 'thinking' ? 192 : 198}
              r="7"
              fill="#14213D"
            />
            <circle
              cx={mood === 'thinking' ? 153 : 151}
              cy={mood === 'thinking' ? 192 : 198}
              r="7"
              fill="#14213D"
            />
            {mood === 'worried' && (
              <g stroke="#14213D" strokeWidth="3.5" strokeLinecap="round" fill="none">
                <path d="M77 177 L102 172" />
                <path d="M163 177 L138 172" />
              </g>
            )}
          </g>
        )}

        {/* Coral Cheeks */}
        <circle cx="74" cy="236" r="9" fill="#FF7A66" opacity="0.7" />
        <circle cx="166" cy="236" r="9" fill="#FF7A66" opacity="0.7" />

        {/* Mood-specific Mouth */}
        {mood === 'happy' && (
          <path
            d="M98 238 Q120 266 142 238"
            stroke="#14213D"
            strokeWidth="6"
            strokeLinecap="round"
            fill="none"
          />
        )}

        {mood === 'excited' && (
          <path
            d="M92 234 Q120 272 148 234"
            stroke="#14213D"
            strokeWidth="6.5"
            strokeLinecap="round"
            fill="none"
          />
        )}

        {mood === 'proud' && (
          <path
            d="M96 236 Q120 264 144 236"
            stroke="#14213D"
            strokeWidth="6"
            strokeLinecap="round"
            fill="none"
          />
        )}

        {mood === 'worried' && (
          <path
            d="M98 248 Q109 240 120 248 Q131 256 142 248"
            stroke="#14213D"
            strokeWidth="5.5"
            strokeLinecap="round"
            fill="none"
          />
        )}

        {mood === 'thinking' && (
          <path
            d="M104 246 Q120 244 136 242"
            stroke="#14213D"
            strokeWidth="5.5"
            strokeLinecap="round"
            fill="none"
          />
        )}

        {mood === 'sleepy' && (
          <path
            d="M108 246 Q120 254 132 246"
            stroke="#14213D"
            strokeWidth="5"
            strokeLinecap="round"
            fill="none"
          />
        )}

        {/* Mood-specific Extras */}
        {mood === 'excited' && (
          <g>
            {/* Left lime 4-point sparkle */}
            <path
              d="M16 122 L21 134 L33 139 L21 144 L16 156 L11 144 L-1 139 L11 134 Z"
              fill="#C8F169"
              stroke="#14213D"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            {/* Right lime 4-point sparkle */}
            <path
              d="M222 172 L226 181 L235 185 L226 189 L222 198 L218 189 L209 185 L218 181 Z"
              fill="#C8F169"
              stroke="#14213D"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
          </g>
        )}

        {mood === 'worried' && (
          <path
            d="M180 156 C180 156 190 170 190 177 A10 10 0 1 1 170 177 C170 170 180 156 180 156 Z"
            fill="#FF7A66"
            stroke="#14213D"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        )}

        {mood === 'proud' && (
          <path
            d="M212 92 L217 104 L230 105 L220 113 L223 126 L212 119 L201 126 L204 113 L194 105 L207 104 Z"
            fill="#C8F169"
            stroke="#14213D"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
        )}

        {mood === 'thinking' && (
          <g fill="#C8F169" stroke="#14213D" strokeWidth="2.5">
            <circle cx="206" cy="148" r="5" />
            <circle cx="218" cy="133" r="7" />
            <circle cx="228" cy="114" r="9" />
          </g>
        )}

        {mood === 'sleepy' && (
          <g
            fill="#14213D"
            fontWeight="800"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            <text x="196" y="136" fontSize="16">
              z
            </text>
            <text x="210" y="118" fontSize="22">
              Z
            </text>
          </g>
        )}
      </g>
    </svg>
  );
}
