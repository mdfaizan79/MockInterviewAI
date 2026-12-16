import { useState } from 'react'
import { ChevronDown, CircleHelp } from 'lucide-react'
import { cx } from '../ui/cx'
import { GUIDE_FAQS } from '../../lib/features'

/**
 * Accessible disclosure accordion for the shared public FAQ. Each trigger is a
 * real button with aria-expanded/aria-controls and its answer is a labelled
 * region, so screen readers and keyboard users can open/close every item.
 */
export default function FaqAccordion() {
  const [openIndex, setOpenIndex] = useState(null)

  return (
    <section id="faq" className="scroll-mt-24 py-12 sm:py-16" aria-labelledby="faq-title">
      <div className="page-shell">
        <div className="mx-auto max-w-3xl">
          <div className="mb-5 text-center">
            <p className="eyebrow justify-center"><CircleHelp className="h-3.5 w-3.5" aria-hidden /> FAQ</p>
            <h2 id="faq-title" className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              Frequently asked questions
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-ink-muted">
              Straight answers about accounts, formats, scoring, privacy and limits.
            </p>
          </div>

          <div className="divide-y divide-[var(--glass-border)] overflow-hidden rounded-3xl border border-[var(--glass-border)] bg-white/[0.02]">
            {GUIDE_FAQS.map((item, index) => {
              const isOpen = openIndex === index
              const buttonId = `faq-button-${index}`
              const panelId = `faq-panel-${index}`
              return (
                <div key={item.q}>
                  <h3>
                    <button
                      id={buttonId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpenIndex(isOpen ? null : index)}
                      className={cx(
                        'flex min-h-14 w-full items-center justify-between gap-4 px-4 py-3.5 text-left text-sm font-semibold transition hover:bg-white/[0.035] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--violet)] sm:px-5',
                        isOpen ? 'text-ink' : 'text-ink-muted hover:text-ink',
                      )}
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={cx('h-4 w-4 shrink-0 text-ink-muted transition-transform duration-200', isOpen && 'rotate-180 text-violet-300')}
                        aria-hidden
                      />
                    </button>
                  </h3>
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={buttonId}
                    hidden={!isOpen}
                    className="px-4 pb-4 sm:px-5"
                  >
                    <p className="max-w-2xl text-sm leading-relaxed text-ink-muted">{item.a}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>
    </section>
  )
}
