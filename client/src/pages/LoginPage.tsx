import { AnimatePresence, motion } from 'framer-motion';
import React, { useEffect, useRef, useState } from 'react';
import {
  FiActivity,
  FiAlertCircle,
  FiAward,
  FiEye,
  FiEyeOff,
  FiLock,
  FiMail,
  FiShield,
  FiTarget,
  FiUser,
  FiZap,
} from 'react-icons/fi';
import { FcGoogle } from 'react-icons/fc';
import { Navigate, useNavigate } from 'react-router-dom';
import { AnimatedCounter, FloatingParticles, TiltCard } from '@/components/BlueLockEffects';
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

const ARENA_FEATURES = [
  {
    icon: FiZap,
    title: 'Flow State Arena',
    description:
      'Wall-clock accurate Pomodoro engine with neon progress rings, fullscreen Flow mode, and floating widget.',
    striker: BLUE_LOCK_STRIKERS[0],
  },
  {
    icon: FiActivity,
    title: 'Metavision Telemetry',
    description:
      'Interactive 14-day, weekly, monthly area trends, subject distribution, and 91-day consistency heatmap.',
    striker: BLUE_LOCK_STRIKERS[1],
  },
  {
    icon: FiTarget,
    title: 'Weapon Arsenal',
    description:
      'Drag-and-drop syllabus tracker with nested topics, subtopics, glowing completion checks, and live search.',
    striker: BLUE_LOCK_STRIKERS[2],
  },
  {
    icon: FiAward,
    title: 'Egoist Rankings',
    description:
      'Climb from BL Rank #300 to #1 with daily/weekly/monthly progress rings and confetti breakthroughs.',
    striker: BLUE_LOCK_STRIKERS[3],
  },
];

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
    <div className="bl-grid-bg relative min-h-screen overflow-x-clip bg-[#EEF3FC] dark:bg-[#040712]">
      {/* Cinematic Layered Background Lighting & Blurred Silhouette */}
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div
          className="absolute -top-40 left-1/4 h-[520px] w-[520px] rounded-full blur-[120px] transition-colors duration-700"
          style={{ backgroundColor: `${featuredStriker.accentHex}2A` }}
        />
        <div className="absolute right-0 bottom-0 h-[440px] w-[440px] rounded-full bg-cyan-500/15 blur-[110px]" />
        <img
          src={featuredStriker.image}
          alt=""
          className="absolute -right-24 bottom-0 hidden h-[85vh] object-contain object-top opacity-[0.045] blur-[2px] select-none dark:opacity-[0.07] lg:block"
        />
      </div>

      <FloatingParticles count={20} className="fixed" />

      {/* Hero + Striker Gate */}
      <section className="relative z-10 mx-auto flex min-h-screen max-w-6xl flex-col justify-center px-4 py-10 sm:px-6 lg:py-14">
        <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-10">
          {/* Left Hero & Interactive Character Stage */}
          <motion.div
            initial={{ opacity: 0, x: -24 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="hidden flex-col gap-5 lg:col-span-7 lg:flex"
          >
            <div className="flex items-center gap-3">
              <BlueLockEmblem size={44} />
              <span className="bl-badge">Project Blue Lock // Egoist Study OS</span>
            </div>

            <h1 className="font-display text-5xl leading-[1.03] font-bold tracking-tight text-slate-900 uppercase xl:text-6xl dark:text-white">
              Devour Distractions.{' '}
              <span className="bg-gradient-to-r from-accent via-blue-400 to-cyan-300 bg-clip-text text-transparent">
                Claim Rank #1.
              </span>
            </h1>

            <p className="max-w-xl text-base text-slate-600 dark:text-blue-100/75">
              An anime-inspired focus arena engineered with wall-clock Pomodoro precision,
              Metavision analytics, ambient soundscapes, and offline-first sync.
            </p>

            {/* Animated Stats Strip */}
            <div className="grid max-w-lg grid-cols-3 gap-3">
              {[
                { label: 'Rank Climb', prefix: '#', value: 300, suffix: '→1' },
                { label: 'Ambient Sounds', value: 7, suffix: '+' },
                { label: 'Offline Ready', value: 100, suffix: '%' },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="rounded-2xl border border-blue-200/80 bg-white/75 px-4 py-3 backdrop-blur-md dark:border-cyan-500/20 dark:bg-[#09122A]/75"
                >
                  <p className="font-display text-2xl font-bold text-slate-900 dark:text-cyan-300">
                    <AnimatedCounter value={stat.value} prefix={stat.prefix} suffix={stat.suffix} />
                  </p>
                  <p className="mt-0.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>

            {/* Interactive Character Showcase Panel */}
            <div className="bl-hero-card grid grid-cols-12 items-end gap-4 px-6 pt-5 pb-4">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -top-16 -right-12 h-56 w-56 rounded-full blur-3xl transition-colors duration-500"
                style={{ backgroundColor: `${featuredStriker.accentHex}44` }}
              />

              <div className="relative z-10 col-span-7 flex flex-col justify-between gap-4 pb-2">
                <div>
                  <span className="inline-flex items-center rounded-full border border-cyan-400/35 bg-cyan-400/15 px-2.5 py-0.5 font-mono text-[10px] font-bold tracking-wider text-cyan-300 uppercase">
                    {featuredStriker.jersey} · {featuredStriker.weapon}
                  </span>
                  <h2 className="mt-2 font-display text-2xl font-bold tracking-wide text-white uppercase">
                    {featuredStriker.name}
                  </h2>
                  <p className="mt-1 text-xs text-blue-100/80">
                    &ldquo;{featuredStriker.quote}&rdquo;
                  </p>
                </div>

                <div className="grid grid-cols-4 gap-2">
                  {BLUE_LOCK_STRIKERS.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setShowcaseIndex(idx)}
                      className={`flex flex-col items-center gap-1 rounded-xl border px-2 py-2 transition ${
                        idx === showcaseIndex
                          ? 'border-cyan-400 bg-cyan-400/15 text-white shadow-[0_0_16px_-4px_rgba(0,229,255,0.45)]'
                          : 'border-white/10 bg-white/5 text-blue-100/70 hover:border-white/25 hover:bg-white/10'
                      }`}
                    >
                      <img
                        src={s.image}
                        alt={s.shortName}
                        className="h-9 w-9 rounded-lg bg-[#050814] object-cover object-top"
                      />
                      <span className="font-display text-[10px] font-semibold uppercase">
                        {s.shortName}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="relative col-span-5 flex h-[245px] items-start justify-center overflow-hidden">
                <AnimatePresence mode="wait">
                  <motion.img
                    key={featuredStriker.id}
                    src={featuredStriker.image}
                    alt={featuredStriker.name}
                    initial={{ opacity: 0, y: 18, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -12, scale: 0.96 }}
                    transition={{ duration: 0.28 }}
                    style={
                      featuredStriker.id === 'isagi' ? { clipPath: 'inset(0 0 12% 0)' } : undefined
                    }
                    className="h-[280px] w-full object-contain object-top drop-shadow-[0_12px_28px_rgba(0,102,255,0.5)]"
                  />
                </AnimatePresence>
              </div>
            </div>
          </motion.div>

          {/* Right Frosted-Glass Auth Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.08 }}
            className="mx-auto w-full max-w-md lg:col-span-5"
          >
            {/* Mobile Brand Header */}
            <div className="mb-6 flex flex-col items-center text-center lg:hidden">
              <BlueLockEmblem size={52} className="mb-2.5" />
              <span className="bl-badge mb-2">Project Blue Lock // Striker Gate</span>
              <h1 className="font-display text-2xl font-bold tracking-wider text-slate-900 uppercase sm:text-3xl dark:text-white">
                FocusFlow Arena
              </h1>
              <p className="mt-1.5 max-w-xs text-xs text-slate-600 sm:text-sm dark:text-cyan-100/75">
                Awaken your Ego. Lock into Flow and climb from Rank #300 to #1.
              </p>
              <div className="mt-3 flex items-center justify-center gap-2">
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
              {/* Mode Tabs with Animated Indicator */}
              <div className="relative mb-6 grid grid-cols-2 rounded-2xl border border-blue-200/70 bg-slate-100/90 p-1 dark:border-slate-700/70 dark:bg-[#0D1630]/90">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError(null);
                  }}
                  className={`relative rounded-xl py-2 font-display text-xs font-semibold tracking-wide transition sm:text-sm ${
                    mode === 'login'
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-accent dark:text-white'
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
                  className={`relative rounded-xl py-2 font-display text-xs font-semibold tracking-wide transition sm:text-sm ${
                    mode === 'register'
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-accent dark:text-white'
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
                        mode === 'register'
                          ? 'Min 8 chars (letter + number)'
                          : 'Enter your password'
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

                <button
                  type="submit"
                  disabled={submitting}
                  className="apple-btn-primary w-full py-3"
                >
                  {submitting
                    ? 'Authenticating...'
                    : mode === 'login'
                      ? 'Sign In'
                      : 'Create Account'}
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
          </motion.div>
        </div>

        {/* Scroll-Reveal Arena Feature Showcase */}
        <motion.div
          initial={{ opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5 }}
          className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
        >
          {ARENA_FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <TiltCard key={feat.title} className="apple-card overflow-hidden p-5">
                <img
                  src={feat.striker.image}
                  alt=""
                  loading="lazy"
                  className="pointer-events-none absolute -right-4 -bottom-6 h-28 w-28 object-contain object-top opacity-[0.12] dark:opacity-[0.18]"
                />
                <div className="relative z-10">
                  <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl border border-accent/30 bg-accent-soft text-accent">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-display text-sm font-bold tracking-wide text-slate-900 uppercase dark:text-white">
                    {feat.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {feat.description}
                  </p>
                </div>
              </TiltCard>
            );
          })}
        </motion.div>
      </section>
    </div>
  );
};

export default LoginPage;
