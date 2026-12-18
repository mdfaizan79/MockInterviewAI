import { Terminal } from 'lucide-react'

/**
 * Shows only when the API explicitly reports `dev: true`. The browser never
 * receives or displays the OTP itself.
 */
export default function DevOtpNotice({ visible }) {
  if (!visible) return null
  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-cyan-400/25 bg-cyan-400/[0.06] px-3 py-2.5 text-[11px] leading-relaxed text-cyan-200">
      <Terminal className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
      <span className="min-w-0 break-words-safe">
        <strong className="font-semibold">Dev mode:</strong> the server printed the code to its console. It is never shown in the browser.
      </span>
    </div>
  )
}
