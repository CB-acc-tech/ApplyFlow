import { Loader2 } from 'lucide-react';

export function Spinner({ size = 'md', className = '', label = 'Loading...' }) {
  const sizeClass =
    size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-8 w-8' : 'h-5 w-5';

  return (
    <span role="status" className={`inline-flex items-center gap-2 ${className}`}>
      <Loader2 className={`animate-spin text-primary ${sizeClass}`} aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </span>
  );
}
