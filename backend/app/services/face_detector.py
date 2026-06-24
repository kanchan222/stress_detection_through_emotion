import cv2
import numpy as np
from typing import Dict, Any, Tuple, Optional
import math
import os
import json

def convert_to_serializable(obj):
    """Convert numpy types to Python native types for JSON serialization"""
    if isinstance(obj, np.integer):
        return int(obj)
    elif isinstance(obj, np.floating):
        return float(obj)
    elif isinstance(obj, np.ndarray):
        return obj.tolist()
    elif isinstance(obj, dict):
        return {key: convert_to_serializable(value) for key, value in obj.items()}
    elif isinstance(obj, list):
        return [convert_to_serializable(item) for item in obj]
    else:
        return obj

class FaceDetector:
    def __init__(self):
        cascade_path = cv2.data.haarcascades
        
        self.face_cascade = cv2.CascadeClassifier(
            os.path.join(cascade_path, 'haarcascade_frontalface_default.xml')
        )
        self.eye_cascade = cv2.CascadeClassifier(
            os.path.join(cascade_path, 'haarcascade_eye.xml')
        )
        self.smile_cascade = cv2.CascadeClassifier(
            os.path.join(cascade_path, 'haarcascade_smile.xml')
        )
        self.profile_face_cascade = cv2.CascadeClassifier(
            os.path.join(cascade_path, 'haarcascade_profileface.xml')
        )
        
        print("✅ FaceDetector initialized with Emotion + Stress Detection")
    
    def detect_face(self, frame: np.ndarray) -> Tuple[bool, Dict[str, Any]]:
        """Detect face and extract features including emotions"""
        try:
            if frame is None or frame.size == 0:
                return False, {"error": "Invalid frame"}
            
            gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
            gray = cv2.equalizeHist(gray)
            
            faces = self.face_cascade.detectMultiScale(
                gray,
                scaleFactor=1.1,
                minNeighbors=5,
                minSize=(50, 50),
                flags=cv2.CASCADE_SCALE_IMAGE
            )
            
            if len(faces) == 0:
                faces = self.profile_face_cascade.detectMultiScale(
                    gray,
                    scaleFactor=1.1,
                    minNeighbors=5,
                    minSize=(50, 50)
                )
            
            if len(faces) == 0:
                return False, {"error": "No face detected"}
            
            if len(faces) > 1:
                areas = [w * h for (x, y, w, h) in faces]
                largest_idx = np.argmax(areas)
                (x, y, w, h) = faces[largest_idx]
            else:
                (x, y, w, h) = faces[0]
            
            face_roi = gray[y:y+h, x:x+w]
            face_roi_color = frame[y:y+h, x:x+w]
            
            if face_roi.size == 0:
                return False, {"error": "Invalid face region"}
            
            eyes = self.eye_cascade.detectMultiScale(
                face_roi,
                scaleFactor=1.1,
                minNeighbors=5,
                minSize=(15, 15)
            )
            
            smiles = self.smile_cascade.detectMultiScale(
                face_roi,
                scaleFactor=1.8,
                minNeighbors=20,
                minSize=(20, 20)
            )
            
            # Extract enhanced features
            features = self._extract_enhanced_features(
                frame, 
                (x, y, w, h), 
                eyes, 
                smiles,
                face_roi,
                face_roi_color
            )
            
            # Detect emotions
            emotions = self._detect_emotions(features)
            features['emotions'] = emotions
            
            # Calculate stress score with emotion context
            features['stress_score'] = self._calculate_stress_with_emotions(features, emotions)
            
            features = convert_to_serializable(features)
            
            return True, features
            
        except Exception as e:
            return False, {"error": str(e)}
    
    def _extract_enhanced_features(self, frame: np.ndarray, face_bbox: Tuple, 
                                   eyes: list, smiles: list, 
                                   face_roi: np.ndarray, face_roi_color: np.ndarray) -> Dict[str, Any]:
        """Extract detailed facial features for emotion detection"""
        (x, y, w, h) = face_bbox
        
        eye_aspect_ratio = self._calculate_eye_aspect_ratio(eyes, face_roi)
        mouth_aspect_ratio = self._calculate_mouth_aspect_ratio(smiles, face_roi)
        eyebrow_position = self._calculate_eyebrow_position(face_roi)
        facial_symmetry = self._calculate_symmetry(face_roi)
        eye_strain = self._calculate_eye_strain(eyes, face_roi)
        muscle_tension = self._calculate_muscle_tension(face_roi, smiles)
        mouth_width = self._calculate_mouth_width(face_roi, smiles)
        mouth_height = self._calculate_mouth_height(face_roi, smiles)
        eye_openness = self._calculate_eye_openness(eyes, face_roi)
        head_tilt = self._calculate_head_tilt_enhanced(face_roi)
        
        return {
            'eye_aspect_ratio': float(eye_aspect_ratio),
            'mouth_aspect_ratio': float(mouth_aspect_ratio),
            'eyebrow_position': float(eyebrow_position),
            'head_tilt': float(head_tilt),
            'facial_symmetry': float(facial_symmetry),
            'eye_strain': float(eye_strain),
            'muscle_tension': float(muscle_tension),
            'mouth_width': float(mouth_width),
            'mouth_height': float(mouth_height),
            'eye_openness': float(eye_openness),
            'face_confidence': 0.85,
            'face_bbox': [int(x), int(y), int(w), int(h)],
            'eyes_detected': int(len(eyes)),
            'smile_detected': bool(len(smiles) > 0)
        }
    
    def _detect_emotions(self, features: Dict[str, Any]) -> Dict[str, Any]:
        """Detect emotions based on facial features"""
        emotions = {}
        
        ear = features.get('eye_aspect_ratio', 0.25)
        mar = features.get('mouth_aspect_ratio', 0.35)
        brow = features.get('eyebrow_position', 0)
        symmetry = features.get('facial_symmetry', 0.9)
        eye_openness = features.get('eye_openness', 0.5)
        mouth_width = features.get('mouth_width', 0.5)
        smile_detected = features.get('smile_detected', False)
        muscle_tension = features.get('muscle_tension', 0)
        
        # HAPPY
        happy_score = 0.0
        if smile_detected:
            happy_score += 0.4
        if 0.4 < mar < 0.6:
            happy_score += 0.2
        if ear < 0.3:
            happy_score += 0.15
        if abs(brow) < 0.2:
            happy_score += 0.1
        if mouth_width > 0.5:
            happy_score += 0.15
        emotions['happy'] = min(happy_score, 1.0)
        
        # SAD
        sad_score = 0.0
        if not smile_detected:
            sad_score += 0.3
        if mar < 0.3:
            sad_score += 0.2
        if ear < 0.2:
            sad_score += 0.2
        if brow > 0.3:
            sad_score += 0.15
        if symmetry < 0.8:
            sad_score += 0.15
        emotions['sad'] = min(sad_score, 1.0)
        
        # ANGRY
        angry_score = 0.0
        if brow < -0.3:
            angry_score += 0.3
        if ear < 0.15:
            angry_score += 0.25
        if mar < 0.25:
            angry_score += 0.2
        if symmetry < 0.85:
            angry_score += 0.1
        if muscle_tension > 0.5:
            angry_score += 0.15
        emotions['angry'] = min(angry_score, 1.0)
        
        # SURPRISED
        surprised_score = 0.0
        if brow > 0.5:
            surprised_score += 0.3
        if ear > 0.35:
            surprised_score += 0.25
        if mar > 0.5:
            surprised_score += 0.25
        if eye_openness > 0.6:
            surprised_score += 0.2
        emotions['surprised'] = min(surprised_score, 1.0)
        
        # FEAR
        fear_score = 0.0
        if 0.3 < brow < 0.6:
            fear_score += 0.3
        if ear > 0.3:
            fear_score += 0.25
        if 0.35 < mar < 0.5:
            fear_score += 0.2
        if eye_openness > 0.5:
            fear_score += 0.15
        if muscle_tension > 0.3:
            fear_score += 0.1
        emotions['fear'] = min(fear_score, 1.0)
        
        # DISGUST
        disgust_score = 0.0
        if symmetry < 0.75:
            disgust_score += 0.3
        if mar < 0.2:
            disgust_score += 0.25
        if ear < 0.2:
            disgust_score += 0.2
        if brow > 0.2:
            disgust_score += 0.15
        if muscle_tension > 0.4:
            disgust_score += 0.1
        emotions['disgust'] = min(disgust_score, 1.0)
        
        # NEUTRAL
        neutral_score = 0.5
        max_emotion = max(emotions.values()) if emotions else 0
        if max_emotion > 0.5:
            neutral_score = 1.0 - max_emotion
        if abs(brow) < 0.15 and 0.25 < ear < 0.35 and 0.3 < mar < 0.45:
            neutral_score += 0.2
        emotions['neutral'] = min(neutral_score, 1.0)
        
        # Normalize
        total = sum(emotions.values())
        if total > 0:
            emotions = {k: v / total for k, v in emotions.items()}
        
        # Find dominant
        if emotions:
            dominant = max(emotions, key=emotions.get)
            emotions['dominant'] = dominant
            emotions['dominant_confidence'] = round(emotions[dominant], 3)
        
        return emotions
    
    def _calculate_stress_with_emotions(self, features: Dict[str, Any], emotions: Dict[str, float]) -> float:
        """Calculate stress score considering emotions"""
        stress_score = 0.0
        
        # Physical indicators
        stress_score += features.get('eye_strain', 0) * 0.25
        stress_score += features.get('muscle_tension', 0) * 0.20
        
        ear = features.get('eye_aspect_ratio', 0.25)
        if ear < 0.2:
            stress_score += 0.25
        elif ear < 0.25:
            stress_score += 0.15
        
        mar = features.get('mouth_aspect_ratio', 0.35)
        if mar > 0.5 or mar < 0.2:
            stress_score += 0.15
        
        # Emotion-based adjustment
        if emotions:
            if emotions.get('angry', 0) > 0.5:
                stress_score += 0.3 * emotions['angry']
            if emotions.get('fear', 0) > 0.5:
                stress_score += 0.25 * emotions['fear']
            if emotions.get('sad', 0) > 0.4 and emotions.get('happy', 0) < 0.3:
                stress_score += 0.2 * emotions['sad']
            if emotions.get('surprised', 0) > 0.4 and features.get('muscle_tension', 0) > 0.4:
                stress_score += 0.2 * emotions['surprised']
            if emotions.get('happy', 0) > 0.4:
                stress_score -= 0.2 * emotions['happy']
        
        return max(0, min(100, stress_score * 100))
    
    # Helper methods
    def _calculate_mouth_width(self, face_roi: np.ndarray, smiles: list) -> float:
        if len(smiles) == 0:
            return 0.3
        face_width = face_roi.shape[1] if face_roi.size > 0 else 100
        max_width = max([sw for (sx, sy, sw, sh) in smiles]) if smiles else 0
        return min(1.0, max_width / face_width)
    
    def _calculate_mouth_height(self, face_roi: np.ndarray, smiles: list) -> float:
        if len(smiles) == 0:
            return 0.2
        face_height = face_roi.shape[0] if face_roi.size > 0 else 100
        max_height = max([sh for (sx, sy, sw, sh) in smiles]) if smiles else 0
        return min(0.8, max_height / face_height)
    
    def _calculate_eye_openness(self, eyes: list, face_roi: np.ndarray) -> float:
        if len(eyes) == 0:
            return 0.4
        face_height = face_roi.shape[0] if face_roi.size > 0 else 100
        avg_height = sum([eh for (ex, ey, ew, eh) in eyes]) / len(eyes)
        return min(1.0, avg_height / face_height * 3)
    
    def _calculate_head_tilt_enhanced(self, face_roi: np.ndarray) -> float:
        if face_roi.size == 0:
            return 0.0
        h, w = face_roi.shape[:2]
        if w < 10:
            return 0.0
        mid_x = w // 2
        left_half = face_roi[:, :mid_x]
        right_half = face_roi[:, mid_x:]
        if left_half.size == 0 or right_half.size == 0:
            return 0.0
        min_w = min(left_half.shape[1], right_half.shape[1])
        left_half = left_half[:, :min_w]
        right_half = right_half[:, :min_w]
        left_intensity = np.mean(left_half)
        right_intensity = np.mean(right_half)
        intensity_diff = (right_intensity - left_intensity) / 255.0
        return max(-20.0, min(20.0, intensity_diff * 30))
    
    def _calculate_eye_aspect_ratio(self, eyes: list, face_roi: np.ndarray) -> float:
        if len(eyes) == 0:
            return 0.25
        face_area = face_roi.shape[0] * face_roi.shape[1]
        if face_area == 0:
            return 0.25
        total_eye_area = sum([ew * eh for (ex, ey, ew, eh) in eyes])
        avg_eye_area = total_eye_area / len(eyes) if len(eyes) > 0 else 0
        eye_ratio = avg_eye_area / face_area
        return float(max(0.1, min(0.45, eye_ratio * 18)))
    
    def _calculate_mouth_aspect_ratio(self, smiles: list, face_roi: np.ndarray) -> float:
        if len(smiles) == 0:
            return 0.35
        face_area = face_roi.shape[0] * face_roi.shape[1]
        if face_area == 0:
            return 0.35
        total_smile_area = sum([sw * sh for (sx, sy, sw, sh) in smiles])
        avg_smile_area = total_smile_area / len(smiles) if len(smiles) > 0 else 0
        smile_ratio = avg_smile_area / face_area
        return float(max(0.15, min(0.7, smile_ratio * 25)))
    
    def _calculate_eyebrow_position(self, face_roi: np.ndarray) -> float:
        if face_roi.size == 0:
            return 0.0
        h, w = face_roi.shape[:2]
        eyebrow_region = face_roi[:int(h * 0.3), :]
        eye_region = face_roi[int(h * 0.3):int(h * 0.6), :]
        if eyebrow_region.size == 0 or eye_region.size == 0:
            return 0.0
        eyebrow_intensity = np.mean(eyebrow_region)
        eye_intensity = np.mean(eye_region)
        intensity_diff = (eyebrow_intensity - eye_intensity) / 255.0
        return float(max(-1.0, min(1.0, intensity_diff * 2)))
    
    def _calculate_symmetry(self, face_roi: np.ndarray) -> float:
        if face_roi.size == 0:
            return 0.95
        h, w = face_roi.shape[:2]
        if w < 10:
            return 0.95
        mid_x = w // 2
        left_half = face_roi[:, :mid_x]
        right_half = face_roi[:, mid_x:mid_x + left_half.shape[1]]
        if left_half.size == 0 or right_half.size == 0:
            return 0.95
        min_w = min(left_half.shape[1], right_half.shape[1])
        left_half = left_half[:, :min_w]
        right_half = right_half[:, :min_w]
        right_half_flipped = cv2.flip(right_half, 1)
        if len(left_half.shape) == 3:
            left_half = cv2.cvtColor(left_half, cv2.COLOR_BGR2GRAY)
            right_half_flipped = cv2.cvtColor(right_half_flipped, cv2.COLOR_BGR2GRAY)
        diff = cv2.absdiff(left_half, right_half_flipped)
        similarity = 1.0 - (np.mean(diff) / 255.0)
        return float(max(0.5, min(1.0, similarity)))
    
    def _calculate_eye_strain(self, eyes: list, face_roi: np.ndarray) -> float:
        if len(eyes) == 0:
            return 0.5
        face_area = face_roi.shape[0] * face_roi.shape[1]
        if face_area == 0:
            return 0.5
        eye_sizes = [ew * eh for (ex, ey, ew, eh) in eyes]
        avg_eye_size = sum(eye_sizes) / len(eye_sizes) if eye_sizes else 0
        eye_to_face_ratio = avg_eye_size / face_area
        return float(max(0, min(1, 1 - (eye_to_face_ratio * 20))))
    
    def _calculate_muscle_tension(self, face_roi: np.ndarray, smiles: list) -> float:
        if face_roi.size == 0:
            return 0.5
        if len(smiles) == 0:
            tension = 0.7
        else:
            smile_areas = [sw * sh for (sx, sy, sw, sh) in smiles]
            if smile_areas:
                avg_smile_area = sum(smile_areas) / len(smile_areas)
                face_area = face_roi.shape[0] * face_roi.shape[1]
                smile_ratio = avg_smile_area / face_area
                tension = 0.3 if smile_ratio > 0.15 else 0.6
            else:
                tension = 0.5
        return float(min(1.0, tension))