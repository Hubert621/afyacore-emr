'use client';

export default function AfyaCoreLogo({
  size = 28,
  showWordmark = true,
  className = '',
}: {
  size?: number;
  showWordmark?: boolean;
  className?: string;
}) {
  return (
    <div className={`inline-flex items-center gap-2.5 min-w-0 ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        aria-label="AfyaCore EMR logo"
      >
        <rect width="36" height="36" rx="9" fill="#0F766E" />
        {/* Medical Cross */}
        <path
          d="M15 9C15 8.44772 15.4477 8 16 8H20C20.5523 8 21 8.44772 21 9V15H27C27.5523 15 28 15.4477 28 16V20C28 20.5523 27.5523 21 27 21H21V27C21 27.5523 20.5523 28 20 28H16C15.4477 28 15 27.5523 15 27V21H9C8.44772 21 8 20.5523 8 20V16C8 15.4477 8.44772 15 9 15H15V9Z"
          fill="white"
        />
        {/* Pulse Accent */}
        <path
          d="M10.5 18H14L15.8 14.5L18.2 21.5L20 18H25.5"
          stroke="#0F766E"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {showWordmark && (
        <span className="font-heading font-bold text-base tracking-tight truncate">
          Afya<span className="text-primary">Core</span>
        </span>
      )}
    </div>
  );
}