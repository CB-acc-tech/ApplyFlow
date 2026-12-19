export function Logo({ size = 'md', showText = true }) {
  const iconSize = size === 'sm' ? 'h-7 w-7' : size === 'lg' ? 'h-9 w-9' : 'h-8 w-8';
  const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-xl' : 'text-lg';

  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 32 32"
        fill="none"
        className={`${iconSize} shrink-0`}
        aria-hidden="true"
      >
        <rect width="32" height="32" rx="8" fill="#4F46E5" />
        <path
          d="M9 22L16 9L23 22"
          stroke="#FFFFFF"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M12.2 17.5H19.8"
          stroke="#C7D2FE"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
      </svg>
      {showText ? (
        <span className={`font-semibold tracking-tight text-ink ${textSize}`}>
          Apply<span className="text-primary">Flow</span>
        </span>
      ) : null}
    </span>
  );
}
