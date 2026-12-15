/**
 * FedGuard signature clinical mark: privacy shield + federated node vertices + cardiac ECG pulse.
 */
export function FedGuardLogo({ className = 'h-8 w-8', iconClassName = 'h-5 w-5' }) {
  return (
    <div
      className={`flex shrink-0 items-center justify-center rounded-lg border border-sky-400/35 dark:border-amber-400/45 bg-gradient-to-br from-[#060910] via-[#0a1d3a] to-[#0c356a] dark:from-[#0e0c08] dark:via-[#1e170a] dark:to-[#92400e] text-white shadow-[0_2px_10px_rgba(12,53,106,0.28)] dark:shadow-[0_2px_10px_rgba(251,191,36,0.22)] ${className}`}
      aria-hidden="true"
    >
      <svg className={iconClassName} viewBox="0 0 32 32" fill="none">
        <path
          d="M16 4.5L25.5 8.5V15.4C25.5 21.5 21.4 26.2 16 28C10.6 26.2 6.5 21.5 6.5 15.4V8.5L16 4.5Z"
          fill="#38BDF8"
          fillOpacity="0.14"
          stroke="#38BDF8"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        <path
          d="M8.5 16.5H12L14 11.5L16.5 21.2L18.7 14.5L20.3 16.5H23.5"
          stroke="#FFFFFF"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="16" cy="4.5" r="1.6" fill="#34D399" />
        <circle cx="7.2" cy="8.8" r="1.3" fill="#38BDF8" />
        <circle cx="24.8" cy="8.8" r="1.3" fill="#38BDF8" />
      </svg>
    </div>
  );
}
