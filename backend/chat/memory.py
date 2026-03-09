from __future__ import annotations

from collections import defaultdict
from datetime import datetime, timezone
from typing import Dict, List, Literal, TypedDict


Role = Literal["user", "assistant", "system"]


class Message(TypedDict):
    role: Role
    content: str
    timestamp: str


_conversations: Dict[str, List[Message]] = defaultdict(list)
MAX_MESSAGES = 10


def get_memory(user_id: str) -> List[Message]:
    return list(_conversations.get(user_id, []))


def add_message(user_id: str, role: Role, content: str) -> None:
    msg: Message = {
        "role": role,
        "content": content,
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
    history = _conversations[user_id]
    history.append(msg)
    if len(history) > MAX_MESSAGES:
        _conversations[user_id] = history[-MAX_MESSAGES:]

