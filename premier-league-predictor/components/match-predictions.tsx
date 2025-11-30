"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Search, Calendar } from "lucide-react"
import { getMatchPredictions } from "@/lib/api-client"
import { useLeague } from "@/lib/league-context"
import { cn } from "@/lib/utils"

export function MatchPredictions() {
  const { selectedLeague } = useLeague()
  const [searchTerm, setSearchTerm] = useState("")
  const [predictions, setPredictions] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchData() {
      try {
        const data = await getMatchPredictions(selectedLeague.apiUrl, selectedLeague.id)
        setPredictions(data)
      } catch (error) {
        console.error("Failed to fetch predictions:", error)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [selectedLeague])

  if (loading) {
    return <Card className="bg-card border-border"><CardContent className="p-6">Loading predictions...</CardContent></Card>
  }

  const filteredMatches = predictions.filter((match) => {
    if (!searchTerm) return true
    const searchLower = searchTerm.toLowerCase()
    return (
      match.team?.toLowerCase().includes(searchLower) ||
      match.opponent?.toLowerCase().includes(searchLower)
    )
  })

  const getWinProb = (m: any) => {
    const wp = m?.win_probability
    const conf = m?.confidence
    const prob = wp ?? ((conf ?? 0) / 100)
    return Number(prob) || 0
  }

  const getConfidenceBadge = (probability: number) => {
    if (probability >= 0.75) return { label: "HIGH", color: "bg-green-500" }
    if (probability >= 0.60) return { label: "MEDIUM", color: "bg-yellow-500" }
    return { label: "LOW", color: "bg-gray-500" }
  }

  return (
    <div className="space-y-6">
      {/* Search */}
      <Card className="bg-card border-border">
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search teams..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 bg-secondary border-border"
            />
          </div>
        </CardContent>
      </Card>

      {/* Stats Summary */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="bg-card border-border">
          <CardContent className="p-4 text-center">
            <p className="text-sm text-muted-foreground">Total Predictions</p>
            <p className="text-3xl font-bold text-pl-cyan">{predictions.length}</p>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="p-4 text-center">
            <p className="text-sm text-muted-foreground">High Confidence</p>
            <p className="text-3xl font-bold text-green-500">
              {predictions.filter(p => getWinProb(p) >= 0.75).length}
            </p>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="p-4 text-center">
            <p className="text-sm text-muted-foreground">Avg Confidence</p>
            <p className="text-3xl font-bold text-pl-purple">
              {predictions.length > 0 
                ? Math.round((predictions.reduce((sum, p) => sum + getWinProb(p), 0) / predictions.length) * 100) 
                : 0}%
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Match Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        {filteredMatches.slice(0, 20).map((match, index) => {
          const prob = getWinProb(match)
          const confidence = getConfidenceBadge(prob)
          const isWinPrediction = match.predicted === 1
          
          return (
            <Card key={index} className="bg-card border-border hover:border-pl-cyan/50 transition-colors">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Calendar className="h-4 w-4" />
                    {new Date(match.date).toLocaleDateString('en-US', { 
                      month: 'short', 
                      day: 'numeric',
                      year: 'numeric'
                    })}
                  </div>
                  <Badge className={cn(confidence.color, "text-white")}>
                    {confidence.label}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* Teams */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary font-bold text-sm">
                        {match.team.substring(0, 3).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-semibold">{match.team}</p>
                        <p className="text-xs text-muted-foreground">{match.venue}</p>
                      </div>
                    </div>
                    <span className="text-2xl font-bold text-muted-foreground">vs</span>
                    <div className="flex items-center gap-3">
                      <div>
                        <p className="font-semibold text-right">{match.opponent}</p>
                        <p className="text-xs text-muted-foreground text-right">
                          {match.venue === 'Home' ? 'Away' : 'Home'}
                        </p>
                      </div>
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-secondary font-bold text-sm">
                        {match.opponent.substring(0, 3).toUpperCase()}
                      </div>
                    </div>
                  </div>

                  {/* Prediction */}
                  <div className="rounded-lg bg-secondary p-3">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-muted-foreground">Prediction</span>
                      <span className={cn(
                        "font-semibold",
                        isWinPrediction ? "text-green-500" : "text-gray-500"
                      )}>
                        {match.team} {isWinPrediction ? "WIN" : "NOT WIN"}
                      </span>
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span>Win Probability</span>
                        <span className="font-semibold">{Math.round(prob * 100)}%</span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-background">
                        <div 
                          className="h-2 rounded-full bg-pl-cyan transition-all"
                          style={{ width: `${prob * 100}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Actual Result (if available) */}
                  {match.actual !== undefined && (
                    <div className="flex items-center justify-between text-sm border-t border-border pt-2">
                      <span className="text-muted-foreground">Actual Result:</span>
                      <Badge variant={match.predicted === match.actual ? "default" : "destructive"}>
                        {match.result} {match.predicted === match.actual ? "✓" : "✗"}
                      </Badge>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {filteredMatches.length === 0 && (
        <Card className="bg-card border-border">
          <CardContent className="p-8 text-center text-muted-foreground">
            No predictions found matching your search.
          </CardContent>
        </Card>
      )}
    </div>
  )
}
