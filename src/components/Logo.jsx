// The Banglish Chat mark: a "B" in a lime speech bubble (same drawing as public/favicon.svg).
export default function Logo({ size = 28, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden="true">
      <path d="M16 4h32a12 12 0 0 1 12 12v26a12 12 0 0 1-12 12H30l-12 8v-8h-2A12 12 0 0 1 4 42V16A12 12 0 0 1 16 4z" fill="#B6F36A" />
      <path d="M22 15h12.5c6 0 9.5 3 9.5 7.6 0 3.2-1.8 5.4-4.6 6.3 3.6.8 5.9 3.4 5.9 7.1 0 5.3-4 8.5-10.6 8.5H22z" fill="#0A0C10" />
      <path d="M28.5 20.5v7h5.5c2.6 0 4-1.3 4-3.5s-1.4-3.5-4-3.5zM28.5 32.5v7.5h6.1c2.9 0 4.5-1.4 4.5-3.8s-1.6-3.7-4.5-3.7z" fill="#B6F36A" />
    </svg>
  )
}
