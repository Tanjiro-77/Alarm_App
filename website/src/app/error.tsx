'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import Header from '@/components/Header'
import Footer from '@/components/Footer'

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error('Application error:', error)
  }, [error])

  return (
    <>
      <Header />
      <main id="main-content" className="min-h-[70vh] flex items-center justify-center pt-16 lg:pt-20">
        <div className="container text-center">
          <div className="icon icon-lg icon-circle bg-[var(--danger)]/10 text-[var(--danger)] mb-8 mx-auto">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="10"/>
              <line x1="15" y1="9" x2="9" y2="15"/>
              <line x1="9" y1="9" x2="15" y2="15"/>
            </svg>
          </div>
          <h1 className="text-4xl lg:text-6xl font-bold text-[var(--foreground)] mb-4">Something went wrong</h1>
          <p className="text-[var(--muted-foreground)] max-w-md mx-auto mb-8">
            We encountered an unexpected error. Our team has been notified.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              onClick={reset}
              className="btn btn-primary"
            >
              Try Again
            </button>
            <Link href="/" className="btn btn-secondary">
              Go Home
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </>
  )
}