import { useState, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, CircleAlert, Eye, EyeOff, Lock, LogIn, Mail, ShieldCheck } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { InputField } from '../../components/ui/InputField';
import { ThemeToggle } from '../../components/ui/ThemeToggle';
import { useAuth } from '../../hooks/useAuth';
import { useSettings } from '../../hooks/useSettings';
import { BRAND, DEFAULT_ADMIN } from '../../config/constants';

/** Admin sign-in page at /system/login. */
export default function LoginPage() {
  const { isAuthenticated, login, usingDefaultPassword } = useAuth();
  const { settings } = useSettings();
  const company = settings.company;
  const companyName = company.name || BRAND.name;
  const companyLogo = company.logo || BRAND.logoUrl;
  const companyAddress = company.address || BRAND.address;
  const companyPhones = [company.phone || BRAND.phone, company.secondaryPhone || BRAND.secondaryPhone]
    .filter((p) => Boolean(p && p.trim()))
    .join(' / ');
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || '/system/dashboard';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (isAuthenticated) return <Navigate to={from} replace />;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const errors: typeof fieldErrors = {};
    if (!email.trim()) errors.email = 'Enter your email';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errors.email = 'Enter a valid email address';
    if (!password) errors.password = 'Enter your password';
    setFieldErrors(errors);
    setError('');
    if (Object.keys(errors).length) return;

    setLoading(true);
    const result = await login(email, password, remember);
    setLoading(false);
    if (result.ok) {
      navigate(from, { replace: true });
    } else {
      setError(result.error);
      setPassword('');
    }
  };

  return (
    <div className="bg-blobs flex min-h-screen pt-[var(--demo-banner-height,0px)]">
      {/* Brand panel (desktop) */}
      <aside className="relative hidden w-[44%] max-w-xl overflow-hidden bg-gradient-to-br from-brand-700 via-brand-600 to-accent-700 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/10 blur-3xl" aria-hidden />
        <div className="absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-accent-400/30 blur-3xl" aria-hidden />

        <div className="relative flex items-center gap-3 text-lg font-bold">
          <img
            src={companyLogo}
            alt={companyName}
            className="h-11 w-11 rounded-xl bg-white object-contain p-1 shadow-md ring-1 ring-white/25"
          />
          <div>
            <span className="block uppercase tracking-wide">{companyName}</span>
            <span className="block text-xs font-normal text-brand-100">{companyAddress}</span>
          </div>
        </div>

        <div className="relative space-y-6">
          <h2 className="text-4xl font-bold leading-tight tracking-tight">
            Professional quotations,
            <br />
            ready in minutes.
          </h2>
          <ul className="space-y-3 text-brand-100">
            <li className="flex items-center gap-3"><ShieldCheck size={20} aria-hidden /> VAT 18% and SSCL calculated automatically</li>
            <li className="flex items-center gap-3"><ShieldCheck size={20} aria-hidden /> Amounts in LKR, with the total in words</li>
            <li className="flex items-center gap-3"><ShieldCheck size={20} aria-hidden /> Print or save as PDF in one click</li>
          </ul>
        </div>

        <p className="relative text-sm text-brand-200">© {new Date().getFullYear()} {companyName} · {companyPhones}</p>
      </aside>

      {/* Sign-in form */}
      <main className="relative flex flex-1 items-center justify-center px-4 py-12 sm:px-8">
        <div className="absolute left-4 top-4 sm:left-8 sm:top-6">
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200/80 bg-white/80 px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm backdrop-blur-md transition hover:bg-white hover:text-brand-700 dark:border-zinc-700/70 dark:bg-slate-900/70 dark:text-zinc-200 dark:hover:bg-slate-900"
          >
            <ArrowLeft size={14} aria-hidden /> Back to Storefront
          </Link>
        </div>
        <div className="absolute right-4 top-4 sm:right-8 sm:top-6">
          <ThemeToggle />
        </div>

        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 text-lg font-bold text-slate-900 lg:hidden dark:text-white">
            <img
              src={companyLogo}
              alt={companyName}
              className="h-10 w-10 rounded-xl bg-white object-contain p-0.5 shadow-md ring-1 ring-slate-200"
            />
            <span>{companyName}</span>
          </div>

          <div className="glass-strong rounded-3xl p-6 sm:p-8">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Admin sign in</h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-zinc-400">Enter your email and password to continue.</p>

            {error && (
              <div role="alert" className="mt-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-3 text-sm text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/10 dark:text-rose-300">
                <CircleAlert size={18} className="mt-px shrink-0" aria-hidden />
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
              <InputField
                label="Email"
                type="email"
                autoComplete="username"
                autoFocus
                icon={<Mail size={16} />}
                placeholder="admin@company.lk"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                error={fieldErrors.email}
              />

              <div className="relative">
                <InputField
                  label="Password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  icon={<Lock size={16} />}
                  placeholder="••••••••"
                  className="pr-11"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  error={fieldErrors.password}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                  className="absolute right-2 top-[31px] rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200"
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>

              <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-600 dark:text-zinc-300">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 accent-brand-600"
                />
                Keep me signed in on this device
              </label>

              <Button type="submit" size="lg" className="w-full" loading={loading} leftIcon={<LogIn size={18} />}>
                {loading ? 'Signing in…' : 'Sign in'}
              </Button>
            </form>

            {usingDefaultPassword && (
              <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-relaxed text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
                <p className="font-semibold">First time? Use the default login:</p>
                <p className="mt-1 font-mono">
                  {DEFAULT_ADMIN.email} / {DEFAULT_ADMIN.password}
                </p>
                <p className="mt-1">Change it in Settings → Security after you sign in. This note disappears once you do.</p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
