import { ModelPerformance } from "@/components/model-performance"

export default function PerformancePage() {
  return (
    <div className="min-h-screen p-4 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-8">
        <div className="pt-12 lg:pt-0">
          <h1 className="text-3xl font-bold text-foreground">Model Performance</h1>
          <p className="mt-2 text-muted-foreground">Accuracy metrics, feature importance, and prediction analysis</p>
        </div>

        <ModelPerformance />
      </div>
    </div>
  )
}
