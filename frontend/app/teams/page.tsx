import { TeamAnalysis } from "@/components/team-analysis"

export default function TeamsPage() {
  return (
    <div className="min-h-screen p-4 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-8">
        <div className="pt-12 lg:pt-0">
          <h1 className="text-3xl font-bold text-foreground">Team Analysis</h1>
          <p className="mt-2 text-muted-foreground">In-depth statistics and predictions for each Premier League team</p>
        </div>

        <TeamAnalysis />
      </div>
    </div>
  )
}
