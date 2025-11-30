"""
FastAPI Backend for Bundesliga Predictions
Serves ML model predictions to the Next.js frontend
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Any
import sys
import os

sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'models'))
from ml_bundesliga_model import BundesligaPredictor

# Initialize FastAPI app
app = FastAPI(
    title="Bundesliga Predictions API",
    description="Machine Learning API for Bundesliga match predictions",
    version="1.0.0"
)

# Configure CORS to allow Next.js frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://localhost:3001",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:3001"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global predictor instance
predictor = None


@app.on_event("startup")
async def startup_event():
    """Initialize and train the ML model on startup"""
    global predictor
    print("🚀 Starting up Bundesliga Predictions API...")
    
    try:
        # Initialize predictor
        backend_dir = os.path.dirname(os.path.abspath(__file__))
        
        model_path = os.path.join(backend_dir, "pkl", "bundesliga_prediction_model_20251129_2148.pkl")
        matches_path = os.path.join(backend_dir, "dataset", "bundesliga_matches.csv")
        
        if not os.path.exists(model_path):
            print(f"❌ Error: Model not found at {model_path}")
            raise FileNotFoundError(f"Model not found at {model_path}")
        
        if not os.path.exists(matches_path):
            print(f"❌ Error: bundesliga_matches.csv not found at {matches_path}")
            raise FileNotFoundError(f"bundesliga_matches.csv not found at {matches_path}")
        
        predictor = BundesligaPredictor(
            model_path=model_path,
            matches_csv_path=matches_path
        )
        
        # Run the full ML pipeline
        accuracy, precision = predictor.run_full_pipeline()
        
        print(f"✅ Model trained successfully!")
        print(f"   Accuracy: {accuracy:.2%}")
        print(f"   Precision: {precision:.2%}")
        print("🎯 API ready to serve predictions!")
        
    except Exception as e:
        print(f"❌ Error initializing model: {e}")
        raise


@app.get("/")
async def root():
    """Health check endpoint"""
    return {
        "message": "Bundesliga Predictions API",
        "status": "running",
        "version": "1.0.0",
        "league": "Bundesliga"
    }


@app.get("/api/health")
async def health_check():
    """Detailed health check"""
    if predictor is None:
        raise HTTPException(status_code=503, detail="Model not initialized")
    
    return {
        "status": "healthy",
        "model_loaded": predictor.rf_model is not None,
        "predictions_available": predictor.predictions is not None,
        "league": "Bundesliga"
    }


@app.get("/api/predictions")
async def get_match_predictions():
    """
    Get all match predictions
    Returns predicted results with confidence levels for each match
    """
    if predictor is None or predictor.predictions is None:
        raise HTTPException(status_code=503, detail="Predictions not available")
    
    try:
        predictions = predictor.get_match_predictions()
        return {
            "success": True,
            "count": len(predictions),
            "data": predictions
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error getting predictions: {str(e)}")


@app.get("/api/league-table")
async def get_league_table():
    """
    Get predicted league standings
    Returns the predicted final league table based on match predictions
    """
    if predictor is None or predictor.predictions is None:
        raise HTTPException(status_code=503, detail="Predictions not available")
    
    try:
        standings = predictor.get_predicted_standings()
        return {
            "success": True,
            "count": len(standings),
            "data": standings
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error getting league table: {str(e)}")


@app.get("/api/betting-opportunities")
async def get_betting_opportunities(confidence: float = 0.75):
    """
    Get high-confidence betting opportunities
    
    Args:
        confidence: Minimum confidence threshold (0.0 to 1.0), default 0.75
    """
    if predictor is None or predictor.predictions is None:
        raise HTTPException(status_code=503, detail="Predictions not available")
    
    try:
        opportunities = predictor.get_betting_opportunities(confidence_threshold=confidence)
        return {
            "success": True,
            "confidence_threshold": confidence * 100,
            "count": len(opportunities),
            "data": opportunities
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error getting betting opportunities: {str(e)}")


@app.get("/api/team-stats")
async def get_team_statistics():
    """
    Get statistics for all teams
    Returns comprehensive stats including goals, wins, and probabilities
    """
    if predictor is None or predictor.predictions is None:
        raise HTTPException(status_code=503, detail="Predictions not available")
    
    try:
        stats = predictor.get_team_stats()
        return {
            "success": True,
            "count": len(stats),
            "data": stats
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error getting team stats: {str(e)}")


@app.get("/api/upsets")
async def get_upset_predictions(min_confidence: float = 0.60):
    """
    Get predicted upset matches
    
    Args:
        min_confidence: Minimum confidence threshold (0.0 to 1.0), default 0.60
    """
    if predictor is None or predictor.predictions is None:
        raise HTTPException(status_code=503, detail="Predictions not available")
    
    try:
        upsets = predictor.get_upsets(min_confidence=min_confidence)
        return {
            "success": True,
            "min_confidence": min_confidence * 100,
            "count": len(upsets),
            "data": upsets
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error getting upsets: {str(e)}")


@app.get("/api/model-performance")
async def get_model_performance():
    """
    Get model performance metrics
    Returns accuracy, precision, and prediction counts
    """
    if predictor is None or predictor.predictions is None:
        raise HTTPException(status_code=503, detail="Predictions not available")
    
    try:
        performance = predictor.get_model_performance()
        return {
            "success": True,
            "data": performance
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error getting model performance: {str(e)}")


@app.get("/api/teams")
async def get_all_teams():
    """
    Get list of all teams in the dataset
    """
    if predictor is None or predictor.matches_enhanced is None:
        raise HTTPException(status_code=503, detail="Data not available")
    
    try:
        teams = sorted(predictor.matches_enhanced['team'].unique().tolist())
        return {
            "success": True,
            "count": len(teams),
            "data": teams
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error getting teams: {str(e)}")


@app.get("/api/head-to-head/{team1}/{team2}")
async def get_head_to_head(team1: str, team2: str):
    """
    Get head-to-head prediction and historical data between two teams
    
    Args:
        team1: First team name (home team)
        team2: Second team name (away team)
    """
    if predictor is None or predictor.matches_enhanced is None:
        raise HTTPException(status_code=503, detail="Data not available")
    
    try:
        # Get historical record
        team1_matches = predictor.matches_enhanced[
            ((predictor.matches_enhanced['team'] == team1) & (predictor.matches_enhanced['opponent'] == team2)) |
            ((predictor.matches_enhanced['team'] == team2) & (predictor.matches_enhanced['opponent'] == team1))
        ].copy()
        
        team1_wins = len(team1_matches[(team1_matches['team'] == team1) & (team1_matches['result'] == 'W')])
        team2_wins = len(team1_matches[(team1_matches['team'] == team2) & (team1_matches['result'] == 'W')])
        draws = len(team1_matches[team1_matches['result'] == 'D'])
        
        # Get recent form
        team1_recent = predictor.matches_enhanced[predictor.matches_enhanced['team'] == team1].tail(10)
        team2_recent = predictor.matches_enhanced[predictor.matches_enhanced['team'] == team2].tail(10)
        
        team1_form = {
            "wins": len(team1_recent[team1_recent['result'] == 'W']),
            "draws": len(team1_recent[team1_recent['result'] == 'D']),
            "losses": len(team1_recent[team1_recent['result'] == 'L']),
            "goals_for": float(team1_recent['gf'].mean()),
            "goals_against": float(team1_recent['ga'].mean())
        }
        
        team2_form = {
            "wins": len(team2_recent[team2_recent['result'] == 'W']),
            "draws": len(team2_recent[team2_recent['result'] == 'D']),
            "losses": len(team2_recent[team2_recent['result'] == 'L']),
            "goals_for": float(team2_recent['gf'].mean()),
            "goals_against": float(team2_recent['ga'].mean())
        }
        
        # Calculate prediction
        team1_strength = (team1_form['wins'] * 3 + team1_form['draws']) / 10
        team2_strength = (team2_form['wins'] * 3 + team2_form['draws']) / 10
        
        home_advantage = 0.1
        team1_strength_adjusted = team1_strength * (1 + home_advantage)
        
        total = team1_strength_adjusted + team2_strength + 0.5
        home_win_prob = min(70, max(10, (team1_strength_adjusted / total) * 100))
        away_win_prob = min(70, max(10, (team2_strength / total) * 100))
        draw_prob = max(15, 100 - home_win_prob - away_win_prob)
        
        # Normalize
        total_prob = home_win_prob + draw_prob + away_win_prob
        home_win_prob = (home_win_prob / total_prob) * 100
        draw_prob = (draw_prob / total_prob) * 100
        away_win_prob = (away_win_prob / total_prob) * 100
        
        return {
            "success": True,
            "data": {
                "team1": team1,
                "team2": team2,
                "prediction": {
                    "home_win": round(home_win_prob, 1),
                    "draw": round(draw_prob, 1),
                    "away_win": round(away_win_prob, 1),
                    "predicted_score": f"{round(team1_form['goals_for'])}-{max(0, round(team2_form['goals_for']) - 1)}"
                },
                "historical_record": {
                    "team1_wins": team1_wins,
                    "draws": draws,
                    "team2_wins": team2_wins,
                    "total_matches": len(team1_matches)
                },
                "recent_form": {
                    "team1": team1_form,
                    "team2": team2_form
                },
                "key_factors": [
                    f"{team1} has home advantage",
                    f"Recent form: {team1} ({team1_form['wins']}W-{team1_form['draws']}D-{team1_form['losses']}L) vs {team2} ({team2_form['wins']}W-{team2_form['draws']}D-{team2_form['losses']}L)",
                    f"Goals scored: {team1_form['goals_for']:.1f} vs {team2_form['goals_for']:.1f} per game",
                    f"Historical H2H: {team1} {team1_wins}-{draws}-{team2_wins} {team2}"
                ]
            }
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error getting head-to-head data: {str(e)}")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8002, reload=True)