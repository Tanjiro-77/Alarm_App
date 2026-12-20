import Header from '@/components/Header'
import Footer from '@/components/Footer'

export const metadata = {
  title: 'Terms of Service - ByDrop Alarm',
  description: 'ByDrop Alarm Terms of Service. Please read these terms carefully before using the app.',
}

export default function TermsPage() {
  const currentYear = new Date().getFullYear()

  return (
    <>
      <Header />
      <main id="main-content" className="pt-16 lg:pt-20">
        <section className="section" aria-labelledby="terms-heading">
          <div className="container max-w-3xl">
            <header className="text-center mb-16">
              <span className="badge badge-primary mb-4">Terms of Service</span>
              <h1 id="terms-heading" className="section-title">Terms of Service</h1>
              <p className="section-subtitle">
                Last updated: December 20, {currentYear}
              </p>
            </header>

            <article className="prose prose-invert max-w-none">
              <section className="mb-12">
                <h2 className="text-2xl font-bold text-[var(--foreground)] mb-4">1. Acceptance of Terms</h2>
                <p className="text-[var(--muted-foreground)] mb-4">
                  By downloading and using ByDrop Alarm ("the App"), you agree to these Terms of Service ("Terms"). If you do not agree, do not use the App.
                </p>
              </section>

              <section className="mb-12">
                <h2 className="text-2xl font-bold text-[var(--foreground)] mb-4">2. License</h2>
                <p className="text-[var(--muted-foreground)] mb-4">
                  Subject to these Terms, we grant you a limited, non-exclusive, non-transferable, revocable license to use the App on devices you own or control for personal, non-commercial purposes.
                </p>
              </section>

              <section className="mb-12">
                <h2 className="text-2xl font-bold text-[var(--foreground)] mb-4">3. Restrictions</h2>
                <p className="text-[var(--muted-foreground)] mb-4">
                  You agree not to:
                </p>
                <ul className="space-y-2 text-[var(--muted-foreground)] list-disc list-inside mb-4">
                  <li>Reverse engineer, decompile, or disassemble the App</li>
                  <li>Modify, adapt, or create derivative works based on the App</li>
                  <li>Distribute, sublicense, lease, or sell the App</li>
                  <li>Use the App for any illegal or unauthorized purpose</li>
                  <li>Remove any proprietary notices from the App</li>
                </ul>
              </section>

              <section className="mb-12">
                <h2 className="text-2xl font-bold text-[var(--foreground)] mb-4">4. Alarm Reliability Disclaimer</h2>
                <p className="text-[var(--muted-foreground)] mb-4">
                  <strong>IMPORTANT:</strong> ByDrop Alarm is a software application that relies on the operating system's alarm and notification systems. While we strive for reliability, we cannot guarantee 100% alarm delivery due to factors including but not limited to:
                </p>
                <ul className="space-y-2 text-[var(--muted-foreground)] list-disc list-inside mb-4">
                  <li>Operating system restrictions (Doze mode, battery optimization)</li>
                  <li>Device power state (powered off, dead battery)</li>
                  <li>System updates or crashes</li>
                  <li>Notification permission changes</li>
                  <li>Time zone or daylight saving changes</li>
                </ul>
                <p className="text-[var(--muted-foreground)] mb-4">
                  <strong>Do not rely solely on this app for critical wake-up needs</strong> (medical, safety, transportation, etc.). Always have a backup alarm method.
                </p>
              </section>

              <section className="mb-12">
                <h2 className="text-2xl font-bold text-[var(--foreground)] mb-4">5. Health & Safety</h2>
                <p className="text-[var(--muted-foreground)] mb-4">
                  Motion sensors are used only for optional shake-to-dismiss alarm challenges and optional smart-alarm sleep-phase detection. ByDrop Alarm is not a medical device and should not be used for diagnosis or treatment. Consult a healthcare professional for sleep disorders.
                </p>
              </section>

              <section className="mb-12">
                <h2 className="text-2xl font-bold text-[var(--foreground)] mb-4">6. Intellectual Property</h2>
                <p className="text-[var(--muted-foreground)] mb-4">
                  The App, including all code, design, text, graphics, and sounds, is owned by or licensed to ByDrop Alarm and protected by copyright, trademark, and other intellectual property laws. The built-in alarm sounds are licensed from their respective creators. Custom sounds you import remain your property.
                </p>
              </section>

              <section className="mb-12">
                <h2 className="text-2xl font-bold text-[var(--foreground)] mb-4">7. No Warranty</h2>
                <p className="text-[var(--muted-foreground)] mb-4">
                  THE APP IS PROVIDED "AS IS" AND "AS AVAILABLE" WITHOUT WARRANTIES OF ANY KIND, EITHER EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO IMPLIED WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, AND NON-INFRINGEMENT.
                </p>
              </section>

              <section className="mb-12">
                <h2 className="text-2xl font-bold text-[var(--foreground)] mb-4">8. Limitation of Liability</h2>
                <p className="text-[var(--muted-foreground)] mb-4">
                  TO THE MAXIMUM EXTENT PERMITTED BY LAW, IN NO EVENT SHALL BYDROP ALARM BE LIABLE FOR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, INCLUDING WITHOUT LIMITATION, LOSS OF PROFITS, DATA, OR USE, ARISING OUT OF OR RELATED TO YOUR USE OF THE APP.
                </p>
              </section>

              <section className="mb-12">
                <h2 className="text-2xl font-bold text-[var(--foreground)] mb-4">9. Indemnification</h2>
                <p className="text-[var(--muted-foreground)] mb-4">
                  You agree to indemnify and hold harmless ByDrop Alarm from any claims, damages, or expenses arising from your use of the App in violation of these Terms or applicable law.
                </p>
              </section>

              <section className="mb-12">
                <h2 className="text-2xl font-bold text-[var(--foreground)] mb-4">10. Governing Law</h2>
                <p className="text-[var(--muted-foreground)] mb-4">
                  These Terms shall be governed by the laws of the jurisdiction where the developer is based, without regard to conflict of law principles.
                </p>
              </section>

              <section className="mb-12">
                <h2 className="text-2xl font-bold text-[var(--foreground)] mb-4">11. Changes to Terms</h2>
                <p className="text-[var(--muted-foreground)] mb-4">
                  We may modify these Terms at any time. Updated Terms will be posted in the App. Your continued use constitutes acceptance of the new Terms.
                </p>
              </section>

              <section className="mb-12">
                <h2 className="text-2xl font-bold text-[var(--foreground)] mb-4">12. Contact</h2>
                <p className="text-[var(--muted-foreground)] mb-4">
                  For questions about these Terms, contact:
                </p>
                <p className="text-[var(--primary)] font-medium">
                  <a href="mailto:legal@bydropalarm.app" className="link">legal@bydropalarm.app</a>
                </p>
              </section>
            </article>
          </div>
        </section>
      </main>
      <Footer />
    </>
  )
}