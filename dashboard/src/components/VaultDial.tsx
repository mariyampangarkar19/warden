/** The logo: a safe dial. */
export function VaultDial({ size = 34 }: { size?: number }) {
  const ticks = Array.from({ length: 24 }, (_, i) => i * 15);
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden className="vault-dial">
      <circle cx="20" cy="20" r="18.5" fill="#1b222b" stroke="var(--brass)" strokeWidth="1.2" />
      {ticks.map((a) => (
        <line key={a} x1="20" y1="3.5" x2="20" y2={a % 90 === 0 ? 7.5 : 5.8} stroke="var(--brass)"
              strokeWidth={a % 90 === 0 ? 1.4 : 0.8} opacity={a % 90 === 0 ? 1 : 0.6} transform={`rotate(${a} 20 20)`} />
      ))}
      <g className="vault-dial-knob">
        <circle cx="20" cy="20" r="9.5" fill="#262f3a" stroke="#4a5868" strokeWidth="1" />
        <rect x="18.6" y="10.5" width="2.8" height="19" rx="1.4" fill="var(--brass)" />
        <circle cx="20" cy="20" r="2.2" fill="#0d1014" />
      </g>
    </svg>
  );
}
