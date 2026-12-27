from typing import Any, Dict, List, Optional, Tuple
from io import BytesIO, StringIO
import csv
import datetime as dt

import config
from db import get_adapter
from utils.validators import (is_amount_positive,is_amount_nonnegative,is_yyyymmdd,safe_str,safe_int)


class IOService:
    @staticmethod
    def _ok(data=None, msg="ok", code=0):
        return { "code": code, "msg": msg, "data": data }

    @staticmethod
    def _fail(msg, code=400, data=None):
        return { "code": code, "msg": msg, "data": data }, code

    @staticmethod
    def _read_rows(file_bytes, filename):
        rows = []
        errors = []
        fn = filename.lower()
        try:
            if fn.endswith(".csv"):
                try:
                    text = file_bytes.decode("utf-8-sig")
                except UnicodeDecodeError:
                    text = file_bytes.decode("gbk", errors="replace")
                reader = csv.DictReader(StringIO(text))
                for i, row in enumerate(reader, 1):
                    cleaned = {}
                    for k, v in row.items():
                        if k is not None:
                            cleaned[k.strip()] = (v or "").strip()
                    rows.append(cleaned)
            elif fn.endswith((".xlsx", ".xls")):
                try:
                    from openpyxl import load_workbook
                    wb = load_workbook(BytesIO(file_bytes), read_only=True)
                    ws = wb.active
                    header_row = next(ws.iter_rows(min_row=1, max_row=1, values_only=True))
                    headers = [str(h).strip() if h else "" for h in header_row]
                    for i, row in enumerate(ws.iter_rows(min_row=2, values_only=True), 2):
                        rd = {}
                        for j, val in enumerate(row):
                            if j < len(headers) and headers[j]:
                                rd[headers[j]] = str(val).strip() if val is not None else ""
                        rows.append(rd)
                    wb.close()
                except Exception as e:
                    errors.append(f"Excel reading failed: {e}")
            else:
                return [], [f"Unsupported format: {filename}"]
        except Exception as e:
            errors.append(str(e))
        return rows, errors

    @staticmethod
    def preview_transactions(user, file_bytes, filename):
        raw_rows, errors = IOService._read_rows(file_bytes, filename)
        ok_rows = []
        for i, row in enumerate(raw_rows, 1):
            tx_type_raw = str(row.get("type", "")).strip().lower()
            category = str(row.get("category", "")).strip()
            amount_raw = row.get("amount", "")
            date_val = str(row.get("date", row.get("trans_date", ""))).strip()
            room_no = str(row.get("room_no", row.get("fangjianhao", ""))).strip()
            description = str(row.get("description", row.get("beizhu", ""))).strip()
            if tx_type_raw in ("shouru", "income", "in", "shouru", "1", "true", "yes"):
                tx_type_norm = "income"
            elif tx_type_raw in ("zhichu", "expense", "exp", "out", "zhichu", "0", "false", "no"):
                tx_type_norm = "expense"
            else:
                tx_type_norm = "income"
            row_err = ""
            if not is_amount_positive(amount_raw):
                row_err = f"Row {i}: invalid amount"
            if not is_yyyymmdd(date_val):
                row_err = f"Row {i}: bad date format"
            if row_err:
                errors.append(row_err)
            else:
                ok_rows.append({"type": tx_type_norm, "category": category, "amount": float(amount_raw), "trans_date": date_val, "room_no": room_no, "description": description})
        return IOService._ok({"rows": ok_rows[:50], "_ok_rows_full": ok_rows, "ok": len(ok_rows), "invalid": len(raw_rows)-len(ok_rows), "errors": errors, "total": len(raw_rows)}, msg="preview ok")

    @staticmethod
    def confirm_transactions(user, rows):
        user_id = int(user["id"])
        adapter = get_adapter()
        inserted = 0
        for row in rows:
            payload = dict(type=row.get("type"), category=row.get("category"), amount=float(row.get("amount", 0)), date=row.get("trans_date", ""), room=row.get("room_no", ""), description=row.get("description", ""))
            try:
                tid = adapter.create_transaction(user_id, payload)
                if tid > 0: inserted += 1
            except Exception: pass
        msg_text = "Inserted " + str(inserted) + " records"
        return IOService._ok(dict(inserted=inserted), msg=msg_text)

    @staticmethod
    def export_transactions(items, fmt):
        if fmt == "csv":
            output = StringIO()
            writer = csv.writer(output)
            writer.writerow(["type", "category", "amount", "date", "room_no", "description"])
            for item in items:
                writer.writerow([item.get("type",""),item.get("category",""),item.get("amount",0),item.get("trans_date",""),item.get("room_no",""),item.get("description","")])
            buf = BytesIO(output.getvalue().encode("utf-8-sig"))
            return buf, "transactions.csv", "text/csv;charset=utf-8"
        else:
            from openpyxl import Workbook
            wb = Workbook()
            ws = wb.active
            ws.title = "Transactions"
            ws.append(["Type", "Category", "Amount", "Date", "Room", "Description"])
            for item in items:
                ws.append([item.get("type",""),item.get("category",""),item.get("amount",0),item.get("trans_date",""),item.get("room_no",""),item.get("description","")])
            buf = BytesIO()
            wb.save(buf)
            buf.seek(0)
            return buf, "transactions.xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"

    @staticmethod
    def confirm_reminders(user, rows):
        user_id = int(user["id"])
        adapter = get_adapter()
        inserted = 0
        for row in rows:
            payload = dict(room_no=row.get("room_no"), rent_amount=float(row.get("rent_amount", 0)), due_date=row.get("due_date"), lease_end_date=row.get("lease_end_date", ""), status=row.get("status", "daishouzu"), remark=row.get("remark", ""))
            try:
                rid = adapter.create_reminder(user_id, payload)
                if rid > 0: inserted += 1
            except Exception: pass
        msg_text = "Inserted " + str(inserted) + " reminders"
        return IOService._ok(dict(inserted=inserted), msg=msg_text)

    @staticmethod
    
    @staticmethod
    def preview_reminders(user, file_bytes, filename):
        raw_rows, errors = IOService._read_rows(file_bytes, filename)
        ok_rows = []
        for i, row in enumerate(raw_rows, 1):
            room_no = str(row.get("room_no", "")).strip()
            rent_amount = row.get("rent_amount", "")
            due_date = str(row.get("due_date", "")).strip()
            lease_end = str(row.get("lease_end_date", "")).strip()
            status = str(row.get("status", "daishouzu")).strip()
            remark = str(row.get("remark", "")).strip()
            row_err = ""
            if not room_no:
                row_err = "Row " + str(i) + ": room_no required"
            if not is_amount_nonnegative(rent_amount):
                row_err = "Row " + str(i) + ": invalid rent amount"
            if not is_yyyymmdd(due_date):
                row_err = "Row " + str(i) + ": bad due_date format"
            if row_err:
                errors.append(row_err)
            else:
                ok_rows.append(dict(room_no=room_no, rent_amount=float(rent_amount), due_date=due_date, lease_end_date=lease_end, status=status, remark=remark))
        result_data = dict(rows=ok_rows[:50], _ok_rows_full=ok_rows, ok=len(ok_rows), invalid=len(raw_rows)-len(ok_rows), errors=errors, total=len(raw_rows))
        return IOService._ok(result_data, msg="preview ok")

    @staticmethod
    def export_reminders(items, fmt):
        if fmt == "csv":
            output = StringIO()
            writer = csv.writer(output)
            writer.writerow(["room_no", "rent_amount", "due_date", "lease_end_date", "status", "remark"])
            for item in items:
                writer.writerow([item.get("room_no",""),item.get("rent_amount",0),item.get("due_date",""),item.get("lease_end_date",""),item.get("status",""),item.get("remark","")])
            buf = BytesIO(output.getvalue().encode("utf-8-sig"))
            return buf, "reminders.csv", "text/csv;charset=utf-8"
        else:
            from openpyxl import Workbook
            wb = Workbook()
            ws = wb.active
            ws.title = "Reminders"
            ws.append(["Room", "Rent", "Due Date", "Lease End", "Status", "Remark"])
            for item in items:
                ws.append([item.get("room_no",""),item.get("rent_amount",0),item.get("due_date",""),item.get("lease_end_date",""),item.get("status",""),item.get("remark","")])
            buf = BytesIO()
            wb.save(buf)
            buf.seek(0)
            return buf, "reminders.xlsx", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"

    @staticmethod
    def backup_user(user):
        user_id = int(user["id"])
        adapter = get_adapter()
        tx_raw = adapter.list_transactions(user_id, dict(), 1, 200000)
        tx_items = (tx_raw if isinstance(tx_raw, list) else {}).get("items") or tx_raw.get("list") or []
        rem_raw = adapter.list_reminders(user_id, dict())
        rem_items = (rem_raw if isinstance(rem_raw, list) else {}).get("items") or rem_raw.get("list") or []
        cats = adapter.list_categories_grouped(user_id)
        return dict(account_no=user.get("account_no"), nickname=user.get("nickname"), exported_at=dt.datetime.now().isoformat(timespec="seconds"), transactions=tx_items, reminders=rem_items, categories=cats)
