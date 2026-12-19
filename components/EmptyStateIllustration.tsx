"use client";

/**
 * Clean minimal 2D flat-vector illustration for empty note / empty subject states.
 * Adapts smoothly to both Dark and Light Theme Studio palettes via CSS variables.
 */
export function EmptyStateIllustration({ className = "" }: { className?: string }) {
  return (
    <svg
      width="176"
      height="136"
      viewBox="0 0 176 136"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      {/* Ambient Tinted Backdrop */}
      <ellipse
        cx="88"
        cy="74"
        rx="66"
        ry="46"
        fill="var(--accent-soft)"
      />

      {/* Back Floating Card */}
      <rect
        x="34"
        y="24"
        width="82"
        height="94"
        rx="14"
        transform="rotate(-7 34 24)"
        fill="var(--bg-surface)"
        stroke="var(--border-strong)"
        strokeWidth="1.5"
      />

      {/* Foreground Notebook Sheet */}
      <rect
        x="52"
        y="20"
        width="86"
        height="98"
        rx="14"
        fill="var(--bg-elevated)"
        stroke="var(--accent-border)"
        strokeWidth="1.75"
      />

      {/* Notebook Header Accent Bar */}
      <rect
        x="66"
        y="36"
        width="42"
        height="7"
        rx="3.5"
        fill="var(--accent-primary)"
        fillOpacity="0.88"
      />

      {/* Bilingual Text Lines */}
      <rect
        x="66"
        y="52"
        width="58"
        height="5"
        rx="2.5"
        fill="var(--text-muted)"
        fillOpacity="0.38"
      />
      <rect
        x="66"
        y="64"
        width="46"
        height="5"
        rx="2.5"
        fill="var(--text-muted)"
        fillOpacity="0.28"
      />

      {/* Mini Code Block Card */}
      <rect
        x="66"
        y="78"
        width="58"
        height="24"
        rx="7"
        fill="var(--accent-soft)"
        stroke="var(--accent-border)"
        strokeWidth="1.2"
      />
      <path
        d="M84 86.5L79.5 90L84 93.5"
        stroke="var(--accent-primary)"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M106 86.5L110.5 90L106 93.5"
        stroke="var(--accent-primary)"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M97 85.5L93 94.5"
        stroke="var(--accent-primary)"
        strokeOpacity="0.85"
        strokeWidth="1.6"
        strokeLinecap="round"
      />

      {/* 4-Petal Romduol Star Sparkle */}
      <path
        d="M144 20C145 26 147.8 28.8 154 29.8C147.8 30.8 145 33.6 144 39.6C143 33.6 140.2 30.8 134 29.8C140.2 28.8 143 26 144 20Z"
        fill="var(--accent-primary)"
      />
      <circle
        cx="32"
        cy="98"
        r="4"
        fill="var(--accent-primary)"
        fillOpacity="0.5"
      />
    </svg>
  );
}
