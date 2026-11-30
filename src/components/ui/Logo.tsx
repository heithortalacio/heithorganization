export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 512 512" className={className} aria-hidden="true">
      <rect width="512" height="512" rx="112" fill="var(--accent)" />
      <rect x="96" y="120" width="88" height="272" rx="20" fill="#fff" />
      <rect x="212" y="120" width="88" height="200" rx="20" fill="#fff" opacity="0.8" />
      <rect x="328" y="120" width="88" height="128" rx="20" fill="#fff" opacity="0.6" />
    </svg>
  );
}
