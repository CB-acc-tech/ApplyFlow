import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';
import { loginSchema } from '@applyflow/shared/validators/auth.js';
import { Logo } from '../components/ui/Logo.jsx';
import { Input } from '../components/ui/Input.jsx';
import { Button } from '../components/ui/Button.jsx';
import { useLogin } from '../features/auth/hooks/useAuth.js';

export function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const loginMutation = useLogin();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values) => {
    try {
      await loginMutation.mutateAsync(values);
    } catch (error) {
      if (error?.fields) {
        for (const [field, message] of Object.entries(error.fields)) {
          setError(field, { type: 'server', message });
        }
      } else {
        setError('root', {
          type: 'server',
          message: error?.message || 'Invalid email or password.',
        });
      }
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface-bg px-4 py-12">
      <div className="w-full max-w-[420px]">
        <div className="mb-8 flex flex-col items-center text-center">
          <Logo size="lg" />
          <h1 className="mt-6 text-2xl font-semibold tracking-tight text-ink">Welcome back</h1>
          <p className="mt-1.5 text-sm text-ink-secondary">
            Sign in to continue managing your job applications.
          </p>
        </div>

        <div className="rounded-xl border border-line bg-white p-6 shadow-card sm:p-8">
          <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
            {errors.root ? (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-danger"
              >
                {errors.root.message}
              </div>
            ) : null}

            <Input
              label="Email address"
              type="email"
              autoComplete="email"
              placeholder="you@example.com"
              required
              error={errors.email?.message}
              {...register('email')}
            />

            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Enter your password"
              required
              error={errors.password?.message}
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="rounded p-1 text-ink-secondary hover:text-ink"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              }
              {...register('password')}
            />

            <Button
              type="submit"
              size="lg"
              loading={loginMutation.isPending}
              className="mt-2 w-full"
            >
              Sign in
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-ink-secondary">
            New to ApplyFlow?{' '}
            <Link to="/register" className="font-medium text-primary hover:text-primary-hover">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
