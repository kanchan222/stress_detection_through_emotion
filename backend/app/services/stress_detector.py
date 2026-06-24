from typing import Dict, Any, List

class StressDetector:
    def __init__(self):
        self.weights = {
            'heart_rate': 0.25,
            'sleep_quality': 0.20,
            'anxiety_level': 0.30,
            'physical_activity': 0.15,
            'work_hours': 0.10
        }
    
    def calculate_stress_score(self, data: Dict[str, Any]) -> float:
        score = 0
        
        if data.get('heart_rate'):
            hr_score = self._calculate_heart_rate_score(data['heart_rate'])
            score += hr_score * self.weights['heart_rate']
        
        if data.get('sleep_quality'):
            sleep_score = (10 - data['sleep_quality']) / 10 * 100
            score += sleep_score * self.weights['sleep_quality']
        
        if data.get('anxiety_level'):
            anxiety_score = (data['anxiety_level'] / 10) * 100
            score += anxiety_score * self.weights['anxiety_level']
        
        if data.get('physical_activity'):
            activity_score = self._calculate_activity_score(data['physical_activity'])
            score += activity_score * self.weights['physical_activity']
        
        if data.get('work_hours'):
            work_score = self._calculate_work_hours_score(data['work_hours'])
            score += work_score * self.weights['work_hours']
        
        return round(min(max(score, 0), 100), 2)
    
    def determine_stress_level(self, score: float) -> str:
        if score < 25:
            return 'Low'
        elif score < 45:
            return 'Moderate'
        elif score < 65:
            return 'High'
        else:
            return 'Severe'
    
    def _calculate_heart_rate_score(self, heart_rate: int) -> float:
        if heart_rate < 60:
            return 20
        elif heart_rate < 80:
            return 30
        elif heart_rate < 100:
            return 55
        elif heart_rate < 120:
            return 75
        else:
            return 95
    
    def _calculate_activity_score(self, minutes: int) -> float:
        if minutes >= 60:
            return 10
        elif minutes >= 45:
            return 25
        elif minutes >= 30:
            return 40
        elif minutes >= 15:
            return 65
        else:
            return 85
    
    def _calculate_work_hours_score(self, hours: int) -> float:
        if hours <= 6:
            return 15
        elif hours <= 8:
            return 30
        elif hours <= 10:
            return 55
        elif hours <= 12:
            return 75
        else:
            return 90
    
    def generate_recommendations(self, stress_level: str, data: Dict[str, Any]) -> List[Dict[str, Any]]:
        recommendations = []
        
        if stress_level in ['High', 'Severe']:
            recommendations.append({
                'priority': 'high',
                'title': 'Consult a Mental Health Professional',
                'description': 'Your stress levels are significantly elevated. Please consider reaching out to a mental health professional for proper support and guidance.'
            })
        
        if data.get('sleep_quality', 10) < 6:
            recommendations.append({
                'priority': 'high',
                'title': 'Improve Sleep Quality',
                'description': 'Aim for 7-9 hours of quality sleep. Establish a consistent sleep schedule.'
            })
        
        if data.get('physical_activity', 0) < 30:
            recommendations.append({
                'priority': 'high',
                'title': 'Increase Physical Activity',
                'description': 'Aim for at least 30 minutes of moderate exercise daily.'
            })
        
        if data.get('work_hours', 0) > 10:
            recommendations.append({
                'priority': 'high',
                'title': 'Manage Work Hours',
                'description': 'Consider reducing work hours and taking regular breaks.'
            })
        
        if data.get('anxiety_level', 0) > 6:
            recommendations.append({
                'priority': 'high',
                'title': 'Practice Stress Management Techniques',
                'description': 'Try deep breathing exercises and meditation.'
            })
        
        recommendations.extend([
            {
                'priority': 'low',
                'title': 'Connect with Others',
                'description': 'Maintain social connections and talk with friends or family.'
            },
            {
                'priority': 'low',
                'title': 'Maintain Healthy Diet',
                'description': 'Eat balanced meals and stay hydrated.'
            }
        ])
        
        return recommendations[:5]