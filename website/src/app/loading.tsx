import React from 'react'

export default function Loading() {
  return (
    <>
      <style>{`
        .bl-root {
          position: relative;
          min-height: 100vh;
          display: flex;
          align-items: center;
          justify-content: center;
          background: #06080f;
          color: #e2e8f0;
          padding: 24px;
          overflow: clip;
          font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        }
        .bl-glow-1, .bl-glow-2 {
          position: fixed;
          border-radius: 9999px;
          pointer-events: none;
          filter: blur(130px);
          z-index: 0;
        }
        .bl-glow-1 {
          top: -140px;
          left: 50%;
          transform: translateX(-50%);
          width: 600px;
          height: 340px;
          background: rgba(99, 102, 241, 0.16);
        }
        .bl-glow-2 {
          bottom: -140px;
          right: -120px;
          width: 360px;
          height: 360px;
          background: rgba(255, 59, 92, 0.12);
        }
        .bl-wrap {
          position: relative;
          z-index: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 20px;
          text-align: center;
        }
        .bl-spinner {
          position: relative;
          width: 68px;
          height: 68px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .bl-track {
          position: absolute;
          inset: 0;
          border-radius: 9999px;
          border: 3px solid rgba(255, 255, 255, 0.08);
        }
        .bl-arc {
          position: absolute;
          inset: 0;
          border-radius: 9999px;
          border: 3px solid transparent;
          border-top-color: #ff3b5c;
          border-right-color: #6366f1;
          animation: bl-spin 0.85s linear infinite;
        }
        .bl-core {
          width: 10px;
          height: 10px;
          border-radius: 9999px;
          background: #22d3ee;
          box-shadow: 0 0 14px rgba(34, 211, 238, 0.7);
          animation: bl-pulse 1.4s ease-in-out infinite;
        }
        .bl-title {
          font-size: 16px;
          font-weight: 600;
          color: #f8fafc;
          letter-spacing: -0.01em;
          margin: 0;
        }
        .bl-sub {
          font-size: 13px;
          color: #64748b;
          margin: -12px 0 0;
        }
        @keyframes bl-spin {
          to {
            transform: rotate(360deg);
          }
        }
        @keyframes bl-pulse {
          0%, 100% {
            opacity: 0.45;
            transform: scale(0.9);
          }
          50% {
            opacity: 1;
            transform: scale(1.1);
          }
        }
        @media (prefers-reduced-motion: reduce) {
          .bl-arc {
            animation: bl-pulse 2s ease-in-out infinite;
          }
          .bl-core {
            animation: none;
          }
        }
      `}</style>

      <main
        id="main-content"
        className="bl-root"
        role="status"
        aria-live="polite"
        aria-busy="true"
      >
        <div className="bl-glow-1" aria-hidden="true" />
        <div className="bl-glow-2" aria-hidden="true" />

        <div className="bl-wrap">
          <div className="bl-spinner" aria-hidden="true">
            <div className="bl-track" />
            <div className="bl-arc" />
            <div className="bl-core" />
          </div>
          <p className="bl-title">Loading ByDrop Alarm</p>
          <p className="bl-sub">Preparing your experience…</p>
        </div>
      </main>
    </>
  )
}