import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthBrand from "./AuthBrand.jsx";

const OTP_LENGTH = 6;

const OtpVerification = () => {
  const [otp, setOtp] = useState(Array(OTP_LENGTH).fill(""));
  const inputs = useRef([]);
  const navigate = useNavigate();
  const email = sessionStorage.getItem("resetEmail") || "";
  const code = otp.join("");

  const updateDigit = (index, value) => {
    const digit = value.replace(/\D/g, "").slice(-1);
    setOtp((current) => current.map((item, position) => position === index ? digit : item));
    if (digit && index < OTP_LENGTH - 1) inputs.current[index + 1]?.focus();
  };

  const handlePaste = (event) => {
    const pasted = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, OTP_LENGTH);
    if (!pasted) return;
    event.preventDefault();
    setOtp(Array.from({ length: OTP_LENGTH }, (_, index) => pasted[index] || ""));
    inputs.current[Math.min(pasted.length, OTP_LENGTH) - 1]?.focus();
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (code.length !== OTP_LENGTH || !email) return;
    navigate("/reset-password", { state: { email, otp: code, otpVerified: true } });
  };

  return (
    <div className="mx-auto w-full max-w-[285px] text-[#111827]">
      <AuthBrand />
      <div className="text-center">
        <h1 className="text-[18px] font-semibold leading-6 tracking-normal text-[#111111]">Reset Password</h1>
        <p className="mt-1 text-sm text-[#111111]">Enter the OTP sent to your mail.</p>
      </div>

      <form onSubmit={handleSubmit} className="mt-9">
        <div className="flex justify-between gap-2.5" onPaste={handlePaste}>
          {otp.map((digit, index) => (
            <input
              key={index}
              ref={(element) => { inputs.current[index] = element; }}
              type="text"
              inputMode="numeric"
              autoComplete={index === 0 ? "one-time-code" : "off"}
              aria-label={`OTP digit ${index + 1}`}
              maxLength={1}
              value={digit}
              onChange={(event) => updateDigit(index, event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Backspace" && !digit && index > 0) inputs.current[index - 1]?.focus();
                if (event.key === "ArrowLeft" && index > 0) inputs.current[index - 1]?.focus();
                if (event.key === "ArrowRight" && index < OTP_LENGTH - 1) inputs.current[index + 1]?.focus();
              }}
              onFocus={(event) => event.target.select()}
              className="h-10 min-w-0 flex-1 rounded-lg border border-slate-300 bg-white text-center text-lg text-slate-900 outline-none transition focus:border-blue-700 focus:ring-1 focus:ring-blue-700"
            />
          ))}
        </div>
        <button type="submit" disabled={code.length !== OTP_LENGTH || !email} className="mt-6 h-12 w-full rounded-md border border-blue-950 bg-blue-800 text-sm font-medium text-white transition hover:bg-blue-900 disabled:cursor-not-allowed disabled:border-transparent disabled:bg-[#b8c6e4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2">
          Send
        </button>
      </form>

      <div className="mt-5 text-center">
        <Link to="/forgot-password" className="text-sm text-blue-800 hover:underline">Change email</Link>
      </div>
    </div>
  );
};

export default OtpVerification;
