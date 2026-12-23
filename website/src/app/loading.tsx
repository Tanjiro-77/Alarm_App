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
          background: var(--bg);
          color: var(--text);
          padding: 24px;
          overflow: clip;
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
          width: 620px;
          height: 360px;
          background: var(--accent);
          opacity: 0.22;
        }
        .bl-glow-2 {
          bottom: -140px;
          right: -120px;
          width: 380px;
          height: 380px;
          background: var(--accent-2);
          opacity: 0.2;
        }
        .bl-wrap {
          position: relative;
          z-index: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 18px;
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
          border: 3px solid var(--border-strong);
        }
        .bl-arc {
          position: absolute;
          inset: 0;
          border-radius: 9999px;
          border: 3px solid transparent;
          border-top-color: var(--accent);
          border-right-color: var(--accent-2);
          animation: bl-spin 0.85s linear infinite;
        }
        .bl-core {
          width: 10px;
          height: 10px;
          border-radius: 9999px;
          background: var(--secondary);
          box-shadow: 0 0 16px var(--secondary);
          animation: bl-pulse 1.4s ease-in-out infinite;
        }
        .bl-title {
          font-size: 16px;
          font-weight: 700;
          color: var(--text);
          letter-spacing: -0.01em;
        }
        .bl-sub {
          font-size: 13px;
          color: var(--text-muted);
          margin-top: -10px;
        }
        @keyframes bl-spin {
          to { transform: rotate(360deg); }
        }
        @keyframes bl-pulse {
          0%, 100% { opacity: 0.5; transform: scale(0.88); }
          50% { opacity: 1; transform: scale(1.12); }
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
          <p className="bl-title">Loading Mornix</p>
          <p className="bl-sub">Preparing your experience…</p>
        </div>
      </main>
    </>
  )
}
