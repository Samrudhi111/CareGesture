import type { GestureClass } from '../../types'

interface Props {
  gesture: GestureClass
  className?: string
  highContrast?: boolean
  animate?: boolean
}

/**
 * Hand-only vector icons matching CareGesture's six webcam gesture definitions:
 * 1. Assistance  — Open palm (fingers spread, palm facing camera)
 * 2. Water       — 'C' shape (curved thumb and fingers as if holding a glass)
 * 3. Food        — Bunched fingertips (all tips touching, pointing upward)
 * 4. Comfort     — Thumbs up (fist with thumb raised — "I'm okay")
 * 5. Discomfort  — Closed fist (knuckles facing camera, thumb tucked)
 * 6. Neutral     — Relaxed hand resting on bed, no active gesture
 */
export default function HandIllustration({
  gesture,
  className = 'h-28 w-28',
  highContrast = false,
  animate = false,
}: Props) {
  const stroke = highContrast ? '#000000' : 'var(--cg-plum, #514267)'
  const fill = highContrast ? '#FFFFFF' : 'var(--cg-lavender, #EDE7F4)'
  const accent = highContrast ? '#000000' : '#9B87B8'
  const detail = highContrast ? '#000000' : 'var(--cg-lavender-muted, #9B87B8)'
  const mintAccent = highContrast ? '#000000' : '#2D6A61'
  const sw = highContrast ? 3.4 : 2.6

  return (
    <svg
      viewBox="0 0 120 120"
      className={className}
      role="img"
      aria-label={`${gesture} hand gesture illustration`}
      fill="none"
    >
      {/* Subtle circular backdrop for visual consistency */}
      {!highContrast && (
        <circle
          cx="60"
          cy="60"
          r="52"
          fill={gesture === 'Neutral' ? 'var(--cg-mint, #E8F1EF)' : 'var(--cg-surface-alt, #F4F0F8)'}
          stroke="var(--cg-border, #E4DDE9)"
          strokeWidth="1.5"
        />
      )}

      {gesture === 'Assistance' && (
        <g className={animate ? 'origin-bottom' : ''}>
          {/* Subtle attention cue arcs */}
          <path d="M29 31C32 23 39 18 46 16" stroke={accent} strokeWidth="2.2" strokeLinecap="round" strokeDasharray="3 4" />
          <path d="M91 31C88 23 81 18 74 16" stroke={accent} strokeWidth="2.2" strokeLinecap="round" strokeDasharray="3 4" />

          {/* Open palm — fingers spread, palm facing camera */}
          <path
            d="M44 101V80C39 75 31 66 24 59C21 56 21 51 24 48C27 45 32 46 35 50L42 58L40 31C40 27 43 24 47 24C50 24 53 27 53 31L54 50L55 24C55 20 58 17 62 17C66 17 69 20 69 24L68 49L73 27C74 23 77 21 81 22C85 23 87 27 86 31L80 56L86 41C87 37 91 36 94 37C97 39 98 42 97 46L87 76C84 85 80 92 78 101"
            fill={fill}
            stroke={stroke}
            strokeWidth={sw}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M47 68C54 63 66 63 74 67" stroke={detail} strokeWidth="1.9" strokeLinecap="round" opacity="0.65" />
          <path d="M50 79C56 75 62 72 68 69" stroke={detail} strokeWidth="1.7" strokeLinecap="round" opacity="0.45" />
          <path d="M41 101H81" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
        </g>
      )}

      {gesture === 'Water' && (
        <g>
          {/* Subtle glass-hold water droplet cue inside the C gap */}
          <path
            d="M41 49C41 49 34 59 34 64C34 67.9 37.1 71 41 71C44.9 71 48 67.9 48 64C48 59 41 49 41 49Z"
            fill={highContrast ? '#FFFFFF' : '#E8F1EF'}
            stroke={mintAccent}
            strokeWidth="2.1"
            strokeLinejoin="round"
          />

          {/* Clear 'C' shape — curved thumb at bottom & curved fingers at top as if holding a glass */}
          <path
            d="M84 94H65C49 94 36 86 33 78C31 73 35 69 40 70C46 71 53 75 62 75H67C74 75 76 70 76 60C76 49 71 41 61 40L47 41C42 42 36 45 31 44C26 43 24 38 27 33C31 27 42 23 56 23C76 23 92 38 92 59C92 74 89 85 84 94Z"
            fill={fill}
            stroke={stroke}
            strokeWidth={sw}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Subtle layered finger curve lines showing stacked curved fingers */}
          <path d="M36 32C44 29 53 28 62 29" stroke={detail} strokeWidth="1.8" strokeLinecap="round" opacity="0.6" />
          <path d="M40 37C47 34 54 34 62 34" stroke={detail} strokeWidth="1.7" strokeLinecap="round" opacity="0.45" />
          <path d="M77 50C82 54 83 62 81 70" stroke={detail} strokeWidth="1.8" strokeLinecap="round" opacity="0.55" />
          <path d="M58 84C65 84 73 82 78 78" stroke={detail} strokeWidth="1.8" strokeLinecap="round" opacity="0.5" />
        </g>
      )}

      {gesture === 'Food' && (
        <g>
          {/* Small upward point accent */}
          <path d="M60 15V22" stroke={mintAccent} strokeWidth="2.1" strokeLinecap="round" />
          <path d="M51 19L54 25" stroke={accent} strokeWidth="2" strokeLinecap="round" />
          <path d="M69 19L66 25" stroke={accent} strokeWidth="2" strokeLinecap="round" />

          {/* Bunched fingertips — all tips touching at the top, pointing upward */}
          <path
            d="M45 102V84C37 78 34 67 38 56L48 33C50 28 55 26 60 26C65 26 70 28 72 33L82 56C86 67 83 78 75 84V102"
            fill={fill}
            stroke={stroke}
            strokeWidth={sw}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Individual fingers curving upward to meet at a single bunched tip */}
          <path d="M45 70C46 56 50 41 56 30" stroke={detail} strokeWidth="1.9" strokeLinecap="round" />
          <path d="M55 72C55 57 57 42 60 28" stroke={detail} strokeWidth="1.9" strokeLinecap="round" />
          <path d="M65 72C65 57 63 42 60 28" stroke={detail} strokeWidth="1.9" strokeLinecap="round" />
          <path d="M75 70C74 56 70 41 64 30" stroke={detail} strokeWidth="1.9" strokeLinecap="round" />
          {/* Converging thumb tuck */}
          <path d="M41 72C48 63 55 53 58 36" stroke={stroke} strokeWidth="2" strokeLinecap="round" opacity="0.65" />
          {/* All fingertips meeting dot */}
          <circle cx="60" cy="30" r="3.4" fill={stroke} />
          <path d="M41 102H79" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
        </g>
      )}

      {gesture === 'Comfort' && (
        <g>
          {/* Reassuring calm radiating ticks around raised thumb */}
          <path d="M44 21L47 26" stroke={mintAccent} strokeWidth="2.1" strokeLinecap="round" />
          <path d="M64 16L62 22" stroke={mintAccent} strokeWidth="2.1" strokeLinecap="round" />
          <path d="M35 32L41 34" stroke={accent} strokeWidth="2" strokeLinecap="round" />

          {/* Wrist & back/palm base of fist */}
          <path
            d="M27 56H42C44 48 47 41 51 35L53 26C54 21 59 19 63 21C67 23 68 28 67 34L64 46H82C87 46 91 50 91 54C91 58 88 60 85 61C88 62 90 65 90 69C90 73 87 75 84 76C86 77 88 80 87 83C86 87 83 89 79 89C81 91 81 94 79 97C77 99 73 100 68 100H48C44 100 41 98 39 95H27"
            fill={fill}
            stroke={stroke}
            strokeWidth={sw}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Curled finger creases on right side of fist */}
          <path d="M64 60H84" stroke={detail} strokeWidth="2" strokeLinecap="round" />
          <path d="M64 74H83" stroke={detail} strokeWidth="2" strokeLinecap="round" />
          <path d="M64 87H78" stroke={detail} strokeWidth="2" strokeLinecap="round" />
          <path d="M40 56V95" stroke={detail} strokeWidth="1.9" strokeLinecap="round" opacity="0.55" />
          <path d="M27 53V98" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
        </g>
      )}

      {gesture === 'Discomfort' && (
        <g>
          {/* Wrist grounded cleanly underneath the closed fist */}
          <path
            d="M44 100V83H76V100"
            fill={fill}
            stroke={stroke}
            strokeWidth={sw}
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Compact rounded fist / palm body */}
          <path
            d="M29 53C27 66 29 81 40 87C46 90 54 91 61 91C73 91 84 85 88 73C91 65 91 56 89 49H29Z"
            fill={fill}
            stroke={stroke}
            strokeWidth={sw}
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* 4 short, chunky curled fingers (knuckles facing camera) */}
          {/* Index */}
          <rect
            x="27"
            y="38"
            width="16"
            height="25"
            rx="7.5"
            fill={fill}
            stroke={stroke}
            strokeWidth={sw}
          />
          {/* Middle (highest center knuckle) */}
          <rect
            x="43"
            y="33"
            width="17"
            height="28"
            rx="8"
            fill={fill}
            stroke={stroke}
            strokeWidth={sw}
          />
          {/* Ring */}
          <rect
            x="60"
            y="36"
            width="16"
            height="26"
            rx="7.5"
            fill={fill}
            stroke={stroke}
            strokeWidth={sw}
          />
          {/* Pinky */}
          <rect
            x="76"
            y="42"
            width="14"
            height="23"
            rx="7"
            fill={fill}
            stroke={stroke}
            strokeWidth={sw}
          />

          {/* Rounded top knuckle highlights for clear 3D curled-in depth */}
          <path d="M31 45Q35 42.5 39 45" stroke={detail} strokeWidth="2" strokeLinecap="round" opacity="0.7" />
          <path d="M47 40Q51.5 37.5 56 40" stroke={detail} strokeWidth="2" strokeLinecap="round" opacity="0.7" />
          <path d="M64 43Q68 40.5 72 43" stroke={detail} strokeWidth="2" strokeLinecap="round" opacity="0.7" />
          <path d="M79 49Q83 47 86 49" stroke={detail} strokeWidth="1.9" strokeLinecap="round" opacity="0.7" />

          {/* Lower curled palm fold tucked beneath ring & pinky */}
          <path d="M69 72C75 71 81 68 85 63" stroke={detail} strokeWidth="2" strokeLinecap="round" opacity="0.65" />

          {/* Clear tucked thumb crossing cleanly over the lower curled index & middle fingers */}
          <path
            d="M30 62C37 56 53 55 64 58C69 60 70 66 67 71C64 75 58 76 50 75C41 74 34 76 30 72C27 69 26 65 30 62Z"
            fill={highContrast ? '#FFFFFF' : fill}
            stroke={stroke}
            strokeWidth={sw}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Crisp thumb nail / inner tuck accent so the thumb orientation is unmistakable */}
          <path
            d="M57 60.5C61 60.5 64 62.5 64 65.5C64 68.5 61 70.5 57 70.5"
            stroke={detail}
            strokeWidth="1.9"
            strokeLinecap="round"
            opacity="0.8"
          />
          {/* Palm crease beneath tucked thumb */}
          <path
            d="M39 81C48 83 58 81 65 76"
            stroke={detail}
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.65"
          />

          {/* Grounded wrist baseline */}
          <path d="M40 100H80" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
        </g>
      )}

      {gesture === 'Neutral' && (
        <g>
          {/* Relaxed bed surface horizon line */}
          <path d="M18 82H102" stroke={mintAccent} strokeWidth="2.2" strokeLinecap="round" opacity="0.6" />
          <path d="M24 89H96" stroke={accent} strokeWidth="1.6" strokeLinecap="round" strokeDasharray="4 5" opacity="0.5" />

          {/* Relaxed hand resting flat on bed — no active gesture */}
          <path
            d="M22 66L36 60C43 56 50 53 58 53C63 53 69 55 75 58L94 65C97 66 99 69 98 72C97 75 94 77 91 76L76 72L92 75C95 76 96 79 94 81C92 82 88 82 82 81H36C31 81 26 78 22 75V66Z"
            fill={highContrast ? '#FFFFFF' : 'var(--cg-mint, #E8F1EF)'}
            stroke={stroke}
            strokeWidth={sw}
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={highContrast ? 1 : 0.92}
          />
          {/* Soft resting finger contour lines */}
          <path d="M62 63L82 69" stroke={detail} strokeWidth="1.7" strokeLinecap="round" opacity="0.5" />
          <path d="M60 70L79 75" stroke={detail} strokeWidth="1.7" strokeLinecap="round" opacity="0.45" />
          <path d="M40 67C46 66 52 67 57 70" stroke={detail} strokeWidth="1.7" strokeLinecap="round" opacity="0.4" />
        </g>
      )}
    </svg>
  )
}
