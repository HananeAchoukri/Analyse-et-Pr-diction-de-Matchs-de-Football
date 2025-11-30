import { LeagueTable } from "@/components/league-table"
import { StatsOverview } from "@/components/stats-overview"

export default function HomePage() {
  return (
    <div className="min-h-screen p-4 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-8">
        {/* Header */}
        <div className="pt-12 lg:pt-0">
          <h1 className="text-3xl font-bold text-foreground">Predicted League Table</h1>
          <p className="mt-2 text-muted-foreground">
            Machine learning predictions for the 2024/25 Premier League season
          </p>
        </div>

        {/* Stats Overview */}
        <StatsOverview />

        {/* League Table */}
        <LeagueTable />
      </div>
    </div>
  )
}
