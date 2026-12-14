import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  KeyRound,
  Lock,
  LogOut,
  ShieldCheck,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { useState } from 'react';
import { apiRequest } from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useStore } from '../../context/StoreContext.jsx';

export function ProfileTab() {
  const { user, setUser, applySession, logout } = useAuth();
  const { showToast } = useStore();

  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileErr, setProfileErr] = useState('');

  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoErr, setPhotoErr] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingPw, setSavingPw] = useState(false);
  const [pwErr, setPwErr] = useState('');

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [deleteErr, setDeleteErr] = useState('');

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    setDeleteErr('');
    setDeleting(true);
    try {
      await apiRequest('/api/buyer/account', {
        method: 'DELETE',
        body: {
          confirmText: deleteConfirm.trim(),
          ...(deletePassword ? { currentPassword: deletePassword } : {}),
        },
      });
      showToast('Account deleted safely');
      applySession(null, null);
    } catch (err) {
      setDeleteErr(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileErr('');
    setSavingProfile(true);
    try {
      const res = await apiRequest('/api/buyer/profile', {
        method: 'PATCH',
        body: { name: name.trim(), email: email.trim() },
      });
      setUser(res.data.user);
      showToast('Profile updated successfully');
    } catch (err) {
      setProfileErr(err.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoErr('');
    setUploadingPhoto(true);
    try {
      const formData = new FormData();
      formData.append('avatar', file);
      const res = await apiRequest('/api/buyer/profile/avatar', {
        method: 'POST',
        body: formData,
        isFormData: true,
      });
      setUser(res.data.user);
      showToast('Profile photo updated');
    } catch (err) {
      setPhotoErr(err.message);
    } finally {
      setUploadingPhoto(false);
      e.target.value = '';
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwErr('');
    setSavingPw(true);
    try {
      const body = { newPassword };
      if (currentPassword) body.currentPassword = currentPassword;
      const res = await apiRequest('/api/buyer/profile/change-password', {
        method: 'POST',
        body,
      });
      applySession(res.data.accessToken, res.data.user);
      setCurrentPassword('');
      setNewPassword('');
      showToast('Password updated & other sessions logged out');
    } catch (err) {
      setPwErr(err.message);
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-5 rounded-2xl border border-zinc-200 bg-zinc-50 p-5">
        <div className="relative h-20 w-20 overflow-hidden rounded-2xl border border-zinc-200 bg-white">
          {user?.avatarUrl ? (
            <img src={user.avatarUrl} alt={user.name} className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-[#0E1525] text-2xl font-black text-white">
              {user?.name?.charAt(0)?.toUpperCase() || <UserIcon className="h-8 w-8" />}
            </div>
          )}
        </div>

        <div className="min-w-[200px] flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-lg font-bold text-zinc-950">{user?.name}</h2>
            {user?.isMobileVerified && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                <CheckCircle2 className="h-3 w-3" /> Mobile Verified
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-zinc-500">
            +91 {user?.mobile} {user?.email ? `· ${user.email}` : ''}
          </p>

          <label className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-zinc-300 bg-white px-3 py-1.5 text-xs font-bold text-zinc-800 hover:border-[#0E1525]">
            <Camera className="h-3.5 w-3.5 text-[#0E1525]" />
            <span>{uploadingPhoto ? 'Uploading...' : 'Upload Profile Photo (JPG/PNG/WEBP)'}</span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handlePhotoChange}
              disabled={uploadingPhoto}
              className="hidden"
            />
          </label>
          {photoErr && <p className="mt-1.5 text-xs text-red-600">{photoErr}</p>}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={handleSaveProfile}
          className="space-y-4 rounded-2xl border border-zinc-200 bg-zinc-50/70 p-5"
        >
          <h3 className="flex items-center gap-2 text-sm font-bold text-zinc-950">
            <UserIcon className="h-4 w-4 text-[#0E1525]" /> Personal Details
          </h3>

          {profileErr && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {profileErr}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-bold text-zinc-600">Full Name *</label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={80}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-[#0E1525]"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-zinc-600">
              Mobile Number (Locked & Verified)
            </label>
            <input
              type="text"
              disabled
              value={`+91 ${user?.mobile || ''}`}
              className="w-full rounded-xl border border-zinc-200 bg-zinc-100 px-3.5 py-2.5 text-sm text-zinc-500"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-zinc-600">
              Email Address (Optional)
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-[#0E1525]"
            />
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="w-full rounded-xl bg-[#0E1525] py-2.5 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {savingProfile ? 'Saving...' : 'Save Profile Changes'}
          </button>
        </form>

        <form
          onSubmit={handleChangePassword}
          className="space-y-4 rounded-2xl border border-zinc-200 bg-zinc-50/70 p-5"
        >
          <div className="flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-sm font-bold text-zinc-950">
              <KeyRound className="h-4 w-4 text-[#0E1525]" /> Password & Security
            </h3>
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
              <ShieldCheck className="h-3.5 w-3.5" /> Bcrypt Encrypted
            </span>
          </div>

          {pwErr && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {pwErr}
            </div>
          )}

          <div>
            <label className="mb-1 block text-xs font-bold text-zinc-600">
              Current Password (leave blank if setting first time)
            </label>
            <div className="flex items-center rounded-xl border border-zinc-300 bg-white px-3">
              <Lock className="mr-2 h-4 w-4 text-zinc-400" />
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Current password"
                className="w-full bg-transparent py-2.5 text-sm text-zinc-900 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-zinc-600">
              New Strong Password (8+ chars, Aa1)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="e.g. PushLimit@2026"
              className="w-full rounded-xl border border-zinc-300 bg-white px-3.5 py-2.5 text-sm text-zinc-900 outline-none focus:border-[#0E1525]"
            />
          </div>

          <p className="text-[11px] text-zinc-500">
            Changing your password automatically logs out all other active sessions.
          </p>

          <button
            type="submit"
            disabled={savingPw}
            className="w-full rounded-xl border border-zinc-300 bg-white py-2.5 text-xs font-bold text-zinc-900 hover:border-[#0E1525] disabled:opacity-50"
          >
            {savingPw ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>

      {/* Session & Account Controls: Logout / Delete Account */}
      <div className="rounded-2xl border border-red-200 bg-red-50/40 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-bold text-red-900">
              <AlertTriangle className="h-4 w-4 text-red-600" /> Session &amp; Account Controls
            </h3>
            <p className="mt-0.5 text-xs text-slate-600">
              Logout all devices or permanently deactivate your Push Limit buyer account.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={async () => {
                await logout();
                showToast('Logged out from all sessions');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-[#0E1525] hover:border-[#0E1525]"
            >
              <LogOut className="h-3.5 w-3.5" /> Logout
            </button>
            <button
              type="button"
              onClick={() => setDeleteOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-red-300 bg-white px-4 py-2 text-xs font-bold text-red-700 hover:bg-red-100"
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete Account
            </button>
          </div>
        </div>

        {deleteOpen && (
          <form onSubmit={handleDeleteAccount} className="mt-4 space-y-3 border-t border-red-200 pt-4">
            {deleteErr && (
              <div className="rounded-xl border border-red-300 bg-red-100 px-3 py-2 text-xs text-red-800">
                {deleteErr}
              </div>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                required
                value={deleteConfirm}
                onChange={(e) => setDeleteConfirm(e.target.value)}
                placeholder='Type "DELETE" to confirm *'
                className="rounded-xl border border-red-300 bg-white px-3 py-2 text-xs text-[#0E1525] outline-none"
              />
              <input
                type="password"
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                placeholder="Current password (if set)"
                className="rounded-xl border border-red-300 bg-white px-3 py-2 text-xs text-[#0E1525] outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={deleting}
              className="rounded-xl bg-red-600 px-5 py-2 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-50"
            >
              {deleting ? 'Deleting...' : 'Permanently Delete Account'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
