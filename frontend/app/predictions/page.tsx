import { MatchPredictions } from "@/components/match-predictions"

export default function PredictionsPage() {
  return (
    <div className="min-h-screen p-4 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-8">
        <div className="pt-12 lg:pt-0">
          <h1 className="text-3xl font-bold text-foreground">Match Predictions</h1>
          <p className="mt-2 text-muted-foreground">Upcoming and recent match predictions with win probabilities</p>
        </div>

        <MatchPredictions />
      </div>
    </div>
  )
}
