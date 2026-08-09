# Supabase REST API Adapter - Uses HTTP REST API, no TCP connection needed
import os, json, hashlib, logging, datetime as dt
from typing import Optional, List, Dict, Any
from urllib.parse import urljoin

logger = logging.getLogger('db.supabase')


class SupabaseAdapter:
    def __init__(self):
        self.supabase_url = os.getenv('SUPABASE_URL', '').strip().rstrip('/')
        self.anon_key = os.getenv('SUPABASE_KEY', '').strip()
        if not self.supabase_url:
            raise RuntimeError('[Supabase] SUPABASE_URL not set!')
        if not self.anon_key:
            raise RuntimeError('[Supabase] SUPABASE_KEY not set!')
        self.rest_url = f'{self.supabase_url}/rest/v1'
        self.headers = {
            'apikey': self.anon_key,
            'Authorization': f'Bearer {self.anon_key}',
            'Content-Type': 'application/json',
            'Accept': 'application/json',
            'Prefer': 'return=representation',
        }
        self._initialized = False

    def _http(self, method, path, body=None, params=None):
        import urllib.request, urllib.error
        url = urljoin(self.rest_url, path.lstrip('/'))
        if params:
            url += '?' + '&'.join(f'{k}={v}' for k, v in params.items())
        data = json.dumps(body).encode() if body else None
        req = urllib.request.Request(url, data=data, method=method)
        for k, v in self.headers.items():
            req.add_header(k, v)
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                c = r.read().decode()
                return json.loads(c) if c else None
        except urllib.error.HTTPError as e:
            err = e.read().decode() if e.fp else ''
            logger.error(f'[Supabase] HTTP {e.code}: {err[:200]}')
            raise
        except Exception as e:
            logger.error(f'[Supabase] Error: {e}')
            raise

    def init_schema(self):
        if self._initialized:
            return
        try:
            for tbl in ['users', 'categories', 'transactions', 'reminders', 'session_logs', 'captcha_store', 'announcements']:
                try:
                    self._http('GET', tbl, params={'limit': '1'})
                except Exception as e:
                    logger.warning(f'[Supabase] Table {tbl} missing: {e}')
            self._initialized = True
        except Exception as e:
            logger.error(f'Schema check failed: {e}')
            raise

    def get_user_by_account(self, account_no):
        d = self._http('GET', 'users', params={'account_no': f'eq.{account_no}', 'is_deleted': 'eq.0', 'limit': '1'})
        return d[0] if d else None

    def get_user_by_phone(self, phone):
        d = self._http('GET', 'users', params={'phone': f'eq.{phone}', 'is_deleted': 'eq.0', 'limit': '1'})
        return d[0] if d else None

    def get_user_by_id(self, user_id):
        d = self._http('GET', 'users', params={'id': f'eq.{user_id}', 'is_deleted': 'eq.0', 'limit': '1'})
        return d[0] if d else None

    def create_user(self, account_no, password_hash, role=None, nickname='', phone=''):
        import config
        default_role = int(role) if role is not None else int(getattr(config, 'ROLE_USER', 0))
        body = {
            'account_no': account_no,
            'password_hash': password_hash,
            'role': default_role,
            'nickname': (nickname or '')[:32],
            'phone': (phone or '')[:20],
            'is_active': True,
            'is_deleted': False,
        }
        d = self._http('POST', 'users', body=body)
        if d and isinstance(d, list) and len(d) > 0:
            return int(d[0].get('id', 0))
        u = self.get_user_by_account(account_no)
        return int(u['id']) if u else 0

    def update_user_last_login(self, user_id):
        self._http('PATCH', f'users?id=eq.{user_id}', body={'last_login_at': dt.datetime.now().isoformat()})

    def delete_user_cascade(self, user_id):
        self._http('DELETE', f'transactions?user_id=eq.{user_id}')
        self._http('DELETE', f'reminders?user_id=eq.{user_id}')
        self._http('DELETE', f'categories?user_id=eq.{user_id}')
        self._http('DELETE', f'session_logs?user_id=eq.{user_id}')
        self._http('PATCH', f'users?id=eq.{user_id}', body={'is_deleted': True})

    def change_password(self, user_id, new_hash):
        self._http('PATCH', f'users?id=eq.{user_id}', body={'password_hash': new_hash})

    def upsert_system_categories_for_user(self, user_id):
        import config
        for idx, (typ, names) in enumerate(getattr(config, 'SYSTEM_CATEGORIES', {}).items()):
            for i, n in enumerate(names):
                ex = self._http('GET', 'categories', params={'user_id': f'eq.{user_id}', 'type': f'eq.{typ}', 'name': f'eq.{n}', 'limit': '1'})
                if not ex:
                    self._http('POST', 'categories', body={'user_id': user_id, 'type': typ, 'name': n, 'is_system': True, 'sort': idx*100+i, 'disabled': False})

    def insert_session_log(self, user_id, jti, ip, ua, is_success=True, fail_reason='', attempt_account=''):
        body = {
            'user_id': user_id or 0,
            'login_at': dt.datetime.now().isoformat(),
            'ip': ip,
            'user_agent': ua,
            'jti': jti,
            'is_success': is_success,
            'fail_reason': fail_reason[:40],
            'attempt_account': attempt_account[:6],
            'revoked': False,
        }
        self._http('POST', 'session_logs', body=body)

    def revoke_jti(self, jti):
        self._http('PATCH', f'session_logs?jti=eq.{jti}', body={'revoked': True})

    def is_jti_revoked(self, jti):
        d = self._http('GET', 'session_logs', params={'jti': f'eq.{jti}', 'revoked': 'eq.1', 'limit': '1'})
        return bool(d and len(d) > 0)


    def trend_12m(self, user_id):
        today = dt.date.today()
        months = []
        cur = today.replace(day=1)
        for _ in range(12):
            months.append(cur.strftime('%Y-%m'))
            cur = cur.replace(year=cur.year-1, month=12) if cur.month == 1 else cur.replace(month=cur.month-1)
        months = list(reversed(months))
        result = []
        for m in months:
            y, mo = [int(x) for x in m.split('-')]
            start = dt.date(y, mo, 1).isoformat()
            end = dt.date(y+1, 1, 1).isoformat() if mo == 12 else dt.date(y, mo+1, 1).isoformat()
            inc = sum(float(t.get('amount', 0) or 0) for t in (
                self._http('GET', 'transactions', params={
                    'user_id': f'eq.{user_id}', 'deleted': 'eq.0', 'type': 'eq.收入',
                    'trans_date': f'gte.{start}', 'trans_date': f'lt.{end}'
                }) or []
            ))
            exp = sum(float(t.get('amount', 0) or 0) for t in (
                self._http('GET', 'transactions', params={
                    'user_id': f'eq.{user_id}', 'deleted': 'eq.0', 'type': 'eq.支出',
                    'trans_date': f'gte.{start}', 'trans_date': f'lt.{end}'
                }) or []
            ))
            result.append({'month': m, 'income': round(inc, 2), 'expense': round(exp, 2), 'net': round(inc - exp, 2)})
        return result

    def category_pie(self, user_id, scope_months=1):
        today = dt.date.today()
        start_date = None
        if scope_months and scope_months > 0:
            cur = today.replace(day=1)
            for _ in range(scope_months - 1):
                cur = cur.replace(year=cur.year-1, month=12) if cur.month == 1 else cur.replace(month=cur.month-1)
            start_date = cur.isoformat()
        result = {'收入': [], '支出': []}
        for typ in ('收入', '支出'):
            params = {
                'user_id': f'eq.{user_id}',
                'deleted': 'eq.0',
                'type': f'eq.{typ}',
                'order': 'amount.desc',
                'select': 'category,amount',
            }
            if start_date:
                params['trans_date'] = f'gte.{start_date}'
            data = self._http('GET', 'transactions', params=params) or []
            cm = {}
            for t in data:
                cat = t.get('category', '')
                amt = float(t.get('amount', 0) or 0)
                cm[cat] = cm.get(cat, 0) + amt
            result[typ] = [{'category': k, 'amount': round(v, 2), 'count': 1} for k, v in sorted(cm.items(), key=lambda x: -x[1])]
        return result

    def category_compare(self, user_id, scope_months=1):
        pie = self.category_pie(user_id, scope_months)
        names = sorted({x['category'] for x in pie['收入']} | {x['category'] for x in pie['支出']})
        inc = {x['category']: x['amount'] for x in pie['收入']}
        exp = {x['category']: x['amount'] for x in pie['支出']}
        return {
            'categories': names,
            'income': [round(inc.get(n, 0.0), 2) for n in names],
            'expense': [round(exp.get(n, 0.0), 2) for n in names],
        }


    def check_login_lock_status(self, user_id=None, account_no=None):
        import datetime as dt2
        if not user_id and not account_no:
            return False, None, 0, 0
        if user_id:
            d = self._http('GET', 'users', params={'id': f'eq.{user_id}', 'is_deleted': 'eq.0', 'limit': '1'})
        else:
            d = self._http('GET', 'users', params={'account_no': f'eq.{account_no}', 'is_deleted': 'eq.0', 'limit': '1'})
        if not d:
            return False, None, 0, 0
        row = d[0]
        failed = int(row.get('failed_attempts', 0) or 0)
        lu = row.get('locked_until', '')
        now = dt2.datetime.now().strftime('%Y-%m-%d %H:%M:%S')
        locked = bool(lu and lu > now)
        remain = 0
        if locked and lu:
            try:
                remain = max(0, int((dt2.datetime.strptime(lu, '%Y-%m-%d %H:%M:%S') - dt2.datetime.now()).total_seconds()))
            except:
                pass
        return locked, lu if locked else None, failed, remain

    def increment_login_failure(self, user_id=None, account_no=None):
        import config
        if user_id:
            d = self._http('GET', 'users', params={'id': f'eq.{user_id}', 'limit': '1'})
            if not d:
                return 0
            cur = int(d[0].get('failed_attempts', 0) or 0) + 1
            new_lu = None
            if cur >= getattr(config, 'LOGIN_MAX_FAILS_BEFORE_LOCK', 3):
                if getattr(config, 'LOGIN_PERMANENT_LOCK', False):
                    new_lu = '9999-12-31 23:59:59'
                else:
                    lu = dt.datetime.utcnow() + dt.timedelta(minutes=getattr(config, 'LOGIN_LOCK_MINUTES', 15))
                    new_lu = lu.strftime('%Y-%m-%d %H:%M:%S')
            body = {'failed_attempts': cur, 'last_failed_at': dt.datetime.now().strftime('%Y-%m-%d %H:%M:%S')}
            if new_lu:
                body['locked_until'] = new_lu
            self._http('PATCH', f'users?id=eq.{user_id}', body=body)
            return cur
        elif account_no:
            d = self._http('GET', 'users', params={'account_no': f'eq.{account_no[:6]}', 'limit': '1'})
            return self.increment_login_failure(user_id=int(d[0].get('id', 0)) if d else 0)
        return 0

    def reset_login_failures(self, user_id):
        self._http('PATCH', f'users?id=eq.{user_id}', body={'failed_attempts': 0, 'locked_until': None, 'last_failed_at': None})

    def admin_unlock_user(self, target_user_id):
        if not target_user_id or int(target_user_id) <= 0:
            return 0
        self._http('PATCH', f'users?id=eq.{target_user_id}', body={'failed_attempts': 0, 'locked_until': None, 'last_failed_at': None})
        return 1

    def admin_set_password(self, target_user_id, new_hash):
        if not target_user_id or int(target_user_id) <= 0:
            return 0
        self._http('PATCH', f'users?id=eq.{target_user_id}', body={'password_hash': new_hash})
        return 1


    def admin_list_users(self, page=1, page_size=20, search='', role=None, sort='created_at_desc'):
        page = max(1, int(page or 1))
        page_size = min(max(1, int(page_size or 20)), 100)
        offset = (page - 1) * page_size
        params = {'is_deleted': 'eq.0', 'offset': str(offset), 'limit': str(page_size)}
        if search:
            params['account_no'] = f'ilike.*{search}*'
        if role is not None:
            params['role'] = f'eq.{role}'
        om = {
            'created_at_desc': 'created_at.desc,id.desc',
            'created_at_asc': 'created_at.asc,id.asc',
            'last_login_desc': 'last_login_at.desc,nullslast,id.desc',
            'failed_desc': 'failed_attempts.desc,nullslast,id.desc',
            'account_asc': 'account_no.asc,id.asc',
        }
        params['order'] = om.get(str(sort or ''), om['created_at_desc'])
        d = self._http('GET', 'users', params=params) or []
        return {'total': len(d), 'page': page, 'page_size': page_size, 'list': d}

    def admin_delete_user(self, target_user_id):
        if not target_user_id or int(target_user_id) <= 0:
            return 0
        self.delete_user_cascade(target_user_id)
        return 1

    def admin_overview_stats(self):
        import config
        role_admin = int(getattr(config, 'ROLE_ADMIN', 1))
        users_data = self._http('GET', 'users', params={'is_deleted': 'eq.0'}) or []
        now_str = dt.datetime.now().strftime('%Y-%m-%d %H:%M:%S')
        today_str = dt.datetime.now().strftime('%Y-%m-%d')
        return {
            'total_users': len(users_data),
            'admin_count': sum(1 for u in users_data if int(u.get('role', 0) or 0) == role_admin),
            'locked_count': sum(1 for u in users_data if u.get('locked_until') and u['locked_until'] > now_str),
            'new_today': sum(1 for u in users_data if u.get('created_at', '').startswith(today_str)),
            'login_today': sum(1 for u in users_data if u.get('last_login_at', '') and u['last_login_at'].startswith(today_str)),
        }

    def admin_list_session_logs(self, page=1, page_size=50, account_no='', only_fail=False, fail_reason=''):
        page = max(1, int(page or 1))
        page_size = min(max(1, int(page_size or 50)), 500)
        offset = (page - 1) * page_size
        params = {'offset': str(offset), 'limit': str(page_size), 'order': 'id.desc'}
        if account_no:
            params['attempt_account'] = f'eq.{account_no[:6]}'
        if only_fail:
            params['is_success'] = 'eq.0'
        if fail_reason:
            params['fail_reason'] = f'eq.{fail_reason}'
        d = self._http('GET', 'session_logs', params=params) or []
        return {'total': len(d), 'page': page, 'page_size': page_size, 'list': d}


    def save_captcha(self, captcha_id, code_hash, salt, expires_at):
        self._http('POST', 'captcha_store', body={'id': captcha_id, 'code_hash': code_hash, 'salt': salt, 'expires_at': expires_at, 'used': False})

    def consume_captcha(self, captcha_id):
        self._http('PATCH', f'captcha_store?id=eq.{captcha_id}', body={'used': True})
        return True

    def verify_captcha(self, captcha_id, salt, input_code):
        d = self._http('GET', 'captcha_store', params={'id': f'eq.{captcha_id}', 'limit': '1'})
        if not d:
            return 2
        code_hash = d[0].get('code_hash', '')
        inp_hash = hashlib.sha256((str(salt) + str(input_code).strip().upper()).encode('utf-8')).hexdigest()
        matched = (inp_hash == code_hash)
        self._http('PATCH', f'captcha_store?id=eq.{captcha_id}', body={'used': True})
        return 0 if matched else 2

    def admin_list_announcements(self, page=1, page_size=30, only_active=False):
        page = max(1, int(page or 1))
        page_size = min(500, max(1, int(page_size or 30)))
        offset = (page - 1) * page_size
        params = {'is_deleted': 'eq.0', 'offset': str(offset), 'limit': str(page_size), 'order': 'is_pinned.desc,priority.desc,created_at.desc,id.desc'}
        if only_active:
            params['is_active'] = 'eq.1'
        d = self._http('GET', 'announcements', params=params) or []
        return {'total': len(d), 'list': d, 'page': page, 'page_size': page_size}

    def admin_create_announcement(self, title='', content='', priority=0, is_pinned=0, is_active=1, banner_level='info', effective_at=None, expire_at=None, created_by=0, updated_by=0):
        body = {
            'title': title,
            'content': content,
            'priority': max(-10, min(10, int(priority or 0))),
            'is_pinned': bool(int(is_pinned or 0)),
            'is_active': bool(int(is_active or 1)),
            'banner_level': banner_level or 'info',
            'effective_at': effective_at,
            'expire_at': expire_at,
            'created_by': int(created_by or 0) or None,
            'updated_by': int(updated_by or 0) or None,
            'is_deleted': False,
        }
        d = self._http('POST', 'announcements', body=body)
        if d and isinstance(d, list) and len(d) > 0:
            return int(d[0].get('id', 0))
        return 0

    def admin_update_announcement(self, ann_id, fields):
        if not fields or int(ann_id or 0) <= 0:
            return 0
        allowed = {'title', 'content', 'priority', 'is_pinned', 'is_active', 'banner_level', 'effective_at', 'expire_at', 'updated_by'}
        ub = {}
        for k, v in (fields or {}).items():
            if k not in allowed:
                continue
            if k == 'priority':
                v = max(-10, min(10, int(v or 0)))
            elif k in ('is_pinned', 'is_active'):
                v = bool(int(v or 0))
            ub[k] = v
        if not ub:
            return 0
        ub['updated_at'] = dt.datetime.now().isoformat()
        self._http('PATCH', f'announcements?id=eq.{ann_id}&is_deleted=eq.0', body=ub)
        return 1

    def admin_delete_announcement(self, ann_id):
        if int(ann_id or 0) <= 0:
            return 0
        self._http('PATCH', f'announcements?id=eq.{ann_id}&is_deleted=eq.0', body={'is_deleted': True})
        return 1

    def list_public_announcements(self, limit=10):
        limit = min(100, max(1, int(limit or 10)))
        d = self._http('GET', 'announcements', params={
            'is_deleted': 'eq.0',
            'is_active': 'eq.1',
            'order': 'is_pinned.desc,priority.desc,created_at.desc,id.desc',
            'limit': str(limit),
        }) or []
        return d


class _SupabaseAdapterProxy:
    def __init__(self):
        self._impl = SupabaseAdapter()

    def __getattr__(self, name):
        return getattr(self._impl, name)


def get_supabase_adapter():
    return _SupabaseAdapterProxy()
