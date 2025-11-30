"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { ArrowUpDown } from "lucide-react"
import { getTeamByName } from "@/lib/data"
import { getLeagueTable } from "@/lib/api-client"
import { cn } from "@/lib/utils"
import { useLeague } from "@/lib/league-context"

type SortKey = "position" | "predicted_points" | "goal_difference" | "gf" | "matches_played"

export function LeagueTable() {
  const { selectedLeague } = useLeague()
  const [sortKey, setSortKey] = useState<SortKey>("position")
  const [sortAsc, setSortAsc] = useState(true)
  const [standingsData, setStandingsData] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchData() {
      setLoading(true)
      try {
        const data = await getLeagueTable(selectedLeague.apiUrl, selectedLeague.id)
        setStandingsData(data)
      } catch (error) {
        console.error("Failed to fetch league table:", error)
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [selectedLeague])

  if (loading) {
    return (
      <Card className="bg-card border-border overflow-hidden">
        <CardHeader><CardTitle>Loading...</CardTitle></CardHeader>
      </Card>
    )
  }

  const sortedData = [...standingsData].sort((a, b) => {
    const multiplier = sortAsc ? 1 : -1
    if (sortKey === "position") {
      return (a.position - b.position) * multiplier
    }
    const aVal = a[sortKey] || 0
    const bVal = b[sortKey] || 0
    return (bVal - aVal) * multiplier
  })

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc(!sortAsc)
    } else {
      setSortKey(key)
      setSortAsc(key === "position")
    }
  }

  const getPositionStyle = (position: number) => {
    const totalTeams = standingsData.length
    const { championsLeague, europaLeague, relegation } = selectedLeague.qualificationSpots
    
    if (position <= championsLeague) return "bg-champions-league/20 border-l-4 border-l-champions-league"
    if (position <= europaLeague) return "bg-europa-league/20 border-l-4 border-l-europa-league"
    if (position > totalTeams - relegation) return "bg-relegation/20 border-l-4 border-l-relegation"
    return ""
  }

  return (
    <Card className="bg-card border-border overflow-hidden">
      <CardHeader className="pb-4">
        <CardTitle className="flex items-center justify-between">
          <span>Predicted Standings</span>
          <div className="flex items-center gap-4 text-xs font-normal">
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded bg-champions-league" />
              <span className="text-muted-foreground">Champions League</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded bg-europa-league" />
              <span className="text-muted-foreground">Europa League</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-3 w-3 rounded bg-relegation" />
              <span className="text-muted-foreground">Relegation</span>
            </div>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border bg-secondary/50">
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleSort("position")}
                    className="h-auto p-0 font-medium hover:text-foreground"
                  >
                    #
                    <ArrowUpDown className="ml-1 h-3 w-3" />
                  </Button>
                </th>
                <th className="px-4 py-3 text-left text-xs font-medium text-muted-foreground">Team</th>
                <th className="px-4 py-3 text-center text-xs font-medium text-muted-foreground">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleSort("matches_played")}
                    className="h-auto p-0 font-medium hover:text-foreground"
                  >
                    P
                    <ArrowUpDown className="ml-1 h-3 w-3" />
                  </Button>
                </th>
                <th className="hidden px-4 py-3 text-center text-xs font-medium text-muted-foreground sm:table-cell">
                  W
                </th>
                <th className="hidden px-4 py-3 text-center text-xs font-medium text-muted-foreground sm:table-cell">
                  D
                </th>
                <th className="hidden px-4 py-3 text-center text-xs font-medium text-muted-foreground sm:table-cell">
                  L
                </th>
                <th className="hidden px-4 py-3 text-center text-xs font-medium text-muted-foreground md:table-cell">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleSort("gf")}
                    className="h-auto p-0 font-medium hover:text-foreground"
                  >
                    GF
                    <ArrowUpDown className="ml-1 h-3 w-3" />
                  </Button>
                </th>
                <th className="hidden px-4 py-3 text-center text-xs font-medium text-muted-foreground md:table-cell">
                  GA
                </th>
                <th className="px-4 py-3 text-center text-xs font-medium text-muted-foreground">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleSort("goal_difference")}
                    className="h-auto p-0 font-medium hover:text-foreground"
                  >
                    GD
                    <ArrowUpDown className="ml-1 h-3 w-3" />
                  </Button>
                </th>
                <th className="px-4 py-3 text-center text-xs font-medium text-muted-foreground">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleSort("predicted_points")}
                    className="h-auto p-0 font-medium hover:text-foreground"
                  >
                    Pts
                    <ArrowUpDown className="ml-1 h-3 w-3" />
                  </Button>
                </th>
              </tr>
            </thead>
            <tbody>
              {sortedData.map((row, index) => {
                const team = getTeamByName(row.team) || { name: row.team, logo: "/placeholder.svg", shortName: row.team.substring(0, 3) }
                const played = (row.matches_played ?? row.matches ?? 0)
                const won = Math.round(row.predicted_wins || 0)
                const lost = Math.max(0, played - won)
                const gf = Math.round(Number(row.gf ?? row.goals_for ?? 0))
                const ga = Math.round(Number(row.ga ?? row.goals_against ?? 0))
                const gd = Math.round(row.goal_difference || 0)
                const points = Math.round(Number(row.predicted_points ?? row.points ?? 0))
                
                return (
                  <tr
                    key={row.team}
                    className={cn(
                      "border-b border-border/50 transition-colors hover:bg-secondary/30",
                      getPositionStyle(row.position),
                      index % 2 === 0 ? "bg-transparent" : "bg-secondary/10",
                    )}
                  >
                    <td className="px-4 py-3 text-sm font-semibold">{row.position}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded bg-secondary flex items-center justify-center text-xs font-bold">
                          {team.shortName.toUpperCase()}
                        </div>
                        <span className="text-sm font-medium">{row.team}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center text-sm">{played}</td>
                    <td className="hidden px-4 py-3 text-center text-sm sm:table-cell">{won}</td>
                    <td className="hidden px-4 py-3 text-center text-sm sm:table-cell">0</td>
                    <td className="hidden px-4 py-3 text-center text-sm sm:table-cell">{lost}</td>
                    <td className="hidden px-4 py-3 text-center text-sm md:table-cell">{gf}</td>
                    <td className="hidden px-4 py-3 text-center text-sm md:table-cell">{ga}</td>
                    <td
                      className={cn(
                        "px-4 py-3 text-center text-sm font-medium",
                        gd > 0 ? "text-pl-success" : gd < 0 ? "text-pl-danger" : "",
                      )}
                    >
                      {gd > 0 ? `+${gd}` : gd}
                    </td>
                    <td className="px-4 py-3 text-center text-sm font-bold text-pl-cyan">{points}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  )
}
