"use client"

import { Card, CardContent } from "@/components/ui/card"
import { Trophy, Target, TrendingUp, Users } from "lucide-react"

const stats = [
  {
    label: "Matchweek",
    value: "12",
    subtext: "of 38",
    icon: Trophy,
    color: "text-pl-cyan",
  },
  {
    label: "Predictions Made",
    value: "120",
    subtext: "this season",
    icon: Target,
    color: "text-pl-purple",
  },
  {
    label: "Accuracy Rate",
    value: "68.5%",
    subtext: "+2.3% vs avg",
    icon: TrendingUp,
    color: "text-pl-success",
  },
  {
    label: "Teams Tracked",
    value: "20",
    subtext: "full coverage",
    icon: Users,
    color: "text-foreground",
  },
]

export function StatsOverview() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {stats.map((stat) => (
        <Card key={stat.label} className="bg-card border-border">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">{stat.label}</p>
                <p className={`mt-1 text-2xl font-bold ${stat.color}`}>{stat.value}</p>
                <p className="text-xs text-muted-foreground">{stat.subtext}</p>
              </div>
              <div className={`rounded-lg bg-secondary p-3 ${stat.color}`}>
                <stat.icon className="h-5 w-5" />
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
