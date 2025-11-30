"use client"

import { createContext, useContext, useState, useEffect, ReactNode } from "react"

export interface League {
  id: string
  name: string
  country: string
  color: string
  apiUrl: string
  themeColors: {
    primary: string
    accent: string
  }
  qualificationSpots: {
    championsLeague: number
    europaLeague: number
    relegation: number
  }
}

export const leagues: League[] = [
  { 
    id: "premier-league", 
    name: "Premier League", 
    country: "England", 
    color: "bg-pl-cyan",
    apiUrl: "http://localhost:8000",
    themeColors: {
      primary: "oklch(0.35 0.15 300)", // Purple
      accent: "oklch(0.75 0.18 165)" // Cyan
    },
    qualificationSpots: {
      championsLeague: 4, // Top 4 qualify
      europaLeague: 6, // 5th and 6th qualify (Europa League)
      relegation: 3 // Bottom 3 relegated
    }
  },
  { 
    id: "la-liga", 
    name: "La Liga", 
    country: "Spain", 
    color: "bg-orange-500",
    apiUrl: "http://localhost:8000",
    themeColors: {
      primary: "oklch(0.65 0.20 45)", // Orange
      accent: "oklch(0.70 0.18 35)" // Yellow-Orange
    },
    qualificationSpots: {
      championsLeague: 4, // Top 4 qualify
      europaLeague: 6, // 5th and 6th qualify
      relegation: 3 // Bottom 3 relegated (20 teams)
    }
  },
  { 
    id: "bundesliga", 
    name: "Bundesliga", 
    country: "Germany", 
    color: "bg-red-600",
    apiUrl: "http://localhost:8000",
    themeColors: {
      primary: "oklch(0.45 0.20 25)", // Red
      accent: "oklch(0.60 0.15 25)" // Lighter Red
    },
    qualificationSpots: {
      championsLeague: 4, // Top 4 qualify
      europaLeague: 6, // 5th and 6th qualify
      relegation: 2 // Bottom 2 relegated (18 teams total, 16th is playoff)
    }
  },
  { 
    id: "serie-a", 
    name: "Serie A", 
    country: "Italy", 
    color: "bg-blue-600",
    apiUrl: "http://localhost:8000",
    themeColors: {
      primary: "oklch(0.45 0.15 250)", // Blue
      accent: "oklch(0.65 0.18 230)" // Light Blue
    },
    qualificationSpots: {
      championsLeague: 4, // Top 4 qualify
      europaLeague: 6, // 5th and 6th qualify
      relegation: 3 // Bottom 3 relegated (20 teams)
    }
  },
]

interface LeagueContextType {
  selectedLeague: League
  setSelectedLeague: (league: League) => void
}

const LeagueContext = createContext<LeagueContextType | undefined>(undefined)

export function LeagueProvider({ children }: { children: ReactNode }) {
  const [selectedLeague, setSelectedLeague] = useState<League>(leagues[0])

  // Update CSS variables when league changes
  useEffect(() => {
    const root = document.documentElement
    root.style.setProperty('--pl-purple', selectedLeague.themeColors.primary)
    root.style.setProperty('--pl-cyan', selectedLeague.themeColors.accent)
    root.style.setProperty('--primary', selectedLeague.themeColors.primary)
    root.style.setProperty('--accent', selectedLeague.themeColors.accent)
    root.style.setProperty('--ring', selectedLeague.themeColors.accent)
    root.style.setProperty('--sidebar-primary', selectedLeague.themeColors.accent)
    root.style.setProperty('--sidebar-ring', selectedLeague.themeColors.accent)
  }, [selectedLeague])

  return (
    <LeagueContext.Provider value={{ selectedLeague, setSelectedLeague }}>
      {children}
    </LeagueContext.Provider>
  )
}

export function useLeague() {
  const context = useContext(LeagueContext)
  if (context === undefined) {
    throw new Error("useLeague must be used within a LeagueProvider")
  }
  return context
}
