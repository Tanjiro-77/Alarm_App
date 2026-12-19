import Header from '@/components/Header'
import Footer from '@/components/Footer'

export const metadata = {
  title: 'Privacy Policy - ByDrop Alarm',
  description: 'ByDrop Alarm Privacy Policy. Learn how we protect your data and privacy.',
}

export default function PrivacyPage() {
  const currentYear = new Date().getFullYear()

  return (
    <>
      <Header />
      <main id="main-content" className="pt-16 lg:pt-20">
        <section className="section" aria-labelledby="privacy-heading">
          <div className="container max-w-3xl">
            <header className="text-center mb-16">
              <span className="badge badge-primary mb-4">Privacy Policy</span>
              <h1 id="privacy-heading" className="section-title">Privacy Policy</h1>
              <p className="section-subtitle">
                Last updated: December {currentYear}
              </p>
            </header>

            <article className="prose prose-invert max-w-none">
              <section className="mb-12">
                <h2 className="text-2xl font-bold text-[var(--foreground)] mb-4">1. Data We Collect</h2>
                <p className="text-[var(--muted-foreground)] mb-4">
                  ByDrop Alarm is designed with privacy as a core principle. We collect minimal data, and all data stays on your device.
                </p>
                <h3 className="text-xl font-semibold text-[var(--foreground)] mb-3">Data stored locally on your device:</h3>
                <ul className="space-y-2 text-[var(--muted-foreground)] list-disc list-inside mb-4">
                  <li>Alarm configurations (times, labels, sounds, repeat patterns)</li>
                  <li>Alarm history (dismissal times, snooze counts)</li>
                  <li>Timer and stopwatch data</li>
                  <li>Focus session statistics</li>
                  <li>Sleep routine configurations</li>
                  <li>World clock city selections</li>
                  <li>App settings (theme, preferences, 24-hour format)</li>
                  <li>Custom imported sounds</li>
                </ul>
                <h3 className="text-xl font-semibold text-[var(--foreground)] mb-3">Data we do NOT collect:</h3>
                <ul className="space-y-2 text-[var(--muted-foreground)] list-disc list-inside mb-4">
                  <li>Personal identification information</li>
                  <li>Location data</li>
                  <li>Usage analytics or telemetry</li>
                  <li>Advertising identifiers</li>
                  <li>Contact lists or messages</li>
                </ul>
              </section>

              <section className="mb-12">
                <h2 className="text-2xl font-bold text-[var(--foreground)] mb-4">2. How We Use Your Data</h2>
                <p className="text-[var(--muted-foreground)] mb-4">
                  All data is used solely to provide alarm functionality:
                </p>
                <ul className="space-y-2 text-[var(--muted-foreground)] list-disc list-inside mb-4">
                  <li>Trigger alarms at scheduled times</li>
                  <li>Display alarm history and statistics</li>
                  <li>Persist your preferences across app launches</li>
                  <li>Enable wake-up challenges (math, memory, shake, QR, NFC, barcode)</li>
                  <li>Provide sleep tracking and focus timer statistics</li>
                </ul>
              </section>

              <section className="mb-12">
                <h2 className="text-2xl font-bold text-[var(--foreground)] mb-4">3. Data Storage & Security</h2>
                <p className="text-[var(--muted-foreground)] mb-4">
                  All data is stored locally on your device using Android's SharedPreferences / iOS's UserDefaults (via AsyncStorage). No data is transmitted to any server. The app works 100% offline.
                </p>
                <p className="text-[var(--muted-foreground)] mb-4">
                  On Android, data is stored in the app's private sandbox. On iOS, data is stored in the app's sandbox with Data Protection enabled.
                </p>
              </section>

              <section className="mb-12">
                <h2 className="text-2xl font-bold text-[var(--foreground)] mb-4">4. Permissions</h2>
                <p className="text-[var(--muted-foreground)] mb-4">
                  The app requests the following permissions:
                </p>
                <ul className="space-y-2 text-[var(--muted-foreground)] list-disc list-inside mb-4">
                  <li><strong>Notifications:</strong> Required for alarm triggers when app is closed</li>
                  <li><strong>Exact Alarms (Android):</strong> Required for precise alarm timing</li>
                  <li><strong>Camera:</strong> Used only for QR code and barcode scanning challenges</li>
                  <li><strong>Microphone:</strong> Reserved for future voice features (not currently used)</li>
                  <li><strong>Motion/Accelerometer:</strong> Used for shake-to-dismiss and smart alarm sleep detection</li>
                  <li><strong>NFC:</strong> Used only for NFC tag dismiss challenges</li>
                  <li><strong>Files/Media:</strong> Used only when importing custom alarm sounds</li>
                </ul>
                <p className="text-[var(--muted-foreground)] mb-4">
                  You can revoke any permission at any time in your device settings. Core alarm functionality will still work with system notifications.
                </p>
              </section>

              <section className="mb-12">
                <h2 className="text-2xl font-bold text-[var(--foreground)] mb-4">5. Third-Party Services</h2>
                <p className="text-[var(--muted-foreground)] mb-4">
                  ByDrop Alarm does not integrate with any third-party analytics, advertising, or tracking services. The app is completely self-contained.
                </p>
              </section>

              <section className="mb-12">
                <h2 className="text-2xl font-bold text-[var(--foreground)] mb-4">6. Data Export & Deletion</h2>
                <p className="text-[var(--muted-foreground)] mb-4">
                  You have full control over your data:
                </p>
                <ul className="space-y-2 text-[var(--muted-foreground)] list-disc list-inside mb-4">
                  <li>Export all data as JSON from Settings → Export Data</li>
                  <li>Import data from a backup file</li>
                  <li>Delete individual alarms, timers, or history entries</li>
                  <li>Uninstalling the app removes all local data</li>
                </ul>
              </section>

              <section className="mb-12">
                <h2 className="text-2xl font-bold text-[var(--foreground)] mb-4">7. Children's Privacy</h2>
                <p className="text-[var(--muted-foreground)] mb-4">
                  ByDrop Alarm is not directed at children under 13. We do not knowingly collect personal information from children. If you believe a child has provided personal information, please contact us.
                </p>
              </section>

              <section className="mb-12">
                <h2 className="text-2xl font-bold text-[var(--foreground)] mb-4">8. Changes to This Policy</h2>
                <p className="text-[var(--muted-foreground)] mb-4">
                  We may update this privacy policy from time to time. Changes will be posted in the app with the updated date. Continued use of the app constitutes acceptance of the updated policy.
                </p>
              </section>

              <section className="mb-12">
                <h2 className="text-2xl font-bold text-[var(--foreground)] mb-4">9. Contact Us</h2>
                <p className="text-[var(--muted-foreground)] mb-4">
                  If you have questions about this privacy policy or the app's data practices, contact us at:
                </p>
                <p className="text-[var(--primary)] font-medium">
                  <a href="mailto:privacy@bydrop.alarm" className="link">privacy@bydrop.alarm</a>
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