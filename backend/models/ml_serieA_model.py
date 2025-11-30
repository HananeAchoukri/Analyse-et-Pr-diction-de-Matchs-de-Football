"""
Serie A ML Model Handler
Charge et utilise le modèle de prédiction pour la Serie A
"""

import pandas as pd
import pickle
import numpy as np
from datetime import datetime
from typing import Dict, List, Any

class SerieAPredictor:
    """
    Gestionnaire du modèle de prédiction Serie A
    Charge le modèle .pkl et fait des prédictions sur les matchs
    """
    
    def __init__(self, model_path: str, matches_csv_path: str):
        """
        Initialise le prédicteur
        
        Args:
            model_path: Chemin vers le fichier .pkl du modèle
            matches_csv_path: Chemin vers SerieA.csv
        """
        print("🚀 Initialisation du prédicteur Serie A...")
        
        # Charger le modèle
        with open(model_path, 'rb') as f:
            self.model_package = pickle.load(f)
        
        self.rf_model = self.model_package['model']
        self.predictors = self.model_package['predictors']
        self.feature_importance = self.model_package['feature_importance']
        self.accuracy = self.model_package['accuracy']
        
        # Charger les données
        self.matches = pd.read_csv(matches_csv_path, index_col=0)
        self.matches['Date'] = pd.to_datetime(self.matches['Date'])
        
        # Préparer les données avec rolling averages
        self.matches_enhanced = self._prepare_data()
        
        # Générer les prédictions
        self.predictions = None
        
        print(f"✅ Modèle chargé : Accuracy = {self.accuracy:.2%}")
        print(f"📊 Features utilisées : {len(self.predictors)}")
    
    def _prepare_data(self):
        """Prépare les données avec les features nécessaires"""
        matches = self.matches.copy()
        
        # Convertir Result en target
        matches['target'] = (matches['Result'] == 'W').astype('int')
        
        # Créer venue_code et opp_code
        matches['venue_code'] = matches['Venue'].astype('category').cat.codes
        matches['opp_code'] = matches['Opponent'].astype('category').cat.codes
        
        # Extraire hour et day_code
        matches['hour'] = matches['Time'].str.extract(r'(\d+):', expand=False).astype(int)
        matches['day_code'] = matches['Date'].dt.dayofweek
        
        # Calculer rolling averages par équipe
        cols = ["GF", "GA", "Sh", "SoT", "Dist", "FK", "PK", "PKatt"]
        new_cols = [f"{c}_rolling" for c in cols]
        
        matches_grouped = matches.groupby('Team').apply(
            lambda x: self._calculate_rolling(x, cols, new_cols),
            include_groups=False
        ).reset_index(level=0)
        
        # Calculer les features de différence entre équipes
        matches_grouped = self._calculate_diff_features(matches_grouped)
        
        # Nettoyer les NaN
        matches_grouped = matches_grouped.fillna(0)
        
        return matches_grouped
    
    def _calculate_rolling(self, group, cols, new_cols):
        """Calcule les moyennes mobiles"""
        group = group.sort_values('Date')
        
        # Rolling averages sur 7 matchs
        rolling_stats = group[cols].rolling(7, closed='left').mean()
        group[new_cols] = rolling_stats
        
        # Features supplémentaires
        group['win_rate_5'] = group['target'].rolling(7, closed='left').mean()
        
        # Streak (série de victoires/défaites)
        streak = 0
        streaks = []
        for _, row in group.iterrows():
            streaks.append(streak)
            if row['Result'] == 'W':
                streak = max(0, streak) + 1
            elif row['Result'] == 'L':
                streak = min(0, streak) - 1
            else:
                streak = 0
        group['streak'] = streaks
        
        # Différence de buts
        group['gd_rolling'] = group['GF_rolling'] - group['GA_rolling']
        
        # Points projetés
        group['points'] = group['Result'].map({'W': 3, 'D': 1, 'L': 0})
        group['points_rolling'] = group['points'].rolling(7, closed='left').mean()
        
        # Forme récente (3 derniers matchs)
        group['recent_form'] = group['target'].rolling(3, closed='left').mean()
        
        # Variance de performance
        group['gf_std'] = group['GF'].rolling(7, closed='left').std()
        group['ga_std'] = group['GA'].rolling(7, closed='left').std()
        
        # Efficacité des tirs
        group['shot_efficiency'] = group['SoT_rolling'] / (group['Sh_rolling'] + 0.01)
        
        # xG difference
        group['xg_diff'] = group['xG'] - group['xGA']
        group['xg_diff_rolling'] = group['xg_diff'].rolling(7, closed='left').mean()
        
        # Features d'interaction
        group['form_x_venue'] = group['win_rate_5'] * group['venue_code']
        group['attack_defense_balance'] = group['GF_rolling'] / (group['GA_rolling'] + 0.1)
        group['momentum'] = group['win_rate_5'] - group['win_rate_5'].shift(1)
        group['days_rest'] = group['Date'].diff().dt.days.fillna(7)
        group['consistency'] = 1 / (group['points'].rolling(7, closed='left').std() + 0.1)
        group['ema_points'] = group['points'].shift(1).ewm(span=5, adjust=False).mean()
        
        return group
    
    def _calculate_diff_features(self, matches):
        """
        Calcule les features de différence entre l'équipe et son adversaire
        C'est ce qui manquait !
        """
        print("📊 Calcul des features de différence...")
        
        # Créer un dictionnaire des stats par équipe pour chaque date
        team_stats = {}
        
        for _, row in matches.iterrows():
            date = row['Date']
            team = row['Team']
            
            if date not in team_stats:
                team_stats[date] = {}
            
            team_stats[date][team] = {
                'GF_rolling': row.get('GF_rolling', 0),
                'GA_rolling': row.get('GA_rolling', 0),
                'Sh_rolling': row.get('Sh_rolling', 0),
                'SoT_rolling': row.get('SoT_rolling', 0),
                'win_rate_5': row.get('win_rate_5', 0),
                'streak': row.get('streak', 0),
                'gd_rolling': row.get('gd_rolling', 0),
                'points_rolling': row.get('points_rolling', 0),
                'recent_form': row.get('recent_form', 0),
                'shot_efficiency': row.get('shot_efficiency', 0),
                'xg_diff_rolling': row.get('xg_diff_rolling', 0)
            }
        
        # Calculer les différences
        diff_features = []
        
        for idx, row in matches.iterrows():
            date = row['Date']
            team = row['Team']
            opponent = row['Opponent']
            
            # Stats de l'équipe
            team_data = team_stats.get(date, {}).get(team, {})
            
            # Stats de l'adversaire (chercher dans les dates proches si pas trouvé)
            opp_data = team_stats.get(date, {}).get(opponent, {})
            
            # Si pas de stats pour l'adversaire à cette date, chercher la date la plus proche
            if not opp_data:
                # Chercher dans les 30 jours précédents
                for days_back in range(1, 31):
                    check_date = date - pd.Timedelta(days=days_back)
                    if check_date in team_stats and opponent in team_stats[check_date]:
                        opp_data = team_stats[check_date][opponent]
                        break
            
            # Calculer les différences
            diff_row = {
                'diff_GF_rolling': team_data.get('GF_rolling', 0) - opp_data.get('GF_rolling', 0),
                'diff_GA_rolling': team_data.get('GA_rolling', 0) - opp_data.get('GA_rolling', 0),
                'diff_Sh_rolling': team_data.get('Sh_rolling', 0) - opp_data.get('Sh_rolling', 0),
                'diff_SoT_rolling': team_data.get('SoT_rolling', 0) - opp_data.get('SoT_rolling', 0),
                'diff_win_rate_5': team_data.get('win_rate_5', 0) - opp_data.get('win_rate_5', 0),
                'diff_streak': team_data.get('streak', 0) - opp_data.get('streak', 0),
                'diff_gd_rolling': team_data.get('gd_rolling', 0) - opp_data.get('gd_rolling', 0),
                'diff_points_rolling': team_data.get('points_rolling', 0) - opp_data.get('points_rolling', 0),
                'diff_recent_form': team_data.get('recent_form', 0) - opp_data.get('recent_form', 0),
                'diff_shot_efficiency': team_data.get('shot_efficiency', 0) - opp_data.get('shot_efficiency', 0),
                'diff_xg_diff_rolling': team_data.get('xg_diff_rolling', 0) - opp_data.get('xg_diff_rolling', 0)
            }
            
            diff_features.append(diff_row)
        
        # Ajouter les features de différence au DataFrame
        diff_df = pd.DataFrame(diff_features, index=matches.index)
        matches = pd.concat([matches, diff_df], axis=1)
        
        print(f"✅ Features de différence calculées : {len(diff_features)} matchs")
        
        return matches
    
    def run_full_pipeline(self):
        """
        Exécute le pipeline complet :
        - Sépare train/test
        - Entraîne le modèle (déjà fait)
        - Génère les prédictions
        
        Returns:
            accuracy, precision du modèle
        """
        print("📊 Génération des prédictions...")
        
        # Séparer les données
        train = self.matches_enhanced[self.matches_enhanced['Date'] < '2024-01-01']
        test = self.matches_enhanced[self.matches_enhanced['Date'] >= '2024-01-01']
        
        # Vérifier que toutes les features nécessaires sont présentes
        missing_features = [f for f in self.predictors if f not in test.columns]
        if missing_features:
            print(f"⚠️ Features manquantes : {missing_features}")
            # Ajouter les features manquantes avec des valeurs par défaut
            for feature in missing_features:
                test[feature] = 0
        
        # Le modèle est déjà entraîné, on fait juste les prédictions
        X_test = test[self.predictors]
        y_test = test['target']
        
        # Prédictions
        predictions = self.rf_model.predict(X_test)
        probabilities = self.rf_model.predict_proba(X_test)
        
        # Créer DataFrame de prédictions
        self.predictions = test.copy()
        self.predictions['predicted'] = predictions
        self.predictions['prob_win'] = probabilities[:, 1]
        self.predictions['prob_no_win'] = probabilities[:, 0]
        
        # Calculer métriques
        from sklearn.metrics import accuracy_score, precision_score
        accuracy = accuracy_score(y_test, predictions)
        precision = precision_score(y_test, predictions)
        
        print(f"✅ Prédictions générées : {len(self.predictions)} matchs")
        print(f"📈 Accuracy : {accuracy:.2%}")
        print(f"🎯 Precision : {precision:.2%}")
        
        return accuracy, precision
    
    def get_match_predictions(self) -> List[Dict[str, Any]]:
        """Retourne toutes les prédictions de matchs"""
        if self.predictions is None:
            return []
        
        results = []
        for _, row in self.predictions.iterrows():
            results.append({
                'date': row['Date'].strftime('%Y-%m-%d'),
                'team': row['Team'],
                'opponent': row['Opponent'],
                'venue': 'Home' if row['Venue'] == 'Home' else 'Away',
                'predicted_result': 'Win' if row['predicted'] == 1 else 'Not Win',
                'actual_result': row['Result'],
                'confidence': float(row['prob_win'] * 100),
                'correct': bool(row['predicted'] == row['target']),
                'goals_for': int(row['GF']),
                'goals_against': int(row['GA'])
            })
        
        return results
    
    def get_predicted_standings(self) -> List[Dict[str, Any]]:
        """Calcule le classement prédit basé sur les prédictions"""
        if self.predictions is None:
            return []
        
        standings = {}
        
        for _, row in self.predictions.iterrows():
            team = row['Team']
            
            if team not in standings:
                standings[team] = {
                    'team': team,
                    'matches': 0,
                    'wins': 0,
                    'draws': 0,
                    'losses': 0,
                    'goals_for': 0,
                    'goals_against': 0,
                    'goal_difference': 0,
                    'points': 0,
                    'predicted_wins': 0,
                    'win_probability': 0
                }
            
            standings[team]['matches'] += 1
            standings[team]['goals_for'] += int(row['GF'])
            standings[team]['goals_against'] += int(row['GA'])
            
            # Résultats réels
            if row['Result'] == 'W':
                standings[team]['wins'] += 1
                standings[team]['points'] += 3
            elif row['Result'] == 'D':
                standings[team]['draws'] += 1
                standings[team]['points'] += 1
            else:
                standings[team]['losses'] += 1
            
            # Prédictions
            if row['predicted'] == 1:
                standings[team]['predicted_wins'] += 1
            
            standings[team]['win_probability'] += row['prob_win']
        
        # Calculer moyennes et différences
        for team in standings:
            standings[team]['goal_difference'] = (
                standings[team]['goals_for'] - standings[team]['goals_against']
            )
            standings[team]['win_probability'] = (
                standings[team]['win_probability'] / standings[team]['matches'] * 100
            )
        
        # Trier par points, puis goal difference
        standings_list = list(standings.values())
        standings_list.sort(
            key=lambda x: (x['points'], x['goal_difference'], x['goals_for']),
            reverse=True
        )
        
        # Ajouter position
        for i, team in enumerate(standings_list, 1):
            team['position'] = i
        
        return standings_list
    
    def get_betting_opportunities(self, confidence_threshold: float = 0.75) -> List[Dict[str, Any]]:
        """Trouve les opportunités de paris avec haute confiance"""
        if self.predictions is None:
            return []
        
        opportunities = []
        
        for _, row in self.predictions.iterrows():
            if row['prob_win'] >= confidence_threshold:
                opportunities.append({
                    'date': row['Date'].strftime('%Y-%m-%d'),
                    'team': row['Team'],
                    'opponent': row['Opponent'],
                    'venue': 'Home' if row['Venue'] == 'Home' else 'Away',
                    'predicted_result': 'Win',
                    'confidence': float(row['prob_win'] * 100),
                    'actual_result': row['Result'],
                    'was_correct': bool(row['predicted'] == row['target']),
                    'recommendation': '🎯 Strong bet' if row['prob_win'] >= 0.80 else '✅ Good bet'
                })
        
        # Trier par confiance
        opportunities.sort(key=lambda x: x['confidence'], reverse=True)
        
        return opportunities
    
    def get_team_stats(self) -> List[Dict[str, Any]]:
        """Statistiques détaillées par équipe"""
        if self.predictions is None:
            return []
        
        stats = {}
        
        for _, row in self.predictions.iterrows():
            team = row['Team']
            
            if team not in stats:
                stats[team] = {
                    'team': team,
                    'matches': 0,
                    'wins': 0,
                    'avg_goals_for': 0,
                    'avg_goals_against': 0,
                    'avg_shots': 0,
                    'avg_shots_on_target': 0,
                    'win_probability': 0,
                    'home_record': {'W': 0, 'D': 0, 'L': 0},
                    'away_record': {'W': 0, 'D': 0, 'L': 0}
                }
            
            stats[team]['matches'] += 1
            stats[team]['avg_goals_for'] += row['GF']
            stats[team]['avg_goals_against'] += row['GA']
            stats[team]['avg_shots'] += row['Sh']
            stats[team]['avg_shots_on_target'] += row['SoT']
            stats[team]['win_probability'] += row['prob_win']
            
            if row['Result'] == 'W':
                stats[team]['wins'] += 1
            
            # Record domicile/extérieur
            venue_key = 'home_record' if row['Venue'] == 'Home' else 'away_record'
            stats[team][venue_key][row['Result']] += 1
        
        # Calculer moyennes
        for team in stats:
            n = stats[team]['matches']
            stats[team]['avg_goals_for'] = round(stats[team]['avg_goals_for'] / n, 2)
            stats[team]['avg_goals_against'] = round(stats[team]['avg_goals_against'] / n, 2)
            stats[team]['avg_shots'] = round(stats[team]['avg_shots'] / n, 1)
            stats[team]['avg_shots_on_target'] = round(stats[team]['avg_shots_on_target'] / n, 1)
            stats[team]['win_probability'] = round(stats[team]['win_probability'] / n * 100, 1)
            stats[team]['win_rate'] = round(stats[team]['wins'] / n * 100, 1)
        
        return list(stats.values())
    
    def get_upsets(self, min_confidence: float = 0.60) -> List[Dict[str, Any]]:
        """Trouve les surprises prédites (équipes underdog qui gagnent)"""
        if self.predictions is None:
            return []
        
        upsets = []
        
        for _, row in self.predictions.iterrows():
            # Définir underdog comme équipe à l'extérieur ou avec faible probabilité historique
            is_away = row['Venue'] == 'Away'
            is_underdog = row['win_rate_5'] < 0.4 if 'win_rate_5' in row else is_away
            
            if is_underdog and row['prob_win'] >= min_confidence:
                upsets.append({
                    'date': row['Date'].strftime('%Y-%m-%d'),
                    'team': row['Team'],
                    'opponent': row['Opponent'],
                    'venue': 'Away' if is_away else 'Home',
                    'confidence': float(row['prob_win'] * 100),
                    'actual_result': row['Result'],
                    'was_correct': bool(row['predicted'] == row['target']),
                    'type': 'Away upset' if is_away else 'Form upset'
                })
        
        upsets.sort(key=lambda x: x['confidence'], reverse=True)
        
        return upsets
    
    def get_model_performance(self) -> Dict[str, Any]:
        """Métriques de performance du modèle"""
        if self.predictions is None:
            return {}
        
        correct = (self.predictions['predicted'] == self.predictions['target']).sum()
        total = len(self.predictions)
        
        wins_predicted = (self.predictions['predicted'] == 1).sum()
        wins_actual = (self.predictions['target'] == 1).sum()
        wins_correct = ((self.predictions['predicted'] == 1) & 
                       (self.predictions['target'] == 1)).sum()
        
        return {
            'accuracy': round(self.accuracy * 100, 2),
            'total_predictions': int(total),
            'correct_predictions': int(correct),
            'wins_predicted': int(wins_predicted),
            'wins_actual': int(wins_actual),
            'wins_correct': int(wins_correct),
            'model_confidence': round(self.predictions['prob_win'].mean() * 100, 1),
            'top_features': self.feature_importance.head(5).to_dict('records')
        }


if __name__ == "__main__":
    # Test du modèle
    predictor = SerieAPredictor(
        model_path='SerieA_prediction_model_20251130_0147.pkl',
        matches_csv_path='SerieA.csv'
    )
    
    accuracy, precision = predictor.run_full_pipeline()
    print(f"\n✅ Pipeline terminé !")
    print(f"📊 Accuracy : {accuracy:.2%}")
    print(f"🎯 Precision : {precision:.2%}")
