import { useState, type FormEvent } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  updateProfile,
} from 'firebase/auth';
import { X } from 'lucide-react';
import { auth, googleProvider } from '../lib/firebase';

export type AuthModalMode = 'login' | 'signup';

interface AuthModalProps {
  isOpen: boolean;
  mode: AuthModalMode;
  promptReason?: string | null;
  onChangeMode: (mode: AuthModalMode) => void;
  onClose: () => void;
}

function mapAuthError(err: unknown): string {
  const code = (err as { code?: string })?.code ?? '';
  if (code === 'auth/operation-not-allowed') {
    return 'Email/Password sign-in is not enabled yet in Firebase Console (Authentication -> Sign-in method -> Email/Password). Use Continue with Google or enable Email/Password in Firebase Console.';
  }
  if (code === 'auth/email-already-in-use') {
    return 'An account with this email already exists. Try logging in instead.';
  }
  if (code === 'auth/invalid-credential' || code === 'auth/wrong-password' || code === 'auth/user-not-found') {
    return 'Invalid email or password.';
  }
  if (code === 'auth/weak-password') {
    return 'Password must be at least 6 characters.';
  }
  if (code === 'auth/popup-closed-by-user') {
    return 'Google sign-in popup was closed before completing.';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'This preview domain needs to be authorized under Firebase Console -> Authentication -> Settings -> Authorized domains.';
  }
  return err instanceof Error ? err.message : 'Authentication failed. Please try again.';
}

export function AuthModal({
  isOpen,
  mode,
  promptReason,
  onChangeMode,
  onClose,
}: AuthModalProps) {
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleGoogleSignIn = async () => {
    setErrorMessage(null);
    setSubmitting(true);
    try {
      await signInWithPopup(auth, googleProvider);
      onClose();
    } catch (err) {
      setErrorMessage(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleEmailSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMessage('Please enter both email and password.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'signup') {
        const cred = await createUserWithEmailAndPassword(auth, trimmedEmail, password);
        const cleanName = displayName.trim().slice(0, 80);
        if (cleanName) {
          await updateProfile(cred.user, { displayName: cleanName });
        }
      } else {
        await signInWithEmailAndPassword(auth, trimmedEmail, password);
      }
      onClose();
    } catch (err) {
      setErrorMessage(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#161A20] p-6 sm:p-7 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="auth-modal-title"
              className="font-display text-2xl font-bold text-[#0D0F12] dark:text-white"
            >
              {mode === 'login' ? 'Log In' : 'Create Account'}
            </h2>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
              {promptReason ??
                'Sync your saved garage, favorites, star ratings, and poll votes across devices.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close authentication modal"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="mt-5 grid grid-cols-2 gap-1 rounded-lg border border-slate-200 dark:border-white/10 bg-[#F4F6F8] dark:bg-[#0D0F12] p-1">
          <button
            type="button"
            onClick={() => {
              setErrorMessage(null);
              onChangeMode('login');
            }}
            className={`min-h-[36px] rounded-md text-xs font-semibold transition-colors ${
              mode === 'login'
                ? 'bg-white text-[#0D0F12] shadow-sm dark:bg-[#161A20] dark:text-[#CCFF00]'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Log In
          </button>
          <button
            type="button"
            onClick={() => {
              setErrorMessage(null);
              onChangeMode('signup');
            }}
            className={`min-h-[36px] rounded-md text-xs font-semibold transition-colors ${
              mode === 'signup'
                ? 'bg-white text-[#0D0F12] shadow-sm dark:bg-[#161A20] dark:text-[#CCFF00]'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Sign Up
          </button>
        </div>

        {/* Google Auth */}
        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={submitting}
          className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center gap-2.5 rounded-lg border border-slate-300 dark:border-white/20 bg-white dark:bg-[#0D0F12] px-4 py-2.5 text-sm font-semibold text-[#0D0F12] dark:text-white hover:border-slate-400 dark:hover:border-[#CCFF00]/60 transition-colors disabled:opacity-50"
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.22 1.18-3.24 0-5.98-2.19-6.96-5.13H1.04v3.14C3.05 21.17 7.21 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.04 14.04c-.25-.74-.39-1.54-.39-2.36 0-.82.14-1.62.39-2.36V6.18H1.04C.38 7.5 0 9 0 10.68c0 1.68.38 3.18 1.04 4.5l4-3.14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.8 0 3.41.62 4.68 1.84l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.05 2.83 1.04 6.94l4 3.14C6.02 6.94 8.76 4.75 12 4.75Z"
            />
          </svg>
          <span>Continue with Google</span>
        </button>

        <div className="my-5 flex items-center gap-3">
          <div className="h-px flex-1 bg-slate-200 dark:bg-white/10" />
          <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
            or with email
          </span>
          <div className="h-px flex-1 bg-slate-200 dark:bg-white/10" />
        </div>

        {/* Email / Password Form */}
        <form onSubmit={handleEmailSubmit} className="space-y-3.5">
          {mode === 'signup' && (
            <div>
              <label
                htmlFor="auth-display-name"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Rider Name
              </label>
              <input
                id="auth-display-name"
                type="text"
                maxLength={80}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Alex Rivera"
                className="mt-1 min-h-[40px] w-full rounded-lg border border-slate-300 dark:border-white/15 bg-[#F4F6F8] dark:bg-[#0D0F12] px-3 py-2 text-sm text-[#0D0F12] dark:text-white focus:border-[#007C8C] dark:focus:border-[#CCFF00] focus:outline-none"
              />
            </div>
          )}

          <div>
            <label
              htmlFor="auth-email"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Email
            </label>
            <input
              id="auth-email"
              type="email"
              required
              maxLength={160}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="rider@example.com"
              className="mt-1 min-h-[40px] w-full rounded-lg border border-slate-300 dark:border-white/15 bg-[#F4F6F8] dark:bg-[#0D0F12] px-3 py-2 text-sm text-[#0D0F12] dark:text-white focus:border-[#007C8C] dark:focus:border-[#CCFF00] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="auth-password"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="mt-1 min-h-[40px] w-full rounded-lg border border-slate-300 dark:border-white/15 bg-[#F4F6F8] dark:bg-[#0D0F12] px-3 py-2 text-sm text-[#0D0F12] dark:text-white focus:border-[#007C8C] dark:focus:border-[#CCFF00] focus:outline-none"
            />
          </div>

          {errorMessage && (
            <p
              role="alert"
              className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-600 dark:text-red-300"
            >
              {errorMessage}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 inline-flex min-h-[44px] w-full items-center justify-center rounded-lg bg-[#0D0F12] dark:bg-[#CCFF00] px-4 py-2.5 text-sm font-semibold text-white dark:text-[#0D0F12] hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {submitting
              ? 'Please wait...'
              : mode === 'login'
              ? 'Log In with Email'
              : 'Sign Up with Email'}
          </button>
        </form>
      </div>
    </div>
  );
}
