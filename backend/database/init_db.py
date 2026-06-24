import sqlite3
import os

def init_database():
    db_path = 'database/stress.db'
    
    os.makedirs(os.path.dirname(db_path), exist_ok=True)
    
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username VARCHAR(80) UNIQUE NOT NULL,
            email VARCHAR(120) UNIQUE NOT NULL,
            password_hash VARCHAR(128) NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
    ''')
    
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS stress_assessments (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            score FLOAT NOT NULL,
            stress_level VARCHAR(20) NOT NULL,
            heart_rate INTEGER,
            sleep_quality INTEGER,
            anxiety_level INTEGER,
            physical_activity INTEGER,
            work_hours INTEGER,
            stress_factors TEXT,
            assessment_type VARCHAR(20) DEFAULT 'manual',
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        )
    ''')
    
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS stress_recommendations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            assessment_id INTEGER NOT NULL,
            priority VARCHAR(20) NOT NULL,
            title VARCHAR(200) NOT NULL,
            description TEXT NOT NULL,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (assessment_id) REFERENCES stress_assessments(id) ON DELETE CASCADE
        )
    ''')
    
    cursor.execute('CREATE INDEX IF NOT EXISTS idx_assessments_user_id ON stress_assessments(user_id)')
    cursor.execute('CREATE INDEX IF NOT EXISTS idx_assessments_created_at ON stress_assessments(created_at)')
    cursor.execute('CREATE INDEX IF NOT EXISTS idx_assessments_type ON stress_assessments(assessment_type)')
    cursor.execute('CREATE INDEX IF NOT EXISTS idx_recommendations_assessment_id ON stress_recommendations(assessment_id)')
    
    conn.commit()
    conn.close()
    
    print(f"✅ Database initialized successfully at {db_path}")

if __name__ == '__main__':
    init_database()