import re
from datetime import datetime
from typing import Optional

_6DIGIT = re.compile(r"^\d{6}$")
_6TO12DIGIT = re.compile(r"^\d{6,12}$")
_YYYYMMDD = re.compile(r"^\d{4}-\d{2}-\d{2}$")
_PHONE = re.compile(r"^1[3-9]\d{9}$")


def is_6digit(s) -> bool:
    if s is None:
        return False
    return bool(_6DIGIT.fullmatch(str(s)))


def is_valid_password(s) -> bool:
    """璐﹀彿瀵嗙爜缁熶竴瑙勫垯锛氱函鏁板瓧锛岄暱搴?6~12 浣嶃€?""
    if s is None:
        return False
    return bool(_6TO12DIGIT.fullmatch(str(s)))


def is_phone(s) -> bool:
    """妫€鏌ユ槸鍚︿负涓浗澶ч檰鎵嬫満鍙凤紙11浣嶏紝1寮€澶达紝绗簩浣?-9锛?""
    if s is None:
        return False
    return bool(_PHONE.fullmatch(str(s)))


def is_amount_positive(s) -> bool:
    try:
        return float(s) > 0
    except Exception:
        return False


def is_amount_nonnegative(s) -> bool:
    try:
        return float(s) >= 0
    except Exception:
        return False


def is_yyyymmdd(s) -> bool:
    if not s or not _YYYYMMDD.fullmatch(str(s)):
        return False
    try:
        datetime.strptime(str(s), "%Y-%m-%d")
        return True
    except Exception:
        return False


def type_in(tx_type: str) -> bool:
    return tx_type in ("鏀跺叆", "鏀嚭")


def status_in(st: str) -> bool:
    mapping = {
        "链末完成任务": "pending",
        "已完成": "completed",
        "已确认": "confirmed",
        "pending": "pending",
        "completed": "completed",
        "confirmed": "confirmed"
    }
    normalized = st.strip()
    if normalized in mapping:
        normalized = mapping[normalized]
    return normalized in ("pending", "completed", "confirmed")
        "已完成": "completed",
        "已确认": "confirmed",
        "pending": "pending",
        "completed": "completed",
        "confirmed": "confirmed"
    }
    normalized = st.strip()
    if normalized in mapping:
        normalized = mapping[normalized]
    return normalized in ("pending", "completed", "confirmed")
def safe_int(v, default: int = 0, minimum: Optional[int] = None, maximum: Optional[int] = None) -> int:
    try:
        n = int(v)
    except Exception:
        return default
    if minimum is not None and n < minimum:
        n = minimum
    if maximum is not None and n > maximum:
        n = maximum
    return n
