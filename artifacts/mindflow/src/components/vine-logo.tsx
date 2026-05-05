export function VineLogo({ size = 32 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="Rebuild You logo"
    >
      {/* Blue vine — grows from bottom-left curling up-left */}
      <path
        d="M32 56 C28 50, 18 46, 14 36 C10 26, 16 18, 22 14"
        stroke="#4285F4"
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
      />
      {/* Blue leaf */}
      <ellipse cx="14" cy="22" rx="5" ry="3" fill="#4285F4" transform="rotate(-40 14 22)" opacity="0.9"/>

      {/* Red vine — grows from bottom-right curling up-right */}
      <path
        d="M32 56 C36 50, 46 46, 50 36 C54 26, 48 18, 42 14"
        stroke="#EA4335"
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
      />
      {/* Red leaf */}
      <ellipse cx="50" cy="22" rx="5" ry="3" fill="#EA4335" transform="rotate(40 50 22)" opacity="0.9"/>

      {/* Yellow vine — grows left inward */}
      <path
        d="M32 56 C30 46, 24 38, 26 28 C28 20, 34 16, 32 10"
        stroke="#FBBC04"
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
      />
      {/* Yellow leaf */}
      <ellipse cx="24" cy="34" rx="5" ry="2.5" fill="#FBBC04" transform="rotate(-20 24 34)" opacity="0.9"/>

      {/* Green vine — grows right inward */}
      <path
        d="M32 56 C34 46, 40 38, 38 28 C36 20, 30 16, 32 10"
        stroke="#34A853"
        strokeWidth="3.5"
        strokeLinecap="round"
        fill="none"
      />
      {/* Green leaf */}
      <ellipse cx="40" cy="34" rx="5" ry="2.5" fill="#34A853" transform="rotate(20 40 34)" opacity="0.9"/>

      {/* Central bloom — where all four vines meet at the top */}
      <circle cx="32" cy="10" r="4.5" fill="url(#bloom)" />

      {/* Root anchor circle */}
      <circle cx="32" cy="56" r="3" fill="url(#root)" opacity="0.6"/>

      <defs>
        <radialGradient id="bloom" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#ffffff"/>
          <stop offset="40%" stopColor="#FBBC04"/>
          <stop offset="100%" stopColor="#34A853"/>
        </radialGradient>
        <radialGradient id="root" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#4285F4"/>
          <stop offset="100%" stopColor="#34A853"/>
        </radialGradient>
      </defs>
    </svg>
  );
}
