// API client for Multi-League FastAPI Backend

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

// Helper function to handle API calls with dynamic API URL
async function fetchAPI(endpoint: string, apiUrl?: string) {
  try {
    const baseUrl = apiUrl || API_BASE_URL
    const response = await fetch(`${baseUrl}${endpoint}`)
    
    if (!response.ok) {
      throw new Error(`API error: ${response.statusText}`)
    }
    
    const result = await response.json()
    return result.data || result
  } catch (error) {
    console.error(`Failed to fetch ${endpoint}:`, error)
    throw error
  }
}

// Build endpoint path with league prefix when needed
function buildEndpoint(path: string, leagueId?: string) {
  const base =
    leagueId === 'serie-a'
      ? '/api/serie-a/'
      : leagueId === 'la-liga'
      ? '/api/la-liga/'
      : leagueId === 'bundesliga'
      ? '/api/bundesliga/'
      : '/api/'
  return base + path
}

/**
 * Get all match predictions
 */
export async function getMatchPredictions(apiUrl?: string, leagueId?: string) {
  return fetchAPI(buildEndpoint('predictions', leagueId), apiUrl)
}

/**
 * Get predicted league table/standings
 */
export async function getLeagueTable(apiUrl?: string, leagueId?: string) {
  return fetchAPI(buildEndpoint('league-table', leagueId), apiUrl)
}

/**
 * Get high-confidence betting opportunities
 */
export async function getBettingOpportunities(confidenceThreshold: number = 0.75, apiUrl?: string, leagueId?: string) {
  return fetchAPI(buildEndpoint(`betting-opportunities?confidence=${confidenceThreshold}`, leagueId), apiUrl)
}

/**
 * Get statistics for all teams
 */
export async function getTeamStats(apiUrl?: string, leagueId?: string) {
  return fetchAPI(buildEndpoint('team-stats', leagueId), apiUrl)
}

/**
 * Get predicted upset matches
 */
export async function getUpsets(minConfidence: number = 0.60, apiUrl?: string, leagueId?: string) {
  return fetchAPI(buildEndpoint(`upsets?min_confidence=${minConfidence}`, leagueId), apiUrl)
}

/**
 * Get model performance metrics
 */
export async function getModelPerformance(apiUrl?: string, leagueId?: string) {
  return fetchAPI(buildEndpoint('model-performance', leagueId), apiUrl)
}

/**
 * Get list of all teams
 */
export async function getTeams(apiUrl?: string, leagueId?: string) {
  return fetchAPI(buildEndpoint('teams', leagueId), apiUrl)
}

/**
 * Health check
 */
export async function healthCheck(apiUrl?: string, leagueId?: string) {
  return fetchAPI(buildEndpoint('health', leagueId), apiUrl)
}

/**
 * Get head-to-head data between two teams
 */
export async function getHeadToHead(team1: string, team2: string, apiUrl?: string, leagueId?: string) {
  return fetchAPI(buildEndpoint(`head-to-head/${encodeURIComponent(team1)}/${encodeURIComponent(team2)}`, leagueId), apiUrl)
}
