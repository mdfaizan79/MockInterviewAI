import { GUIDE_FAQS } from './features.js'

export const LANDING_SEO = {
  title: 'MockAI — AI Interview Studio',
  description: 'Turn your resume into a personalized AI mock interview. Practice real questions, prove your skills, and get a clear improvement plan.',
  path: '/',
}

export const GUIDE_SEO = {
  title: 'Feature Guide — MockAI Interview Practice',
  description: 'Explore all eight MockAI interview rounds — resume-based tests, job-description interviews, project deep dives, HR, AI follow-up, voice and live coding (coming soon).',
  path: '/dashboard',
}

export const DASHBOARD_SEO = {
  title: 'Dashboard — MockAI',
  description: 'Track your interview practice, scores, due reviews and recommended next steps in MockAI.',
  path: '/dashboard',
}

/** FAQPage structured data built from the same FAQ array the accordion renders. */
export const faqPageJsonLd = (faqs = GUIDE_FAQS) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqs.map(item => ({
    '@type': 'Question',
    name: item.q,
    acceptedAnswer: { '@type': 'Answer', text: item.a },
  })),
})

const metaTags = (seo) => [
  { attr: 'name', key: 'description', content: seo.description },
  { attr: 'property', key: 'og:title', content: seo.title },
  { attr: 'property', key: 'og:description', content: seo.description },
  { attr: 'property', key: 'og:type', content: 'website' },
  { attr: 'property', key: 'og:site_name', content: 'MockAI' },
  { attr: 'name', key: 'twitter:card', content: 'summary' },
  { attr: 'name', key: 'twitter:title', content: seo.title },
  { attr: 'name', key: 'twitter:description', content: seo.description },
  { attr: 'name', key: 'robots', content: 'index, follow' },
]

/**
 * Apply page title, description, Open Graph/Twitter tags, canonical URL and
 * optional FAQ JSON-LD. Returns a cleanup that restores the previous head
 * values so route-level metadata never leaks into the next page.
 */
function applySeo(seo, { faq = null } = {}, doc = typeof document !== 'undefined' ? document : null) {
  if (!doc?.head) return () => {}
  const previousTitle = doc.title
  const cleanups = []

  doc.title = seo.title

  const url = doc.defaultView?.location
    ? `${doc.defaultView.location.origin}${seo.path}`
    : seo.path

  const tags = [
    ...metaTags(seo),
    { attr: 'property', key: 'og:url', content: url },
  ]

  for (const tag of tags) {
    const selector = `meta[${tag.attr}="${tag.key}"]`
    let node = doc.head.querySelector(selector)
    const existed = Boolean(node)
    const previous = node?.getAttribute('content')
    if (!node) {
      node = doc.createElement('meta')
      node.setAttribute(tag.attr, tag.key)
      doc.head.appendChild(node)
    }
    node.setAttribute('content', tag.content)
    cleanups.push(() => {
      if (existed && previous != null) node.setAttribute('content', previous)
      else node.remove()
    })
  }

  let canonical = doc.head.querySelector('link[rel="canonical"]')
  const canonicalExisted = Boolean(canonical)
  const canonicalPrevious = canonical?.getAttribute('href') || null
  if (!canonical) {
    canonical = doc.createElement('link')
    canonical.setAttribute('rel', 'canonical')
    doc.head.appendChild(canonical)
  }
  canonical.setAttribute('href', url)
  cleanups.push(() => {
    if (canonicalExisted && canonicalPrevious) canonical.setAttribute('href', canonicalPrevious)
    else canonical.remove()
  })

  let script = doc.getElementById('mockai-page-jsonld')
  const scriptExisted = Boolean(script)
  const scriptPrevious = script?.textContent || null
  if (faq?.length) {
    if (!script) {
      script = doc.createElement('script')
      script.id = 'mockai-page-jsonld'
      script.type = 'application/ld+json'
      doc.head.appendChild(script)
    }
    script.textContent = JSON.stringify(faqPageJsonLd(faq))
    cleanups.push(() => {
      if (scriptExisted && scriptPrevious != null) script.textContent = scriptPrevious
      else script?.remove()
    })
  } else if (script) {
    script.remove()
  }

  return () => {
    doc.title = previousTitle
    cleanups.reverse().forEach(fn => fn())
  }
}

/** Landing (/) metadata while the home route is mounted. */
export function applyLandingSeo(doc) {
  return applySeo(LANDING_SEO, {}, doc)
}

/** Public Feature Guide metadata, Open Graph, canonical and FAQ JSON-LD. */
export function applyGuideSeo(doc) {
  return applySeo(GUIDE_SEO, { faq: GUIDE_FAQS }, doc)
}

/** Signed-in Dashboard metadata. */
export function applyDashboardSeo(doc) {
  return applySeo(DASHBOARD_SEO, {}, doc)
}
