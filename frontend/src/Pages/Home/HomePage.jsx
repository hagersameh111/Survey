
import React from "react";
import "./HomePage.css";

export default function HomePage() {
  return (
    <main className="home-page">
      {/* Animated background waves */}
   <div className="wave-container">
  <svg
    className="wave-svg"
    viewBox="0 0 1440 320"
    preserveAspectRatio="none"
  >
    <defs>
      <linearGradient id="waveGradient">
        <stop offset="0%" stopColor="#2860ff" stopOpacity="0" />
        <stop offset="15%" stopColor="#2860ff" stopOpacity="0.25" />
        <stop offset="35%" stopColor="#477aff" stopOpacity="0.8" />
        <stop offset="50%" stopColor="#78a0ff" stopOpacity="1" />
        <stop offset="65%" stopColor="#477aff" stopOpacity="0.8" />
        <stop offset="85%" stopColor="#2860ff" stopOpacity="0.25" />
        <stop offset="100%" stopColor="#2860ff" stopOpacity="0" />
      </linearGradient>
    </defs>

    <path
      className="wave-path"
      d="M0 160 C180 160, 250 230, 430 190 S700 75, 900 145 S1200 230, 1440 130"
      fill="none"
      stroke="url(#waveGradient)"
      strokeWidth="3"
      strokeLinecap="round"
    />
  </svg>
</div>

      {/* Logo */}
      <header className="home-header">
        <a href="/" className="brand">
          <img className="brand-icon" src="/logoform.png" alt="" />
          <span className="brand-name">FormHub</span>
        </a>
      </header>

      {/* Hero */}
      <section className="hero-section">
        <div className="hero-content">
          <span className="hero-badge">
            Turn Responses Into Insights
          </span>

          <h1>
            Smarter <span>Surveys</span>, Shorter <span>Links.</span>
          </h1>

          <p className="hero-description">
            Create smarter surveys and share them effortlessly with
            powerful short links—all in one platform. Build
            professional surveys in minutes, shorten long URLs into
            clean, shareable links, and monitor performance through
            intuitive analytics designed for individuals, businesses,
            and teams.
          </p>

          <a href="/signup" className="get-started-btn">
            Get Started
          </a>
        </div>
      </section>
    </main>
  );
}
