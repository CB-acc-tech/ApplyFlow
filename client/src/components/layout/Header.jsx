import { Menu } from 'lucide-react';
import { Logo } from '../ui/Logo.jsx';

export function Header({ onOpenMenu }) {
  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-line bg-white/95 px-4 backdrop-blur lg:hidden">
      <button
        type="button"
        onClick={onOpenMenu}
        aria-label="Open navigation menu"
        className="rounded-lg p-2 text-ink-secondary hover:bg-slate-100 hover:text-ink"
      >
        <Menu className="h-5 w-5" aria-hidden="true" />
      </button>
      <Logo size="sm" />
      <div className="w-9" aria-hidden="true" />
    </header>
  );
}
