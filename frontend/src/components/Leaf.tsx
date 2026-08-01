// Placeholder leaf for plants without a photo.
export default function Leaf({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="none" aria-hidden="true" className="leaf-placeholder">
      <path
        d="M20 34c9-3 14-10 14-20v-3h-3C21 11 13 16 11 25c-.6 2.6-.6 5.3 0 8"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M20 34C20 24 24 16 31 11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <path d="M6 34c3.5 0 6-1 8-3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
