import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { Logo } from '../components/ui/Logo.jsx';
import { Button } from '../components/ui/Button.jsx';

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface-bg px-4 text-center">
      <Logo size="lg" />
      <div className="mt-8 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-light text-primary">
        <Compass className="h-7 w-7" aria-hidden="true" />
      </div>
      <p className="mt-4 text-sm font-semibold uppercase tracking-wider text-primary">Error 404</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
        Page not found
      </h1>
      <p className="mt-2 max-w-md text-sm text-ink-secondary">
        The page you are looking for does not exist or may have been moved.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link to="/dashboard">
          <Button>Go to Dashboard</Button>
        </Link>
        <Link to="/login">
          <Button variant="secondary">Sign in</Button>
        </Link>
      </div>
    </div>
  );
}
