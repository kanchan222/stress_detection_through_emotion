from flask import Blueprint, request, jsonify
from flask_jwt_extended import (
    create_access_token, 
    jwt_required, 
    get_jwt_identity
)
from .models import db, User, StressAssessment, StressRecommendation
from .services.stress_detector import StressDetector
from .services.stress_detector_camera import StressDetectorCamera
from .services.validators import validate_assessment_data
from .services.face_detector import FaceDetector
from .services.emotion_model import EmotionModel
from collections import Counter
import json
import base64
import cv2
import numpy as np
from datetime import datetime

api_bp = Blueprint('api', __name__)
stress_detector = StressDetector()
stress_detector_camera = StressDetectorCamera()
face_detector = FaceDetector()

# Initialize your emotion model
emotion_model = EmotionModel()

# ============ AUTHENTICATION ROUTES ============

@api_bp.route('/register', methods=['POST'])
def register():
    try:
        data = request.get_json()
        print(f"📝 Registration attempt: {data.get('email') if data else 'No data'}")
        
        if not data:
            return jsonify({'success': False, 'error': 'No data provided'}), 400
        
        required_fields = ['username', 'email', 'password']
        for field in required_fields:
            if field not in data:
                return jsonify({'success': False, 'error': f'Missing required field: {field}'}), 400
        
        username = data['username'].strip()
        email = data['email'].lower().strip()
        password = data['password']
        
        if len(password) < 6:
            return jsonify({'success': False, 'error': 'Password must be at least 6 characters'}), 400
        
        if User.query.filter_by(email=email).first():
            return jsonify({'success': False, 'error': 'Email already registered'}), 400
        
        if User.query.filter_by(username=username).first():
            return jsonify({'success': False, 'error': 'Username already taken'}), 400
        
        user = User(username=username, email=email)
        user.set_password(password)
        
        db.session.add(user)
        db.session.commit()
        
        print(f"✅ User registered: {username} - {email}")
        
        return jsonify({
            'success': True, 
            'data': {'user_id': user.id}, 
            'message': 'User registered successfully'
        }), 201
        
    except Exception as e:
        db.session.rollback()
        print(f"❌ Registration error: {str(e)}")
        return jsonify({'success': False, 'error': str(e)}), 500


@api_bp.route('/login', methods=['POST'])
def login():
    try:
        data = request.get_json()
        print(f"🔐 Login attempt: {data.get('email') if data else 'No data'}")
        
        if not data or 'email' not in data or 'password' not in data:
            return jsonify({'success': False, 'error': 'Email and password required'}), 400
        
        email = data['email'].lower()
        password = data['password']
        
        user = User.query.filter_by(email=email).first()
        
        if not user:
            print(f"❌ User not found: {email}")
            return jsonify({'success': False, 'error': 'Invalid email or password'}), 401
        
        if not user.check_password(password):
            print(f"❌ Invalid password for: {email}")
            return jsonify({'success': False, 'error': 'Invalid email or password'}), 401
        
        access_token = create_access_token(identity=str(user.id))
        print(f"✅ Login successful: {user.username}")
        
        return jsonify({
            'success': True,
            'data': {
                'access_token': access_token,
                'user': user.to_dict()
            },
            'message': 'Login successful'
        }), 200
        
    except Exception as e:
        print(f"❌ Login error: {str(e)}")
        return jsonify({'success': False, 'error': str(e)}), 500


# ============ USER ROUTES ============

@api_bp.route('/user', methods=['GET'])
@jwt_required()
def get_user():
    try:
        user_id = int(get_jwt_identity())
        user = User.query.get(user_id)
        
        if not user:
            return jsonify({'success': False, 'error': 'User not found'}), 404
        
        return jsonify({'success': True, 'data': {'user': user.to_dict()}}), 200
        
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


# ============ ASSESSMENT ROUTES ============

@api_bp.route('/assess', methods=['POST'])
@jwt_required()
def assess_stress():
    try:
        data = request.get_json()
        
        validation_result = validate_assessment_data(data)
        if not validation_result['valid']:
            return jsonify({'success': False, 'error': validation_result['error']}), 400
        
        stress_score = stress_detector.calculate_stress_score(data)
        stress_level = stress_detector.determine_stress_level(stress_score)
        
        user_id = int(get_jwt_identity())
        
        assessment = StressAssessment(
            user_id=user_id,
            score=stress_score,
            stress_level=stress_level,
            heart_rate=data.get('heart_rate'),
            sleep_quality=data.get('sleep_quality'),
            anxiety_level=data.get('anxiety_level'),
            physical_activity=data.get('physical_activity'),
            work_hours=data.get('work_hours'),
            stress_factors=data.get('stress_factors', ''),
            assessment_type='manual'
        )
        
        db.session.add(assessment)
        db.session.flush()
        
        recommendations = stress_detector.generate_recommendations(stress_level, data)
        
        for rec in recommendations:
            recommendation = StressRecommendation(
                assessment_id=assessment.id,
                priority=rec['priority'],
                title=rec['title'],
                description=rec['description']
            )
            db.session.add(recommendation)
        
        db.session.commit()
        
        return jsonify({
            'success': True,
            'data': {
                'assessment_id': assessment.id,
                'stress_score': stress_score,
                'stress_level': stress_level,
                'recommendations': recommendations
            },
            'message': 'Assessment completed successfully'
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 500


@api_bp.route('/history', methods=['GET'])
@jwt_required()
def get_history():
    try:
        user_id = int(get_jwt_identity())
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 10, type=int)
        
        paginated = StressAssessment.query.filter_by(user_id=user_id)\
            .order_by(StressAssessment.created_at.desc())\
            .paginate(page=page, per_page=per_page, error_out=False)
        
        return jsonify({
            'success': True,
            'data': {
                'assessments': [assessment.to_dict() for assessment in paginated.items],
                'total': paginated.total,
                'page': paginated.page,
                'pages': paginated.pages,
                'per_page': paginated.per_page
            }
        }), 200
        
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@api_bp.route('/stats', methods=['GET'])
@jwt_required()
def get_statistics():
    try:
        user_id = int(get_jwt_identity())
        assessments = StressAssessment.query.filter_by(user_id=user_id)\
            .order_by(StressAssessment.created_at.desc()).all()
        
        if not assessments:
            return jsonify({
                'success': True,
                'data': {
                    'total_assessments': 0,
                    'message': 'No assessment data available'
                }
            }), 200
        
        scores = [a.score for a in assessments]
        avg_score = sum(scores) / len(scores)
        
        stress_levels = {}
        for a in assessments:
            stress_levels[a.stress_level] = stress_levels.get(a.stress_level, 0) + 1
            
        # Calculate total stress count and emotion frequencies
        emotion_counts = {}
        total_stress_count = 0
        for a in assessments:
            if a.stress_level in ['High', 'Severe']:
                total_stress_count += 1
            if a.stress_factors:
                try:
                    factors = json.loads(a.stress_factors)
                    emotion = factors.get('dominant_emotion') or factors.get('emotion')
                    if emotion:
                        if emotion == 'surprised':
                            emotion = 'surprise'
                        emotion_counts[emotion] = emotion_counts.get(emotion, 0) + 1
                except Exception:
                    pass
                    
        # Daily / Weekly / Monthly Reports
        from datetime import datetime, timedelta
        import calendar
        now = datetime.utcnow()
        
        # Daily averages (last 7 days)
        daily_reports = []
        for i in range(6, -1, -1):
            day_start = (now - timedelta(days=i)).replace(hour=0, minute=0, second=0, microsecond=0)
            day_end = day_start + timedelta(days=1)
            day_assessments = [a.score for a in assessments if day_start <= a.created_at < day_end]
            avg = round(sum(day_assessments) / len(day_assessments), 2) if day_assessments else 0.0
            daily_reports.append({
                'label': day_start.strftime('%a'),
                'average': avg,
                'count': len(day_assessments)
            })
            
        # Weekly averages (last 4 weeks)
        weekly_reports = []
        for i in range(3, -1, -1):
            week_start = (now - timedelta(weeks=i)).replace(hour=0, minute=0, second=0, microsecond=0) - timedelta(days=now.weekday())
            week_end = week_start + timedelta(weeks=1)
            week_assessments = [a.score for a in assessments if week_start <= a.created_at < week_end]
            avg = round(sum(week_assessments) / len(week_assessments), 2) if week_assessments else 0.0
            weekly_reports.append({
                'label': f"Week -{i}" if i > 0 else "This Week",
                'average': avg,
                'count': len(week_assessments)
            })
            
        # Monthly averages (last 6 months)
        monthly_reports = []
        for i in range(5, -1, -1):
            month_num = (now.month - i - 1) % 12 + 1
            year = now.year - 1 if now.month - i <= 0 else now.year
            month_assessments = [a.score for a in assessments if a.created_at.month == month_num and a.created_at.year == year]
            avg = round(sum(month_assessments) / len(month_assessments), 2) if month_assessments else 0.0
            monthly_reports.append({
                'label': calendar.month_abbr[month_num],
                'average': avg,
                'count': len(month_assessments)
            })
        
        latest = assessments[0]
        
        return jsonify({
            'success': True,
            'data': {
                'total_assessments': len(assessments),
                'average_score': round(avg_score, 2),
                'current_stress_level': latest.stress_level,
                'latest_score': latest.score,
                'stress_level_distribution': stress_levels,
                'total_stress_count': total_stress_count,
                'emotion_frequencies': emotion_counts,
                'reports': {
                    'daily': daily_reports,
                    'weekly': weekly_reports,
                    'monthly': monthly_reports
                }
            }
        }), 200
        
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


@api_bp.route('/recent', methods=['GET'])
@jwt_required()
def get_recent_assessments():
    try:
        user_id = int(get_jwt_identity())
        limit = request.args.get('limit', 5, type=int)
        
        assessments = StressAssessment.query.filter_by(user_id=user_id)\
            .order_by(StressAssessment.created_at.desc())\
            .limit(limit).all()
        
        return jsonify({
            'success': True,
            'data': {
                'assessments': [assessment.to_dict() for assessment in assessments]
            }
        }), 200
        
    except Exception as e:
        return jsonify({'success': False, 'error': str(e)}), 500


# ============ CAMERA ASSESSMENT ENDPOINTS ============

@api_bp.route('/detect-stress-camera', methods=['POST'])
@jwt_required()
def detect_stress_camera():
    """
    Camera endpoint using OpenCV-based emotion detection
    """
    try:
        data = request.get_json()
        
        if 'image' not in data:
            return jsonify({'success': False, 'error': 'No image provided'}), 400
        
        # Decode base64 image
        image_data = data['image']
        if not isinstance(image_data, str) or not image_data.strip():
            return jsonify({'success': False, 'error': 'Invalid image payload'}), 400

        if ',' in image_data:
            image_data = image_data.split(',')[1]

        try:
            img_bytes = base64.b64decode(image_data, validate=True)
        except Exception:
            return jsonify({'success': False, 'error': 'Invalid base64 image data'}), 400
        nparr = np.frombuffer(img_bytes, np.uint8)
        frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        if frame is None:
            return jsonify({'success': False, 'error': 'Invalid image data'}), 400
        
        # Analyze with emotion model
        result = emotion_model.analyze_face(frame)
        
        if not result['success']:
            return jsonify({'success': False, 'error': result.get('error', 'No face detected')}), 400
        
        # Save assessment to database
        user_id = int(get_jwt_identity())
        
        assessment = StressAssessment(
            user_id=user_id,
            score=result['stress_score'],
            stress_level=result['stress_level'],
            heart_rate=75,
            sleep_quality=None,
            anxiety_level=int(result['stress_score'] / 10),
            physical_activity=None,
            work_hours=None,
            stress_factors=json.dumps({
                'camera_analysis': True,
                'emotion': result['emotion'],
                'confidence': result['confidence'],
                'stress_status': result['stress_status']
            }),
            assessment_type='camera'
        )
        
        db.session.add(assessment)
        db.session.commit()
        
        # Get emotion icon and color
        emotion_icon = emotion_model.get_emotion_icon(result['emotion'])
        emotion_color = emotion_model.get_emotion_color(result['emotion'])
        emotion_insights = emotion_model.get_emotion_insights(result['emotion'], result['stress_status'])
        
        # Prepare response with emotion data for frontend
        response_data = {
            'assessment_id': assessment.id,
            'stress_score': result['stress_score'],
            'stress_level': result['stress_level'],
            'stress_status': result['stress_status'],
            'emotion': result['emotion'],
            'confidence': result['confidence'],
            'confidence_percent': result['confidence_percent'],
            'recommendation': result['recommendation'],
            'face_bbox': result.get('face_bbox', []),
            'eyes_detected': result.get('eyes_detected', 0),
            'smile_detected': result.get('smile_detected', False),
            # Emotion data for frontend
            'emotions': {
                'all': result.get('all_emotions', {}),
                'dominant': result['emotion'],
                'dominant_icon': emotion_icon,
                'dominant_color': emotion_color,
                'confidence': result['confidence'],
                'summary': f"Detected emotion: {result['emotion']}. Confidence: {result['confidence_percent']}%",
                'insights': emotion_insights,
                'emotional_recommendations': [
                    {'title': 'Based on your emotion', 'description': result['recommendation']}
                ],
                'all_details': result.get('all_emotion_details', [])
            },
            'expression_analysis': {
                'stress_indicators': [
                    {'type': 'emotion_based', 'severity': 'medium', 'description': f'Detected emotion: {result["emotion"]}'}
                ]
            },
            'metric_scores': {
                'emotion_based': result['stress_score'],
                'feature_based': result['stress_score'] * 0.7
            },
            'recommendations': [
                {'priority': 'high', 'title': 'Emotion-Based Recommendation', 'description': result['recommendation']}
            ]
        }
        
        return jsonify({
            'success': True,
            'data': response_data
        }), 200
        
    except Exception as e:
        db.session.rollback()
        print(f"❌ Error in detect_stress_camera: {str(e)}")
        return jsonify({'success': False, 'error': str(e)}), 500


@api_bp.route('/detect-stress-stream', methods=['POST'])
@jwt_required()
def detect_stress_stream():
    """
    Stream endpoint using OpenCV-based emotion detection
    """
    try:
        data = request.get_json()
        
        if 'frames' not in data or not data['frames']:
            return jsonify({'success': False, 'error': 'No frames provided'}), 400
        
        frames_data = data['frames']
        processed_frames = []
        all_results = []
        
        for frame_data in frames_data[:10]:
            if not isinstance(frame_data, str) or not frame_data.strip():
                processed_frames.append({
                    'success': False,
                    'error': 'Invalid frame data'
                })
                continue

            if ',' in frame_data:
                frame_data = frame_data.split(',')[1]

            try:
                img_bytes = base64.b64decode(frame_data, validate=True)
            except Exception:
                processed_frames.append({
                    'success': False,
                    'error': 'Invalid base64 frame data'
                })
                continue
            nparr = np.frombuffer(img_bytes, np.uint8)
            frame = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
            
            if frame is not None:
                result = emotion_model.analyze_face(frame)
                if result['success']:
                    all_results.append(result)
                    processed_frames.append({
                        'success': True,
                        'emotion': result['emotion'],
                        'stress_score': result['stress_score']
                    })
                else:
                    processed_frames.append({
                        'success': False,
                        'error': 'No face in frame'
                    })
        
        if not all_results:
            return jsonify({'success': False, 'error': 'No face detected in any frame'}), 400
        
        # Aggregate results
        avg_stress_score = sum(r['stress_score'] for r in all_results) / len(all_results)
        avg_stress_level = emotion_model._determine_stress_level(avg_stress_score)
        
        # Get most common emotion
        emotions = [r['emotion'] for r in all_results]
        most_common_emotion = Counter(emotions).most_common(1)[0][0]

        # Aggregate all_emotions
        all_emotions_sums = {e: 0.0 for e in emotion_model.emotions}
        valid_frames_count = 0
        for r in all_results:
            if 'all_emotions' in r and r['all_emotions']:
                for e, prob in r['all_emotions'].items():
                    all_emotions_sums[e] = all_emotions_sums.get(e, 0.0) + prob
                valid_frames_count += 1
                
        avg_all_emotions = {}
        if valid_frames_count > 0:
            for e, val in all_emotions_sums.items():
                avg_all_emotions[e] = round(val / valid_frames_count, 3)
        else:
            avg_all_emotions = {e: 0.0 for e in emotion_model.emotions}
            avg_all_emotions[most_common_emotion] = 1.0
        
        # Get stress status
        stressed_emotions = ["angry", "fear", "sad"]
        stress_status = "STRESSED" if most_common_emotion in stressed_emotions else "NOT STRESSED"
        
        # Get recommendation
        recommendation = emotion_model._get_recommendation(stress_status, most_common_emotion)
        
        # Save assessment
        user_id = int(get_jwt_identity())
        
        assessment = StressAssessment(
            user_id=user_id,
            score=avg_stress_score,
            stress_level=avg_stress_level,
            heart_rate=75,
            sleep_quality=None,
            anxiety_level=int(avg_stress_score / 10),
            physical_activity=None,
            work_hours=None,
            stress_factors=json.dumps({
                'camera_analysis': True,
                'stream_analysis': True,
                'frame_count': len(processed_frames),
                'dominant_emotion': most_common_emotion,
                'avg_stress_score': avg_stress_score,
                'stress_status': stress_status
            }),
            assessment_type='stream'
        )
        
        db.session.add(assessment)
        db.session.commit()
        
        # Get emotion icon and color for dominant emotion
        emotion_icon = emotion_model.get_emotion_icon(most_common_emotion)
        emotion_color = emotion_model.get_emotion_color(most_common_emotion)
        emotion_insights = emotion_model.get_emotion_insights(most_common_emotion, stress_status)
        
        return jsonify({
            'success': True,
            'data': {
                'assessment_id': assessment.id,
                'stress_score': avg_stress_score,
                'stress_level': avg_stress_level,
                'stress_status': stress_status,
                'dominant_emotion': most_common_emotion,
                'recommendation': recommendation,
                'processed_frames': processed_frames,
                'emotions': {
                    'all': avg_all_emotions,
                    'dominant': most_common_emotion,
                    'dominant_icon': emotion_icon,
                    'dominant_color': emotion_color,
                    'confidence': 0.75,
                    'summary': f"Dominant emotion: {most_common_emotion}",
                    'insights': emotion_insights,
                    'emotional_recommendations': [
                        {'title': 'Based on your emotion', 'description': recommendation}
                    ],
                    'all_details': emotion_model.get_all_emotion_details(avg_all_emotions)
                }
            }
        }), 200
        
    except Exception as e:
        db.session.rollback()
        print(f"❌ Error in detect_stress_stream: {str(e)}")
        return jsonify({'success': False, 'error': str(e)}), 500

