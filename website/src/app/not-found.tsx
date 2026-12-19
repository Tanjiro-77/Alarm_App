import Link from 'next/link'
import Header from '@/components/Header'
import Footer from '@/components/Footer'

export default function NotFound() {
  return (
    <>
      <Header />
      <main id="main-content" className="min-h-[70vh] flex items-center justify-center pt-16 lg:pt-20">
        <div className="container text-center">
          <div className="icon icon-lg icon-circle bg-[var(--primary)]/10 text-[var(--primary)] mb-8 mx-auto">
            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="10"/>
              <line x1="12" y1="8" x2="12" y2="12"/>
              <line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
          </div>
          <h1 className="text-4xl lg:text-6xl font-bold text-[var(--foreground)] mb-4">404</h1>
          <h2 className="text-2xl lg:text-3xl font-semibold text-[var(--foreground)] mb-4">Page Not Found</h2>
          <p className="text-[var(--muted-foreground)] max-w-md mx-auto mb-8">
            Sorry, we couldn't find the page you're looking for. It might have been moved or doesn't exist.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link href="/" className="btn btn-primary">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M19 12H5M12 19l-7-7 7-7"/>
              </svg>
              Go Home
            </Link>
            <Link href="#download" className="btn btn-secondary">
              Download App
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </>
  )
}