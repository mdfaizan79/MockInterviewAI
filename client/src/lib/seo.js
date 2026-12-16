import { GUIDE_FAQS } from './features.js'

export const GUIDE_SEO = {
  title: 'Feature Guide — MockAI Interview Practice',
  description: 'Explore all eight MockAI interview rounds: resume-based technical tests, job description interviews, project deep dives, HR, AI follow-up, voice and live coding. Read how each works, what it reports, and what needs an account.',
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

const META_TAGS = [
  { attr: 'name', key: 'description', content: GUIDE_SEO.description },
  { attr: 'property', key: 'og:title', content: GUIDE_SEO.title },
  { attr: 'property', key: 'og:description', content: GUIDE_SEO.description },
  { attr: 'property', key: 'og:type', content: 'website' },
  { attr: 'property', key: 'og:site_name', content: 'MockAI' },
  { attr: 'name', key: 'twitter:card', content: 'summary' },
  { attr: 'name', key: 'twitter:title', content: GUIDE_SEO.title },
  { attr: 'name', key: 'twitter:description', content: GUIDE_SEO.description },
]

/**
 * Apply the public guide's title, description, Open Graph/Twitter tags, robots
 * and FAQ JSON-LD. Returns a cleanup that restores the previous head values so
 * switching to the signed-in dashboard does not leak guide metadata.
 */
export function applyGuideSeo(doc = typeof document !== 'undefined' ? document : null) {
  if (!doc?.head) return () => {}
  const previousTitle = doc.title
  const cleanups = []

  doc.title = GUIDE_SEO.title

  const url = doc.defaultView?.location
    ? `${doc.defaultView.location.origin}${GUIDE_SEO.path}`
    : GUIDE_SEO.path

  const tags = [
    ...META_TAGS,
    { attr: 'property', key: 'og:url', content: url },
    { attr: 'name', key: 'robots', content: 'index, follow' },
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
      if (!node) return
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
    if (!canonical) return
    if (canonicalExisted && canonicalPrevious) canonical.setAttribute('href', canonicalPrevious)
    else canonical.remove()
  })

  const existingLd = doc.getElementById('mockai-guide-jsonld')
  existingLd?.remove()
  const script = doc.createElement('script')
  script.id = 'mockai-guide-jsonld'
  script.type = 'application/ld+json'
  script.textContent = JSON.stringify(faqPageJsonLd())
  doc.head.appendChild(script)
  cleanups.push(() => script.remove())

  return () => {
    doc.title = previousTitle
    cleanups.reverse().forEach(fn => fn())
  }
}
