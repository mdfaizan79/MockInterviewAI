import { Radar as RadarIcon } from 'lucide-react'
import ChartCard from '../../charts/ChartCard'
import RadarScoreChart from '../../charts/RadarScoreChart'
import EmptyState from '../../ui/EmptyState'

export default function SkillRadar({ data = [] }) {
  if (data.length < 3) {
    return (
      <ChartCard title="Skill coverage" subtitle="Needs at least three scored skill areas" className="h-full">
        <EmptyState
          icon={RadarIcon}
          title="Not enough skill data yet"
          description="A test across more than two technologies will draw your skill radar."
          className="border-0 py-10"
        />
      </ChartCard>
    )
  }
  return <RadarScoreChart data={data} title="Skill coverage" subtitle="Accuracy by technology, all sessions" />
}
