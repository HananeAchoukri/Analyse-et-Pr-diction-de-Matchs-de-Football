"""
Machine Learning Model for Premier League Match Predictions
Extracted from pred.ipynb notebook
"""

import pandas as pd
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, precision_score
from datetime import datetime
import warnings
warnings.filterwarnings('ignore')


class PremierLeaguePredictor:
    def __init__(self, matches_csv_path=r"dataset\PL.csv"):
        self.matches_csv_path = matches_csv_path
        self.rf_model = None
        self.matches = None
        self.matches_enhanced = None
        self.predictions = None
        self.used_predictors = None
        
    def load_and_prepare_data(self):
        """Load matches data and prepare features"""
        # Load data
        self.matches = pd.read_csv(self.matches_csv_path, index_col=0)
        
        # Remove unnecessary columns
        if "comp" in self.matches.columns:
            del self.matches["comp"]
        if "notes" in self.matches.columns:
            del self.matches["notes"]
        
        # Convert date to datetime
        self.matches["date"] = pd.to_datetime(self.matches["date"])
        
        # Create target variable (1 = Win, 0 = Not Win)
        self.matches["target"] = (self.matches["result"] == "W").astype("int")
        
        # Encode categorical variables
        self.matches["venue_code"] = self.matches["venue"].astype("category").cat.codes
        self.matches["opp_code"] = self.matches["opponent"].astype("category").cat.codes
        self.matches["hour"] = self.matches["time"].str.replace(":.+", "", regex=True).astype("int")
        self.matches["day_code"] = self.matches["date"].dt.dayofweek
        
        # Add engineered features
        self.matches['points'] = self.matches['result'].map({'W': 3, 'D': 1, 'L': 0})
        self.matches['goal_diff'] = self.matches['gf'] - self.matches['ga']
        
        # Days since last match
        self.matches = self.matches.sort_values(['team', 'date'])
        self.matches['days_rest'] = self.matches.groupby('team')['date'].diff().dt.days.fillna(7)
        
        return self.matches
    
    def enhanced_rolling_averages(self, group, cols, new_cols):
        """Calculate rolling averages with multiple windows"""
        group = group.sort_values("date")
        
        # 3-game rolling average
        rolling_3 = group[cols].rolling(3, closed='left').mean()
        for i, col in enumerate(cols):
            group[f"{new_cols[i]}_3"] = rolling_3[col]
        
        # 10-game rolling average
        rolling_10 = group[cols].rolling(10, closed='left').mean()
        for i, col in enumerate(cols):
            group[f"{new_cols[i]}_10"] = rolling_10[col]
        
        # Exponentially weighted moving average
        ewm = group[cols].ewm(span=5, adjust=False).mean()
        for i, col in enumerate(cols):
            group[f"{new_cols[i]}_ewm"] = ewm[col]
        
        # Points trend
        group['points_trend'] = group['points'].rolling(6, closed='left').apply(
            lambda x: x[-3:].mean() - x[:3].mean() if len(x) >= 6 else 0, raw=False
        )
        
        group = group.dropna(subset=[f"{new_cols[0]}_3"])
        return group
    
    def create_enhanced_features(self):
        """Create enhanced features with rolling averages and opponent strength"""
        cols_enhanced = ["gf", "ga", "sh", "sot", "dist", "fk", "pk", "pkatt", "points", "goal_diff"]
        new_cols_enhanced = [f"{c}_rolling" for c in cols_enhanced]
        
        # Apply rolling averages
        self.matches_enhanced = self.matches.groupby("team").apply(
            lambda x: self.enhanced_rolling_averages(x, cols_enhanced, new_cols_enhanced),
            include_groups=False
        )
        self.matches_enhanced = self.matches_enhanced.reset_index(level=0)
        self.matches_enhanced.index = range(self.matches_enhanced.shape[0])
        
        # Add opponent strength features
        team_strength = self.matches_enhanced.groupby('team').agg({
            'gf': 'mean',
            'ga': 'mean',
            'points': 'mean'
        }).rename(columns={'gf': 'avg_gf', 'ga': 'avg_ga', 'points': 'avg_points'})
        
        self.matches_enhanced = self.matches_enhanced.merge(
            team_strength, left_on='team', right_index=True, how='left'
        )
        
        self.matches_enhanced = self.matches_enhanced.merge(
            team_strength.add_prefix('opp_'),
            left_on='opponent',
            right_index=True,
            how='left'
        )
        
        self.matches_enhanced['strength_diff'] = (
            self.matches_enhanced['avg_points'] - self.matches_enhanced['opp_avg_points']
        )
        
        return self.matches_enhanced
    
    def train_model(self, test_date='2025-01-01'):
        """Train the Random Forest model"""
        # Define predictors
        enhanced_predictors = [
            "venue_code", "opp_code", "hour", "day_code",
            "gf_rolling_3", "ga_rolling_3", "sh_rolling_3", "sot_rolling_3",
            "goal_diff_rolling_3", "points_rolling_3",
            "gf_rolling_10", "ga_rolling_10", "points_rolling_10",
            "gf_rolling_ewm", "ga_rolling_ewm",
            "points_trend", "days_rest",
            "opp_avg_gf", "opp_avg_ga", "opp_avg_points", "strength_diff"
        ]
        
        # Filter predictors that exist in data
        self.used_predictors = [col for col in enhanced_predictors 
                                if col in self.matches_enhanced.columns]
        
        # Split train/test
        train = self.matches_enhanced[self.matches_enhanced["date"] < test_date]
        test = self.matches_enhanced[self.matches_enhanced["date"] > test_date]
        
        # Train model
        self.rf_model = RandomForestClassifier(
            n_estimators=200,
            max_depth=20,
            min_samples_split=5,
            min_samples_leaf=2,
            max_features='sqrt',
            random_state=1,
            n_jobs=-1
        )
        
        self.rf_model.fit(train[self.used_predictors], train["target"])
        
        # Make predictions
        preds = self.rf_model.predict(test[self.used_predictors])
        probs = self.rf_model.predict_proba(test[self.used_predictors])[:, 1]
        
        # Store predictions
        self.predictions = pd.DataFrame({
            'actual': test["target"],
            'predicted': preds,
            'win_probability': probs
        }, index=test.index)
        
        # Calculate metrics
        accuracy = accuracy_score(test["target"], preds)
        precision = precision_score(test["target"], preds)
        
        return accuracy, precision
    
    def get_predicted_standings(self):
        """Generate predicted league table"""
        standings_data = self.predictions.merge(
            self.matches_enhanced[['team', 'opponent', 'gf', 'ga', 'date']],
            left_index=True,
            right_index=True
        )
        
        standings_data['predicted_points'] = standings_data['predicted'] * 3
        
        standings = standings_data.groupby('team').agg({
            'predicted_points': 'sum',
            'gf': 'sum',
            'ga': 'sum',
            'predicted': 'sum'
        }).rename(columns={'predicted': 'predicted_wins'})
        
        standings['goal_difference'] = standings['gf'] - standings['ga']
        standings['matches_played'] = standings_data.groupby('team').size()
        
        standings = standings.sort_values(
            ['predicted_points', 'goal_difference', 'gf'],
            ascending=[False, False, False]
        ).reset_index()
        
        standings.insert(0, 'position', range(1, len(standings) + 1))
        
        return standings.to_dict('records')
    
    def get_match_predictions(self):
        """Get all match predictions with details"""
        predictions_full = self.predictions.merge(
            self.matches_enhanced[['date', 'team', 'opponent', 'venue', 'result']],
            left_index=True,
            right_index=True
        )
        
        predictions_full['predicted_result'] = predictions_full['predicted'].map({1: 'WIN', 0: 'NOT WIN'})
        predictions_full['confidence'] = (predictions_full['win_probability'] * 100).round(1)
        
        return predictions_full.sort_values('date', ascending=False).to_dict('records')
    
    def get_betting_opportunities(self, confidence_threshold=0.75):
        """Find high-confidence betting opportunities"""
        opportunities = self.predictions.merge(
            self.matches_enhanced[['date', 'team', 'opponent', 'venue', 'result']],
            left_index=True,
            right_index=True
        )
        
        high_conf = opportunities[opportunities['win_probability'] >= confidence_threshold].copy()
        high_conf['confidence'] = (high_conf['win_probability'] * 100).round(1)
        high_conf['recommendation'] = 'BET ON WIN'
        
        return high_conf[['date', 'team', 'opponent', 'venue', 'confidence', 
                          'predicted', 'actual']].sort_values('confidence', ascending=False).to_dict('records')
    
    def get_team_stats(self):
        """Get statistics for all teams"""
        team_data = self.predictions.merge(
            self.matches_enhanced[['date', 'team', 'opponent', 'venue', 'gf', 'ga']],
            left_index=True,
            right_index=True
        )
        
        stats = team_data.groupby('team').agg({
            'predicted': 'sum',
            'actual': 'sum',
            'win_probability': 'mean',
            'gf': 'sum',
            'ga': 'sum'
        }).reset_index()
        
        stats.columns = ['team', 'predicted_wins', 'actual_wins', 'avg_win_probability', 
                         'goals_for', 'goals_against']
        stats['goal_difference'] = stats['goals_for'] - stats['goals_against']
        
        return stats.to_dict('records')
    
    def get_upsets(self, min_confidence=0.60):
        """Find predicted upset matches"""
        upset_data = self.predictions.merge(
            self.matches_enhanced[['date', 'team', 'opponent', 'venue', 'result', 
                                   'avg_points', 'opp_avg_points']],
            left_index=True,
            right_index=True
        )
        
        upsets = upset_data[
            (upset_data['predicted'] == 1) &
            (upset_data['avg_points'] < upset_data['opp_avg_points']) &
            (upset_data['win_probability'] >= min_confidence)
        ].copy()
        
        upsets['strength_gap'] = upsets['opp_avg_points'] - upsets['avg_points']
        upsets['confidence'] = (upsets['win_probability'] * 100).round(1)
        
        return upsets[['date', 'team', 'opponent', 'venue', 'confidence', 
                       'strength_gap']].sort_values('strength_gap', ascending=False).to_dict('records')
    
    def get_model_performance(self):
        """Get model performance metrics"""
        accuracy = accuracy_score(self.predictions['actual'], self.predictions['predicted'])
        precision = precision_score(self.predictions['actual'], self.predictions['predicted'])
        
        total_predictions = len(self.predictions)
        correct_predictions = (self.predictions['actual'] == self.predictions['predicted']).sum()
        
        return {
            'accuracy': round(accuracy * 100, 2),
            'precision': round(precision * 100, 2),
            'total_predictions': int(total_predictions),
            'correct_predictions': int(correct_predictions)
        }
    
    def run_full_pipeline(self):
        """Execute the complete ML pipeline"""
        print("Loading and preparing data...")
        self.load_and_prepare_data()
        
        print("Creating enhanced features...")
        self.create_enhanced_features()
        
        print("Training model...")
        accuracy, precision = self.train_model()
        
        print(f"Model trained! Accuracy: {accuracy:.4f}, Precision: {precision:.4f}")
        
        return accuracy, precision
