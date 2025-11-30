import { HeadToHead } from "@/components/head-to-head"

export default function HeadToHeadPage() {
  return (
    <div className="min-h-screen p-4 lg:p-8">
      <div className="mx-auto max-w-7xl space-y-8">
        <div className="pt-12 lg:pt-0">
          <h1 className="text-3xl font-bold text-foreground">Head-to-Head Predictor</h1>
          <p className="mt-2 text-muted-foreground">Generate custom match predictions between any two teams</p>
        </div>

        <HeadToHead />
      </div>
    </div>
  )
}
