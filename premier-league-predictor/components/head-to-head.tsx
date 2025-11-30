"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Swords, TrendingUp, History, Target } from "lucide-react"
import { getTeams, getHeadToHead } from "@/lib/api-client"
import { useLeague } from "@/lib/league-context"

export function HeadToHead() {
  const { selectedLeague } = useLeague()
  const [teams, setTeams] = useState<string[]>([])
  const [team1, setTeam1] = useState("")
  const [team2, setTeam2] = useState("")
  const [prediction, setPrediction] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [teamsLoading, setTeamsLoading] = useState(true)

  useEffect(() => {
    async function fetchTeams() {
      try {
        const data = await getTeams(selectedLeague.apiUrl, selectedLeague.id)
        setTeams(data)
      } catch (error) {
        console.error("Failed to fetch teams:", error)
      } finally {
        setTeamsLoading(false)
      }
    }
    fetchTeams()
  }, [selectedLeague])

  const generatePrediction = async () => {
    if (!team1 || !team2 || team1 === team2) return

    setLoading(true)
    try {
      const data = await getHeadToHead(team1, team2, selectedLeague.apiUrl, selectedLeague.id)
      setPrediction(data)
    } catch (error) {
      console.error("Failed to fetch head-to-head data:", error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Team Selection */}
      <Card className="bg-card border-border">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Swords className="h-5 w-5 text-pl-cyan" />
            Select Teams
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col items-center gap-4 sm:flex-row">
            <div className="flex-1 w-full">
              <Select value={team1} onValueChange={setTeam1} disabled={teamsLoading}>
                <SelectTrigger className="w-full bg-secondary border-border">
                  <SelectValue placeholder="Select home team" />
                </SelectTrigger>
                <SelectContent>
                  {teams.map((team) => (
                    <SelectItem key={team} value={team} disabled={team === team2}>
                      {team}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-muted-foreground font-bold">
              VS
            </div>

            <div className="flex-1 w-full">
              <Select value={team2} onValueChange={setTeam2} disabled={teamsLoading}>
                <SelectTrigger className="w-full bg-secondary border-border">
                  <SelectValue placeholder="Select away team" />
                </SelectTrigger>
                <SelectContent>
                  {teams.map((team) => (
                    <SelectItem key={team} value={team} disabled={team === team1}>
                      {team}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="mt-6 flex justify-center">
            <Button
              onClick={generatePrediction}
              disabled={!team1 || !team2 || team1 === team2 || loading || teamsLoading}
              className="bg-pl-cyan text-accent-foreground hover:bg-pl-cyan/90 px-8"
            >
              {loading ? "Generating..." : "Generate Prediction"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Prediction Results */}
      {prediction && (
        <div className="space-y-6 animate-count-up">
          {/* Main Prediction Card */}
          <Card className="bg-card border-border overflow-hidden">
            <div className="bg-gradient-to-r from-pl-purple/20 via-transparent to-pl-cyan/20 p-6">
              <div className="flex flex-col items-center gap-6 sm:flex-row sm:justify-between">
                {/* Home Team */}
                <div className="flex flex-col items-center gap-3">
                  <div className="flex h-20 w-20 items-center justify-center rounded-full bg-secondary font-bold text-xl">
                    {prediction.team1.substring(0, 3).toUpperCase()}
                  </div>
                  <div className="text-center">
                    <p className="font-bold text-lg">{prediction.team1}</p>
                    <Badge variant="outline" className="mt-1">
                      Home
                    </Badge>
                  </div>
                </div>

                {/* Score Prediction */}
                <div className="text-center">
                  <p className="text-5xl font-bold text-pl-cyan">{prediction.prediction.predicted_score}</p>
                  <p className="mt-2 text-sm text-muted-foreground">Predicted Score</p>
                </div>

                {/* Away Team */}
                <div className="flex flex-col items-center gap-3">
                  <div className="flex h-20 w-20 items-center justify-center rounded-full bg-secondary font-bold text-xl">
                    {prediction.team2.substring(0, 3).toUpperCase()}
                  </div>
                  <div className="text-center">
                    <p className="font-bold text-lg">{prediction.team2}</p>
                    <Badge variant="outline" className="mt-1">
                      Away
                    </Badge>
                  </div>
                </div>
              </div>
            </div>

            <CardContent className="p-6">
              {/* Probability Bars */}
              <div className="space-y-4">
                <h3 className="font-semibold flex items-center gap-2">
                  <Target className="h-4 w-4 text-pl-cyan" />
                  Win Probabilities
                </h3>
                <div className="space-y-3">
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm">{prediction.team1} Win</span>
                      <span className="text-sm font-semibold">{prediction.prediction.home_win}%</span>
                    </div>
                    <div className="h-4 w-full rounded-full bg-secondary overflow-hidden">
                      <div
                        className="h-4 rounded-full bg-pl-cyan transition-all duration-1000"
                        style={{ width: `${prediction.prediction.home_win}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm">Draw</span>
                      <span className="text-sm font-semibold">{prediction.prediction.draw}%</span>
                    </div>
                    <div className="h-4 w-full rounded-full bg-secondary overflow-hidden">
                      <div
                        className="h-4 rounded-full bg-muted-foreground transition-all duration-1000"
                        style={{ width: `${prediction.prediction.draw}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm">{prediction.team2} Win</span>
                      <span className="text-sm font-semibold">{prediction.prediction.away_win}%</span>
                    </div>
                    <div className="h-4 w-full rounded-full bg-secondary overflow-hidden">
                      <div
                        className="h-4 rounded-full bg-pl-purple transition-all duration-1000"
                        style={{ width: `${prediction.prediction.away_win}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Additional Info */}
          <div className="grid gap-6 md:grid-cols-2">
            {/* Key Factors */}
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <TrendingUp className="h-4 w-4 text-pl-cyan" />
                  Key Prediction Factors
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2">
                  {prediction.key_factors?.map((factor: string, i: number) => (
                    <li key={i} className="flex items-start gap-2 text-sm">
                      <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-pl-cyan flex-shrink-0" />
                      {factor}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            {/* Head to Head Record */}
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <History className="h-4 w-4 text-pl-cyan" />
                  Historical Head-to-Head
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between mb-4">
                  <div className="text-center">
                    <p className="text-3xl font-bold text-pl-cyan">{prediction.historical_record.team1_wins}</p>
                    <p className="text-xs text-muted-foreground mt-1">{prediction.team1}</p>
                  </div>
                  <div className="text-center">
                    <p className="text-3xl font-bold text-muted-foreground">{prediction.historical_record.draws}</p>
                    <p className="text-xs text-muted-foreground mt-1">Draws</p>
                  </div>
                  <div className="text-center">
                    <p className="text-3xl font-bold text-pl-purple">{prediction.historical_record.team2_wins}</p>
                    <p className="text-xs text-muted-foreground mt-1">{prediction.team2}</p>
                  </div>
                </div>
                <div className="h-3 w-full rounded-full bg-secondary overflow-hidden flex">
                  {prediction.historical_record.total_matches > 0 ? (
                    <>
                      <div
                        className="h-3 bg-pl-cyan"
                        style={{
                          width: `${(prediction.historical_record.team1_wins / prediction.historical_record.total_matches) * 100}%`,
                        }}
                      />
                      <div
                        className="h-3 bg-muted-foreground"
                        style={{
                          width: `${(prediction.historical_record.draws / prediction.historical_record.total_matches) * 100}%`,
                        }}
                      />
                      <div
                        className="h-3 bg-pl-purple"
                        style={{
                          width: `${(prediction.historical_record.team2_wins / prediction.historical_record.total_matches) * 100}%`,
                        }}
                      />
                    </>
                  ) : (
                    <div className="h-3 w-full bg-muted-foreground" />
                  )}
                </div>
                <p className="text-xs text-muted-foreground text-center mt-2">
                  {prediction.historical_record.total_matches} matches played
                </p>
              </CardContent>
            </Card>

            {/* Recent Form */}
            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <TrendingUp className="h-4 w-4 text-pl-cyan" />
                  {prediction.team1} Recent Form
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Last 10 Games</span>
                    <span className="font-semibold">
                      {prediction.recent_form.team1.wins}W-{prediction.recent_form.team1.draws}D-{prediction.recent_form.team1.losses}L
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Goals Scored/Game</span>
                    <span className="font-semibold text-green-500">{prediction.recent_form.team1.goals_for.toFixed(1)}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Goals Conceded/Game</span>
                    <span className="font-semibold text-red-500">{prediction.recent_form.team1.goals_against.toFixed(1)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-card border-border">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-lg">
                  <TrendingUp className="h-4 w-4 text-pl-purple" />
                  {prediction.team2} Recent Form
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Last 10 Games</span>
                    <span className="font-semibold">
                      {prediction.recent_form.team2.wins}W-{prediction.recent_form.team2.draws}D-{prediction.recent_form.team2.losses}L
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Goals Scored/Game</span>
                    <span className="font-semibold text-green-500">{prediction.recent_form.team2.goals_for.toFixed(1)}</span>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Goals Conceded/Game</span>
                    <span className="font-semibold text-red-500">{prediction.recent_form.team2.goals_against.toFixed(1)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      {/* Empty State */}
      {!prediction && !loading && (
        <Card className="bg-card border-border">
          <CardContent className="p-12 text-center">
            <Swords className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold">Select Two Teams</h3>
            <p className="mt-2 text-muted-foreground">
              Choose a home team and away team above to generate a match prediction
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
