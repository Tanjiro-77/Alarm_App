import Header from '@/components/Header'
import Footer from '@/components/Footer'
import Hero from '@/components/Hero'
import Marquee from '@/components/Marquee'
import Features from '@/components/Features'
import Comparison from '@/components/Comparison'
import WhatsNew from '@/components/WhatsNew'
import Faq from '@/components/Faq'
import DeveloperSpotlight from '@/components/DeveloperSpotlight'
import Download from '@/components/Download'
import SiteEffects from '@/components/SiteEffects'

export default function HomePage() {
  return (
    <>
      <SiteEffects />
      <Header />
      <main id="main-content">
        <Hero />
        <Marquee />
        <Features />
        <Comparison />
        <WhatsNew />
        <Faq />
        <DeveloperSpotlight />
        <Download />
      </main>
      <Footer />
    </>
  )
}
