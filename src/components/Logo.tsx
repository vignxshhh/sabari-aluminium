/** Two overlapping sliding panels. A stand-in for the app only: quotations use the uploaded company logo. */
export const AppMark = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 36 36" className={className} aria-hidden>
    <rect width="36" height="36" rx="8" className="fill-primary" />
    <g fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round">
      <path d="M8 9h12v18H8z" fill="#fff" fillOpacity=".12" />
      <path d="M16 9h12v18H16z" fill="#fff" fillOpacity=".22" />
    </g>
  </svg>
)
