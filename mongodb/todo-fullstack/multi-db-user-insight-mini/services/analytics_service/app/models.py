from pydantic import BaseModel
from typing import Dict

class UserAnalytics(BaseModel):
    user_id: int
    counts: Dict[str, int]

class GlobalAnalytics(BaseModel):
    counts: Dict[str, int]
