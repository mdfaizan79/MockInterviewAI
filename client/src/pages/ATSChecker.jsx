import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import {
  AlertCircle, CheckCircle, FileText, Loader2, Upload, Trash2, Sparkles,
  ArrowRight, RefreshCw, Download, ShieldCheck, X, Plus, ChevronDown
} from 'lucide-react'
import AppHeader from '../components/AppHeader'
import Modal from '../components/ui/Modal'
import { atsAPI, messageFrom } from '../services/api'

const ACCEPT = ['.pdf', '.docx']

const verdictStyles = {
  'ATS Friendly': 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-300 dark:border-emerald-900/40',
  'Needs Improvement': 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-900/20 dark:text-amber-300 dark:border-amber-900/40',
  'Not ATS Friendly': 'bg-red-50 text-red-700 border-red-200 dark:bg-red-900/20 dark:text-red-300 dark:border-red-900/40',
}

const scoreColor = (score, max) => {
  const pct = max ? (score / max) * 100 : 0
  if (pct >= 80) return 'text-emerald-600 dark:text-emerald-400'
  if (pct >= 60) return 'text-amber-600 dark:text-amber-400'
  return 'text-red-600 dark:text-red-400'
}

const formatDate = (v) => {
  const d = new Date(v)
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

async function exportPdf(text, filename = 'resume-draft.pdf') {
  const { jsPDF } = await import('jspdf')
  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  const margin = 48
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()
  const maxWidth = pageWidth - margin * 2
  const lines = doc.splitTextToSize(String(text || '').replace(/\t/g, '  '), maxWidth)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(11)
  let y = margin
  for (const line of lines) {
    if (y > pageHeight - margin) { doc.addPage(); y = margin }
    // simple heading heuristic
    const isHeading = /^[A-Z][A-Z\s/&]{2,}$/.test(line.trim()) && line.trim().length < 40
    if (isHeading) {
      doc.setFont('helvetica', 'bold')
      doc.setFontSize(12)
      doc.text(line, margin, y)
      doc.setFont('helvetica', 'normal')
      doc.setFontSize(11)
      y += 16
    } else {
      doc.text(line || ' ', margin, y)
      y += 14
    }
  }
  doc.save(filename)
}

// Minimal stored-zip DOCX generator (no deps). Creates a selectable-text Word document.
function makeCrc32Table() {
  const table = new Uint32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1)
    table[n] = c >>> 0
  }
  return table
}
const CRC_TABLE = makeCrc32Table()
function crc32(bytes) {
  let c = 0xffffffff
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}
function u16(n) { return [n & 255, (n >> 8) & 255] }
function u32(n) { return [n & 255, (n >> 8) & 255, (n >> 16) & 255, (n >> 24) & 255] }
function strBytes(s) { return new TextEncoder().encode(s) }
function concat(arrays) { const total = arrays.reduce((s,a)=>s+a.length,0); const out = new Uint8Array(total); let o=0; for(const a of arrays){out.set(a,o); o+=a.length;} return out }
function makeZip(files) {
  // files: [{name, data(Uint8Array)}]
  const local = []
  const central = []
  let offset = 0
  for (const f of files) {
    const name = strBytes(f.name)
    const data = f.data
    const crc = crc32(data)
    const localHeader = new Uint8Array([80,75,3,4,20,0,0,0,0,0,0,0,...u32(crc),...u32(data.length),...u32(data.length),...u16(name.length),...u16(0)])
    local.push(localHeader, name, data)
    const centralHeader = new Uint8Array([80,75,1,2,20,0,20,0,0,0,0,0,0,0,...u32(crc),...u32(data.length),...u32(data.length),...u16(name.length),...u16(0),...u16(0),...u16(0),...u16(0),0,0,0,0,...u32(offset)])
    central.push(centralHeader, name)
    offset += localHeader.length + name.length + data.length
  }
  const centralSize = central.reduce((s,a)=>s+a.length,0)
  const end = new Uint8Array([80,75,5,6,0,0,0,0,...u16(files.length),...u16(files.length),...u32(centralSize),...u32(offset),...u16(0)])
  return concat([...local, ...central, end])
}
function xmlEscape(s='') { return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;') }
function exportDocx(text, filename='resume-draft.docx') {
  const lines = String(text || '').replace(/\r/g,'').split('\n')
  const paragraphs = lines.map(line => {
    const t = line.trimEnd()
    const isHeading = /^[A-Z][A-Z\s/&]{2,}$/.test(t.trim()) && t.trim().length < 40
    if (isHeading) {
      return `<w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val="28"/></w:rPr><w:t xml:space="preserve">${xmlEscape(t.trim())}</w:t></w:r></w:p>`
    }
    if (!t.trim()) return `<w:p><w:r><w:t xml:space="preserve"> </w:t></w:r></w:p>`
    const isBullet = /^[-•*]\s+/.test(t.trim())
    const content = isBullet ? t.trim().replace(/^[-•*]\s+/, '') : t
    const bulletPr = isBullet ? '<w:pPr><w:numPr><w:ilvl w:val="0"/><w:numId w:val="1"/></w:numPr></w:pPr>' : ''
    return `<w:p>${bulletPr}<w:r><w:rPr><w:sz w:val="22"/></w:rPr><w:t xml:space="preserve">${xmlEscape(content)}</w:t></w:r></w:p>`
  }).join('')
  const documentXml = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:wpc="http://schemas.microsoft.com/office/word/2010/wordprocessingCanvas" xmlns:cx="http://schemas.microsoft.com/office/drawing/2014/chartex" xmlns:cx1="http://schemas.microsoft.com/office/drawing/2015/9/8/chartex" xmlns:cx2="http://schemas.microsoft.com/office/drawing/2015/10/21/chartex" xmlns:cx3="http://schemas.microsoft.com/office/drawing/2016/5/9/chartex" xmlns:cx4="http://schemas.microsoft.com/office/drawing/2016/5/10/chartex" xmlns:cx5="http://schemas.microsoft.com/office/drawing/2016/5/11/chartex" xmlns:cx6="http://schemas.microsoft.com/office/drawing/2016/5/12/chartex" xmlns:cx7="http://schemas.microsoft.com/office/drawing/2016/5/13/chartex" xmlns:cx8="http://schemas.microsoft.com/office/drawing/2016/5/14/chartex" xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006" xmlns:aink="http://schemas.microsoft.com/office/drawing/2016/ink" xmlns:am3d="http://schemas.microsoft.com/office/drawing/2017/model3d" xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:m="http://schemas.openxmlformats.org/officeDocument/2006/math" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:wp14="http://schemas.microsoft.com/office/word/2010/wordprocessingDrawing" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing" xmlns:w10="urn:schemas-microsoft-com:office:word" xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:w14="http://schemas.microsoft.com/office/word/2010/wordml" xmlns:w15="http://schemas.microsoft.com/office/word/2012/wordml" xmlns:wpg="http://schemas.microsoft.com/office/word/2010/wordprocessingGroup" xmlns:wpi="http://schemas.microsoft.com/office/word/2010/wordprocessingInk" xmlns:wne="http://schemas.microsoft.com/office/word/2006/wordml" xmlns:wps="http://schemas.microsoft.com/office/word/2010/wordprocessingShape" mc:Ignorable="w14 w15 wp14">
<w:body>${paragraphs}<w:sectPr><w:pgSz w:w="12240" w:h="15840"/><w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="720" w:footer="720" w:gutter="0"/></w:sectPr></w:body></w:document>`
  const contentTypes = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/numbering.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.numbering+xml"/></Types>`
  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`
  const docRels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/numbering" Target="numbering.xml"/></Relationships>`
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:rPr><w:sz w:val="22"/></w:rPr></w:style><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:rPr><w:b/><w:sz w:val="28"/></w:rPr></w:style></w:styles>`
  const numbering = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:numbering xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:abstractNum w:abstractNumId="0"><w:lvl w:ilvl="0"><w:start w:val="1"/><w:numFmt w:val="bullet"/><w:lvlText w:val="•"/><w:lvlJc w:val="left"/><w:pPr><w:ind w:left="720" w:hanging="360"/></w:pPr></w:lvl></w:abstractNum><w:num w:numId="1"><w:abstractNumId w:val="0"/></w:num></w:numbering>`
  const zip = makeZip([
    { name: '[Content_Types].xml', data: strBytes(contentTypes) },
    { name: '_rels/.rels', data: strBytes(rels) },
    { name: 'word/document.xml', data: strBytes(documentXml) },
    { name: 'word/_rels/document.xml.rels', data: strBytes(docRels) },
    { name: 'word/styles.xml', data: strBytes(styles) },
    { name: 'word/numbering.xml', data: strBytes(numbering) },
  ])
  downloadBlob(new Blob([zip], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' }), filename)
}

function ScoreBar({ label, score, max, details }) {
  const pct = max ? Math.round((score / max) * 100) : 0
  return (
    <div className="min-w-0 rounded-2xl border border-slate-100 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/50">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <p className="break-words-safe text-sm font-bold text-slate-800 dark:text-slate-100">{label}</p>
        <p className={`shrink-0 text-sm font-black ${scoreColor(score, max)}`}>{score}/{max}</p>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
        <div className={`h-full rounded-full ${pct >= 80 ? 'bg-emerald-500' : pct >= 60 ? 'bg-amber-500' : 'bg-red-500'}`} style={{ width: `${pct}%` }} />
      </div>
      {details?.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {details.slice(0, 4).map((d, i) => <li key={i} className="break-words-safe text-xs leading-relaxed text-slate-500 dark:text-slate-400">• {d}</li>)}
        </ul>
      )}
    </div>
  )
}

const JD_STORAGE_KEY = 'mockai_jd_input'

export default function ATSChecker() {
  const [file, setFile] = useState(null)
  const [jobDescription, setJobDescription] = useState(() => {
    try { return JSON.parse(localStorage.getItem(JD_STORAGE_KEY) || '{}').jobDescription || '' } catch { return '' }
  })
  const [targetRole, setTargetRole] = useState(() => {
    try { return JSON.parse(localStorage.getItem(JD_STORAGE_KEY) || '{}').targetRole || '' } catch { return '' }
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [report, setReport] = useState(null)
  const [history, setHistory] = useState([])
  const [historyLoading, setHistoryLoading] = useState(true)
  const [draftLoading, setDraftLoading] = useState(false)
  const [recheckLoading, setRecheckLoading] = useState(false)
  const [draftText, setDraftText] = useState('')
  const [confirmedKeywords, setConfirmedKeywords] = useState([])
  const [notice, setNotice] = useState('')
  const [pendingDelete, setPendingDelete] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [dragOver, setDragOver] = useState(false)
  const inputRef = useRef()

  const loadHistory = async () => {
    setHistoryLoading(true)
    try {
      const r = await atsAPI.list()
      setHistory(r.data?.data || [])
    } catch { /* non-blocking */ }
    finally { setHistoryLoading(false) }
  }

  useEffect(() => { loadHistory() }, [])

  useEffect(() => {
    if (report?.draft?.text) setDraftText(report.draft.text)
  }, [report?.id, report?.draft?.generatedAt])

  const onPick = (f) => {
    setError('')
    if (!f) return
    const ext = '.' + (f.name.split('.').pop() || '').toLowerCase()
    if (!ACCEPT.includes(ext)) { setError('Only PDF and DOCX files are supported.'); return }
    if (f.size > 5 * 1024 * 1024) { setError('File must be under 5MB.'); return }
    setFile(f)
  }

  useEffect(() => {
    try { localStorage.setItem(JD_STORAGE_KEY, JSON.stringify({ jobDescription, targetRole })) } catch {}
  }, [jobDescription, targetRole])

  const submit = async (e) => {
    e.preventDefault()
    if (!file) { setError('Please choose a PDF or DOCX resume.'); return }
    setLoading(true); setError(''); setNotice('')
    try {
      const form = new FormData()
      form.append('resume', file)
      if (jobDescription.trim()) form.append('jobDescription', jobDescription.trim())
      if (targetRole.trim()) form.append('targetRole', targetRole.trim())
      const r = await atsAPI.check(form)
      setReport(r.data?.data || null)
      setConfirmedKeywords([])
      setDraftText(r.data?.data?.draft?.text || '')
      await loadHistory()
      setNotice('ATS report generated.')
    } catch (err) {
      setError(messageFrom(err, 'Could not analyze this resume. Please try again.'))
    } finally { setLoading(false) }
  }

  const openReport = async (id) => {
    setError(''); setNotice('')
    try {
      const r = await atsAPI.get(id)
      setReport(r.data?.data || null)
      setConfirmedKeywords([])
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (err) { setError(messageFrom(err, 'Could not load report.')) }
  }

  const removeReport = async (id) => {
    setDeleting(true)
    try {
      await atsAPI.remove(id)
      if (report?.id === id) setReport(null)
      setPendingDelete(null)
      await loadHistory()
    } catch (err) { setError(messageFrom(err, 'Could not delete report.')) }
    finally { setDeleting(false) }
  }

  const generateDraft = async () => {
    if (!report?.id) return
    setDraftLoading(true); setError('')
    try {
      const r = await atsAPI.generateDraft(report.id, { confirmedKeywords })
      setReport(r.data?.data || null)
      setDraftText(r.data?.data?.draft?.text || '')
      setNotice('Draft generated. Review each change before using it.')
    } catch (err) { setError(messageFrom(err, 'Could not generate draft.')) }
    finally { setDraftLoading(false) }
  }

  const saveDraftText = async () => {
    if (!report?.id) return
    try {
      const r = await atsAPI.updateDraft(report.id, { text: draftText })
      setReport(r.data?.data || report)
      setNotice('Draft saved.')
      setTimeout(() => setNotice(''), 2000)
    } catch (err) { setError(messageFrom(err, 'Could not save draft.')) }
  }

  const setChangeStatus = async (changeId, status) => {
    if (!report?.id) return
    try {
      const r = await atsAPI.updateChange(report.id, changeId, status)
      setReport(r.data?.data || report)
    } catch (err) { setError(messageFrom(err, 'Could not update change.')) }
  }

  const recheck = async () => {
    if (!report?.id) return
    setRecheckLoading(true); setError('')
    try {
      await atsAPI.updateDraft(report.id, { text: draftText })
      const r = await atsAPI.recheck(report.id, { text: draftText })
      setReport(r.data?.data || null)
      setNotice('Re-check complete. Old and new scores are shown below.')
      await loadHistory()
    } catch (err) { setError(messageFrom(err, 'Could not recheck draft.')) }
    finally { setRecheckLoading(false) }
  }

  const missingKeywords = report?.scoreBreakdown?.keywords?.missing || []
  const matchedKeywords = report?.scoreBreakdown?.keywords?.matched || []
  const changes = report?.draft?.changes || []

  return (
    <div className="min-h-dvh bg-slate-50 transition-colors dark:bg-slate-950">
      <AppHeader title="ATS Checker" />
      <div className="mx-auto max-w-6xl space-y-6 px-4 pb-[calc(7rem+env(safe-area-inset-bottom))] pt-6 sm:pt-8 lg:pb-12">
        <div className="card min-w-0 border-transparent p-4 xs:p-5 sm:p-8">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:gap-6">
            <div className="min-w-0 flex-1">
              <p className="mb-2 break-words-safe text-xs font-black uppercase tracking-[0.2em] text-primary-600 dark:text-primary-400">ATS Resume Checker</p>
              <h1 className="break-words-safe text-2xl font-black text-slate-900 dark:text-white xs:text-3xl sm:text-4xl">See how ATS reads your resume</h1>
              <p className="mt-3 max-w-2xl break-words-safe text-sm text-slate-500 dark:text-slate-400">Upload your resume, optionally add a job description, and get a rule-based ATS score with practical fixes. Your report is private to your account.</p>
            </div>
            <div className="flex max-w-full flex-wrap items-center gap-2 self-start rounded-2xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-900/20 dark:text-emerald-300">
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden /> <span className="min-w-0 break-words-safe">Logged-in &amp; private</span>
            </div>
          </div>

          <form onSubmit={submit} className="mt-6 grid grid-cols-1 gap-5 sm:mt-8 lg:grid-cols-2">
            <div className="min-w-0">
              <label htmlFor="ats-resume-input" className="mb-2 block break-words-safe text-xs font-black uppercase tracking-widest text-slate-400">Resume (PDF or DOCX, max 5MB)</label>
              <div
                onDragEnter={e => { e.preventDefault(); setDragOver(true) }}
                onDragOver={e => { e.preventDefault(); setDragOver(true) }}
                onDragLeave={e => { e.preventDefault(); setDragOver(false) }}
                onDrop={e => { e.preventDefault(); setDragOver(false); onPick(e.dataTransfer.files?.[0]) }}
                className={`min-w-0 rounded-2xl border-2 border-dashed p-4 transition-colors xs:p-5 ${dragOver ? 'border-primary-400 bg-primary-50/60 dark:border-primary-500 dark:bg-primary-900/20' : 'border-slate-200 bg-slate-50/70 dark:border-slate-700 dark:bg-slate-800/30'}`}
              >
                <input ref={inputRef} id="ats-resume-input" type="file" accept=".pdf,.docx" className="hidden" onChange={e => { onPick(e.target.files?.[0]); e.target.value = '' }} />
                <div className="flex flex-col gap-3 xs:flex-row xs:items-center xs:gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary-50 dark:bg-primary-900/30">
                    <FileText className="h-6 w-6 text-primary-600 dark:text-primary-400" aria-hidden />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="break-words-safe font-bold text-slate-800 dark:text-slate-100">{file ? file.name : 'Choose a resume file'}</p>
                    <p className="mt-1 break-words-safe text-xs text-slate-400">{file ? `${(file.size / 1024 / 1024).toFixed(2)} MB` : 'Text-based PDF/DOCX only or drop it here. Scanned/image-only files are rejected.'}</p>
                  </div>
                  <button type="button" onClick={() => inputRef.current?.click()} className="btn-secondary inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-2 px-4 text-sm xs:w-auto">
                    <Upload className="h-4 w-4 shrink-0" aria-hidden /> {file ? 'Change file' : 'Choose file'}
                  </button>
                </div>
              </div>
            </div>

            <div className="min-w-0 space-y-4">
              <div className="min-w-0">
                <label htmlFor="targetRole" className="mb-2 block break-words-safe text-xs font-black uppercase tracking-widest text-slate-400">Target role (optional)</label>
                <input id="targetRole" value={targetRole} onChange={e => setTargetRole(e.target.value)} maxLength={80} autoComplete="off" enterKeyHint="next" placeholder="e.g. Frontend Developer" className="input text-base" />
              </div>
              <div className="min-w-0">
                <label htmlFor="jd" className="mb-2 block break-words-safe text-xs font-black uppercase tracking-widest text-slate-400">Job description (optional, best for keyword match)</label>
                <textarea id="jd" value={jobDescription} onChange={e => setJobDescription(e.target.value)} maxLength={6000} rows={4} autoComplete="off" enterKeyHint="done" placeholder="Paste the job description here..." className="input resize-y text-base" />
              </div>
            </div>

            <div className="flex flex-col items-stretch gap-3 xs:flex-row xs:items-center lg:col-span-2">
              <button type="submit" disabled={loading} className="btn-primary inline-flex min-h-11 w-full items-center justify-center gap-2 px-4 disabled:opacity-60 xs:w-auto">
                {loading ? <><Loader2 className="h-4 w-4 shrink-0 animate-spin motion-reduce:animate-none" aria-hidden /> Analyzing resume…</> : <><Sparkles className="h-4 w-4 shrink-0" aria-hidden /> Check ATS score</>}
              </button>
              <p className="break-words-safe text-xs text-slate-400">Rule-based checks are deterministic. AI is used only for content suggestions.</p>
            </div>
          </form>

          {error && (
            <div className="mt-5 flex min-w-0 items-start gap-3 break-words-safe rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/40 dark:bg-red-900/20 dark:text-red-300" role="alert">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden /> <span className="min-w-0 break-words-safe">{error}</span>
            </div>
          )}
          {notice && (
            <div className="mt-5 flex min-w-0 items-start gap-3 break-words-safe rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700 dark:border-emerald-900/40 dark:bg-emerald-900/20 dark:text-emerald-300" role="status">
              <CheckCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden /> <span className="min-w-0 break-words-safe">{notice}</span>
            </div>
          )}
        </div>

        {report && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
            <div className="grid grid-cols-1 gap-5 sm:gap-6 lg:grid-cols-3">
              <div className="card min-w-0 border-transparent p-4 xs:p-5 sm:p-6 lg:col-span-1">
                <p className="mb-2 break-words-safe text-xs font-black uppercase tracking-widest text-slate-400">Overall ATS score</p>
                <div className="flex flex-wrap items-end gap-x-3 gap-y-1">
                  <p className={`break-words-safe text-5xl font-black ${report.overallScore >= 80 ? 'text-emerald-600 dark:text-emerald-400' : report.overallScore >= 60 ? 'text-amber-600 dark:text-amber-400' : 'text-red-600 dark:text-red-400'}`}>{report.overallScore}</p>
                  <p className="mb-1 font-bold text-slate-400">/100</p>
                </div>
                <div className={`mt-4 inline-flex max-w-full break-words-safe rounded-xl border px-3 py-2 text-sm font-black ${verdictStyles[report.verdict] || verdictStyles['Needs Improvement']}`}>{report.verdict}</div>
                <p className="mt-4 break-words-safe text-sm leading-relaxed text-slate-500 dark:text-slate-400">{report.verdictNote}</p>
                {report.previousScore !== null && report.previousScore !== undefined && (
                  <div className="mt-4 min-w-0 break-words-safe rounded-2xl border border-primary-100 bg-primary-50 p-3 text-sm dark:border-primary-900/40 dark:bg-primary-900/20">
                    <p className="break-words-safe font-black text-primary-700 dark:text-primary-300">Score change</p>
                    <p className="mt-1 break-words-safe text-slate-600 dark:text-slate-300">Old: <strong>{report.previousScore}</strong> → New: <strong>{report.overallScore}</strong> ({report.overallScore - report.previousScore >= 0 ? '+' : ''}{report.overallScore - report.previousScore})</p>
                  </div>
                )}
                <p className="mt-4 break-words-safe text-[11px] leading-relaxed text-slate-400">Estimate only. Different ATS systems parse and rank resumes differently.</p>
              </div>

              <div className="card min-w-0 border-transparent p-4 xs:p-5 sm:p-6 lg:col-span-2">
                <h2 className="mb-4 break-words-safe font-black text-slate-900 dark:text-white">Score breakdown</h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <ScoreBar label="Parsing & formatting" score={report.scoreBreakdown?.parsing?.score || 0} max={30} details={report.scoreBreakdown?.parsing?.details} />
                  <ScoreBar label="Sections" score={report.scoreBreakdown?.sections?.score || 0} max={20} details={report.scoreBreakdown?.sections?.details} />
                  <ScoreBar label="Keywords" score={report.scoreBreakdown?.keywords?.score || 0} max={25} details={report.scoreBreakdown?.keywords?.details} />
                  <ScoreBar label="Content quality" score={report.scoreBreakdown?.content?.score || 0} max={25} details={report.scoreBreakdown?.content?.details} />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:gap-6 lg:grid-cols-2">
              <div className="card min-w-0 border-transparent p-4 xs:p-5 sm:p-6">
                <h2 className="mb-4 break-words-safe font-black text-slate-900 dark:text-white">Issues (priority order)</h2>
                <div className="space-y-3">
                  {(report.issues || []).length === 0 && <p className="break-words-safe text-sm text-slate-500">No major issues detected.</p>}
                  {(report.issues || []).map((issue) => (
                    <div key={issue.id} className="min-w-0 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/30">
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${issue.priority === 'high' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300' : issue.priority === 'medium' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300' : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'}`}>{issue.priority}</span>
                        <span className="break-words-safe text-xs font-bold text-slate-400">{issue.category}</span>
                      </div>
                      <p className="break-words-safe text-sm font-bold text-slate-800 dark:text-slate-100">{issue.title}</p>
                      <p className="mt-2 break-words-safe text-xs text-slate-500 dark:text-slate-400"><strong className="text-slate-600 dark:text-slate-300">What:</strong> {issue.what}</p>
                      <p className="mt-1 break-words-safe text-xs text-slate-500 dark:text-slate-400"><strong className="text-slate-600 dark:text-slate-300">Why it matters:</strong> {issue.why}</p>
                      <p className="mt-1 break-words-safe text-xs text-slate-500 dark:text-slate-400"><strong className="text-slate-600 dark:text-slate-300">Fix:</strong> {issue.fix}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="min-w-0 space-y-5 sm:space-y-6">
                <div className="card min-w-0 border-transparent p-4 xs:p-5 sm:p-6">
                  <h2 className="mb-2 break-words-safe font-black text-slate-900 dark:text-white">Keywords</h2>
                  <p className="mb-4 break-words-safe text-xs text-slate-400">
                    {report.scoreBreakdown?.keywords?.skipped
                      ? 'No job description/target role provided — keyword check skipped and score rescaled.'
                      : report.scoreBreakdown?.keywords?.mode === 'target_role'
                        ? 'General estimate based on target role (no job description provided).'
                        : 'Matched against the job description you provided.'}
                  </p>
                  {!report.scoreBreakdown?.keywords?.skipped && (
                    <>
                      <p className="mb-2 break-words-safe text-xs font-black uppercase tracking-widest text-emerald-600 dark:text-emerald-400">Matched ({matchedKeywords.length})</p>
                      <div className="mb-4 flex flex-wrap gap-2">
                        {matchedKeywords.length ? matchedKeywords.map(k => <span key={k} className="inline-flex min-h-9 max-w-full items-center break-words-safe rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300">{k}</span>) : <span className="break-words-safe text-xs text-slate-400">None detected.</span>}
                      </div>
                      <p className="mb-2 break-words-safe text-xs font-black uppercase tracking-widest text-red-600 dark:text-red-400">Missing ({missingKeywords.length})</p>
                      <div className="flex flex-wrap gap-2">
                        {missingKeywords.length ? missingKeywords.map(k => <span key={k} className="inline-flex min-h-9 max-w-full items-center break-words-safe rounded-lg bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 dark:bg-red-900/20 dark:text-red-300">{k}</span>) : <span className="break-words-safe text-xs text-slate-400">No major missing keywords detected.</span>}
                      </div>
                    </>
                  )}
                </div>

                <div className="card min-w-0 border-transparent p-4 xs:p-5 sm:p-6">
                  <h2 className="mb-4 break-words-safe font-black text-slate-900 dark:text-white">Before / after examples</h2>
                  <div className="space-y-4">
                    {(report.beforeAfterExamples || []).length === 0 && <p className="break-words-safe text-sm text-slate-500">No examples generated.</p>}
                    {(report.beforeAfterExamples || []).map((ex, i) => (
                      <div key={i} className="min-w-0 overflow-hidden rounded-2xl border border-slate-100 dark:border-slate-800">
                        <div className="border-b border-slate-100 bg-red-50/60 p-3 dark:border-slate-800 dark:bg-red-900/10">
                          <p className="mb-1 break-words-safe text-[10px] font-black uppercase tracking-widest text-red-500">Before</p>
                          <p className="break-words-safe text-xs text-slate-700 dark:text-slate-300">{ex.before}</p>
                        </div>
                        <div className="bg-emerald-50/60 p-3 dark:bg-emerald-900/10">
                          <p className="mb-1 break-words-safe text-[10px] font-black uppercase tracking-widest text-emerald-600">After</p>
                          <p className="break-words-safe text-xs text-slate-700 dark:text-slate-300">{ex.after}</p>
                          {ex.note && <p className="mt-2 break-words-safe text-[11px] text-slate-400">{ex.note}</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="card min-w-0 border-transparent p-4 xs:p-5 sm:p-8">
              <div className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0">
                  <h2 className="break-words-safe text-xl font-black text-slate-900 dark:text-white">Improve my resume</h2>
                  <p className="mt-2 max-w-3xl break-words-safe text-sm text-slate-500 dark:text-slate-400">Generates an editable, clean single-column draft. It will <strong>not</strong> invent jobs, skills, dates, or numbers. Missing metrics become placeholders like <code>[add result]</code>.</p>
                </div>
                <button onClick={generateDraft} disabled={draftLoading} className="btn-primary inline-flex min-h-11 w-full shrink-0 items-center justify-center gap-2 px-4 disabled:opacity-60 lg:w-auto">
                  {draftLoading ? <><Loader2 className="h-4 w-4 shrink-0 animate-spin motion-reduce:animate-none" aria-hidden /> Generating draft…</> : <><Sparkles className="h-4 w-4 shrink-0" aria-hidden /> {report.draft?.text ? 'Regenerate draft' : 'Generate improved draft'}</>}
                </button>
              </div>

              {missingKeywords.length > 0 && (
                <div className="mb-5 min-w-0 rounded-2xl border border-amber-200 bg-amber-50 p-4 dark:border-amber-900/40 dark:bg-amber-900/10">
                  <p className="break-words-safe text-sm font-bold text-amber-800 dark:text-amber-300">Confirm missing keywords you actually have (optional)</p>
                  <p className="mt-1 break-words-safe text-xs text-amber-700/80 dark:text-amber-400/80">Only checked skills may be added to the draft. Leave unchecked if you don't have them.</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {missingKeywords.slice(0, 20).map((kw) => {
                      const checked = confirmedKeywords.includes(kw)
                      return (
                        <label key={kw} className={`inline-flex min-h-11 max-w-full cursor-pointer items-center gap-2 break-words-safe rounded-xl border px-3 py-2 text-left text-xs font-semibold ${checked ? 'border-primary-300 bg-primary-50 text-primary-700 dark:border-primary-700 dark:bg-primary-900/20 dark:text-primary-300' : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'}`}>
                          <input type="checkbox" className="h-5 w-5 shrink-0" checked={checked} onChange={() => setConfirmedKeywords(prev => checked ? prev.filter(x => x !== kw) : [...prev, kw])} />
                          <span className="min-w-0 break-words-safe">{kw}</span>
                        </label>
                      )
                    })}
                  </div>
                </div>
              )}

              {changes.length > 0 && (
                <div className="mb-5 min-w-0">
                  <h3 className="mb-3 break-words-safe text-sm font-black text-slate-800 dark:text-slate-100">Suggested changes (accept/reject)</h3>
                  <div className="space-y-3">
                    {changes.map((c) => (
                      <div key={c.id} className="min-w-0 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/30">
                        <div className="mb-2 flex flex-col gap-2 xs:flex-row xs:flex-wrap xs:items-center xs:justify-between">
                          <div className="flex min-w-0 flex-wrap items-center gap-2">
                            <span className="break-words-safe text-xs font-black uppercase text-slate-400">{c.section}</span>
                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-black uppercase ${c.status === 'accepted' ? 'bg-emerald-100 text-emerald-700' : c.status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'}`}>{c.status}</span>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            <button onClick={() => setChangeStatus(c.id, 'accepted')} className="min-h-11 flex-1 rounded-xl bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-300 xs:flex-none">Accept</button>
                            <button onClick={() => setChangeStatus(c.id, 'rejected')} className="min-h-11 flex-1 rounded-xl bg-red-50 px-3.5 py-2 text-xs font-bold text-red-700 dark:bg-red-900/20 dark:text-red-300 xs:flex-none">Reject</button>
                          </div>
                        </div>
                        <p className="break-words-safe text-xs text-slate-500"><strong className="text-slate-600 dark:text-slate-300">Before:</strong> {c.before}</p>
                        <p className="mt-1 break-words-safe text-xs text-slate-500"><strong className="text-slate-600 dark:text-slate-300">After:</strong> {c.after}</p>
                        {c.reason && <p className="mt-2 break-words-safe text-[11px] text-slate-400">{c.reason}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="min-w-0">
                <div className="mb-2 flex flex-col gap-2 xs:flex-row xs:items-center xs:justify-between">
                  <label htmlFor="draftText" className="block break-words-safe text-xs font-black uppercase tracking-widest text-slate-400">Editable draft (single-column, ATS-friendly)</label>
                  <div className="flex shrink-0 gap-2">
                    <button onClick={saveDraftText} className="min-h-11 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-600 dark:border-slate-700 dark:text-slate-300">Save draft</button>
                  </div>
                </div>
                <textarea
                  id="draftText"
                  value={draftText}
                  onChange={e => setDraftText(e.target.value)}
                  rows={18}
                  autoComplete="off"
                  spellCheck="true"
                  enterKeyHint="done"
                  placeholder="Generate a draft, or paste/edit your resume text here..."
                  className="input resize-y break-words-safe font-mono text-base leading-6"
                />
                <p className="mt-2 break-words-safe text-[11px] text-slate-400">Tip: replace placeholders like <code>[add metric]</code> with real results. Don’t add skills you don’t have.</p>
              </div>

              <div className="mt-5 flex flex-col gap-3 xs:flex-row xs:flex-wrap">
                <button onClick={recheck} disabled={recheckLoading || !draftText.trim()} className="btn-primary inline-flex min-h-11 w-full items-center justify-center gap-2 px-4 disabled:opacity-60 xs:w-auto">
                  {recheckLoading ? <><Loader2 className="h-4 w-4 shrink-0 animate-spin motion-reduce:animate-none" aria-hidden /> Rechecking…</> : <><RefreshCw className="h-4 w-4 shrink-0" aria-hidden /> Re-check draft & show old/new score</>}
                </button>
                <button onClick={() => exportPdf(draftText || report.extractedText || '', `resume-draft-${report.id}.pdf`)} disabled={!draftText.trim() && !report.extractedText} className="btn-secondary inline-flex min-h-11 w-full items-center justify-center gap-2 px-4 disabled:opacity-60 xs:w-auto">
                  <Download className="h-4 w-4 shrink-0" aria-hidden /> Export PDF
                </button>
                <button onClick={() => exportDocx(draftText || report.extractedText || '', `resume-draft-${report.id}.docx`)} disabled={!draftText.trim() && !report.extractedText} className="btn-secondary inline-flex min-h-11 w-full items-center justify-center gap-2 px-4 disabled:opacity-60 xs:w-auto">
                  <Download className="h-4 w-4 shrink-0" aria-hidden /> Export DOCX
                </button>
              </div>
            </div>
          </motion.div>
        )}

        <div className="card min-w-0 border-transparent p-4 xs:p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="break-words-safe font-black text-slate-900 dark:text-white">Your ATS reports</h2>
              <p className="mt-1 break-words-safe text-xs text-slate-400">Only you can see these reports.</p>
            </div>
            <button onClick={loadHistory} className="min-h-11 shrink-0 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-600 dark:border-slate-700 dark:text-slate-300">Refresh</button>
          </div>
          {historyLoading ? (
            <div className="flex items-center gap-2 text-sm text-slate-400"><Loader2 className="h-4 w-4 shrink-0 animate-spin motion-reduce:animate-none" aria-hidden /> Loading reports…</div>
          ) : history.length === 0 ? (
            <p className="break-words-safe text-sm text-slate-500 dark:text-slate-400">No ATS reports yet. Upload a resume to get your first score.</p>
          ) : (
            <div className="space-y-3">
              {history.map((item) => (
                <div key={item.id} className="flex min-w-0 flex-col justify-between gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/30 sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <p className="break-words-safe font-bold text-slate-800 dark:text-slate-100">{item.fileName || 'Resume'}</p>
                    <p className="mt-1 break-words-safe text-xs text-slate-400">{formatDate(item.createdAt)} {item.targetRole ? `· ${item.targetRole}` : ''}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <span className={`text-sm font-black ${item.overallScore >= 80 ? 'text-emerald-600' : item.overallScore >= 60 ? 'text-amber-600' : 'text-red-600'}`}>{item.overallScore}/100</span>
                      <span className="break-words-safe text-xs text-slate-400">{item.verdict}</span>
                      {item.previousScore !== null && item.previousScore !== undefined && <span className="break-words-safe text-xs font-semibold text-primary-600 dark:text-primary-400">rechecked from {item.previousScore}</span>}
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 sm:flex-shrink-0">
                    <button onClick={() => openReport(item.id)} className="btn-secondary min-h-11 flex-1 px-4 py-2 text-sm xs:flex-none">Open</button>
                    <button onClick={() => setPendingDelete(item)} aria-label={`Delete report ${item.fileName || 'Resume'}`} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-red-100 px-3 py-2 text-red-600 dark:border-red-900/30 dark:text-red-400">
                      <Trash2 className="h-4 w-4" aria-hidden />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <Modal
        open={Boolean(pendingDelete)}
        onClose={() => { if (!deleting) setPendingDelete(null) }}
        title="Delete ATS report?"
        description={pendingDelete ? `“${pendingDelete.fileName || 'Resume'}” will be permanently removed.` : ''}
        size="sm"
        footer={(
          <>
            <button type="button" onClick={() => setPendingDelete(null)} disabled={deleting} className="btn-secondary min-h-11 px-4 text-sm disabled:opacity-60">Cancel</button>
            <button type="button" onClick={() => removeReport(pendingDelete?.id)} disabled={deleting || !pendingDelete} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 text-sm font-bold text-white disabled:opacity-60">
              {deleting && <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden />} Delete report
            </button>
          </>
        )}
      >
        <p className="break-words-safe text-sm text-slate-600 dark:text-slate-400">This cannot be undone.</p>
      </Modal>
    </div>
  )
}
