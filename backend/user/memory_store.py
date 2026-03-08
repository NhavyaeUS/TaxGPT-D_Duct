"""
Conversation memory per user: recent messages for context.
"""
from collections import deque
from typing import Any, Dict, List

# In-memory: user_id -> deque of {role, content} (last N messages)
MEMORY_SIZE = 20
_store: Dict[str, deque] = {}


def get_conversation(user_id: str) -> List[Dict[str, str]]:
    """Return list of recent messages for user."""
    if user_id not in _store:
        return []
    return list(_store[user_id])


def append_message(user_id: str, role: str, content: str) -> None:
    """Append one message; keep only last MEMORY_SIZE."""
    if user_id not in _store:
        _store[user_id] = deque(maxlen=MEMORY_SIZE)
    _store[user_id].append({"role": role, "content": content})


def clear_conversation(user_id: str) -> None:
    """Clear conversation history for user."""
    _store.pop(user_id, None)
