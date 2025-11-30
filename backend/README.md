# Premier League Predictions Backend

FastAPI backend serving ML predictions for Premier League matches.

## Setup

1. Install Python dependencies:
```bash
pip install -r requirements.txt
```

2. Run the FastAPI server:
```bash
python main.py
```

Or with uvicorn:
```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

## API Endpoints

- `GET /` - Health check
- `GET /api/health` - Detailed health status
- `GET /api/predictions` - All match predictions
- `GET /api/league-table` - Predicted league standings
- `GET /api/betting-opportunities` - High-confidence betting tips
- `GET /api/team-stats` - Statistics for all teams
- `GET /api/upsets` - Predicted upset matches
- `GET /api/model-performance` - Model accuracy metrics
- `GET /api/teams` - List of all teams

## Testing

Access the interactive API docs at: http://localhost:8000/docs
