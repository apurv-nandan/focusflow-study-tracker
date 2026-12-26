import { motion } from 'framer-motion';
import React, { useEffect, useRef, useState } from 'react';
import { FiAlertCircle, FiEye, FiEyeOff, FiLock, FiMail, FiShield, FiUser } from 'react-icons/fi';
import { FcGoogle } from 'react-icons/fc';
import { Navigate, useNavigate } from 'react-router-dom';
import { BlueLockEmblem } from '@/components/BlueLockEmblem';
import { useAuth } from '@/context/AuthContext';
import { BLUE_LOCK_STRIKERS } from '@/utils/constants';

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (options: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: { theme?: string; size?: string; width?: number; text?: string }
          ) => void;
        };
      };
    };
  }
}

const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { user, authConfig, isAuthLoading, login, register, loginWithGoogle } = useAuth();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [identifier, setIdentifier] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [googleNotice, setGoogleNotice] = useState<string | null>(null);
  const [showcaseIndex, setShowcaseIndex] = useState(0);
  const googleBtnRef = useRef<HTMLDivElement>(null);
  const featuredStriker = BLUE_LOCK_STRIKERS[showcaseIndex] ?? BLUE_LOCK_STRIKERS[0];

  const googleClientId = authConfig.googleClientId;

  useEffect(() => {
    if (!googleClientId || !googleBtnRef.current) return;

    const initGoogleButton = () => {
      if (!window.google?.accounts?.id || !googleBtnRef.current) return;
      googleBtnRef.current.innerHTML = '';
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: async (response) => {
          if (!response.credential) {
            setError('Google sign-in did not return a valid credential.');
            return;
          }
          setSubmitting(true);
          setError(null);
          const result = await loginWithGoogle(response.credential);
          setSubmitting(false);
          if (result.ok) {
            navigate('/', { replace: true });
          } else {
            setError(result.errorMessage ?? 'Google authentication failed');
          }
        },
      });
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'outline',
        size: 'large',
        width: 340,
        text: 'continue_with',
      });
    };

    if (window.google?.accounts?.id) {
      initGoogleButton();
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = initGoogleButton;
    document.head.appendChild(script);
  }, [googleClientId, loginWithGoogle, navigate]);

  if (!isAuthLoading && user) {
    return <Navigate to="/" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setGoogleNotice(null);

    if (mode === 'login') {
      if (!identifier.trim() || !password) {
        setError('Please enter your Login ID / email and password.');
        return;
      }
      setSubmitting(true);
      const res = await login(identifier.trim(), password);
      setSubmitting(false);
      if (res.ok) {
        navigate('/', { replace: true });
      } else {
        setError(res.errorMessage ?? 'Invalid credentials');
      }
    } else {
      if (!name.trim() || !identifier.trim() || !password) {
        setError('Please fill in your name, Login ID, and password.');
        return;
      }
      setSubmitting(true);
      const res = await register({
        name: name.trim(),
        loginId: identifier.trim(),
        email: email.trim() || undefined,
        password,
      });
      setSubmitting(false);
      if (res.ok) {
        navigate('/', { replace: true });
      } else {
        setError(res.errorMessage ?? 'Registration failed');
      }
    }
  };

  return (
    <div className="bl-grid-bg relative flex min-h-screen items-center justify-center overflow-hidden bg-[#EEF3FC] px-4 py-10 dark:bg-[#050814]">
      {/* Blue Lock Ambient Aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-blue-600/20 blur-3xl dark:bg-blue-500/25"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-0 -bottom-32 h-80 w-80 rounded-full bg-cyan-400/15 blur-3xl"
      />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="relative z-10 grid w-full max-w-5xl items-center gap-8 lg:grid-cols-12"
      >
        {/* Left Blue Lock Striker Showcase (Desktop) */}
        <div className="bl-hero-card hidden min-h-[540px] flex-col justify-between p-7 lg:col-span-6 lg:flex">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-20 -right-20 h-72 w-72 rounded-full blur-3xl transition-colors duration-500"
            style={{ backgroundColor: `${featuredStriker.accentHex}33` }}
          />
          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <BlueLockEmblem size={38} />
              <div>
                <p className="font-display text-sm font-bold tracking-widest text-white uppercase">
                  Project Blue Lock
                </p>
                <p className="font-mono text-[10px] tracking-wider text-cyan-300/80 uppercase">
                  Egoist Striker Facility
                </p>
              </div>
            </div>
            <span className="rounded-full border border-cyan-400/35 bg-cyan-400/10 px-3 py-1 font-display text-xs font-bold text-cyan-300">
              {featuredStriker.jersey} · {featuredStriker.weapon}
            </span>
          </div>

          <div className="relative mx-auto my-2 flex h-[310px] w-full max-w-[300px] items-start justify-center overflow-hidden">
            <img
              key={featuredStriker.id}
              src={featuredStriker.image}
              alt={featuredStriker.name}
              style={featuredStriker.id === 'isagi' ? { clipPath: 'inset(0 0 12% 0)' } : undefined}
              className="h-[345px] w-full object-contain object-top drop-shadow-[0_12px_28px_rgba(0,102,255,0.45)] transition-all duration-300"
            />
          </div>

          <div className="relative z-10 space-y-4">
            <div className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 backdrop-blur-sm">
              <p className="font-display text-base font-bold tracking-wide text-white uppercase">
                {featuredStriker.name}
              </p>
              <p className="mt-0.5 text-xs text-blue-100/80">
                &ldquo;{featuredStriker.quote}&rdquo;
              </p>
            </div>

            <div className="grid grid-cols-4 gap-2">
              {BLUE_LOCK_STRIKERS.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setShowcaseIndex(idx)}
                  className={`flex items-center gap-2 rounded-xl border px-2 py-1.5 text-left transition ${
                    idx === showcaseIndex
                      ? 'border-cyan-400 bg-cyan-400/15 text-white'
                      : 'border-white/10 bg-white/5 text-blue-100/70 hover:border-white/25 hover:bg-white/10'
                  }`}
                >
                  <img
                    src={s.image}
                    alt={s.shortName}
                    className="h-7 w-7 shrink-0 rounded-lg bg-[#050814] object-cover object-top"
                  />
                  <span className="truncate font-display text-[11px] font-semibold">
                    {s.shortName}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Auth Card */}
        <div className="mx-auto w-full max-w-md lg:col-span-6">
          {/* Brand Header */}
          <div className="mb-6 flex flex-col items-center text-center">
            <BlueLockEmblem size={52} className="mb-2.5 lg:hidden" />
            <span className="bl-badge mb-2">Project Blue Lock // Striker Gate</span>
            <h1 className="font-display text-2xl font-bold tracking-wider text-slate-900 uppercase sm:text-3xl dark:text-white">
              FocusFlow Arena
            </h1>
            <p className="mt-1.5 max-w-xs text-xs text-slate-600 sm:text-sm dark:text-cyan-100/75">
              Awaken your Ego. Lock into Flow and climb from Rank #300 to #1.
            </p>

            {/* Mobile Striker Lineup Avatars */}
            <div className="mt-3 flex items-center justify-center gap-2 lg:hidden">
              {BLUE_LOCK_STRIKERS.map((s) => (
                <img
                  key={s.id}
                  src={s.image}
                  alt={s.name}
                  className="h-10 w-10 rounded-xl border border-accent/35 bg-[#07112B] object-cover object-top shadow-sm"
                />
              ))}
            </div>
          </div>

          <div className="apple-card border-blue-300/60 p-6 shadow-soft-lg sm:p-8 dark:border-cyan-400/25">
            {/* Mode Tabs */}
            <div className="mb-6 grid grid-cols-2 rounded-2xl bg-slate-100 p-1 dark:bg-slate-800/80">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`rounded-xl py-2 text-xs font-semibold transition sm:text-sm ${
                  mode === 'login'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className={`rounded-xl py-2 text-xs font-semibold transition sm:text-sm ${
                  mode === 'register'
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white'
                    : 'text-slate-500 hover:text-slate-800 dark:text-slate-400'
                }`}
              >
                Create Account
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-600 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-400"
              >
                <FiAlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
                    Full Name
                  </label>
                  <div className="relative">
                    <FiUser className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Alex Johnson"
                      autoComplete="name"
                      className="apple-input pl-10"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  {mode === 'login' ? 'Login ID or Email' : 'Login ID'}
                </label>
                <div className="relative">
                  <FiUser className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder={
                      mode === 'login'
                        ? `e.g. ${authConfig.adminLoginId} or you@example.com`
                        : 'e.g. alex_study'
                    }
                    autoComplete="username"
                    className="apple-input pl-10"
                  />
                </div>
              </div>

              {mode === 'register' && (
                <div>
                  <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
                    Email (optional)
                  </label>
                  <div className="relative">
                    <FiMail className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-slate-400" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      autoComplete="email"
                      className="apple-input pl-10"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-300">
                  Password
                </label>
                <div className="relative">
                  <FiLock className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-slate-400" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      mode === 'register' ? 'Min 8 chars (letter + number)' : 'Enter your password'
                    }
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    className="apple-input pr-10 pl-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute top-2.5 right-3 rounded p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    {showPassword ? (
                      <FiEyeOff className="h-4 w-4" />
                    ) : (
                      <FiEye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <button type="submit" disabled={submitting} className="apple-btn-primary w-full py-3">
                {submitting ? 'Authenticating...' : mode === 'login' ? 'Sign In' : 'Create Account'}
              </button>
            </form>

            {/* Divider */}
            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
              <span className="text-[11px] font-medium text-slate-400 uppercase">or</span>
              <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
            </div>

            {/* Google Authentication */}
            {googleClientId ? (
              <div ref={googleBtnRef} className="flex justify-center" />
            ) : (
              <button
                type="button"
                onClick={() =>
                  setGoogleNotice(
                    'Configure GOOGLE_CLIENT_ID and VITE_GOOGLE_CLIENT_ID in .env to enable verified Google OAuth Sign-In.'
                  )
                }
                className="apple-btn-secondary w-full py-2.5"
              >
                <FcGoogle className="h-5 w-5" />
                Continue with Google
              </button>
            )}

            {googleNotice && (
              <p
                role="status"
                className="mt-3 rounded-xl bg-slate-100 px-3 py-2 text-center text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300"
              >
                {googleNotice}
              </p>
            )}

            {/* Admin Login ID Info (never displays password) */}
            <div className="mt-5 flex items-start gap-2 rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
              <FiShield className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
              <p>
                Admin Login ID:{' '}
                <code className="rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-[11px] text-slate-800 dark:bg-slate-700 dark:text-slate-100">
                  {authConfig.adminLoginId}
                </code>{' '}
                (set <code className="font-mono text-[11px]">ADMIN_PASSWORD</code> in{' '}
                <code className="font-mono text-[11px]">.env</code> or check the server startup
                log).
              </p>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

export default LoginPage;
