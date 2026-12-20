'use client'

const IOS_STORE_URL = process.env.NEXT_PUBLIC_IOS_APP_STORE_URL || ''
const ANDROID_STORE_URL =
  process.env.NEXT_PUBLIC_ANDROID_PLAY_STORE_URL ||
  'https://play.google.com/store/apps/details?id=com.bydrop.alarm'
const GITHUB_URL = process.env.NEXT_PUBLIC_GITHUB_URL || ''

export default function Download() {
  return (
    <section id="download" className="section relative overflow-hidden" aria-labelledby="download-heading">
      {/* Background decoration */}
      <div className="absolute inset-0 -z-10 overflow-hidden pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-[var(--primary)]/5 blur-3xl" aria-hidden="true"></div>
        <div className="absolute top-0 right-0 w-[300px] h-[300px] rounded-full bg-[var(--secondary)]/10 blur-3xl" aria-hidden="true"></div>
        <div className="absolute bottom-0 left-0 w-[200px] h-[200px] rounded-full bg-[var(--primary)]/5 blur-3xl" aria-hidden="true"></div>
      </div>

      <div className="container relative">
        <header className="text-center mb-16">
          <span className="badge badge-primary mb-4">Download Now</span>
          <h2 id="download-heading" className="section-title">Ready for Better Mornings?</h2>
          <p className="section-subtitle">
            ByDrop Alarm is free to download on iOS and Android. No ads, no tracking, works offline.
          </p>
        </header>

        <div className="grid grid-2 gap-8 max-w-4xl mx-auto">
          {/* iOS Card */}
          <article className="card relative overflow-hidden group">
            <div className="absolute top-4 right-4 badge badge-primary">iOS 15+</div>
            <div className="icon icon-lg icon-circle bg-blue-500/10 text-blue-500 mb-6 group-hover:scale-110 transition-transform duration-300">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M18.17 19.83a5.77 5.77 0 0 1-8.16 0 15.28 15.28 0 0 1 4.65-10.07A15.28 15.28 0 0 1 21.83 9a15.28 15.28 0 0 1-4.65 10.07 5.77 5.77 0 0 1-8.16 0 15.28 15.28 0 0 1-4.65-10.07A15.28 15.28 0 0 1 2.17 9a15.28 15.28 0 0 1 4.65-10.07 5.77 5.77 0 0 1 8.16 0z"/>
                <line x1="12" y1="2" x2="12" y2="22"/>
              </svg>
            </div>
            <h3 className="text-2xl font-bold text-[var(--foreground)] mb-3">iOS App Store</h3>
            <p className="text-[var(--muted-foreground)] mb-6">
              Native iOS experience with home screen quick actions, wake-up challenges, sleep tools, and focus timers.
            </p>
            <ul className="space-y-3 mb-8" role="list">
              <li className="flex items-center gap-3 text-sm text-[var(--muted-foreground)]">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
                Home screen quick actions
              </li>
              <li className="flex items-center gap-3 text-sm text-[var(--muted-foreground)]">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
                Wake-up analytics and streak tracking
              </li>
              <li className="flex items-center gap-3 text-sm text-[var(--muted-foreground)]">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
                QR, barcode, math, memory, and shake challenges
              </li>
              <li className="flex items-center gap-3 text-sm text-[var(--muted-foreground)]">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
                Focus timer and sleep sounds
              </li>
            </ul>
            {IOS_STORE_URL ? (
              <a
                href={IOS_STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary w-full group"
                aria-label="Download ByDrop Alarm on iOS App Store"
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                  <polyline points="7 10 12 15 17 10"/>
                </svg>
                Download on the App Store
              </a>
            ) : (
              <span
                className="btn btn-secondary w-full opacity-70 cursor-default"
                role="status"
                aria-label="ByDrop Alarm for iOS is coming soon to the App Store"
              >
                iOS release coming soon
              </span>
            )}
          </article>

          {/* Android Card */}
          <article className="card relative overflow-hidden group">
            <div className="absolute top-4 right-4 badge badge-secondary">Android 8+</div>
            <div className="icon icon-lg icon-circle bg-green-500/10 text-green-500 mb-6 group-hover:scale-110 transition-transform duration-300">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M4 10v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10"/>
                <circle cx="8" cy="14" r="1"/>
                <circle cx="16" cy="14" r="1"/>
                <path d="M12 6v6l-2-2"/>
                <path d="M9 18v-4h6v4"/>
              </svg>
            </div>
            <h3 className="text-2xl font-bold text-[var(--foreground)] mb-3">Google Play Store</h3>
            <p className="text-[var(--muted-foreground)] mb-6">
              Native Android experience with exact alarms, wake locks, home screen quick actions, and Material You theming.
            </p>
            <ul className="space-y-3 mb-8" role="list">
              <li className="flex items-center gap-3 text-sm text-[var(--muted-foreground)]">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
                Home screen quick actions
              </li>
              <li className="flex items-center gap-3 text-sm text-[var(--muted-foreground)]">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
                Exact alarms with wake lock
              </li>
              <li className="flex items-center gap-3 text-sm text-[var(--muted-foreground)]">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
                Material You dynamic colors
              </li>
              <li className="flex items-center gap-3 text-sm text-[var(--muted-foreground)]">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
                NFC tag support
              </li>
            </ul>
            <a
              href={ANDROID_STORE_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary w-full"
              aria-label="Download ByDrop Alarm on Google Play Store"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12.545,10.239v3.821h5.445c-0.712,1.315-2.197,2.571-4.312,2.571c-2.588,0-4.692-2.117-4.692-4.713c0-2.597,2.131-4.713,4.713-4.713c1.569,0,2.767,0.776,3.556,1.829l1.406-1.367C19.193,5.683,16.516,4,13.512,4c-4.418,0-8,3.582-8,8s3.582,8,8,8c2.57,0,4.445-1.134,5.743-2.859l-1.418-1.417C16.517,12.739,14.688,14,12.545,14c-3.077,0-5.573-2.497-5.573-5.573S9.468,3,12.545,3C15.951,3,18.75,5.639,18.75,9.224c0,1.364-0.349,2.601-0.972,3.736h-3.429v-2.011h4.844L17.4,3.977C15.775,2.795,13.919,2,12.545,2C7.168,2,3,7.167,3,12.545S7.168,23.09,12.545,23.09C17.923,23.09,23,17.921,23,12.545c0-1.584-0.271-3.105-0.77-4.501H12.545z"/>
              </svg>
              Get it on Google Play
            </a>
          </article>
        </div>

        {/* Additional info */}
        <div className="mt-16 text-center">
          <div className="flex flex-wrap items-center justify-center gap-8 text-[var(--muted-foreground)] text-sm">
            <span className="flex items-center gap-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
              </svg>
              100% Free
            </span>
            <span className="flex items-center gap-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
              </svg>
              No Ads
            </span>
            <span className="flex items-center gap-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <circle cx="12" cy="12" r="10"/>
                <path d="M12 6v6l4 2"/>
              </svg>
              Works Offline
            </span>
            <span className="flex items-center gap-2">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
              </svg>
              Open Source
            </span>
          </div>

          <p className="mt-6 text-[var(--muted-foreground)] text-sm max-w-2xl mx-auto">
            Have feedback or found a bug? Reach us at{' '}
            <a href="mailto:hello@bydropalarm.app" className="link">
              hello@bydropalarm.app
            </a>
            {GITHUB_URL ? (
              <>
                {' or open an issue on '}
                <a href={`${GITHUB_URL}/issues`} className="link" target="_blank" rel="noopener noreferrer">
                  GitHub
                </a>
              </>
            ) : null}
            .
          </p>
        </div>
      </div>
    </section>
  )
}