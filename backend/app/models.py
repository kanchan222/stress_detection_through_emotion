from flask_sqlalchemy import SQLAlchemy
from datetime import datetime, timezone
from werkzeug.security import generate_password_hash, check_password_hash

db = SQLAlchemy()

class User(db.Model):
    __tablename__ = 'users'
    
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(128), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    assessments = db.relationship('StressAssessment', backref='user', lazy=True, cascade='all, delete-orphan')
    
    def set_password(self, password):
        self.password_hash = generate_password_hash(password, method='pbkdf2:sha256')
    
    def check_password(self, password):
        return check_password_hash(self.password_hash, password)
    
    def to_dict(self):
        return {
            'id': self.id,
            'username': self.username,
            'email': self.email,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

class StressAssessment(db.Model):
    __tablename__ = 'stress_assessments'
    
    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    score = db.Column(db.Float, nullable=False)
    stress_level = db.Column(db.String(20), nullable=False)
    
    heart_rate = db.Column(db.Integer)
    sleep_quality = db.Column(db.Integer)
    anxiety_level = db.Column(db.Integer)
    physical_activity = db.Column(db.Integer)
    work_hours = db.Column(db.Integer)
    stress_factors = db.Column(db.Text)
    assessment_type = db.Column(db.String(20), default='manual')
    
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    def to_dict(self):
        created_at = None
        if self.created_at:
            created_at = self.created_at.replace(tzinfo=timezone.utc).isoformat()

        return {
            'id': self.id,
            'user_id': self.user_id,
            'username': self.user.username if self.user else None,
            'score': self.score,
            'stress_level': self.stress_level,
            'heart_rate': self.heart_rate,
            'sleep_quality': self.sleep_quality,
            'anxiety_level': self.anxiety_level,
            'physical_activity': self.physical_activity,
            'work_hours': self.work_hours,
            'stress_factors': self.stress_factors,
            'assessment_type': self.assessment_type,
            'created_at': created_at
        }
    
    def to_summary(self):
        created_at = None
        if self.created_at:
            created_at = self.created_at.replace(tzinfo=timezone.utc).isoformat()

        return {
            'id': self.id,
            'score': self.score,
            'stress_level': self.stress_level,
            'created_at': created_at
        }

class StressRecommendation(db.Model):
    __tablename__ = 'stress_recommendations'
    
    id = db.Column(db.Integer, primary_key=True)
    assessment_id = db.Column(db.Integer, db.ForeignKey('stress_assessments.id'), nullable=False)
    priority = db.Column(db.String(20), nullable=False)
    title = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    assessment = db.relationship('StressAssessment', backref='recommendations', lazy=True)
    
    def to_dict(self):
        return {
            'id': self.id,
            'priority': self.priority,
            'title': self.title,
            'description': self.description
        }