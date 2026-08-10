import numpy as np
from typing import Dict, Any, List
from datetime import datetime, timezone
import json

class StressDetectorCamera:
    def __init__(self):
        # Emotion-based stress weights - emotions directly indicate stress
        self.emotion_stress_weights = {
            'angry': 0.9,      # High stress
            'fear': 0.85,       # High stress
            'sad': 0.7,         # Moderate-high stress
            'disgust': 0.6,     # Moderate stress
            'surprised': 0.4,   # Low-moderate stress (can be positive or negative)
            'neutral': 0.2,     # Low stress
            'happy': 0.05       # Very low stress (positive emotion)
        }
        
        # Facial feature weights (secondary indicators)
        self.feature_weights = {
            'eye_strain': 0.20,
            'muscle_tension': 0.25,
            'eye_aspect_ratio': 0.15,
            'mouth_aspect_ratio': 0.10,
            'eyebrow_position': 0.15,
            'facial_symmetry': 0.10,
            'head_tilt': 0.05
        }
        
        # Emotion color mapping for UI
        self.emotion_colors = {
            'happy': '#4CAF50',
            'sad': '#2196F3',
            'angry': '#F44336',
            'surprised': '#FF9800',
            'fear': '#9C27B0',
            'disgust': '#795548',
            'neutral': '#9E9E9E'
        }
        
        self.emotion_icons = {
            'happy': '😊',
            'sad': '😢',
            'angry': '😠',
            'surprised': '😮',
            'fear': '😨',
            'disgust': '🤢',
            'neutral': '😐'
        }
        
        self.emotion_descriptions = {
            'happy': 'You appear to be in a positive emotional state. This indicates low stress levels.',
            'sad': 'Sadness detected. This emotion is often associated with elevated stress levels.',
            'angry': 'Anger detected. This is a strong indicator of high stress and frustration.',
            'surprised': 'Surprise detected. This can indicate either positive or negative stimulation.',
            'fear': 'Fear detected. This is a strong indicator of high stress and anxiety.',
            'disgust': 'Disgust detected. This emotion indicates discomfort and can be stress-related.',
            'neutral': 'Neutral emotional state detected. This indicates a calm, balanced state.'
        }
    
    def calculate_stress_score_from_face(self, features: Dict[str, Any]) -> Dict[str, Any]:
        """
        Calculate stress score PRIMARILY from emotions, with facial features as secondary
        """
        # Get emotions data
        emotions = features.get('emotions', {})
        
        # Calculate stress from emotions (PRIMARY)
        emotion_stress_score = self._calculate_stress_from_emotions(emotions)
        
        # Calculate stress from facial features (SECONDARY)
        feature_stress_score = self._calculate_stress_from_features(features)
        
        # Combine scores: 70% emotion-based, 30% feature-based
        combined_score = (emotion_stress_score * 0.7) + (feature_stress_score * 0.3)
        
        # Add emotion context adjustment
        combined_score = self._apply_emotion_context(combined_score, emotions)
        
        stress_score = min(max(combined_score, 0), 100)
        stress_level = self._determine_stress_level(stress_score)
        
        # Get detailed emotion analysis
        emotion_analysis = self._analyze_emotions(emotions, stress_score)
        
        return {
            'stress_score': round(float(stress_score), 2),
            'stress_level': stress_level,
            'stress_breakdown': {
                'emotion_based': round(float(emotion_stress_score), 2),
                'feature_based': round(float(feature_stress_score), 2),
                'combined': round(float(stress_score), 2)
            },
            'emotions': emotions,
            'emotion_analysis': emotion_analysis,
            'raw_features': features,
            'timestamp': datetime.now(timezone.utc).isoformat(),
            'heart_rate': float(features.get('heart_rate', 72))
        }
    
    def _calculate_stress_from_emotions(self, emotions: Dict[str, Any]) -> float:
        """
        Calculate stress score based on detected emotions
        """
        if not emotions:
            return 30.0  # Default neutral stress
        
        stress_score = 0.0
        total_weight = 0.0
        
        for emotion, score in emotions.items():
            # Skip meta keys
            if emotion in ['dominant', 'dominant_confidence']:
                continue
            
            if emotion in self.emotion_stress_weights:
                weight = self.emotion_stress_weights[emotion]
                stress_score += score * weight * 100
                total_weight += score
        
        if total_weight > 0:
            stress_score = stress_score / total_weight
        else:
            stress_score = 30.0  # Default
        
        return min(max(stress_score, 0), 100)
    
    def _calculate_stress_from_features(self, features: Dict[str, Any]) -> float:
        """
        Calculate stress score from facial features (secondary)
        """
        stress_score = 0.0
        total_weight = 0.0
        
        for feature, weight in self.feature_weights.items():
            if feature in features and features[feature] is not None:
                value = float(features[feature])
                # Convert feature value to stress score (0-100)
                feature_score = self._feature_to_stress_score(feature, value)
                stress_score += feature_score * weight
                total_weight += weight
        
        if total_weight > 0:
            stress_score = stress_score / total_weight
        else:
            stress_score = 30.0
        
        return min(max(stress_score, 0), 100)
    
    def _feature_to_stress_score(self, feature: str, value: float) -> float:
        """
        Convert individual feature values to stress scores
        """
        if feature == 'eye_strain':
            return value * 100
        
        elif feature == 'muscle_tension':
            return value * 100
        
        elif feature == 'eye_aspect_ratio':
            # Lower EAR = more stress
            if value < 0.2:
                return 80
            elif value < 0.25:
                return 60
            elif value < 0.3:
                return 40
            else:
                return 20
        
        elif feature == 'mouth_aspect_ratio':
            # Extreme values = stress
            if value > 0.5 or value < 0.2:
                return 70
            elif value > 0.4 or value < 0.25:
                return 50
            else:
                return 30
        
        elif feature == 'eyebrow_position':
            # High or low eyebrows = stress
            if abs(value) > 0.6:
                return 70
            elif abs(value) > 0.4:
                return 50
            else:
                return 30
        
        elif feature == 'facial_symmetry':
            # Lower symmetry = stress
            if value < 0.75:
                return 70
            elif value < 0.85:
                return 50
            else:
                return 30
        
        elif feature == 'head_tilt':
            if abs(value) > 15:
                return 50
            else:
                return 30
        
        return 30
    
    def _apply_emotion_context(self, stress_score: float, emotions: Dict[str, Any]) -> float:
        """
        Apply emotional context to refine stress score
        """
        if not emotions:
            return stress_score
        
        # If happy is dominant, reduce stress
        if emotions.get('happy', 0) > 0.5:
            stress_score = stress_score * 0.6
        elif emotions.get('happy', 0) > 0.3:
            stress_score = stress_score * 0.8
        
        # If angry or fearful is dominant, increase stress
        if emotions.get('angry', 0) > 0.4:
            stress_score = stress_score * 1.3
        if emotions.get('fear', 0) > 0.4:
            stress_score = stress_score * 1.2
        
        # Mixed emotions indicate potential stress
        emotion_scores = {k: v for k, v in emotions.items() if k not in ['dominant', 'dominant_confidence']}
        if len(emotion_scores) > 2:
            # Check if multiple negative emotions are present
            negative_emotions = ['angry', 'fear', 'sad', 'disgust']
            negative_count = sum(1 for e in negative_emotions if emotions.get(e, 0) > 0.3)
            if negative_count >= 2:
                stress_score = stress_score * 1.15
        
        # If happy and sad are both present (mixed)
        if emotions.get('happy', 0) > 0.2 and emotions.get('sad', 0) > 0.2:
            stress_score = stress_score * 1.1
        
        return min(max(stress_score, 0), 100)
    
    def _determine_stress_level(self, score: float) -> str:
        """Determine stress level with more granular thresholds"""
        if score < 20:
            return 'Low'
        elif score < 40:
            return 'Moderate'
        elif score < 60:
            return 'High'
        else:
            return 'Severe'
    
    def _analyze_emotions(self, emotions: Dict[str, Any], stress_score: float) -> Dict[str, Any]:
        """
        Analyze emotions and provide detailed insights
        """
        if not emotions:
            return {
                'dominant': 'neutral',
                'confidence': 0,
                'all_emotions': {},
                'emotion_summary': 'No emotions detected',
                'insights': ['Unable to detect emotions'],
                'recommendations': [{'title': 'Try Again', 'description': 'Please ensure your face is clearly visible'}]
            }
        
        # Get dominant emotion
        dominant = emotions.get('dominant', 'neutral')
        confidence = emotions.get('dominant_confidence', 0)
        
        # Create emotion summary
        emotion_summary = self._generate_emotion_summary(dominant, confidence, stress_score)
        
        # Generate emotional insights
        insights = self._generate_emotional_insights(emotions, stress_score)
        
        # Generate recommendations based on emotions and stress
        recommendations = self._generate_emotional_recommendations(emotions, stress_score)
        
        return {
            'dominant': dominant,
            'dominant_icon': self.emotion_icons.get(dominant, '❓'),
            'dominant_color': self.emotion_colors.get(dominant, '#9E9E9E'),
            'dominant_description': self.emotion_descriptions.get(dominant, ''),
            'confidence': round(confidence, 3),
            'all_emotions': {k: round(v, 3) for k, v in emotions.items() if k not in ['dominant', 'dominant_confidence']},
            'emotion_summary': emotion_summary,
            'insights': insights,
            'recommendations': recommendations,
            'stress_indicator': self._get_stress_indicator(dominant, stress_score)
        }
    
    def _generate_emotion_summary(self, dominant: str, confidence: float, stress_score: float) -> str:
        """Generate a human-readable emotion summary with stress context"""
        summaries = {
            'happy': f"You appear happy! 😊 This indicates low stress levels. (Confidence: {confidence:.0%})",
            'sad': f"You look sad. 😢 This emotion is often associated with elevated stress. (Confidence: {confidence:.0%})",
            'angry': f"You seem angry. 😠 This is a strong indicator of high stress. (Confidence: {confidence:.0%})",
            'surprised': f"You look surprised! 😮 This can indicate either positive or negative stimulation. (Confidence: {confidence:.0%})",
            'fear': f"You appear fearful. 😨 This is a strong indicator of anxiety and stress. (Confidence: {confidence:.0%})",
            'disgust': f"You look disgusted. 🤢 This emotion indicates discomfort and potential stress. (Confidence: {confidence:.0%})",
            'neutral': f"You appear neutral. 😐 This indicates a calm, balanced state. (Confidence: {confidence:.0%})"
        }
        
        base_summary = summaries.get(dominant, f"Emotion: {dominant}")
        
        # Add stress context
        if stress_score < 20:
            stress_context = " Your stress levels appear low."
        elif stress_score < 40:
            stress_context = " Your stress levels are moderate."
        elif stress_score < 60:
            stress_context = " Your stress levels are elevated."
        else:
            stress_context = " Your stress levels are significantly elevated. Consider stress-reduction techniques."
        
        return base_summary + stress_context
    
    def _generate_emotional_insights(self, emotions: Dict[str, float], stress_score: float) -> List[str]:
        """Generate insights based on emotional profile and stress"""
        insights = []
        
        # Filter out meta keys
        emotion_scores = {k: v for k, v in emotions.items() if k not in ['dominant', 'dominant_confidence']}
        
        if not emotion_scores:
            return ["No emotional data available"]
        
        # Sort emotions by score
        sorted_emotions = sorted(emotion_scores.items(), key=lambda x: x[1], reverse=True)
        
        # Get top emotions
        top_emotions = sorted_emotions[:2]
        
        # Generate insights based on dominant emotions
        if len(top_emotions) > 0:
            top = top_emotions[0]
            
            if top[0] == 'happy' and top[1] > 0.5:
                insights.append("😊 You're in a positive emotional state - this is great for your well-being!")
            elif top[0] == 'sad' and top[1] > 0.4:
                insights.append("💙 You might be feeling down. Consider talking to someone or taking a break.")
            elif top[0] == 'angry' and top[1] > 0.4:
                insights.append("🔥 You appear frustrated. Try deep breathing or stepping away for a moment.")
            elif top[0] == 'surprised' and top[1] > 0.4:
                insights.append("🌟 Something caught your attention! Stay curious and engaged.")
            elif top[0] == 'fear' and top[1] > 0.3:
                insights.append("😨 You seem anxious. Practice grounding techniques to stay calm.")
            elif top[0] == 'disgust' and top[1] > 0.3:
                insights.append("🤔 You appear to dislike something. Take a moment to reflect on it.")
        
        # Multi-emotion insights
        if len(top_emotions) > 1 and top_emotions[1][1] > 0.3:
            insights.append(f"Mixed emotions detected: {top_emotions[0][0]} and {top_emotions[1][0]}")
        
        # Stress-based insights
        if stress_score > 60:
            insights.append("⚠️ High stress detected based on your emotions. Consider stress-reduction techniques.")
        elif stress_score > 40:
            insights.append("📊 Moderate stress detected. Practice mindfulness or take a short break.")
        else:
            insights.append("✅ Low stress detected. Continue maintaining your current healthy habits.")
        
        return insights
    
    def _generate_emotional_recommendations(self, emotions: Dict[str, float], stress_score: float) -> List[Dict[str, str]]:
        """Generate recommendations based on detected emotions and stress"""
        recommendations = []
        
        emotion_scores = {k: v for k, v in emotions.items() if k not in ['dominant', 'dominant_confidence']}
        
        # Happy - reinforce positive state
        if emotions.get('happy', 0) > 0.5:
            recommendations.append({
                "title": "✨ Stay Positive!",
                "description": "You're in a great mood. Share your positivity with others and enjoy this moment!"
            })
        
        # Sad - need uplifting
        if emotions.get('sad', 0) > 0.4:
            recommendations.append({
                "title": "💙 Lift Your Spirits",
                "description": "Try listening to uplifting music, talking to a friend, or doing something you enjoy."
            })
        
        # Angry - need calming
        if emotions.get('angry', 0) > 0.4:
            recommendations.append({
                "title": "🧘 Practice Calming Techniques",
                "description": "Take deep breaths. Count to 10. Step away from the situation if possible."
            })
        
        # Fear/Anxious - need grounding
        if emotions.get('fear', 0) > 0.3:
            recommendations.append({
                "title": "🌱 Grounding Exercise",
                "description": "Try the 5-4-3-2-1 technique: Name 5 things you see, 4 you feel, 3 you hear, 2 you smell, 1 you taste."
            })
        
        # Stress-based recommendations
        if stress_score > 60:
            recommendations.append({
                "title": "🚨 Immediate Stress Relief",
                "description": "Take a 5-minute break. Practice deep breathing (4-7-8 technique: inhale 4s, hold 7s, exhale 8s)."
            })
            recommendations.append({
                "title": "🧠 Mindfulness Practice",
                "description": "Try guided meditation or progressive muscle relaxation for 10 minutes."
            })
        elif stress_score > 40:
            recommendations.append({
                "title": "🌿 Manage Stress",
                "description": "Take a short walk, stay hydrated, and practice mindfulness throughout your day."
            })
        else:
            recommendations.append({
                "title": "🌟 Maintain Wellness",
                "description": "Continue your healthy habits. Regular exercise, good sleep, and social connections are important."
            })
        
        # General recommendations
        if not recommendations:
            recommendations.append({
                "title": "🧘 Stay Mindful",
                "description": "Practice mindfulness to maintain emotional balance and reduce stress."
            })
        
        return recommendations[:4]  # Return top 4 recommendations
    
    def _get_stress_indicator(self, dominant: str, stress_score: float) -> str:
        """Get stress indicator based on dominant emotion and stress score"""
        if stress_score > 60:
            return "High Stress ⚠️"
        elif stress_score > 40:
            return "Moderate Stress 📊"
        else:
            return "Low Stress ✅"
    
    # Legacy methods for backward compatibility
    def analyze_expression(self, features: Dict[str, Any]) -> Dict[str, Any]:
        """Legacy method for backward compatibility"""
        expression_analysis = {
            'stress_indicators': [],
            'confidence': 0.0
        }
        
        indicators = []
        
        # Stress indicators from features
        ear = float(features.get('eye_aspect_ratio', 0.28))
        if ear < 0.20:
            indicators.append({
                'type': 'eye_strain',
                'severity': 'high',
                'description': 'Eyes appear strained or fatigued'
            })
        elif ear < 0.24:
            indicators.append({
                'type': 'eye_strain',
                'severity': 'medium',
                'description': 'Slight eye strain detected'
            })
        
        mar = float(features.get('mouth_aspect_ratio', 0.35))
        if mar > 0.55:
            indicators.append({
                'type': 'jaw_tension',
                'severity': 'high',
                'description': 'Jaw appears tense (possible clenching)'
            })
        elif mar > 0.45:
            indicators.append({
                'type': 'jaw_tension',
                'severity': 'medium',
                'description': 'Some jaw tension detected'
            })
        
        expression_analysis['stress_indicators'] = indicators
        expression_analysis['confidence'] = 0.7 if indicators else 0.3
        
        return expression_analysis
    
    def generate_recommendations(self, stress_level: str, features: Dict[str, Any]) -> List[Dict[str, Any]]:
        """Generate personalized recommendations including emotional context"""
        recommendations = []
        
        # Eye strain recommendations
        ear = float(features.get('eye_aspect_ratio', 0.28))
        if ear < 0.24:
            recommendations.append({
                'priority': 'high',
                'title': '👁️ Rest Your Eyes',
                'description': 'Your eyes appear strained. Follow the 20-20-20 rule: Every 20 minutes, look at something 20 feet away for 20 seconds.'
            })
        
        # Jaw tension
        mar = float(features.get('mouth_aspect_ratio', 0.35))
        if mar > 0.45:
            recommendations.append({
                'priority': 'high',
                'title': '😌 Release Jaw Tension',
                'description': 'Practice jaw relaxation: Gently massage your jaw, and practice opening your mouth wide and closing it slowly.'
            })
        
        # Emotion-based recommendations
        emotions = features.get('emotions', {})
        if emotions:
            emotion_recs = self._generate_emotional_recommendations(emotions, 0)  # Stress score not needed here
            for rec in emotion_recs:
                recommendations.append({
                    'priority': 'medium',
                    'title': rec['title'],
                    'description': rec['description']
                })
        
        # General stress recommendations
        if stress_level in ['High', 'Severe']:
            recommendations.append({
                'priority': 'high',
                'title': '🧘 Take a Break',
                'description': 'Your stress indicators are elevated. Take a 5-minute break and practice deep breathing (4-7-8 technique).'
            })
            recommendations.append({
                'priority': 'high',
                'title': '🌿 Practice Mindfulness',
                'description': 'Try guided meditation or deep breathing exercises for 5-10 minutes.'
            })
        elif stress_level == 'Moderate':
            recommendations.append({
                'priority': 'medium',
                'title': '💪 Stress Management',
                'description': 'Practice progressive muscle relaxation or take a short walk to reduce stress.'
            })
            recommendations.append({
                'priority': 'medium',
                'title': '💧 Stay Hydrated',
                'description': 'Dehydration can increase stress. Drink a glass of water and take a brief walk.'
            })
        else:
            recommendations.append({
                'priority': 'low',
                'title': '🌟 Maintain Healthy Habits',
                'description': 'Continue maintaining good posture, staying hydrated, and taking regular breaks.'
            })
        
        return recommendations[:6]  # Return top 6 recommendations