/** Inline SVG yellow rubber duck, 32x32 by default. Shown in the header of every page. */
export function DuckIcon({ size = 32, title = 'Rubber duck' }: { size?: number; title?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={title}
    >
      <title>{title}</title>
      {/* body */}
      <path
        d="M4 19c0-1.2 1-2 2.2-1.6 1.8.6 3.6.8 5.3.4-.9-1.1-1.5-2.6-1.5-4.3C10 9.6 12.9 7 16.5 7S23 9.6 23 13.5c0 1-.2 1.9-.6 2.7 1.6-.5 3.1-1.3 4.2-2.5.7-.7 1.9-.3 1.9.7 0 6.6-4.8 11.6-12 11.6C9 26 4 23.3 4 19z"
        fill="#FFD43B"
        stroke="#E0A800"
        strokeWidth="1"
        strokeLinejoin="round"
      />
      {/* wing */}
      <path
        d="M13 19.5c2 1.6 5.5 1.7 8 .2"
        fill="none"
        stroke="#E0A800"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      {/* beak */}
      <path d="M22.4 12.4c1.8-.3 3.4.1 4.2.9-.7 1-2.3 1.5-4.4 1.2z" fill="#FF8C1A" stroke="#D96A00" strokeWidth=".6" />
      {/* eye */}
      <circle cx="19.2" cy="11.2" r="1.3" fill="#1F2937" />
      <circle cx="19.6" cy="10.8" r=".4" fill="#FFFFFF" />
      {/* cheek */}
      <ellipse cx="17.5" cy="14.2" rx="1.2" ry=".7" fill="#FFB020" opacity=".6" />
    </svg>
  );
}
