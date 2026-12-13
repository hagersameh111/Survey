import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { resetPassword as resetPasswordRequest } from "../../api/auth";
import AuthBrand from "./AuthBrand.jsx";

const passwordRules = [
  "Must contain at least 8 characters.",
  "Must contain at least 1 uppercase letter.",
  "Must contain at least 1 lowercase letter.",
  "Must contain at least 1 digit (0-9).",
  "No spaces allowed.",
];

const PasswordField = ({ id, label, value, onChange, visible, onToggle }) => (
  <div>
    <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-700">{label}</label>
    <div className="relative">
      <input
        id={id}
        type={visible ? "text" : "password"}
        autoComplete={id === "new-password" ? "new-password" : "new-password"}
        minLength={8}
        required
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="h-12 w-full rounded-md border border-slate-300 bg-white px-3 pr-11 text-sm text-slate-900 outline-none transition focus:border-blue-700 focus:ring-1 focus:ring-blue-700"
      />
      <button type="button" onClick={onToggle} aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`} className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-slate-500 hover:text-slate-800">
        {visible ? <EyeOff size={17} /> : <Eye size={17} />}
      </button>
    </div>
  </div>
);

const ResetPassword = () => {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [confirmVisible, setConfirmVisible] = useState(false);
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [complete, setComplete] = useState(false);

  const handleReset = async (event) => {
    event.preventDefault();
    setError("");
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)\S{8,100}$/.test(password)) {
      setError("Choose a password that meets all the requirements below.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    const token = searchParams.get("token");
    if (!token) {
      setError(location.state?.otpVerified
        ? "Email OTP password reset is not connected to the server yet. Use a one-time reset link from your workspace admin."
        : "This password reset link is missing its token.");
      return;
    }
    setSaving(true);
    try {
      await resetPasswordRequest({ token, password });
      setComplete(true);
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Could not reset the password. The link may have expired.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-[285px] text-[#111827]">
      <AuthBrand />
      <div className="mb-8 text-center">
        <h1 className="text-[18px] font-semibold leading-6 tracking-normal text-[#111111]">Reset Password</h1>
        <p className="mt-1 text-sm text-[#111111]">Choose a new password.</p>
      </div>

      {error && <p role="alert" className="mb-4 rounded-md bg-red-50 p-3 text-sm leading-5 text-red-700">{error}</p>}
      {complete ? <div role="status" className="rounded-md bg-green-50 p-4 text-sm text-green-800">Password updated successfully. <Link to="/login" className="font-semibold underline">Sign in</Link></div> : <form onSubmit={handleReset} className="space-y-5">
        <PasswordField id="new-password" label="New Password" value={password} onChange={setPassword} visible={passwordVisible} onToggle={() => setPasswordVisible((visible) => !visible)} />

        <div className="text-sm text-slate-600">
          <p className="mb-3">Password must have:</p>
          <ul className="space-y-2 pl-2 text-xs leading-5 text-slate-400">
            {passwordRules.map((rule) => <li key={rule}>• &nbsp;{rule}</li>)}
          </ul>
        </div>

        <PasswordField id="confirm-password" label="Confirm Password" value={confirmPassword} onChange={setConfirmPassword} visible={confirmVisible} onToggle={() => setConfirmVisible((visible) => !visible)} />

        <button type="submit" disabled={saving} className="h-12 w-full rounded-md border border-blue-950 bg-blue-800 text-sm font-medium text-white transition hover:bg-blue-900 disabled:cursor-wait disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2">
          {saving ? "Updating…" : "Confirm"}
        </button>
      </form>}
    </div>
  );
};

export default ResetPassword;
