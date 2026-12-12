import { useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import {
  AlertCircle, CheckCircle, FileText, Loader2, Upload, Trash2, Sparkles,
  ArrowRight, RefreshCw, Download, ShieldCheck, X, Plus, ChevronDown
} from 'lucide-react'
import { jsPDF } from 'jspdf'
import AppHeader from '../components/AppHeader'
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

function exportPdf(text, filename = 'resume-draft.pdf') {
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
    <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
      <div className="flex items-center justify-between gap-3 mb-2">
        <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{label}</p>
        <p className={`text-sm font-black ${scoreColor(score, max)}`}>{score}/{max}</p>
      </div>
      <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
        <div className={`h-full rounded-full ${pct >= 80 ? 'bg-emerald-500' : pct >= 60 ? 'bg-amber-500' : 'bg-red-500'}`} style={{ width: `${pct}%` }} />
      </div>
      {details?.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {details.slice(0, 4).map((d, i) => <li key={i} className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">• {d}</li>)}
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
    if (!window.confirm('Delete this ATS report?')) return
    try {
      await atsAPI.remove(id)
      if (report?.id === id) setReport(null)
      await loadHistory()
    } catch (err) { setError(messageFrom(err, 'Could not delete report.')) }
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
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 transition-colors">
      <AppHeader title="ATS Checker" />
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
        <div className="card p-6 sm:p-8 border-transparent">
          <div className="flex flex-col lg:flex-row lg:items-start gap-6">
            <div className="flex-1">
              <p className="text-xs font-black uppercase tracking-[0.2em] text-primary-600 dark:text-primary-400 mb-2">ATS Resume Checker</p>
              <h1 className="text-3xl sm:text-4xl font-black text-slate-900 dark:text-white">See how ATS reads your resume</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 mt-3 max-w-2xl">Upload your resume, optionally add a job description, and get a rule-based ATS score with practical fixes. Your report is private to your account.</p>
            </div>
            <div className="flex items-center gap-2 px-4 py-3 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-900/40 text-emerald-700 dark:text-emerald-300 text-sm font-semibold">
              <ShieldCheck className="w-4 h-4" /> Logged-in & private
            </div>
          </div>

          <form onSubmit={submit} className="mt-8 grid lg:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-black uppercase tracking-widest text-slate-400 mb-2">Resume (PDF or DOCX, max 5MB)</label>
              <div
                onDragOver={e => { e.preventDefault(); }}
                onDrop={e => { e.preventDefault(); onPick(e.dataTransfer.files?.[0]) }}
                className="rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-700 bg-slate-50/70 dark:bg-slate-800/30 p-5"
              >
                <input ref={inputRef} type="file" accept=".pdf,.docx" className="hidden" onChange={e => { onPick(e.target.files?.[0]); e.target.value = '' }} />
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-primary-50 dark:bg-primary-900/30 flex items-center justify-center flex-shrink-0">
                    <FileText className="w-6 h-6 text-primary-600 dark:text-primary-400" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-slate-800 dark:text-slate-100 truncate">{file ? file.name : 'Choose a resume file'}</p>
                    <p className="text-xs text-slate-400 mt-1">{file ? `${(file.size / 1024 / 1024).toFixed(2)} MB` : 'Text-based PDF/DOCX only. Scanned/image-only files are rejected.'}</p>
                  </div>
                  <button type="button" onClick={() => inputRef.current?.click()} className="btn-secondary text-sm py-2.5 px-4">
                    <Upload className="w-4 h-4" /> {file ? 'Change' : 'Upload'}
                  </button>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label htmlFor="targetRole" className="block text-xs font-black uppercase tracking-widest text-slate-400 mb-2">Target role (optional)</label>
                <input id="targetRole" value={targetRole} onChange={e => setTargetRole(e.target.value)} maxLength={80} placeholder="e.g. Frontend Developer" className="input" />
              </div>
              <div>
                <label htmlFor="jd" className="block text-xs font-black uppercase tracking-widest text-slate-400 mb-2">Job description (optional, best for keyword match)</label>
                <textarea id="jd" value={jobDescription} onChange={e => setJobDescription(e.target.value)} maxLength={6000} rows={4} placeholder="Paste the job description here..." className="input resize-none" />
              </div>
            </div>

            <div className="lg:col-span-2 flex flex-col sm:flex-row items-start sm:items-center gap-3">
              <button type="submit" disabled={loading} className="btn-primary inline-flex items-center gap-2 disabled:opacity-60">
                {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Analyzing resume…</> : <><Sparkles className="w-4 h-4" /> Check ATS score</>}
              </button>
              <p className="text-xs text-slate-400">Rule-based checks are deterministic. AI is used only for content suggestions.</p>
            </div>
          </form>

          {error && (
            <div className="mt-5 flex items-start gap-3 rounded-2xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/40 px-4 py-3 text-sm text-red-700 dark:text-red-300">
              <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" /> <span>{error}</span>
            </div>
          )}
          {notice && (
            <div className="mt-5 flex items-start gap-3 rounded-2xl bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-900/40 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
              <CheckCircle className="w-5 h-5 flex-shrink-0 mt-0.5" /> <span>{notice}</span>
            </div>
          )}
        </div>

        {report && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
            <div className="grid lg:grid-cols-3 gap-6">
              <div className="card p-6 border-transparent lg:col-span-1">
                <p className="text-xs font-black uppercase tracking-widest text-slate-400 mb-2">Overall ATS score</p>
                <div className="flex items-end gap-3">
                  <p className={`text-5xl font-black ${report.overallScore >= 80 ? 'text-emerald-600 dark:text-emerald-400' : report.overallScore >= 60 ? 'text-amber-600 dark:text-amber-400' : 'text-red-600 dark:text-red-400'}`}>{report.overallScore}</p>
                  <p className="text-slate-400 font-bold mb-1">/100</p>
                </div>
                <div className={`mt-4 inline-flex px-3 py-2 rounded-xl border text-sm font-black ${verdictStyles[report.verdict] || verdictStyles['Needs Improvement']}`}>{report.verdict}</div>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-4 leading-relaxed">{report.verdictNote}</p>
                {report.previousScore !== null && report.previousScore !== undefined && (
                  <div className="mt-4 p-3 rounded-2xl bg-primary-50 dark:bg-primary-900/20 border border-primary-100 dark:border-primary-900/40 text-sm">
                    <p className="font-black text-primary-700 dark:text-primary-300">Score change</p>
                    <p className="text-slate-600 dark:text-slate-300 mt-1">Old: <strong>{report.previousScore}</strong> → New: <strong>{report.overallScore}</strong> ({report.overallScore - report.previousScore >= 0 ? '+' : ''}{report.overallScore - report.previousScore})</p>
                  </div>
                )}
                <p className="text-[11px] text-slate-400 mt-4 leading-relaxed">Estimate only. Different ATS systems parse and rank resumes differently.</p>
              </div>

              <div className="card p-6 border-transparent lg:col-span-2">
                <h2 className="font-black text-slate-900 dark:text-white mb-4">Score breakdown</h2>
                <div className="grid sm:grid-cols-2 gap-4">
                  <ScoreBar label="Parsing & formatting" score={report.scoreBreakdown?.parsing?.score || 0} max={30} details={report.scoreBreakdown?.parsing?.details} />
                  <ScoreBar label="Sections" score={report.scoreBreakdown?.sections?.score || 0} max={20} details={report.scoreBreakdown?.sections?.details} />
                  <ScoreBar label="Keywords" score={report.scoreBreakdown?.keywords?.score || 0} max={25} details={report.scoreBreakdown?.keywords?.details} />
                  <ScoreBar label="Content quality" score={report.scoreBreakdown?.content?.score || 0} max={25} details={report.scoreBreakdown?.content?.details} />
                </div>
              </div>
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              <div className="card p-6 border-transparent">
                <h2 className="font-black text-slate-900 dark:text-white mb-4">Issues (priority order)</h2>
                <div className="space-y-3">
                  {(report.issues || []).length === 0 && <p className="text-sm text-slate-500">No major issues detected.</p>}
                  {(report.issues || []).map((issue) => (
                    <div key={issue.id} className="p-4 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/30">
                      <div className="flex items-center gap-2 flex-wrap mb-2">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${issue.priority === 'high' ? 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300' : issue.priority === 'medium' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300' : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'}`}>{issue.priority}</span>
                        <span className="text-xs font-bold text-slate-400">{issue.category}</span>
                      </div>
                      <p className="text-sm font-bold text-slate-800 dark:text-slate-100">{issue.title}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-2"><strong className="text-slate-600 dark:text-slate-300">What:</strong> {issue.what}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1"><strong className="text-slate-600 dark:text-slate-300">Why it matters:</strong> {issue.why}</p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1"><strong className="text-slate-600 dark:text-slate-300">Fix:</strong> {issue.fix}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-6">
                <div className="card p-6 border-transparent">
                  <h2 className="font-black text-slate-900 dark:text-white mb-2">Keywords</h2>
                  <p className="text-xs text-slate-400 mb-4">
                    {report.scoreBreakdown?.keywords?.skipped
                      ? 'No job description/target role provided — keyword check skipped and score rescaled.'
                      : report.scoreBreakdown?.keywords?.mode === 'target_role'
                        ? 'General estimate based on target role (no job description provided).'
                        : 'Matched against the job description you provided.'}
                  </p>
                  {!report.scoreBreakdown?.keywords?.skipped && (
                    <>
                      <p className="text-xs font-black uppercase tracking-widest text-emerald-600 dark:text-emerald-400 mb-2">Matched ({matchedKeywords.length})</p>
                      <div className="flex flex-wrap gap-2 mb-4">
                        {matchedKeywords.length ? matchedKeywords.map(k => <span key={k} className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">{k}</span>) : <span className="text-xs text-slate-400">None detected.</span>}
                      </div>
                      <p className="text-xs font-black uppercase tracking-widest text-red-600 dark:text-red-400 mb-2">Missing ({missingKeywords.length})</p>
                      <div className="flex flex-wrap gap-2">
                        {missingKeywords.length ? missingKeywords.map(k => <span key={k} className="px-2.5 py-1 rounded-lg bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 text-xs font-semibold">{k}</span>) : <span className="text-xs text-slate-400">No major missing keywords detected.</span>}
                      </div>
                    </>
                  )}
                </div>

                <div className="card p-6 border-transparent">
                  <h2 className="font-black text-slate-900 dark:text-white mb-4">Before / after examples</h2>
                  <div className="space-y-4">
                    {(report.beforeAfterExamples || []).length === 0 && <p className="text-sm text-slate-500">No examples generated.</p>}
                    {(report.beforeAfterExamples || []).map((ex, i) => (
                      <div key={i} className="rounded-2xl border border-slate-100 dark:border-slate-800 overflow-hidden">
                        <div className="p-3 bg-red-50/60 dark:bg-red-900/10 border-b border-slate-100 dark:border-slate-800">
                          <p className="text-[10px] font-black uppercase tracking-widest text-red-500 mb-1">Before</p>
                          <p className="text-xs text-slate-700 dark:text-slate-300">{ex.before}</p>
                        </div>
                        <div className="p-3 bg-emerald-50/60 dark:bg-emerald-900/10">
                          <p className="text-[10px] font-black uppercase tracking-widest text-emerald-600 mb-1">After</p>
                          <p className="text-xs text-slate-700 dark:text-slate-300">{ex.after}</p>
                          {ex.note && <p className="text-[11px] text-slate-400 mt-2">{ex.note}</p>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="card p-6 sm:p-8 border-transparent">
              <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4 mb-5">
                <div>
                  <h2 className="text-xl font-black text-slate-900 dark:text-white">Improve my resume</h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 max-w-3xl">Generates an editable, clean single-column draft. It will <strong>not</strong> invent jobs, skills, dates, or numbers. Missing metrics become placeholders like <code>[add result]</code>.</p>
                </div>
                <button onClick={generateDraft} disabled={draftLoading} className="btn-primary inline-flex items-center gap-2 disabled:opacity-60">
                  {draftLoading ? <><Loader2 className="w-4 h-4 animate-spin" /> Generating draft…</> : <><Sparkles className="w-4 h-4" /> {report.draft?.text ? 'Regenerate draft' : 'Generate improved draft'}</>}
                </button>
              </div>

              {missingKeywords.length > 0 && (
                <div className="mb-5 p-4 rounded-2xl bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-900/40">
                  <p className="text-sm font-bold text-amber-800 dark:text-amber-300">Confirm missing keywords you actually have (optional)</p>
                  <p className="text-xs text-amber-700/80 dark:text-amber-400/80 mt-1">Only checked skills may be added to the draft. Leave unchecked if you don't have them.</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {missingKeywords.slice(0, 20).map((kw) => {
                      const checked = confirmedKeywords.includes(kw)
                      return (
                        <label key={kw} className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border text-xs font-semibold cursor-pointer ${checked ? 'bg-primary-50 border-primary-300 text-primary-700 dark:bg-primary-900/20 dark:border-primary-700 dark:text-primary-300' : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'}`}>
                          <input type="checkbox" checked={checked} onChange={() => setConfirmedKeywords(prev => checked ? prev.filter(x => x !== kw) : [...prev, kw])} />
                          {kw}
                        </label>
                      )
                    })}
                  </div>
                </div>
              )}

              {changes.length > 0 && (
                <div className="mb-5">
                  <h3 className="text-sm font-black text-slate-800 dark:text-slate-100 mb-3">Suggested changes (accept/reject)</h3>
                  <div className="space-y-3">
                    {changes.map((c) => (
                      <div key={c.id} className="p-4 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/30">
                        <div className="flex items-center justify-between gap-3 flex-wrap mb-2">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-black text-slate-400 uppercase">{c.section}</span>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase ${c.status === 'accepted' ? 'bg-emerald-100 text-emerald-700' : c.status === 'rejected' ? 'bg-red-100 text-red-700' : 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200'}`}>{c.status}</span>
                          </div>
                          <div className="flex gap-2">
                            <button onClick={() => setChangeStatus(c.id, 'accepted')} className="px-3 py-1.5 rounded-lg text-xs font-bold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-900/20 dark:text-emerald-300">Accept</button>
                            <button onClick={() => setChangeStatus(c.id, 'rejected')} className="px-3 py-1.5 rounded-lg text-xs font-bold bg-red-50 text-red-700 hover:bg-red-100 dark:bg-red-900/20 dark:text-red-300">Reject</button>
                          </div>
                        </div>
                        <p className="text-xs text-slate-500"><strong className="text-slate-600 dark:text-slate-300">Before:</strong> {c.before}</p>
                        <p className="text-xs text-slate-500 mt-1"><strong className="text-slate-600 dark:text-slate-300">After:</strong> {c.after}</p>
                        {c.reason && <p className="text-[11px] text-slate-400 mt-2">{c.reason}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between gap-3 mb-2">
                  <label htmlFor="draftText" className="block text-xs font-black uppercase tracking-widest text-slate-400">Editable draft (single-column, ATS-friendly)</label>
                  <div className="flex gap-2">
                    <button onClick={saveDraftText} className="text-xs font-bold px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800">Save draft</button>
                  </div>
                </div>
                <textarea
                  id="draftText"
                  value={draftText}
                  onChange={e => setDraftText(e.target.value)}
                  rows={18}
                  placeholder="Generate a draft, or paste/edit your resume text here..."
                  className="input resize-y font-mono text-xs leading-6"
                />
                <p className="text-[11px] text-slate-400 mt-2">Tip: replace placeholders like <code>[add metric]</code> with real results. Don’t add skills you don’t have.</p>
              </div>

              <div className="mt-5 flex flex-col sm:flex-row flex-wrap gap-3">
                <button onClick={recheck} disabled={recheckLoading || !draftText.trim()} className="btn-primary inline-flex items-center gap-2 disabled:opacity-60">
                  {recheckLoading ? <><Loader2 className="w-4 h-4 animate-spin" /> Rechecking…</> : <><RefreshCw className="w-4 h-4" /> Re-check draft & show old/new score</>}
                </button>
                <button onClick={() => exportPdf(draftText || report.extractedText || '', `resume-draft-${report.id}.pdf`)} disabled={!draftText.trim() && !report.extractedText} className="btn-secondary inline-flex items-center gap-2 disabled:opacity-60">
                  <Download className="w-4 h-4" /> Export PDF
                </button>
                <button onClick={() => exportDocx(draftText || report.extractedText || '', `resume-draft-${report.id}.docx`)} disabled={!draftText.trim() && !report.extractedText} className="btn-secondary inline-flex items-center gap-2 disabled:opacity-60">
                  <Download className="w-4 h-4" /> Export DOCX
                </button>
              </div>
            </div>
          </motion.div>
        )}

        <div className="card p-6 border-transparent">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-black text-slate-900 dark:text-white">Your ATS reports</h2>
              <p className="text-xs text-slate-400 mt-1">Only you can see these reports.</p>
            </div>
            <button onClick={loadHistory} className="text-xs font-bold px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800">Refresh</button>
          </div>
          {historyLoading ? (
            <div className="text-sm text-slate-400 flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" /> Loading reports…</div>
          ) : history.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">No ATS reports yet. Upload a resume to get your first score.</p>
          ) : (
            <div className="space-y-3">
              {history.map((item) => (
                <div key={item.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/30">
                  <div className="min-w-0">
                    <p className="font-bold text-slate-800 dark:text-slate-100 truncate">{item.fileName || 'Resume'}</p>
                    <p className="text-xs text-slate-400 mt-1">{formatDate(item.createdAt)} {item.targetRole ? `· ${item.targetRole}` : ''}</p>
                    <div className="mt-2 flex items-center gap-2 flex-wrap">
                      <span className={`text-sm font-black ${item.overallScore >= 80 ? 'text-emerald-600' : item.overallScore >= 60 ? 'text-amber-600' : 'text-red-600'}`}>{item.overallScore}/100</span>
                      <span className="text-xs text-slate-400">{item.verdict}</span>
                      {item.previousScore !== null && item.previousScore !== undefined && <span className="text-xs text-primary-600 dark:text-primary-400 font-semibold">rechecked from {item.previousScore}</span>}
                    </div>
                  </div>
                  <div className="flex gap-2 flex-shrink-0">
                    <button onClick={() => openReport(item.id)} className="btn-secondary text-sm py-2 px-4">Open</button>
                    <button onClick={() => removeReport(item.id)} className="px-3 py-2 rounded-xl text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 border border-red-100 dark:border-red-900/30">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
