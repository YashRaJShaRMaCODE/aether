export function Mark({ size = 22 }: { size?: number }) {
  return (
    <svg aria-hidden="true" height={size} viewBox="0 0 64 64" width={size}>
      <defs>
        <linearGradient id="mk" x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor="#f4f5f7" /><stop offset=".55" stopColor="#9aa1ad" /><stop offset="1" stopColor="#e3e6ea" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" fill="none" r="22" stroke="url(#mk)" strokeWidth="5" />
      <circle cx="32" cy="32" fill="url(#mk)" r="7" />
    </svg>
  );
}
