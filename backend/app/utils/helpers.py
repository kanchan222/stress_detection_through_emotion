import re
from datetime import datetime, timezone
from typing import Dict, Any, Optional

def format_response(success: bool, data: Any = None, message: str = None, error: str = None) -> Dict[str, Any]:
    """
    Format API response consistently
    """
    response = {
        'success': success
    }
    
    if data is not None:
        response['data'] = data
    
    if message is not None:
        response['message'] = message
    
    if error is not None:
        response['error'] = error
    
    return response

def get_current_timestamp() -> str:
    """
    Get current timestamp in ISO format
    """
    return datetime.now(timezone.utc).isoformat()

def validate_email(email: str) -> bool:
    """
    Validate email format using regex
    """
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    return bool(re.match(pattern, email))

def sanitize_input(text: str) -> str:
    """
    Sanitize input to prevent XSS and SQL injection
    """
    if not text:
        return ""
    
    # Remove HTML tags
    text = re.sub(r'<[^>]+>', '', text)
    
    # Remove SQL keywords (basic protection)
    sql_keywords = ['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'DROP', 'ALTER', 'CREATE']
    for keyword in sql_keywords:
        pattern = re.compile(rf'\b{keyword}\b', re.IGNORECASE)
        text = pattern.sub('', text)
    
    # Trim and return
    return text.strip()

def calculate_age(birth_date: Optional[str]) -> Optional[int]:
    """
    Calculate age from birth date
    """
    if not birth_date:
        return None
    
    try:
        birth = datetime.fromisoformat(birth_date)
        today = datetime.utcnow()
        age = today.year - birth.year - ((today.month, today.day) < (birth.month, birth.day))
        return age
    except:
        return None