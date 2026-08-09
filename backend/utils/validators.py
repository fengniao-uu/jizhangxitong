# -*- coding: utf-8 -*-
import re

# 正则表达式
_PHONE = re.compile(r'^1[3-9]\d{9}$')
_EMAIL = re.compile(r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$')
_ID_CARD = re.compile(r'^\d{17}[\dXx]$')
_SIX_DIGIT = re.compile(r'^\d{6}$')
_YYYYMMDD = re.compile(r'^\d{4}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])$')

def is_phone(s: str) -> bool:
    if s is None:
        return False
    return bool(_PHONE.fullmatch(str(s)))

def is_email(s: str) -> bool:
    if s is None:
        return False
    return bool(_EMAIL.fullmatch(str(s)))

def is_id_card(s: str) -> bool:
    if s is None:
        return False
    return bool(_ID_CARD.fullmatch(str(s)))

def is_6digit(s: str) -> bool:
    if s is None:
        return False
    return bool(_SIX_DIGIT.fullmatch(str(s)))

def is_valid_password(password: str) -> bool:
    if password is None:
        return False
    return 6 <= len(password) <= 32

def is_amount_positive(amount) -> bool:
    try:
        return float(amount) > 0
    except (ValueError, TypeError):
        return False

def is_amount_nonnegative(amount) -> bool:
    try:
        return float(amount) >= 0
    except (ValueError, TypeError):
        return False

def is_yyyymmdd(date_str: str) -> bool:
    if date_str is None:
        return False
    return bool(_YYYYMMDD.fullmatch(str(date_str)))

def validate_date(date_str: str) -> bool:
    pattern = re.compile(r'^\d{4}-\d{2}-\d{2}$')
    return bool(pattern.match(str(date_str)))

def validate_username(username: str) -> bool:
    pattern = re.compile(r'^[a-zA-Z0-9_]{3,20}$')
    return bool(pattern.match(str(username)))

def type_in(value, *types):
    return isinstance(value, types)

def status_in(value, *statuses):
    return value in statuses

def renew_mode_in(value, *modes):
    return value in modes

def safe_int(value, default=0):
    try:
        return int(value)
    except (ValueError, TypeError):
        return default

def safe_str(value, default=''):
    try:
        return str(value)
    except (ValueError, TypeError):
        return default