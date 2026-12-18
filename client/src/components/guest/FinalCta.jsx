import { ArrowRight, Check, Sparkles } from 'lucide-react'
import Button from '../ui/Button'
import AuroraBackdrop from '../layout/AuroraBackdrop'
import Footer from '../layout/Footer'
import { useReducedMotion } from '../../hooks/useReducedMotion'

/** Aurora closing CTA followed by the shared footer. */
export default function FinalCta({ onLogin }) {
  const reduce = useReducedMotion()

  const explore = (event) => {
    event.preventDefault()
    const target = document.getElementById('feature-guide')
    target?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
    window.history.replaceState(null, '', '#feature-guide')
  }

  return (
    <>
      <section className="page-shell py-12 sm:py-16" aria-labelledby="final-cta-title">
        <div className="final-cta-surface relative overflow-hidden rounded-[2rem] border border-violet-400/25 px-5 py-10 text-center shadow-[var(--glass-inner),0_36px_90px_-48px_rgba(124,92,255,.8)] sm:px-10 sm:py-14">
          <AuroraBackdrop />
          <div className="relative mx-auto max-w-2xl">
            <p className="eyebrow justify-center"><Sparkles className="h-3.5 w-3.5" aria-hidden /> Start when you are ready</p>
            <h2 id="final-cta-title" className="mt-3 text-balance font-display text-2xl font-bold tracking-tight text-ink sm:text-4xl">
              Turn your resume into interview practice that actually feels like the real round.
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-ink-muted sm:text-base">
              Read the guide for free. When you are ready to upload a resume, take a round and save a report, sign in with a one-time code.
            </p>
            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              <Button size="lg" onClick={onLogin} className="w-full sm:w-auto" leftIcon={<Sparkles className="h-4 w-4 shrink-0" aria-hidden />} rightIcon={<ArrowRight className="h-4 w-4 shrink-0" aria-hidden />}>
                Get started free
              </Button>
              <a href="#feature-guide" onClick={explore} className="inline-flex w-full justify-center sm:w-auto">
                <Button size="lg" variant="secondary" className="w-full sm:w-auto">Explore features</Button>
              </a>
            </div>
            <ul className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-ink-muted">
              <li className="inline-flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-lime-300" aria-hidden /> No credit card required</li>
              <li className="inline-flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-lime-300" aria-hidden /> Sign in with email or mobile</li>
              <li className="inline-flex items-center gap-1.5"><Check className="h-3.5 w-3.5 text-lime-300" aria-hidden /> Reading the guide needs no account</li>
            </ul>
          </div>
        </div>
      </section>
      <div className="pb-20 lg:pb-0">
        <Footer />
      </div>
    </>
  )
}
