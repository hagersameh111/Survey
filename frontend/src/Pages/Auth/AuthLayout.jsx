import { Outlet } from "react-router-dom";

const AuthLayout = () => {
  return (
    <div className="flex min-h-screen w-full bg-[#0A0F1C]">
      {/* Left Side - Marketing & Dashboard Background */}
      <div className="relative hidden w-[58%] flex-col justify-between overflow-hidden px-[42px] py-9 lg:flex">
        {/* Placeholder for the App Dashboard Background */}
        <img 
          src="/Container.png" 
          alt="Dashboard Background" 
          className="absolute inset-0 h-full w-full object-cover opacity-60"
        />
        
        {/* Dark gradient overlay for readability if needed */}
        <div className="absolute inset-0 bg-gradient-to-b from-[#06163f]/15 via-transparent to-[#050713]/65" />
        
        {/* Top Text overlay */}
        <div className="relative z-10 mt-8 text-white">
          <h1 className="mb-3 text-[40px] font-bold leading-tight xl:text-[44px]">
            Smarter <span className="text-blue-500">Surveys</span>, Shorter <span className="text-blue-500">Links</span>.
          </h1>
          <p className="text-center text-lg text-slate-200">
            Create professional surveys and smart short links.
          </p>
        </div>

        {/* Bottom Feature Cards */}
        <div className="relative z-10 flex gap-[30px]">
          <div className="flex-1 rounded-xl border border-white/10 bg-[#1E293B]/80 p-6 backdrop-blur-md">
            <h3 className="mb-2 text-lg font-bold text-blue-300">Create your surveys</h3>
            <p className="text-sm leading-relaxed text-slate-300">
              Create beautiful, customizable surveys that help you collect feedback, understand your audience, and make informed decisions.
            </p>
          </div>

          <div className="flex-1 rounded-xl border border-white/10 bg-[#1E293B]/80 p-6 backdrop-blur-md">
            <h3 className="mb-2 text-lg font-bold text-blue-300">URLs shortener</h3>
            <p className="text-sm leading-relaxed text-slate-300">
              Transform long, complex URLs into short, clean, and shareable links. Track clicks, monitor performance, and manage all your links from one intuitive dashboard.
            </p>
          </div>
        </div>
      </div>

      {/* Right Side - Form Container */}
      <div className="flex w-full flex-col items-center justify-start bg-white px-8 pb-12 pt-[12vh] shadow-2xl sm:px-16 lg:w-[42%] lg:pt-[20vh] xl:px-20">
        <Outlet />
      </div>
    </div>
  );
};

export default AuthLayout;
