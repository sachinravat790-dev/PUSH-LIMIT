import { KeyRound, Lock, Phone, Shield, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useStore } from '../context/StoreContext.jsx';

export function AuthModal({ isOpen, onClose, initialMode = 'otp_login' }) {
  const { applySession } = useAuth();
  const { showToast } = useStore();

  const [mode, setMode] = useState(initialMode);
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [devOtpHint, setDevOtpHint] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [resetToken, setResetToken] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setError('');
      setOtp('');
      setOtpSent(false);
      setDevOtpHint('');
      setResetToken('');
    }
  }, [isOpen, initialMode]);

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setInterval(() => {
      setCooldown((c) => (c > 0 ? c - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  if (!isOpen) return null;

  const currentPurpose =
    mode === 'signup'
      ? 'signup'
      : mode === 'forgot'
        ? 'password_reset'
        : 'login';

  const handleSendOtp = async (e) => {
    e?.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest('/api/auth/otp/send', {
        method: 'POST',
        body: { mobile: mobile.trim(), purpose: currentPurpose },
      });
      setOtpSent(true);
      setCooldown(res?.data?.resendCooldownSeconds || 30);
      setDevOtpHint(res?.data?.devOtp || '');
      showToast('6-digit OTP sent to your mobile');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const payload = {
        mobile: mobile.trim(),
        purpose: currentPurpose,
        otp: otp.trim(),
      };
      if (mode === 'signup') {
        payload.name = name.trim();
        if (email.trim()) payload.email = email.trim();
        if (password) payload.password = password;
      }

      const res = await apiRequest('/api/auth/otp/verify', {
        method: 'POST',
        body: payload,
      });

      if (mode === 'forgot') {
        setResetToken(res.data.resetToken);
        showToast('OTP verified. Set your new password.');
      } else {
        applySession(res.data.accessToken, res.data.user);
        showToast(mode === 'signup' ? 'Welcome to Push Limit!' : 'Logged in successfully');
        onClose();
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await apiRequest('/api/auth/login', {
        method: 'POST',
        body: { identifier: identifier.trim(), password },
      });
      applySession(res.data.accessToken, res.data.user);
      showToast('Welcome back to Push Limit');
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await apiRequest('/api/auth/forgot-password/reset', {
        method: 'POST',
        body: { resetToken, newPassword },
      });
      showToast('Password updated! Please login.');
      setMode('password_login');
      setPassword('');
      setNewPassword('');
      setResetToken('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleInfo = async () => {
    setError('');
    try {
      await apiRequest('/api/auth/google', {
        method: 'POST',
        body: { idToken: 'google_oauth_client_not_initialized' },
      });
    } catch (err) {
      setError(
        err.message ||
          'Add GOOGLE_CLIENT_ID in backend .env to enable live Google Sign-In.'
      );
    }
  };

  const switchMode = (nextMode) => {
    setMode(nextMode);
    setError('');
    setOtp('');
    setOtpSent(false);
    setDevOtpHint('');
    setResetToken('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl sm:p-7">
        <button
          type="button"
          onClick={onClose}
          className="absolute right-5 top-5 rounded-full bg-zinc-100 p-2 text-zinc-600 hover:bg-zinc-200 hover:text-zinc-950"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold text-emerald-700">
            <Shield className="h-3.5 w-3.5" /> OTP & HttpOnly Cookie Protected
          </div>
          <h2 className="font-display mt-2.5 text-2xl font-bold text-zinc-950">
            {mode === 'signup'
              ? 'Join Push Limit'
              : mode === 'password_login'
                ? 'Password Login'
                : mode === 'forgot'
                  ? 'Reset Password'
                  : 'Mobile OTP Login'}
          </h2>
          <p className="mt-1 text-xs text-zinc-500">
            {mode === 'signup'
              ? 'Quick signup — sirf Name, Mobile aur optional Email.'
              : 'India mobile OTP verification ke saath safe shopping.'}
          </p>
        </div>

        {/* Mode Switch Tabs */}
        <div className="mb-5 grid grid-cols-3 gap-1.5 rounded-2xl bg-zinc-100 p-1 text-xs font-bold">
          <button
            type="button"
            onClick={() => switchMode('otp_login')}
            className={`rounded-xl py-2 transition ${
              mode === 'otp_login'
                ? 'bg-[#0E1525] text-white shadow-2xs'
                : 'text-zinc-600 hover:text-zinc-950'
            }`}
          >
            Mobile OTP
          </button>
          <button
            type="button"
            onClick={() => switchMode('signup')}
            className={`rounded-xl py-2 transition ${
              mode === 'signup'
                ? 'bg-[#0E1525] text-white shadow-2xs'
                : 'text-zinc-600 hover:text-zinc-950'
            }`}
          >
            Signup
          </button>
          <button
            type="button"
            onClick={() => switchMode('password_login')}
            className={`rounded-xl py-2 transition ${
              mode === 'password_login' || mode === 'forgot'
                ? 'bg-[#0E1525] text-white shadow-2xs'
                : 'text-zinc-600 hover:text-zinc-950'
            }`}
          >
            Password
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        {(mode === 'otp_login' || mode === 'signup') && (
          <form onSubmit={otpSent ? handleVerifyOtp : handleSendOtp} className="space-y-3.5">
            {mode === 'signup' && (
              <>
                <div>
                  <label className="mb-1 block text-xs font-bold text-zinc-700">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={80}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Aarav Sharma"
                    className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-[#0E1525]"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-zinc-700">
                    Email (Optional)
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="aarav@example.com"
                    className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-[#0E1525]"
                  />
                </div>
              </>
            )}

            <div>
              <label className="mb-1 block text-xs font-bold text-zinc-700">
                Mobile Number (10-digit) *
              </label>
              <div className="flex items-center rounded-xl border border-zinc-300 bg-white px-3 focus-within:border-[#0E1525]">
                <Phone className="mr-2 h-4 w-4 text-zinc-400" />
                <span className="mr-2 text-sm font-bold text-zinc-500">+91</span>
                <input
                  type="tel"
                  required
                  pattern="[6-9][0-9]{9}"
                  maxLength={10}
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                  placeholder="9876543210"
                  disabled={otpSent}
                  className="w-full bg-transparent py-2.5 text-sm text-zinc-900 outline-none disabled:opacity-60"
                />
              </div>
            </div>

            {otpSent && (
              <>
                {devOtpHint && (
                  <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
                    Dev Mode OTP: <span className="font-mono font-bold">{devOtpHint}</span>
                  </div>
                )}

                <div>
                  <div className="mb-1 flex items-center justify-between text-xs">
                    <label className="font-bold text-zinc-700">Enter 6-Digit OTP *</label>
                    <button
                      type="button"
                      disabled={cooldown > 0 || loading}
                      onClick={handleSendOtp}
                      className="font-bold text-[#0E1525] disabled:text-zinc-400"
                    >
                      {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    placeholder="••••••"
                    className="w-full rounded-xl border border-zinc-300 bg-zinc-50 px-3.5 py-2.5 text-center font-mono text-base font-bold tracking-[0.4em] text-zinc-950 outline-none focus:border-[#0E1525]"
                  />
                </div>

                {mode === 'signup' && (
                  <div>
                    <label className="mb-1 block text-xs font-bold text-zinc-700">
                      Set Password (Optional — 8+ chars, Aa1)
                    </label>
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Optional password for email login"
                      className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-[#0E1525]"
                    />
                  </div>
                )}
              </>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-2xl bg-[#0E1525] py-3 text-sm font-bold text-white shadow-lg hover:bg-slate-800 disabled:opacity-50"
            >
              {loading
                ? 'Please wait...'
                : otpSent
                  ? mode === 'signup'
                    ? 'Verify OTP & Create Account'
                    : 'Verify OTP & Login'
                  : 'Send 6-Digit OTP'}
            </button>
          </form>
        )}

        {mode === 'password_login' && (
          <form onSubmit={handlePasswordLogin} className="space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-bold text-zinc-700">
                Email or Mobile Number
              </label>
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="aarav@example.com or 9876543210"
                className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-[#0E1525]"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between text-xs">
                <label className="font-bold text-zinc-700">Password</label>
                <button
                  type="button"
                  onClick={() => switchMode('forgot')}
                  className="font-bold text-[#0E1525] hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <div className="flex items-center rounded-xl border border-zinc-300 bg-white px-3 focus-within:border-[#0E1525]">
                <Lock className="mr-2 h-4 w-4 text-zinc-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-transparent py-2.5 text-sm text-zinc-900 outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-2xl bg-[#0E1525] py-3 text-sm font-bold text-white shadow-lg hover:bg-slate-800 disabled:opacity-50"
            >
              {loading ? 'Signing in...' : 'Login'}
            </button>
          </form>
        )}

        {mode === 'forgot' && !resetToken && (
          <form onSubmit={otpSent ? handleVerifyOtp : handleSendOtp} className="space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-bold text-zinc-700">
                Registered Mobile Number
              </label>
              <input
                type="tel"
                required
                pattern="[6-9][0-9]{9}"
                maxLength={10}
                value={mobile}
                onChange={(e) => setMobile(e.target.value.replace(/\D/g, ''))}
                disabled={otpSent}
                placeholder="9876543210"
                className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-[#0E1525]"
              />
            </div>

            {otpSent && (
              <>
                {devOtpHint && (
                  <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                    Dev Mode OTP: <span className="font-mono font-bold">{devOtpHint}</span>
                  </div>
                )}
                <div>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="font-bold text-zinc-700">Enter OTP</span>
                    <button
                      type="button"
                      disabled={cooldown > 0}
                      onClick={handleSendOtp}
                      className="font-bold text-[#0E1525] disabled:text-zinc-400"
                    >
                      {cooldown > 0 ? `Resend in ${cooldown}s` : 'Resend OTP'}
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                    className="w-full rounded-xl border border-zinc-300 bg-zinc-50 px-3.5 py-2.5 text-center font-mono text-base font-bold tracking-[0.4em] text-zinc-950 outline-none"
                  />
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-2xl bg-[#0E1525] py-3 text-sm font-bold text-white hover:bg-slate-800"
            >
              {otpSent ? 'Verify Reset OTP' : 'Send Reset OTP'}
            </button>
          </form>
        )}

        {mode === 'forgot' && resetToken && (
          <form onSubmit={handleResetPassword} className="space-y-3.5">
            <div>
              <label className="mb-1 block text-xs font-bold text-zinc-700">
                New Strong Password (8+ chars, Aa1)
              </label>
              <div className="flex items-center rounded-xl border border-zinc-300 bg-white px-3">
                <KeyRound className="mr-2 h-4 w-4 text-zinc-400" />
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="NewPushLimit@123"
                  className="w-full bg-transparent py-2.5 text-sm text-zinc-900 outline-none"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-2xl bg-[#0E1525] py-3 text-sm font-bold text-white hover:bg-slate-800"
            >
              Update Password
            </button>
          </form>
        )}

        <div className="mt-5 border-t border-zinc-200 pt-4">
          <button
            type="button"
            onClick={handleGoogleInfo}
            className="flex w-full items-center justify-center gap-2 rounded-2xl border border-zinc-300 bg-white py-2.5 text-xs font-bold text-zinc-800 hover:bg-zinc-50"
          >
            Continue with Google
          </button>
        </div>
      </div>
    </div>
  );
}
