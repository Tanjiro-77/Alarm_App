'use client'

import Link from 'next/link'

export default function Hero() {
  return (
    <section className="relative min-h-screen flex items-center justify-center pt-16 lg:pt-20 overflow-hidden">
      <div className="container">
        <div className="max-w-4xl mx-auto text-center">
          {/* Badge */}
          <span className="badge badge-primary animate-fade-in mb-8">
            Smart alarms · Wake-up challenges · Focus timer
          </span>

          {/* Main Headline */}
          <h1 className="animate-fade-in" style={{ animationDelay: '100ms' }}>
            Wake Up Refreshed,<br />
            <span className="relative">
              Every Single Morning
              <span className="absolute bottom-0 left-0 right-0 h-1.5 bg-[var(--primary)] -translate-y-1/2" aria-hidden="true"></span>
            </span>
          </h1>

          {/* Subheadline */}
          <p className="mt-6 text-lg lg:text-xl text-[var(--muted-foreground)] max-w-2xl mx-auto animate-fade-in" style={{ animationDelay: '200ms' }}>
            Smart alarms with wake-up challenges, sleep phase detection, focus timers, 
            and personalized sleep routines. Your personal sleep & productivity companion.
          </p>

          {/* CTA Buttons */}
          <div className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4 animate-fade-in" style={{ animationDelay: '300ms' }}>
            <Link href="/#download" className="btn btn-primary btn-large">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                <polyline points="7 10 12 15 17 10"/>
              </svg>
              Get ByDrop Alarm
            </Link>
            <Link href="/#features" className="btn btn-secondary">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                <polyline points="7 10 12 15 17 10"/>
              </svg>
              Explore Features
            </Link>
          </div>

          {/* Trust indicators */}
          <div className="mt-16 animate-fade-in" style={{ animationDelay: '400ms' }}>
            <div className="flex flex-wrap items-center justify-center gap-8 text-[var(--muted-foreground)] text-sm">
              <span className="flex items-center gap-2">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                </svg>
                Offline-First & Private
              </span>
              <span className="flex items-center gap-2">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                </svg>
                No Ads or Tracking
              </span>
              <span className="flex items-center gap-2">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle cx="12" cy="12" r="10"/>
                  <path d="M12 6v6l4 2"/>
                </svg>
                Works Offline
              </span>
            </div>
          </div>
        </div>

        {/* Phone Mockup */}
        <div className="mt-16 lg:mt-24 animate-slide-up" style={{ animationDelay: '500ms' }}>
          <div className="relative max-w-md mx-auto">
            {/* Phone frame */}
            <div className="relative aspect-[9/19] max-w-sm mx-auto bg-[var(--background)] rounded-[40px] border-4 border-[var(--border)] shadow-[0_25px_50px_-12px_rgba(0,0,0,0.5)] overflow-hidden">
              {/* Screen content */}
              <div className="absolute inset-4 bg-[var(--background)] rounded-[36px] overflow-hidden p-6">
                <div className="h-full flex flex-col justify-between">
                  {/* Top - Time */}
                  <div className="text-center">
                    <p className="text-5xl font-bold text-[var(--foreground)] tabular-nums">7:30</p>
                    <p className="text-[var(--muted-foreground)]">AM</p>
                  </div>

                  {/* Middle - Alarm */}
                  <div className="flex-1 flex flex-col items-center justify-center gap-4">
                    <div className="w-20 h-20 rounded-full bg-[var(--primary)]/10 flex items-center justify-center mx-auto">
                      <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <circle cx="12" cy="12" r="10"/>
                        <path d="M12 6v6l4 2"/>
                      </svg>
                    </div>
                    <div className="text-center">
                      <p className="text-xl font-semibold text-[var(--foreground)]">Morning Alarm</p>
                      <p className="text-[var(--muted-foreground)]">Wake up in 7h 30m</p>
                    </div>
                  </div>

                  {/* Bottom - Actions */}
                  <div className="space-y-3">
                    <button className="btn btn-primary w-full btn-large">
                      Stop Alarm
                    </button>
                    <button className="btn btn-secondary w-full">
                      Snooze 10 min
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Floating badges */}
            <div className="absolute -top-4 -right-4 lg:-top-6 lg:-right-8 animate-fade-in" style={{ animationDelay: '600ms' }}>
              <div className="badge badge-primary">6 Wake-Up Challenges</div>
            </div>
            <div className="absolute -bottom-4 -left-4 lg:-bottom-6 lg:-left-8 animate-fade-in" style={{ animationDelay: '700ms' }}>
              <div className="badge badge-secondary">Offline-First</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}