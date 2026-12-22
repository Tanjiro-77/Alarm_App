'use client'

import { useEffect } from 'react'

export default function SiteEffects() {
  useEffect(() => {
    // Scroll reveal observer
    const revealEls = Array.from(document.querySelectorAll<HTMLElement>('.bda-reveal'))
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in')
            observer.unobserve(entry.target)
          }
        })
      },
      { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
    )
    revealEls.forEach((el) => observer.observe(el))

    // Mouse-tracking spotlight for cards
    const handlePointerMove = (e: PointerEvent) => {
      const target = (e.target as HTMLElement | null)?.closest?.('.bda-spotlight') as HTMLElement | null
      if (!target) return
      const rect = target.getBoundingClientRect()
      target.style.setProperty('--spot-x', `${e.clientX - rect.left}px`)
      target.style.setProperty('--spot-y', `${e.clientY - rect.top}px`)
    }
    document.addEventListener('pointermove', handlePointerMove, { passive: true })

    return () => {
      observer.disconnect()
      document.removeEventListener('pointermove', handlePointerMove)
    }
  }, [])

  return null
}
