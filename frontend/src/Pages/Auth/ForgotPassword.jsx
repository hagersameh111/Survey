import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthBrand from "./AuthBrand.jsx";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const navigate = useNavigate();

  const handleSend = (event) => {
    event.preventDefault();
    sessionStorage.setItem("resetEmail", email.trim());
    navigate("/verify-otp");
  };

  return (
    <div className="mx-auto w-full max-w-[285px] text-[#111827]">
      <AuthBrand />
      <div className="text-center">
        <h1 className="text-[18px] font-semibold leading-6 tracking-normal text-[#111111]">Reset Password</h1>
        <p className="mt-1 text-sm text-[#111111]">Enter your email address to send you OTP</p>
      </div>

      <form onSubmit={handleSend} className="mt-8">
        <label htmlFor="reset-email" className="mb-1.5 block text-sm font-medium text-slate-700">Email</label>
        <input
          id="reset-email"
          type="email"
          autoComplete="email"
          required
          placeholder="Enter your email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="h-12 w-full rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-500 focus:border-blue-700 focus:ring-1 focus:ring-blue-700"
        />
        <button type="submit" className="mt-6 h-12 w-full rounded-md border border-blue-950 bg-blue-800 text-sm font-medium text-white transition hover:bg-blue-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2">
          Send
        </button>
      </form>

      <div className="mt-5 text-center">
        <Link to="/login" className="text-sm text-blue-800 hover:underline">Back to Login</Link>
      </div>
    </div>
  );
};

export default ForgotPassword;
