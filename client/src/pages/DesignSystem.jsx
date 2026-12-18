import { useState } from 'react'
import {
  ArrowRight, Bell, Check, Code2, Command, Database, Gauge, Sparkles, Star, Zap,
} from 'lucide-react'
import AppHeader from '../components/AppHeader'
import Button from '../components/ui/Button'
import IconButton from '../components/ui/IconButton'
import Card, { CardHeader } from '../components/ui/Card'
import Badge, { LiveDot } from '../components/ui/Badge'
import Chip from '../components/ui/Chip'
import { Input, Textarea } from '../components/ui/Input'
import Select from '../components/ui/Select'
import OTPInput from '../components/ui/OTPInput'
import Toggle from '../components/ui/Toggle'
import SegmentedControl from '../components/ui/SegmentedControl'
import Slider from '../components/ui/Slider'
import Tabs from '../components/ui/Tabs'
import Modal from '../components/ui/Modal'
import Drawer from '../components/ui/Drawer'
import Tooltip from '../components/ui/Tooltip'
import Skeleton, { SkeletonText } from '../components/ui/Skeleton'
import { ProgressRing, ProgressBar } from '../components/ui/Progress'
import Stepper from '../components/ui/Stepper'
import EmptyState from '../components/ui/EmptyState'
import AnimatedNumber from '../components/ui/AnimatedNumber'
import Kbd from '../components/ui/Kbd'
import CodeBlock from '../components/ui/CodeBlock'
import TiltCard from '../components/ui/TiltCard'
import { useToast } from '../components/ui/Toast'

const SWATCHES = [
  { name: 'Canvas', value: '#070A12' }, { name: 'Panel', value: '#0E1525' },
  { name: 'Violet', value: '#7C5CFF' }, { name: 'Cyan', value: '#22D3EE' },
  { name: 'Magenta', value: '#F472B6' }, { name: 'Lime', value: '#A3E635' },
  { name: 'Amber', value: '#FBBF24' }, { name: 'Rose', value: '#FB7185' },
]

function Section({ id, title, description, children }) {
  return (
    <section id={id} className="scroll-mt-28 border-t border-[var(--glass-border)] py-10 first:border-0">
      <div className="mb-6">
        <p className="eyebrow">Component</p>
        <h2 className="mt-2 font-display text-2xl font-bold">{title}</h2>
        {description && <p className="mt-1 max-w-2xl text-sm text-ink-muted">{description}</p>}
      </div>
      {children}
    </section>
  )
}

export default function DesignSystem() {
  const [tab, setTab] = useState('overview')
  const [seg, setSeg] = useState('email')
  const [toggled, setToggled] = useState(true)
  const [slider, setSlider] = useState(64)
  const [otp, setOtp] = useState('')
  const [modal, setModal] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const toast = useToast()

  return (
    <div className="min-h-dvh">
      <AppHeader title="Design System" />
      <main className="page-shell max-w-5xl pb-[calc(3rem+env(safe-area-inset-bottom))] pt-6 sm:py-10">
        <div className="mb-10">
          <Badge tone="violet">Dev only</Badge>
          <h1 className="mt-4 break-words-safe font-display text-3xl font-bold tracking-tight xs:text-4xl">Neural Glass <span className="text-gradient">Design System</span></h1>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-muted">
            The living reference for MockAI. Dark-first, accessible, reduced-motion aware, and built from a single token source.
          </p>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            {['Foundations', 'Buttons', 'Inputs', 'Feedback', 'Navigation', 'Data'].map(item => (
              <a key={item} href={`#${item.toLowerCase()}`} className="chip inline-flex min-h-11 items-center rounded-full border border-[var(--glass-border)] px-3.5 py-2 text-xs font-semibold text-ink-muted transition hover:text-ink">{item}</a>
            ))}
          </div>
        </div>

        <Section id="foundations" title="Foundations" description="Color tokens, fluid type scale, radii and elevation.">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {SWATCHES.map(swatch => (
              <div key={swatch.name} className="overflow-hidden rounded-2xl border border-[var(--glass-border)]">
                <div className="h-16" style={{ background: swatch.value }} />
                <div className="flex items-center justify-between bg-white/[0.03] px-3 py-2 text-xs">
                  <span className="font-semibold text-ink">{swatch.name}</span>
                  <span className="font-mono text-ink-muted">{swatch.value}</span>
                </div>
              </div>
            ))}
          </div>
          <div className="mt-6 min-w-0 overflow-hidden rounded-2xl border border-[var(--glass-border)] p-4 xs:p-5">
            <p className="break-words-safe font-display text-3xl font-bold xs:text-4xl">Display / Sora</p>
            <p className="mt-2 font-display text-xl font-semibold">Headline 2XL — build signal, not noise</p>
            <p className="mt-2 text-base text-ink-muted">Body / Inter — clear, calm, readable at every size from 360px to 4K.</p>
            <p className="mt-2 min-w-0 break-words-safe font-mono text-xs text-cyan-300 sm:text-sm">Mono / JetBrains Mono · 02:45 · while (true) {'{'} focus(); {'}'}</p>
          </div>
        </Section>

        <Section id="buttons" title="Buttons & actions" description="Every variant supports loading, disabled, icons and ripple feedback.">
          <div className="flex flex-wrap items-center gap-3">
            <Button leftIcon={<Sparkles className="h-4 w-4" />}>Primary action</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="outline">Outline</Button>
            <Button variant="ghost">Ghost</Button>
            <Button variant="danger">Danger</Button>
            <Button variant="lime" leftIcon={<Zap className="h-4 w-4" />}>Lime</Button>
            <Button loading>Loading</Button>
            <Button success>Saved</Button>
            <Button disabled>Disabled</Button>
          </div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button size="sm">Small</Button>
            <Button size="md">Medium</Button>
            <Button size="lg" rightIcon={<ArrowRight className="h-4 w-4" />}>Large</Button>
            <IconButton label="Notifications"><Bell className="h-4 w-4" /></IconButton>
            <IconButton label="Code" tone="violet"><Code2 className="h-4 w-4" /></IconButton>
          </div>
        </Section>

        <Section id="inputs" title="Inputs & controls" description="Labels, hints, error text and ARIA wiring included.">
          <div className="grid gap-5 sm:grid-cols-2">
            <Input label="Full name" placeholder="Ada Lovelace" hint="Shown on your report." />
            <Input label="Email" placeholder="you@company.com" error="Enter a valid email address." />
            <Select label="Experience" placeholder="Select level" options={[{ value: 'fresher', label: 'Fresher' }, { value: 'mid', label: 'Mid-level' }, { value: 'senior', label: 'Senior' }]} />
            <div className="flex items-end"><Toggle checked={toggled} onChange={setToggled} label="Timed interview" description="Auto-submit when the timer ends" /></div>
            <div className="sm:col-span-2"><Textarea label="Short answer" placeholder="Explain the trade-offs…" hint="AI evaluates clarity, accuracy and depth." /></div>
            <div className="sm:col-span-2">
              <p className="mb-2 text-sm font-semibold">One-time password</p>
              <div className="max-w-sm"><OTPInput value={otp} onChange={setOtp} /></div>
            </div>
          </div>
          <div className="mt-6 grid gap-5 sm:grid-cols-2">
            <SegmentedControl label="Auth method" value={seg} onChange={setSeg} options={[{ id: 'email', label: 'Email' }, { id: 'mobile', label: 'Mobile' }]} />
            <Slider label="Difficulty balance" value={slider} onChange={setSlider} formatValue={value => `${value}% hard`} />
          </div>
        </Section>

        <Section id="feedback" title="Feedback & status" description="Badges, progress, skeletons, toasts, empty states.">
          <div className="flex flex-wrap gap-2">
            <Badge tone="violet">Violet</Badge>
            <Badge tone="cyan" dot>Cyan</Badge>
            <Badge tone="lime">Proven</Badge>
            <Badge tone="amber">Shaky</Badge>
            <Badge tone="rose">Hard</Badge>
            <Badge tone="neutral">Not Shown</Badge>
            <LiveDot label="Live session" />
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <Chip selected>React</Chip>
            <Chip tone="lime" selected>Node.js</Chip>
            <Chip onRemove={() => {}}>Removable</Chip>
            <Chip tone="rose">Remove me</Chip>
          </div>
          <div className="mt-6 grid gap-6 sm:grid-cols-[auto_1fr] sm:items-center">
            <ProgressRing value={78} sublabel="score" />
            <div className="space-y-4">
              <ProgressBar value={78} label="Overall" showValue tone="lime" />
              <ProgressBar value={52} label="Backend depth" showValue tone="cyan" />
              <ProgressBar value={34} label="System design" showValue tone="amber" />
            </div>
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="card space-y-3"><Skeleton className="h-4 w-1/3" /><SkeletonText lines={3} /></div>
            <div className="flex flex-wrap items-start gap-2">
              <Button size="sm" variant="secondary" onClick={() => toast.success('Saved to your profile.')}>Success toast</Button>
              <Button size="sm" variant="secondary" onClick={() => toast.error('Could not reach the server.', { title: 'Network error', action: { label: 'Retry', onClick: () => {} } })}>Error toast</Button>
            </div>
          </div>
          <div className="mt-6"><EmptyState icon={Gauge} title="No attempts yet" description="Once you finish an interview, your score trend appears here." action={<Button size="sm">Start interview</Button>} /></div>
        </Section>

        <Section id="navigation" title="Navigation & overlays" description="Tabs, steppers, modals, drawers, tooltips, command hints.">
          <Tabs label="Demo tabs" value={tab} onChange={setTab} tabs={[{ id: 'overview', label: 'Overview' }, { id: 'skills', label: 'Skills', count: 6 }, { id: 'review', label: 'Review', count: 20 }]} />
          <div className="mt-6"><Stepper steps={[{ id: '1', label: 'Upload' }, { id: '2', label: 'Review' }, { id: '3', label: 'Configure' }, { id: '4', label: 'Proof' }]} current={2} /></div>
          <div className="mt-6 flex max-w-full flex-wrap items-center gap-3">
            <Button variant="secondary" onClick={() => setModal(true)}>Open modal</Button>
            <Button variant="secondary" onClick={() => setDrawer(true)}>Open drawer</Button>
            <Tooltip content="This is a tooltip"><Button variant="ghost">Hover me</Button></Tooltip>
            <span className="text-xs text-ink-muted">Press <Kbd>⌘</Kbd> <Kbd>K</Kbd> for the palette</span>
          </div>
          <Modal open={modal} onClose={() => setModal(false)} title="Confirm submission" description="You have 2 unanswered and 1 flagged question." footer={<><Button variant="ghost" onClick={() => setModal(false)}>Keep working</Button><Button onClick={() => setModal(false)}>Submit anyway</Button></>}>
            <p className="text-sm text-ink-muted">Your answers are saved. You cannot change them after submitting.</p>
          </Modal>
          <Drawer open={drawer} onClose={() => setDrawer(false)} title="Question navigator">
            <div className="grid grid-cols-4 gap-2">{Array.from({ length: 16 }, (_, i) => <span key={i} className="flex h-10 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-xs font-semibold">{i + 1}</span>)}</div>
          </Drawer>
        </Section>

        <Section id="data" title="Data & delight" description="Animated counters, code blocks, tilt cards.">
          <div className="grid gap-4 sm:grid-cols-3">
            {[{ label: 'Interviews', value: 128 }, { label: 'Avg score', value: 82, suffix: '%' }, { label: 'XP earned', value: 4260 }].map(stat => (
              <Card key={stat.label} className="text-center">
                <AnimatedNumber value={stat.value} suffix={stat.suffix || ''} className="font-display text-3xl font-bold text-gradient" />
                <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-ink-muted">{stat.label}</p>
              </Card>
            ))}
          </div>
          <div className="mt-6 grid gap-4 lg:grid-cols-2">
            <CodeBlock language="javascript" filename="evaluate.js" code={`function score(answers) {\n  // weighted objective + AI grading\n  const base = answers.filter(a => a.correct).length;\n  return Math.round((base / answers.length) * 100);\n}`} />
            <TiltCard className="group card-hover group rounded-3xl">
              <Card className="h-full border-0 bg-transparent p-0">
                <CardHeader icon={Database} title="Resume-aware questions" subtitle="Tilt me — CSS only, no WebGL" />
                <div className="flex flex-wrap gap-2"><Badge tone="cyan">React</Badge><Badge tone="lime">Node.js</Badge><Badge tone="violet">MongoDB</Badge></div>
                <p className="mt-4 text-sm text-ink-muted">Hover on desktop to see the glare and spring tilt. Touch and reduced-motion users get a static card.</p>
              </Card>
            </TiltCard>
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-3 text-sm text-ink-muted">
            <Star className="h-4 w-4 text-amber-300" /> <Check className="h-4 w-4 text-lime-300" /> <Command className="h-4 w-4 text-violet-300" />
            Icons inherit currentColor and pair with every surface.
          </div>
        </Section>
      </main>
    </div>
  )
}
