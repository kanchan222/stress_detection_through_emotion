from typing import Dict, Any

def validate_assessment_data(data: Dict[str, Any]) -> Dict[str, Any]:
    required_fields = ['heart_rate', 'sleep_quality', 'anxiety_level', 'physical_activity', 'work_hours']
    
    for field in required_fields:
        if field not in data:
            return {
                'valid': False,
                'error': f'Missing required field: {field}'
            }
    
    validations = {
        'heart_rate': (30, 250),
        'sleep_quality': (1, 10),
        'anxiety_level': (1, 10),
        'physical_activity': (0, 240),
        'work_hours': (0, 24)
    }
    
    for field, (min_val, max_val) in validations.items():
        value = data.get(field)
        if not isinstance(value, (int, float)):
            return {
                'valid': False,
                'error': f'{field} must be a number'
            }
        if value < min_val or value > max_val:
            return {
                'valid': False,
                'error': f'{field} must be between {min_val} and {max_val}'
            }
    
    return {'valid': True}