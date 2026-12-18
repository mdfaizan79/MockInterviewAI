const PAGE_WIDTH = 210
const PAGE_HEIGHT = 297
const MARGIN = 16
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN * 2
const BOTTOM = 282

const INK = [30, 41, 59]
const MUTED = [100, 116, 139]
const PRIMARY = [79, 70, 229]
const VIOLET = [124, 58, 237]
const GREEN = [22, 163, 74]
const AMBER = [217, 119, 6]
const RED = [220, 38, 38]

const gradeFor = (pct) =>
  pct >= 90 ? 'Excellent' : pct >= 75 ? 'Good' : pct >= 60 ? 'Average' : pct >= 40 ? 'Needs Work' : 'Poor'

const clean = (value) =>
  String(value ?? '')
    .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}\u{2B00}-\u{2BFF}]/gu, '')
    .replace(/^[#>*\-\u2022\d.\s]+(?=[A-Z])/u, '')
    .replace(/[*_`]/g, '')
    .replace(/[ \t]+/g, ' ')
    .trim()

const safeFileName = (value) =>
  String(value || 'Candidate').replace(/[^a-z0-9]+/gi, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'Candidate'

const formatDate = (value) => {
  const date = value ? new Date(value) : new Date()
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
}

const formatTime = (seconds) => {
  const total = Math.max(0, Math.round(Number(seconds) || 0))
  return `${Math.floor(total / 60)}m ${total % 60}s`
}

/**
 * Build a branded, vector PDF report entirely in the browser. Keeping this on
 * the client means no extra server renderer and the report downloads instantly.
 */
export const downloadReport = async ({
  session = {},
  results = {},
  questions = [],
  improvementPlan = '',
  badges = [],
  skillProofs = [],
  user = null,
}) => {
  // Load jsPDF on demand so the main bundle stays light until a report is requested.
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true })
  let y = 0

  const percentage = Number(results.percentage) || 0
  const totalScore = Number(results.totalScore) || 0
  const maxScore = Number(results.maxScore) || 0
  const grade = gradeFor(percentage)

  const categories = Object.entries(results.categoryScores || {}).map(([name, value]) => ({
    name,
    pct: Number(value?.pct) || 0,
    correct: Number(value?.correct) || 0,
    total: Number(value?.total) || 0,
  }))

  const strengths = categories.filter(item => item.pct >= 80).sort((a, b) => b.pct - a.pct)
  const weakAreas = categories.filter(item => item.pct < 70).sort((a, b) => a.pct - b.pct)

  const addPage = () => {
    doc.addPage()
    y = MARGIN
  }

  const ensure = (needed) => {
    if (y + needed > BOTTOM) addPage()
  }

  const heading = (title) => {
    ensure(18)
    y += 3
    doc.setFillColor(...PRIMARY)
    doc.roundedRect(MARGIN, y, 3, 7, 1.2, 1.2, 'F')
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(13)
    doc.setTextColor(...INK)
    doc.text(clean(title), MARGIN + 6, y + 5.4)
    y += 12
  }

  const paragraph = (text, { size = 10, color = MUTED, bold = false, indent = 0 } = {}) => {
    const content = clean(text)
    if (!content) return
    doc.setFont('helvetica', bold ? 'bold' : 'normal')
    doc.setFontSize(size)
    doc.setTextColor(...color)
    const width = CONTENT_WIDTH - indent
    const lines = doc.splitTextToSize(content, width)
    for (const line of lines) {
      ensure(6)
      doc.text(line, MARGIN + indent, y)
      y += size * 0.48 + 1.5
    }
  }

  const bullets = (items, { color = MUTED, markerColor = PRIMARY } = {}) => {
    if (!items.length) return
    for (const item of items) {
      const content = clean(item)
      if (!content) continue
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(10)
      const lines = doc.splitTextToSize(content, CONTENT_WIDTH - 8)
      ensure(lines.length * 5.2 + 2)
      doc.setTextColor(...markerColor)
      doc.circle(MARGIN + 1.6, y - 1.2, 1.1, 'F')
      doc.setTextColor(...color)
      for (const line of lines) {
        doc.text(line, MARGIN + 6, y)
        y += 5.2
      }
      y += 1
    }
  }

  // ── Branded header ────────────────────────────────────────
  const steps = 14
  for (let i = 0; i < steps; i += 1) {
    const t = i / (steps - 1)
    doc.setFillColor(
      Math.round(PRIMARY[0] + (VIOLET[0] - PRIMARY[0]) * t),
      Math.round(PRIMARY[1] + (VIOLET[1] - PRIMARY[1]) * t),
      Math.round(PRIMARY[2] + (VIOLET[2] - PRIMARY[2]) * t),
    )
    doc.rect((PAGE_WIDTH / steps) * i, 0, PAGE_WIDTH / steps + 0.4, 64, 'F')
  }

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(20)
  doc.setTextColor(255, 255, 255)
  doc.text('MockAI', MARGIN, 20)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.setTextColor(224, 231, 255)
  doc.text('AI-POWERED INTERVIEW PREPARATION', MARGIN, 26)

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(24)
  doc.setTextColor(255, 255, 255)
  doc.text('Interview Performance Report', MARGIN, 43)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.setTextColor(224, 231, 255)
  const candidate = session.candidateName || user?.name || 'Candidate'
  doc.text(
    `${candidate}  ·  ${(session.selectedStacks || []).join(' + ') || 'General'}  ·  ${session.level || 'junior'} level`,
    MARGIN,
    51,
  )
  doc.text(`Generated ${formatDate(new Date())}`, MARGIN, 57)

  y = 74

  // ── Score card ────────────────────────────────────────────
  doc.setFillColor(248, 250, 252)
  doc.setDrawColor(226, 232, 240)
  doc.roundedRect(MARGIN, y, CONTENT_WIDTH, 38, 3, 3, 'FD')

  const scoreColor = percentage >= 80 ? GREEN : percentage >= 60 ? AMBER : RED
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(30)
  doc.setTextColor(...scoreColor)
  doc.text(`${percentage}%`, MARGIN + 7, y + 20)

  doc.setFontSize(10)
  doc.setTextColor(...INK)
  doc.text(`${grade} performance`, MARGIN + 7, y + 28)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.setTextColor(...MUTED)
  doc.text(`Score: ${totalScore} / ${maxScore}`, MARGIN + 70, y + 13)
  doc.text(`Questions: ${questions.length || maxScore}`, MARGIN + 70, y + 20)
  doc.text(`Time: ${formatTime(results.timeTaken)}`, MARGIN + 70, y + 27)
  doc.text(`Badges earned: ${badges.length}`, MARGIN + 70, y + 34)

  // Small coloured gauge
  const gaugeX = MARGIN + 132
  const gaugeY = y + 12
  const gaugeW = 46
  doc.setFillColor(226, 232, 240)
  doc.roundedRect(gaugeX, gaugeY, gaugeW, 5, 2.5, 2.5, 'F')
  doc.setFillColor(...scoreColor)
  doc.roundedRect(gaugeX, gaugeY, Math.max(2, (gaugeW * Math.min(100, percentage)) / 100), 5, 2.5, 2.5, 'F')
  doc.setFontSize(8)
  doc.setTextColor(...MUTED)
  doc.text('0', gaugeX, gaugeY + 11)
  doc.text('100', gaugeX + gaugeW, gaugeY + 11, { align: 'right' })

  y += 48

  // ── Strengths & weak areas ────────────────────────────────
  heading('Strengths')
  if (strengths.length) {
    bullets(
      strengths.slice(0, 5).map(item => `${item.name} — ${item.pct}% (${item.correct}/${item.total} correct)`),
      { color: INK, markerColor: GREEN },
    )
  } else if (categories.length) {
    paragraph(
      `No category reached 80% yet. Your strongest area is ${categories[0].name} at ${categories[0].pct}% — keep building on it.`,
    )
  } else {
    paragraph('Complete another interview to unlock a category-by-category strengths breakdown.')
  }

  y += 3
  heading('Weak Areas To Improve')
  if (weakAreas.length) {
    bullets(
      weakAreas.slice(0, 5).map(item => `${item.name} — ${item.pct}% (${item.correct}/${item.total} correct)`),
      { color: INK, markerColor: RED },
    )
  } else {
    paragraph('No category scored below 70%. Focus on maintaining consistency and tackling harder questions.')
  }

  // ── Badges ────────────────────────────────────────────────
  if (badges.length) {
    heading('Badges Earned')
    for (const [index, badge] of badges.slice(0, 12).entries()) {
      const title = clean(badge.title || 'Achievement')
      const desc = clean(badge.desc || '')
      ensure(11)
      doc.setFillColor(...PRIMARY)
      doc.roundedRect(MARGIN, y - 3.2, 7, 7, 2, 2, 'F')
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(8)
      doc.setTextColor(255, 255, 255)
      doc.text(String(index + 1), MARGIN + 3.5, y + 1.2, { align: 'center' })
      doc.setFontSize(10)
      doc.setTextColor(...INK)
      doc.text(title, MARGIN + 10, y)
      if (desc) {
        doc.setFont('helvetica', 'normal')
        doc.setFontSize(8.5)
        doc.setTextColor(...MUTED)
        doc.text(desc, MARGIN + 10, y + 4.4)
      }
      y += desc ? 11 : 8
    }
  }

  // ── Resume Proof Score ────────────────────────────────────
  if (skillProofs.length) {
    heading('Resume Proof Score')
    for (const proof of skillProofs.slice(0, 10)) {
      const label = clean(proof.label || 'Not Shown')
      const labelColor = label === 'Proven' ? GREEN : label === 'Shaky' ? AMBER : RED
      const pct = Number(proof.percentage) || 0
      const correct = Number(proof.correct) || 0
      const total = Number(proof.total) || 0

      ensure(20)
      doc.setFillColor(...labelColor)
      doc.roundedRect(MARGIN, y - 3, 3, 7, 1.2, 1.2, 'F')
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(10.5)
      doc.setTextColor(...INK)
      doc.text(`${clean(proof.skill)} — ${label}`, MARGIN + 7, y)
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(8.5)
      doc.setTextColor(...labelColor)
      doc.text(`${pct}% · ${correct}/${total} correct`, MARGIN + 7, y + 4.4)
      y += 9

      paragraph(proof.reason, { size: 9, color: INK, indent: 7 })
      if (proof.tip) paragraph(`Tip: ${proof.tip}`, { size: 9, color: PRIMARY, indent: 7 })
      y += 2.5
    }
  }

  // ── Improvement plan ──────────────────────────────────────
  heading('Your Improvement Plan')
  const planLines = String(improvementPlan || '')
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean)
    .slice(0, 90)

  if (planLines.length) {
    for (const line of planLines) {
      const isHeading = /^[#*]|^[A-Z][A-Z\s&]{3,}:/.test(line) || /^\d+\./.test(line)
      paragraph(line, isHeading
        ? { size: 10, bold: true, color: INK }
        : { size: 9.5, color: MUTED, indent: 4 })
      y += 0.5
    }
  } else {
    paragraph('Review the explanations for missed questions, then retake the interview to track your progress.')
  }

  // ── Footer on every page ──────────────────────────────────
  const pageCount = doc.getNumberOfPages()
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page)
    doc.setDrawColor(226, 232, 240)
    doc.line(MARGIN, PAGE_HEIGHT - 14, PAGE_WIDTH - MARGIN, PAGE_HEIGHT - 14)
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(8)
    doc.setTextColor(...MUTED)
    doc.text('Generated by MockAI — AI-powered interview preparation', MARGIN, PAGE_HEIGHT - 9)
    doc.text(`Page ${page} of ${pageCount}`, PAGE_WIDTH - MARGIN, PAGE_HEIGHT - 9, { align: 'right' })
  }

  const date = new Date().toISOString().slice(0, 10)
  doc.save(`MockAI-Report-${safeFileName(candidate)}-${date}.pdf`)
}
