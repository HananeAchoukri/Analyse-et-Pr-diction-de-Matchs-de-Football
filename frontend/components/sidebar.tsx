"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { Trophy, Calendar, Users, TrendingUp, BarChart3, Swords, Menu, X, ChevronDown } from "lucide-react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { useLeague, leagues } from "@/lib/league-context"

const navigation = [
  { name: "League Table", href: "/", icon: Trophy },
  { name: "Match Predictions", href: "/predictions", icon: Calendar },
  { name: "Team Analysis", href: "/teams", icon: Users },
  { name: "Betting Insights", href: "/betting", icon: TrendingUp },
  { name: "Model Performance", href: "/performance", icon: BarChart3 },
  { name: "Head-to-Head", href: "/head-to-head", icon: Swords },
]

export function Sidebar() {
  const pathname = usePathname()
  const [mobileOpen, setMobileOpen] = useState(false)
  const { selectedLeague, setSelectedLeague } = useLeague()

  return (
    <>
      {/* Mobile menu button */}
      <div className="fixed top-4 left-4 z-50 lg:hidden">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="bg-card/80 backdrop-blur-sm"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>
      </div>

      {/* Mobile overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-background/80 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 w-72 transform bg-sidebar border-r border-sidebar-border transition-transform duration-300 ease-in-out lg:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-full flex-col">
          {/* Logo with League Selector */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <div className="flex h-16 items-center gap-3 border-b border-sidebar-border px-6 cursor-pointer hover:bg-secondary/50 transition-colors">
                <div className={cn(
                  "flex h-10 w-10 items-center justify-center rounded-lg transition-all",
                  selectedLeague.color
                )}>
                  <Trophy className="h-5 w-5 text-white" />
                </div>
                <div className="flex-1 min-w-0">
                  <h1 className="text-lg font-bold text-sidebar-foreground truncate">{selectedLeague.name}</h1>
                  <p className="text-xs text-muted-foreground">ML Powered</p>
                </div>
                <ChevronDown className="h-4 w-4 text-muted-foreground" />
              </div>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56">
              {leagues.map((league) => (
                <DropdownMenuItem
                  key={league.id}
                  onClick={() => setSelectedLeague(league)}
                  className="cursor-pointer"
                >
                  <div className="flex items-center gap-3 w-full">
                    <div className={cn("h-8 w-8 rounded-md flex items-center justify-center", league.color)}>
                      <Trophy className="h-4 w-4 text-white" />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium">{league.name}</p>
                      <p className="text-xs text-muted-foreground">{league.country}</p>
                    </div>
                    {selectedLeague.id === league.id && (
                      <div className="h-2 w-2 rounded-full bg-green-500" />
                    )}
                  </div>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Model accuracy badge */}
          <div className="mx-4 mt-4 rounded-lg bg-secondary p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">Model Accuracy</span>
              <span className="text-sm font-semibold text-pl-cyan">68.5%</span>
            </div>
            <div className="mt-2 h-1.5 w-full rounded-full bg-muted">
              <div className="h-1.5 rounded-full bg-pl-cyan" style={{ width: "68.5%" }} />
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 space-y-1 px-3 py-4">
            {navigation.map((item) => {
              const isActive = pathname === item.href
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all",
                    isActive
                      ? "bg-sidebar-accent text-pl-cyan"
                      : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-foreground",
                  )}
                >
                  <item.icon className={cn("h-5 w-5", isActive && "text-pl-cyan")} />
                  {item.name}
                </Link>
              )
            })}
          </nav>

          {/* Footer */}
          <div className="border-t border-sidebar-border p-4">
            <p className="text-xs text-muted-foreground text-center">Updated: Nov 26, 2025</p>
          </div>
        </div>
      </aside>
    </>
  )
}
