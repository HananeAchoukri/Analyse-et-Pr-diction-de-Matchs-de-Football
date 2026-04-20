"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { getModelPerformance } from "@/lib/api-client"
import { useLeague } from "@/lib/league-context"
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  PieChart,
  Pie,
} from "recharts"

export function ModelPerformance() {
  const { selectedLeague } = useLeague()
  const [metrics, setMetrics] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchData() {
      try {
        const data = await getModelPerformance(selectedLeague.apiUrl, selectedLeague.id)
        setMetrics(data)
      } catch (error) {
        console.error("Failed to fetch model performance:", error)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [selectedLeague])

  if (loading) {
    return <div className="space-y-6"><Card><CardHeader><CardTitle>Loading...</CardTitle></CardHeader></Card></div>
  }

  if (!metrics) {
    return <div className="space-y-6"><Card><CardHeader><CardTitle>Failed to load metrics</CardTitle></CardHeader></Card></div>
  }

  return (
    <div className="space-y-6">
      {/* Metrics Overview */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Overall Accuracy</p>
            <p className="mt-1 text-3xl font-bold text-pl-cyan">{(() => {
              const val = Number(metrics.accuracy ?? 0)
              const pct = val > 100 ? val / 100 : val
              return Math.round(Math.min(100, Math.max(0, pct)))
            })()}%</p>
            <div className="mt-2 h-2 w-full rounded-full bg-secondary">
              <div className="h-2 rounded-full bg-pl-cyan" style={{ width: `${(() => {
                const val = Number(metrics.accuracy ?? 0)
                const pct = val > 100 ? val / 100 : val
                return Math.min(100, Math.max(0, pct))
              })()}%` }} />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Precision</p>
            <p className="mt-1 text-3xl font-bold text-pl-success">{(() => {
              const raw = metrics.precision ?? metrics.model_confidence ?? 0
              const val = Number(raw)
              const pct = val > 100 ? val / 100 : val
              return Math.round(Math.min(100, Math.max(0, pct)))
            })()}%</p>
            <div className="mt-2 h-2 w-full rounded-full bg-secondary">
              <div className="h-2 rounded-full bg-pl-success" style={{ width: `${(() => {
                const raw = metrics.precision ?? metrics.model_confidence ?? 0
                const val = Number(raw)
                const pct = val > 100 ? val / 100 : val
                return Math.min(100, Math.max(0, pct))
              })()}%` }} />
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Total Predictions</p>
            <p className="mt-1 text-3xl font-bold text-pl-warning">{metrics.total_predictions}</p>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <p className="text-sm text-muted-foreground">Correct Predictions</p>
            <p className="mt-1 text-3xl font-bold text-pl-purple">{metrics.correct_predictions}</p>
          </CardContent>
        </Card>
      </div>

      {/* Summary Card */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="text-lg">Model Summary</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <p className="text-sm text-muted-foreground">
              The Random Forest model has been trained on historical Premier League data with enhanced feature engineering.
            </p>
            <div className="grid grid-cols-2 gap-4 mt-4">
              <div>
                <p className="text-xs text-muted-foreground">Model Type</p>
                <p className="font-semibold">Random Forest Classifier</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Features</p>
                <p className="font-semibold">20+ engineered features</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Training Data</p>
                <p className="font-semibold">5+ seasons</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Estimators</p>
                <p className="font-semibold">200 trees</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
