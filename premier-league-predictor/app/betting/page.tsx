import { BettingInsights } from "@/components/betting-insights"

export default function BettingPage() {
  return (
    <div className="min-h-screen p-4 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-8">
        <div className="pt-12 lg:pt-0">
          <h1 className="text-3xl font-bold text-foreground">Betting Insights</h1>
          <p className="mt-2 text-muted-foreground">High-confidence predictions and value betting opportunities</p>
        </div>

        <BettingInsights />
      </div>
    </div>
  )
}
