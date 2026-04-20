"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { getTeamStats, getMatchPredictions, getLeagueTable } from "@/lib/api-client"
import { useLeague } from "@/lib/league-context"
import { cn } from "@/lib/utils"

export function TeamAnalysis() {
  const { selectedLeague } = useLeague()
  const [teams, setTeams] = useState<string[]>([])
  const [selectedTeam, setSelectedTeam] = useState<string>("")
  const [teamStats, setTeamStats] = useState<any>(null)
  const [teamMatches, setTeamMatches] = useState<any[]>([])
  const [teamStanding, setTeamStanding] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchInitialData() {
      try {
        const [statsData, tableData] = await Promise.all([
          getTeamStats(selectedLeague.apiUrl, selectedLeague.id),
          getLeagueTable(selectedLeague.apiUrl, selectedLeague.id)
        ])
        
        const teamNames = statsData.map((s: any) => s.team).sort()
        setTeams(teamNames)
        
        if (teamNames.length > 0) {
          setSelectedTeam(teamNames[0])
        }
      } catch (error) {
        console.error("Failed to fetch initial data:", error)
      } finally {
        setLoading(false)
      }
    }
    fetchInitialData()
  }, [selectedLeague])

  useEffect(() => {
    async function fetchTeamData() {
      if (!selectedTeam) return
      
      try {
        const [statsData, matchesData, tableData] = await Promise.all([
          getTeamStats(selectedLeague.apiUrl, selectedLeague.id),
          getMatchPredictions(selectedLeague.apiUrl, selectedLeague.id),
          getLeagueTable(selectedLeague.apiUrl, selectedLeague.id)
        ])
        
        const stats = statsData.find((s: any) => s.team === selectedTeam)
        setTeamStats(stats)
        
        const matches = matchesData.filter((m: any) => m.team === selectedTeam)
        setTeamMatches(matches)
        
        const standing = tableData.find((t: any) => t.team === selectedTeam)
        setTeamStanding(standing)
      } catch (error) {
        console.error("Failed to fetch team data:", error)
      }
    }
    fetchTeamData()
  }, [selectedTeam, selectedLeague])

  if (loading) {
    return <Card className="bg-card border-border"><CardContent className="p-6">Loading team analysis...</CardContent></Card>
  }

  return (
    <div className="space-y-6">
      {/* Team Selector */}
      <Card className="bg-card border-border">
        <CardContent className="p-4">
          <Select value={selectedTeam} onValueChange={setSelectedTeam}>
            <SelectTrigger className="w-full sm:w-80 bg-secondary border-border">
              <SelectValue placeholder="Select a team" />
            </SelectTrigger>
            <SelectContent>
              {teams.map((team) => (
                <SelectItem key={team} value={team}>
                  {team}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {/* Team Header */}
      <Card className="bg-card border-border">
        <CardContent className="p-6">
          <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-secondary text-2xl font-bold">
              {selectedTeam.substring(0, 3).toUpperCase()}
            </div>
            <div className="text-center sm:text-left">
              <h2 className="text-2xl font-bold">{selectedTeam}</h2>
              {teamStanding && (
                <p className="text-muted-foreground">
                  Position: <span className="font-semibold text-pl-cyan">{teamStanding.position ?? 0}</span> | Points:{" "}
                  <span className="font-semibold text-pl-cyan">
                    {Math.round(Number(teamStanding.predicted_points ?? teamStanding.points ?? 0))}
                  </span>
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Stats Cards */}
      {teamStats && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card className="bg-card border-border">
            <CardContent className="p-4 text-center">
              <p className="text-sm text-muted-foreground">Predicted Wins</p>
              <p className="text-3xl font-bold text-pl-success">{Math.round(Number(teamStats.predicted_wins ?? teamStats.wins ?? 0))}</p>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="p-4 text-center">
              <p className="text-sm text-muted-foreground">Actual Wins</p>
              <p className="text-3xl font-bold text-pl-cyan">{Math.round(Number(teamStats.actual_wins ?? teamStats.wins ?? 0))}</p>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="p-4 text-center">
              <p className="text-sm text-muted-foreground">Avg Win Probability</p>
              <p className="text-3xl font-bold text-pl-purple">{(() => {
                const pct = teamStats.avg_win_probability != null
                  ? Number(teamStats.avg_win_probability) * 100
                  : Number(teamStats.win_probability ?? teamStats.win_rate ?? 0)
                return Math.round(Math.min(100, Math.max(0, pct)))
              })()}%</p>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardContent className="p-4 text-center">
              <p className="text-sm text-muted-foreground">Goal Difference</p>
              <p className={cn(
                "text-3xl font-bold",
                (Number(teamStats.goal_difference ?? ((Number(teamStats.goals_for ?? teamStats.avg_goals_for ?? 0)) - (Number(teamStats.goals_against ?? teamStats.avg_goals_against ?? 0))))) > 0
                  ? "text-green-500"
                  : "text-red-500"
              )}>
                {(() => {
                  const gd = Number(teamStats.goal_difference ?? ((Number(teamStats.goals_for ?? teamStats.avg_goals_for ?? 0)) - (Number(teamStats.goals_against ?? teamStats.avg_goals_against ?? 0))))
                  const rounded = Math.round(gd)
                  return rounded > 0 ? `+${rounded}` : rounded
                })()}
              </p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Recent Matches */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle>Recent Match Predictions</CardTitle>
        </CardHeader>
        <CardContent>
          {teamMatches.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">No match data available</p>
          ) : (
            <div className="space-y-3">
              {teamMatches.slice(0, 10).map((match, index) => {
                const confidencePct = match.win_probability !== undefined
                  ? Math.round((match.win_probability || 0) * 100)
                  : Math.round(match.confidence || 0)
                const actualLabel = match.result ?? match.actual_result
                const correct = match.correct ?? (match.actual !== undefined ? match.predicted === match.actual : undefined)
                return (
                  <div key={index} className="flex items-center justify-between p-4 rounded-lg bg-secondary">
                    <div className="flex items-center gap-4 flex-1">
                      <div className="text-sm text-muted-foreground min-w-24">
                        {new Date(match.date).toLocaleDateString('en-US', { 
                          month: 'short', 
                          day: 'numeric' 
                        })}
                      </div>
                      <div className="flex items-center gap-2 flex-1">
                        <span className="font-semibold">{match.team}</span>
                        <span className="text-muted-foreground">vs</span>
                        <span className="text-muted-foreground">{match.opponent}</span>
                      </div>
                      <div className="text-sm text-muted-foreground min-w-16">
                        {match.venue}
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right min-w-20">
                        <p className={cn(
                          "font-semibold",
                          match.predicted === 1 ? "text-green-500" : "text-gray-500"
                        )}>
                          {match.predicted === 1 ? "WIN" : "NOT WIN"}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {confidencePct}%
                        </p>
                      </div>
                      {actualLabel !== undefined && (
                        <div className={cn(
                          "px-3 py-1 rounded text-sm font-semibold min-w-12 text-center",
                          correct === true
                            ? "bg-green-500/20 text-green-500"
                            : correct === false
                              ? "bg-red-500/20 text-red-500"
                              : "bg-secondary"
                        )}>
                          {actualLabel}
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Performance Summary */}
      {teamStats && (
        <Card className="bg-card border-border">
          <CardHeader>
            <CardTitle>Season Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Goals Scored</span>
                  <span className="font-semibold text-green-500">{Math.round(Number(teamStats.goals_for ?? teamStats.avg_goals_for ?? 0))}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Goals Conceded</span>
                  <span className="font-semibold text-red-500">{Math.round(Number(teamStats.goals_against ?? teamStats.avg_goals_against ?? 0))}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Goal Difference</span>
                  <span className={cn(
                    "font-semibold",
                    teamStats.goal_difference > 0 ? "text-green-500" : "text-red-500"
                  )}>
                    {teamStats.goal_difference > 0 ? '+' : ''}{Math.round(teamStats.goal_difference)}
                  </span>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Predicted Wins</span>
                  <span className="font-semibold">{Math.round(Number(teamStats.predicted_wins ?? teamStats.wins ?? 0))}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Actual Wins</span>
                  <span className="font-semibold">{Math.round(Number(teamStats.actual_wins ?? teamStats.wins ?? 0))}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">Avg Confidence</span>
                  <span className="font-semibold text-pl-cyan">
                    {(() => {
                      const pct = teamStats.avg_win_probability != null
                        ? Number(teamStats.avg_win_probability) * 100
                        : Number(teamStats.win_probability ?? teamStats.win_rate ?? 0)
                      return Math.round(Math.min(100, Math.max(0, pct)))
                    })()}%
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
