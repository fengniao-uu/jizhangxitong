# -*- coding: utf-8 -*-
from __future__ import annotations

from flask import Blueprint, request, jsonify, g
from datetime import datetime, timedelta
from collections import defaultdict
import statistics

from utils.decorators import require_super_admin
from db import get_adapter

ai_detect_bp = Blueprint('ai_detect', __name__)


def _get_anomaly_report():
    adapter = get_adapter()
    tx_list = adapter.get_all_transactions()
    if not tx_list:
        return {'status': 'normal', 'issues': [], 'summary': '暂无交易数据'}
    
    issues = []
    
    # 1. 检测异常金额
    amounts = [t.get('amount', 0) for t in tx_list if t.get('amount')]
    if len(amounts) >= 3:
        mean_amt = statistics.mean(amounts)
        stdev_amt = statistics.stdev(amounts) if len(amounts) > 1 else 0
        for tx in tx_list:
            amt = tx.get('amount', 0)
            if stdev_amt > 0 and abs(amt - mean_amt) > 3 * stdev_amt:
                issues.append({
                    'type': 'amount_anomaly',
                    'level': 'high',
                    'title': f'异常金额: {amt}Ԫ',
                    'desc': f'交易金额 {amt} 元偏离均值 {mean_amt:.2f} 元超过3个标准差',
                    'tx_id': tx.get('id')
                })
    
    # 2. 检测同一用户短时间内频繁交易
    user_tx_counts = defaultdict(list)
    for tx in tx_list:
        uid = tx.get('user_id')
        if uid:
            user_tx_counts[uid].append(tx)
    
    for uid, txs in user_tx_counts.items():
        if len(txs) >= 10:
            now = datetime.now()
            recent_txs = [t for t in txs if (now - datetime.strptime(t.get('trans_date', now.isoformat()), '%Y-%m-%d')).days < 1]
            if len(recent_txs) >= 5:
                issues.append({
                    'type': 'frequency_anomaly',
                    'level': 'medium',
                    'title': f'用户 {uid} 交易频繁',
                    'desc': f'最近24小时内有 {len(recent_txs)} 笔交易',
                    'user_id': uid
                })
    
    # 3. 检测数据完整性
    missing_fields = 0
    for tx in tx_list:
        if not tx.get('amount') or not tx.get('trans_date'):
            missing_fields += 1
    if missing_fields > 0:
        issues.append({
            'type': 'data_quality',
            'level': 'low',
            'title': '数据完整性问题',
            'desc': f'有 {missing_fields} 条记录缺少关键字段',
            'count': missing_fields
        })
    
    # 4. 检测重复交易
    tx_pairs = defaultdict(int)
    for tx in tx_list:
        key = (tx.get('amount'), tx.get('trans_date'), tx.get('description', '')[:20])
        tx_pairs[key] += 1
    duplicates = [(k, v) for k, v in tx_pairs.items() if v > 1]
    if duplicates:
        issues.append({
            'type': 'duplicate_tx',
            'level': 'medium',
            'title': f'发现 {len(duplicates)} 组疑似重复交易',
            'desc': '相同金额、日期和描述的记录可能存在重复',
            'count': len(duplicates)
        })
    
    if not issues:
        status = 'normal'
        summary = '系统运行正常，未发现异常'
    else:
        high_count = sum(1 for i in issues if i.get('level') == 'high')
        if high_count > 0:
            status = 'abnormal'
            summary = f'发现 {high_count} 个高风险异常，请及时处理'
        else:
            status = 'warning'
            summary = f'发现 {len(issues)} 个异常，建议检查'
    
    return {
        'status': status,
        'issues': issues,
        'summary': summary,
        'total_tx': len(tx_list),
        'total_users': len(user_tx_counts),
        'scan_time': datetime.now().strftime('%Y-%m-%d %H:%M:%S')
    }


@ai_detect_bp.get('/')
@require_super_admin
def index():
    report = _get_anomaly_report()
    return jsonify({'code': 0, 'data': report})


@ai_detect_bp.post('/scan')
@require_super_admin
def scan():
    report = _get_anomaly_report()
    return jsonify({'code': 0, 'data': report})


@ai_detect_bp.get('/transactions')
@require_super_admin
def get_transactions():
    adapter = get_adapter()
    tx_list = adapter.get_all_transactions()
    return jsonify({'code': 0, 'data': {'list': tx_list, 'total': len(tx_list)}})


@ai_detect_bp.get('/users')
@require_super_admin
def get_users():
    adapter = get_adapter()
    users = adapter.get_all_users()
    return jsonify({'code': 0, 'data': {'list': users, 'total': len(users)}})


@ai_detect_bp.post('/fix/duplicates')
@require_super_admin
def fix_duplicates():
    adapter = get_adapter()
    tx_list = adapter.get_all_transactions()
    seen = set()
    duplicates = []
    for tx in tx_list:
        key = (tx.get('amount'), tx.get('trans_date'), tx.get('description', '')[:20])
        if key in seen:
            duplicates.append(tx.get('id'))
        else:
            seen.add(key)
    for tx_id in duplicates:
        adapter.delete_transaction(g.current_user.get('id'), tx_id)
    return jsonify({'code': 0, 'msg': f'已删除 {len(duplicates)} 条重复记录'})


@ai_detect_bp.get('/health')
@require_super_admin
def health():
    import importlib.util
    import time
    checks = {}
    try:
        from routes.ocr import _get_ocr
        ocr = _get_ocr()
        if ocr is False:
            checks['ocr'] = {'status': 'error', 'msg': 'RapidOCR 未安装'}
        else:
            start = time.time()
            try:
                from PIL import Image
                img = Image.new('RGB', (100, 30), color='white')
                import io
                buf = io.BytesIO()
                img.save(buf, format='PNG')
                buf.seek(0)
                result, elapse = ocr(buf.read())
                elapsed_ms = (time.time() - start) * 1000
                checks['ocr'] = {'status': 'ok', 'msg': 'OCR引擎正常', 'elapsed_ms': round(elapsed_ms, 1)}
            except Exception as e:
                checks['ocr'] = {'status': 'warning', 'msg': 'OCR引擎可用但测试失败: ' + str(e)}
    except Exception as e:
        checks['ocr'] = {'status': 'error', 'msg': 'OCR加载失败: ' + str(e)}

    packages = ['rapidocr_onnxruntime', 'PIL', 'numpy', 'onnxruntime']
    pkg_status = {}
    for pkg in packages:
        spec = importlib.util.find_spec(pkg)
        pkg_status[pkg] = 'installed' if spec else 'missing'
    checks['packages'] = pkg_status

    try:
        from db import get_adapter
        adapter = get_adapter()
        users = adapter.get_all_users()
        checks['database'] = {'status': 'ok', 'msg': '数据库正常', 'user_count': len(users)}
    except Exception as e:
        checks['database'] = {'status': 'error', 'msg': '数据库异常: ' + str(e)}

    checks['api'] = {'status': 'ok', 'msg': 'API接口正常'}

    error_count = sum(1 for v in checks.values() if isinstance(v, dict) and v.get('status') == 'error')
    warning_count = sum(1 for v in checks.values() if isinstance(v, dict) and v.get('status') == 'warning')
    if error_count > 0:
        overall, summary = 'error', '发现 ' + str(error_count) + ' 个错误，请检查配置'
    elif warning_count > 0:
        overall, summary = 'warning', '发现 ' + str(warning_count) + ' 个警告，建议检查'
    else:
        overall, summary = 'normal', '所有AI功能正常运行'

    return jsonify({
        'code': 0,
        'data': {
            'checks': checks,
            'overall': overall,
            'summary': summary,
            'timestamp': time.strftime('%Y-%m-%d %H:%M:%S')
        }
    })
