import cv2
import numpy as np
from collections import Counter
from typing import Dict, Any, Tuple, Optional
import os

class EmotionModel:
    """
    Emotion detection using OpenCV only - No TensorFlow required!
    Uses facial features to detect emotions
    """
    def __init__(self):
        self.emotions = ["angry", "disgust", "fear", "happy", "neutral", "sad", "surprise"]
        self.face_cascade = None
        self.eye_cascade = None
        self.smile_cascade = None
        self.prediction_history = []
        self.history_max_len = 10
        self._load_cascades()
        print("✅ Emotion Model initialized (OpenCV-only - No TensorFlow required)")
    
    def _load_cascades(self):
        """Load OpenCV cascades"""
        try:
            cascade_path = cv2.data.haarcascades
            
            self.face_cascade = cv2.CascadeClassifier(
                os.path.join(cascade_path, "haarcascade_frontalface_default.xml")
            )
            self.eye_cascade = cv2.CascadeClassifier(
                os.path.join(cascade_path, "haarcascade_eye.xml")
            )
            self.smile_cascade = cv2.CascadeClassifier(
                os.path.join(cascade_path, "haarcascade_smile.xml")
            )
            
            if self.face_cascade.empty():
                print("⚠️ Face cascade not loaded properly")
        except Exception as e:
            print(f"❌ Error loading cascades: {str(e)}")
            self.face_cascade = None
    
    def detect_emotion(self, frame: np.ndarray) -> Tuple[bool, Dict[str, Any]]:
        """
        Detect emotion using facial features (OpenCV only)
        """
        try:
            if frame is None or frame.size == 0:
                return False, {"error": "Invalid frame"}
            
            if self.face_cascade is None:
                return False, {"error": "Face cascade not loaded"}
            
            gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            
            # Detect faces
            faces = self.face_cascade.detectMultiScale(
                gray,
                scaleFactor=1.3,
                minNeighbors=5,
                minSize=(48, 48)
            )
            
            if len(faces) == 0:
                return False, {"error": "No face detected"}
            
            # Get largest face
            if len(faces) > 1:
                areas = [w * h for (x, y, w, h) in faces]
                largest_idx = np.argmax(areas)
                (x, y, w, h) = faces[largest_idx]
            else:
                (x, y, w, h) = faces[0]
            
            # Extract face ROI
            face_roi = gray[y:y+h, x:x+w]
            face_roi_color = frame[y:y+h, x:x+w]
            
            # Detect features
            eyes = self.eye_cascade.detectMultiScale(
                face_roi, 
                scaleFactor=1.1, 
                minNeighbors=5,
                minSize=(10, 10)
            )
            
            smiles = self.smile_cascade.detectMultiScale(
                face_roi,
                scaleFactor=1.8,
                minNeighbors=20,
                minSize=(20, 20)
            )
            
            # Analyze facial features
            features = self._analyze_features(face_roi, face_roi_color, eyes, smiles)
            
            # Determine emotion
            emotion = self._determine_emotion(features)
            confidence = features.get('confidence', 0.75)
            
            # Update history
            self.prediction_history.append(emotion)
            if len(self.prediction_history) > self.history_max_len:
                self.prediction_history = self.prediction_history[-self.history_max_len:]
            
            # Get smoothed emotion
            if len(self.prediction_history) > 0:
                smoothed_emotion = Counter(self.prediction_history).most_common(1)[0][0]
            else:
                smoothed_emotion = emotion
            
            # Determine stress
            stress_status = self._determine_stress(emotion)
            stress_score = self._calculate_stress_score(emotion, confidence)
            stress_level = self._determine_stress_level(stress_score)
            recommendation = self._get_recommendation(stress_status, emotion)
            
            result = {
                'emotion': emotion,
                'smoothed_emotion': smoothed_emotion,
                'confidence': confidence,
                'confidence_percent': round(confidence * 100, 2),
                'stress_status': stress_status,
                'stress_score': stress_score,
                'stress_level': stress_level,
                'recommendation': recommendation,
                'face_bbox': [int(x), int(y), int(w), int(h)],
                'features': features,
                'eyes_detected': len(eyes),
                'smile_detected': len(smiles) > 0,
                'all_emotions': self._calculate_all_emotions(features, emotion)
            }
            
            return True, result
            
        except Exception as e:
            print(f"❌ Error in detect_emotion: {str(e)}")
            return False, {"error": str(e)}
    
    def _analyze_features(self, face_roi, face_roi_color, eyes, smiles):
        """Analyze facial features"""
        features = {
            'eye_openness': 0.5,
            'mouth_openness': 0.3,
            'eyebrow_position': 0.0,
            'smile_detected': len(smiles) > 0,
            'eyes_detected': len(eyes) > 0,
            'face_symmetry': 0.9,
            'confidence': 0.75
        }
        
        h, w = face_roi.shape[:2]
        
        # Calculate eye openness
        if len(eyes) > 0:
            eye_areas = [ew * eh for (ex, ey, ew, eh) in eyes]
            avg_eye_area = sum(eye_areas) / len(eye_areas)
            face_area = h * w
            if face_area > 0:
                eye_ratio = avg_eye_area / face_area
                features['eye_openness'] = min(1.0, eye_ratio * 30)
        
        # Calculate mouth openness from smile
        if len(smiles) > 0:
            smile_areas = [sw * sh for (sx, sy, sw, sh) in smiles]
            avg_smile_area = sum(smile_areas) / len(smile_areas)
            face_area = h * w
            if face_area > 0:
                smile_ratio = avg_smile_area / face_area
                features['mouth_openness'] = min(0.8, smile_ratio * 25)
        
        # Calculate face symmetry
        if w > 20:
            mid_x = w // 2
            left_half = face_roi[:, :mid_x]
            right_half = face_roi[:, mid_x:mid_x + left_half.shape[1]]
            
            if left_half.size > 0 and right_half.size > 0:
                min_w = min(left_half.shape[1], right_half.shape[1])
                left_half = left_half[:, :min_w]
                right_half = right_half[:, :min_w]
                right_half_flipped = cv2.flip(right_half, 1)
                
                if len(left_half.shape) == 3:
                    left_half = cv2.cvtColor(left_half, cv2.COLOR_BGR2GRAY)
                    right_half_flipped = cv2.cvtColor(right_half_flipped, cv2.COLOR_BGR2GRAY)
                
                diff = cv2.absdiff(left_half, right_half_flipped)
                similarity = 1.0 - (np.mean(diff) / 255.0)
                features['face_symmetry'] = max(0.6, min(1.0, similarity))
        
        # Calculate eyebrow position
        if h > 20:
            eyebrow_region = face_roi[:int(h * 0.3), :]
            eye_region = face_roi[int(h * 0.3):int(h * 0.6), :]
            
            if eyebrow_region.size > 0 and eye_region.size > 0:
                eyebrow_intensity = np.mean(eyebrow_region)
                eye_intensity = np.mean(eye_region)
                if eye_intensity > 0:
                    intensity_diff = (eyebrow_intensity - eye_intensity) / 255.0
                    features['eyebrow_position'] = max(-1.0, min(1.0, intensity_diff * 3))
        
        # Adjust confidence based on feature detection quality
        if features['eyes_detected'] and features['smile_detected']:
            features['confidence'] = 0.85
        elif features['eyes_detected'] or features['smile_detected']:
            features['confidence'] = 0.75
        else:
            features['confidence'] = 0.60
        
        return features
    
    def _determine_emotion(self, features):
        """Determine emotion based on facial features"""
        eye_openness = features.get('eye_openness', 0.5)
        mouth_openness = features.get('mouth_openness', 0.3)
        eyebrow_position = features.get('eyebrow_position', 0)
        smile_detected = features.get('smile_detected', False)
        symmetry = features.get('face_symmetry', 0.9)
        
        # Happy - smile, relaxed eyes, relaxed brows
        if smile_detected and eye_openness > 0.3 and abs(eyebrow_position) < 0.3:
            return "happy"
        
        # Surprise - high eyebrows, wide eyes, open mouth
        if eyebrow_position > 0.4 and eye_openness > 0.6 and mouth_openness > 0.4:
            return "surprise"
        
        # Fear - high eyebrows, wide eyes, slight mouth open, asymmetry
        if eyebrow_position > 0.3 and eye_openness > 0.5 and mouth_openness > 0.3 and symmetry < 0.85:
            return "fear"
        
        # Sad - low eyebrows, closed eyes, no smile
        if not smile_detected and eye_openness < 0.3 and eyebrow_position < -0.2:
            return "sad"
        
        # Angry - low eyebrows, closed eyes, no smile, low symmetry
        if not smile_detected and eye_openness < 0.25 and eyebrow_position < -0.3 and symmetry < 0.85:
            return "angry"
        
        # Disgust - narrow eyes, no smile, low symmetry
        if eye_openness < 0.2 and not smile_detected and symmetry < 0.8:
            return "disgust"
        
        # Default to neutral
        return "neutral"
    
    def _determine_stress(self, emotion: str) -> str:
        """Determine if person is stressed based on emotion"""
        stressed_emotions = ["angry", "fear", "sad"]
        return "STRESSED" if emotion in stressed_emotions else "NOT STRESSED"
    
    def _determine_stress_level(self, score: float) -> str:
        """Determine stress level from score"""
        if score < 25:
            return 'Low'
        elif score < 45:
            return 'Moderate'
        elif score < 65:
            return 'High'
        else:
            return 'Severe'
    
    def _calculate_stress_score(self, emotion: str, confidence: float) -> float:
        """Calculate stress score based on emotion"""
        emotion_scores = {
            'angry': 80,
            'fear': 75,
            'sad': 65,
            'disgust': 55,
            'surprise': 40,
            'neutral': 25,
            'happy': 10
        }
        base_score = emotion_scores.get(emotion, 30)
        adjusted_score = base_score * confidence + 20 * (1 - confidence)
        return round(min(max(adjusted_score, 0), 100), 2)
    
    def _get_recommendation(self, stress_status: str, emotion: str) -> str:
        """Get recommendation based on stress and emotion"""
        if stress_status == "NOT STRESSED":
            return "Maintain your healthy routine. Continue practicing good habits!"
        
        recommendations = {
            "sad": "Talk to friends, listen to music, and take a short walk. Consider journaling your feelings.",
            "fear": "Practice deep breathing and relaxation exercises. Try the 4-7-8 breathing technique.",
            "angry": "Take a break and perform breathing exercises. Count to 10 before reacting.",
            "disgust": "Take a moment to reflect. Step away from the situation if needed.",
            "surprise": "Take a moment to process. Practice grounding techniques if overwhelmed."
        }
        return recommendations.get(emotion, "Take adequate rest and stay hydrated. Practice mindfulness.")
    
    def _calculate_all_emotions(self, features: Dict[str, Any], dominant_emotion: str) -> Dict[str, float]:
        """Calculate dynamic probabilities for all emotions based on facial features"""
        eye_openness = features.get('eye_openness', 0.5)
        mouth_openness = features.get('mouth_openness', 0.3)
        eyebrow_position = features.get('eyebrow_position', 0.0)
        smile_detected = features.get('smile_detected', False)
        symmetry = features.get('face_symmetry', 0.9)
        
        scores = {}
        
        # 1. Happy
        if smile_detected:
            scores['happy'] = 0.6 + 0.4 * (1.0 - min(1.0, abs(eyebrow_position)))
        else:
            scores['happy'] = 0.05
            
        # 2. Surprise
        surprise_val = (max(0.0, eyebrow_position) * 0.4 + 
                        eye_openness * 0.3 + 
                        mouth_openness * 0.3)
        scores['surprise'] = surprise_val
        
        # 3. Fear
        fear_val = (max(0.0, eyebrow_position) * 0.3 + 
                    eye_openness * 0.3 + 
                    mouth_openness * 0.2 + 
                    (1.0 - symmetry) * 0.2)
        scores['fear'] = fear_val
        
        # 4. Sad
        sad_val = (max(0.0, -eyebrow_position) * 0.4 + 
                   (1.0 - eye_openness) * 0.4 + 
                   (0.2 if not smile_detected else 0.0))
        scores['sad'] = sad_val
        
        # 5. Angry
        angry_val = (max(0.0, -eyebrow_position) * 0.4 + 
                     (1.0 - eye_openness) * 0.3 + 
                     (1.0 - symmetry) * 0.3)
        scores['angry'] = angry_val
        
        # 6. Disgust
        disgust_val = ((1.0 - eye_openness) * 0.4 + 
                       (1.0 - symmetry) * 0.4 + 
                       (0.2 if not smile_detected else 0.0))
        scores['disgust'] = disgust_val
        
        # 7. Neutral
        neutral_val = (0.5 - abs(eyebrow_position)) * 0.3 + (0.5 - abs(eye_openness - 0.5)) * 0.4 + (0.5 - abs(mouth_openness - 0.3)) * 0.3
        scores['neutral'] = max(0.1, neutral_val)
        
        # Boost dominant emotion
        if dominant_emotion in scores:
            scores[dominant_emotion] += 0.5
            
        for k in scores:
            scores[k] = max(0.01, scores[k])
            
        total = sum(scores.values())
        if total > 0:
            for k in scores:
                scores[k] = round(scores[k] / total, 3)
                
        return scores

    def get_all_emotion_details(self, all_emotions: Dict[str, float]) -> list:
        """Get detailed breakdown of all 7 emotions, including their individual stress levels and details"""
        details = []
        emotion_descriptions = {
            'happy': 'You appear to be in a positive, relaxed emotional state.',
            'sad': 'Sadness or low mood detected. You might be feeling down or reflective.',
            'angry': 'Anger or frustration detected.',
            'surprise': 'Surprise or sudden stimulation detected.',
            'fear': 'Fear or anxiety detected.',
            'disgust': 'Disgust or discomfort detected.',
            'neutral': 'Neutral emotional state detected. This indicates a calm, balanced state.'
        }
        
        for emotion in self.emotions:
            probability = all_emotions.get(emotion, 0.0)
            
            # Stress score and level for this emotion
            stress_score = self._calculate_stress_score(emotion, probability)
            stress_level = self._determine_stress_level(stress_score)
            
            details.append({
                'name': emotion,
                'label': emotion.capitalize(),
                'probability': probability,
                'probability_percent': round(probability * 100, 2),
                'stress_score': stress_score,
                'stress_level': stress_level,
                'icon': self.get_emotion_icon(emotion),
                'color': self.get_emotion_color(emotion),
                'description': emotion_descriptions.get(emotion, ''),
                'recommendation': self._get_recommendation('STRESSED' if emotion in ['angry', 'fear', 'sad'] else 'NOT STRESSED', emotion),
                'insights': self.get_emotion_insights(emotion, 'STRESSED' if emotion in ['angry', 'fear', 'sad'] else 'NOT STRESSED')
            })
            
        # Sort by probability descending
        details.sort(key=lambda x: x['probability'], reverse=True)
        return details
    
    def get_emotion_icon(self, emotion: str) -> str:
        """Get emoji icon for emotion"""
        icons = {
            'happy': '😊',
            'sad': '😢',
            'angry': '😠',
            'fear': '😨',
            'disgust': '🤢',
            'surprise': '😮',
            'neutral': '😐'
        }
        return icons.get(emotion, '❓')
    
    def get_emotion_color(self, emotion: str) -> str:
        """Get color for emotion"""
        colors = {
            'happy': '#4CAF50',
            'sad': '#2196F3',
            'angry': '#F44336',
            'fear': '#9C27B0',
            'disgust': '#795548',
            'surprise': '#FF9800',
            'neutral': '#9E9E9E'
        }
        return colors.get(emotion, '#9E9E9E')
    
    def get_emotion_insights(self, emotion: str, stress_status: str) -> list:
        """Get insights based on emotion and stress"""
        insights = {
            'happy': [
                "😊 You're in a positive emotional state!",
                "Your stress levels appear low. Keep up the good work!",
                "Share your positivity with others."
            ],
            'sad': [
                "💙 You might be feeling down.",
                "Consider talking to a friend or doing something you enjoy.",
                "This emotion is often associated with elevated stress."
            ],
            'angry': [
                "🔥 You appear frustrated.",
                "Try deep breathing or stepping away for a moment.",
                "Anger is a strong indicator of high stress."
            ],
            'fear': [
                "😨 You seem anxious.",
                "Practice grounding techniques to stay calm.",
                "Fear is a strong indicator of stress and anxiety."
            ],
            'surprise': [
                "🌟 Something caught your attention!",
                "Surprise can be positive or negative.",
                "Take a moment to process what happened."
            ],
            'disgust': [
                "🤔 You appear to dislike something.",
                "Take a moment to reflect on what's bothering you.",
                "Disgust can be related to stress and discomfort."
            ],
            'neutral': [
                "😐 You appear neutral and calm.",
                "Continue maintaining your balanced state.",
                "Practice mindfulness to stay centered."
            ]
        }
        return insights.get(emotion, ["No specific insights available."])
    
    def analyze_face(self, frame: np.ndarray) -> Dict[str, Any]:
        """Main entry point for emotion analysis"""
        success, result = self.detect_emotion(frame)
        
        if not success:
            return {
                'success': False,
                'error': result.get('error', 'Analysis failed'),
                'emotion': 'unknown',
                'stress_status': 'UNKNOWN',
                'stress_score': 0,
                'recommendation': 'Please ensure your face is clearly visible'
            }
        
        return {
            'success': True,
            'emotion': result['smoothed_emotion'],
            'confidence': result['confidence'],
            'confidence_percent': result['confidence_percent'],
            'stress_status': result['stress_status'],
            'stress_score': result['stress_score'],
            'stress_level': result['stress_level'],
            'recommendation': result['recommendation'],
            'face_bbox': result['face_bbox'],
            'eyes_detected': result.get('eyes_detected', 0),
            'smile_detected': result.get('smile_detected', False),
            'all_emotions': result.get('all_emotions', {}),
            'all_emotion_details': self.get_all_emotion_details(result.get('all_emotions', {}))
        }