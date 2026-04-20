"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { TrendingUp, Shield, Zap, Target } from "lucide-react"
import { getBettingOpportunities, getUpsets, getModelPerformance } from "@/lib/api-client"
import { useLeague } from "@/lib/league-context"

export function BettingInsights() {
  const { selectedLeague } = useLeague()
  const [opportunities, setOpportunities] = useState<any[]>([])
  const [upsets, setUpsets] = useState<any[]>([])
  const [performance, setPerformance] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchData() {
      try {
        const [oppsData, upsetsData, perfData] = await Promise.all([
          getBettingOpportunities(0.75, selectedLeague.apiUrl, selectedLeague.id),
          getUpsets(0.60, selectedLeague.apiUrl, selectedLeague.id),
          getModelPerformance(selectedLeague.apiUrl, selectedLeague.id)
        ])
        setOpportunities(oppsData)
        setUpsets(upsetsData)
        setPerformance(perfData)
      } catch (error) {
        console.error("Failed to fetch betting insights:", error)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [selectedLeague])

  if (loading) {
    return <Card className="bg-card border-border"><CardContent className="p-6">Loading betting insights...</CardContent></Card>
  }

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-pl-success/20 p-2">
                <TrendingUp className="h-5 w-5 text-pl-success" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Model Precision</p>
                <p className="text-2xl font-bold text-pl-success">{(() => {
                  const raw = performance?.precision ?? performance?.model_confidence ?? 0
                  const val = Number(raw)
                  const pct = val > 100 ? val / 100 : val
                  return Math.round(Math.min(100, Math.max(0, pct)))
                })()}%</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-pl-cyan/20 p-2">
                <Shield className="h-5 w-5 text-pl-cyan" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">High Confidence</p>
                <p className="text-2xl font-bold text-pl-cyan">{opportunities.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-pl-warning/20 p-2">
                <Zap className="h-5 w-5 text-pl-warning" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Upset Alerts</p>
                <p className="text-2xl font-bold text-pl-warning">{upsets.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-pl-purple/20 p-2">
                <Target className="h-5 w-5 text-pl-purple" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Accuracy</p>
                <p className="text-2xl font-bold text-pl-purple">{(() => {
                  const val = Number(performance?.accuracy ?? 0)
                  const pct = val > 100 ? val / 100 : val
                  return Math.round(Math.min(100, Math.max(0, pct)))
                })()}%</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* High Confidence Bets */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-pl-cyan" />
            High Confidence Betting Opportunities (≥75%)
          </CardTitle>
        </CardHeader>
        <CardContent>
          {opportunities.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">No high-confidence opportunities at the moment</p>
          ) : (
            <div className="space-y-3">
              {opportunities.slice(0, 10).map((opp, index) => (
                <div key={index} className="flex items-center justify-between p-4 rounded-lg bg-secondary hover:bg-secondary/80 transition-colors">
                  <div className="flex items-center gap-4 flex-1">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-background font-bold">
                      {opp.team.substring(0, 3).toUpperCase()}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold">{opp.team}</p>
                        <span className="text-muted-foreground">vs</span>
                        <p className="text-muted-foreground">{opp.opponent}</p>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <span>{new Date(opp.date).toLocaleDateString()}</span>
                        <span>•</span>
                        <span>{opp.venue}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-2xl font-bold text-green-500">{Math.round(opp.confidence)}%</p>
                      <p className="text-xs text-muted-foreground">Confidence</p>
                    </div>
                    <Badge className="bg-green-500 text-white">
                      BET WIN
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Upset Predictions */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-pl-warning" />
            Potential Upsets (Underdog Wins)
          </CardTitle>
        </CardHeader>
        <CardContent>
          {upsets.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">No upset predictions at the moment</p>
          ) : (
            <div className="space-y-3">
              {upsets.slice(0, 10).map((upset, index) => (
                <div key={index} className="flex items-center justify-between p-4 rounded-lg bg-secondary hover:bg-secondary/80 transition-colors">
                  <div className="flex items-center gap-4 flex-1">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-background font-bold">
                      {upset.team.substring(0, 3).toUpperCase()}
                    </div>
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <p className="font-semibold">{upset.team}</p>
                        <span className="text-muted-foreground">vs</span>
                        <p className="text-muted-foreground">{upset.opponent}</p>
                      </div>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <span>{new Date(upset.date).toLocaleDateString()}</span>
                        <span>•</span>
                        <span>{upset.venue}</span>
                        <span>•</span>
                        <span>Strength gap: {upset.strength_gap?.toFixed(2)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-2xl font-bold text-orange-500">{Math.round(upset.confidence)}%</p>
                      <p className="text-xs text-muted-foreground">Confidence</p>
                    </div>
                    <Badge className="bg-orange-500 text-white">
                      UPSET
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Disclaimer */}
      <Card className="bg-card border-border border-yellow-500/50">
        <CardContent className="p-4">
          <p className="text-sm text-muted-foreground">
            <strong className="text-yellow-500">⚠️ Disclaimer:</strong> These predictions are based on statistical models and historical data. 
            Sports betting involves risk. Please bet responsibly and never wager more than you can afford to lose.
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
