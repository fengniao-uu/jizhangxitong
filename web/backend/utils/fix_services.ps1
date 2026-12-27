with open(r"D:\GitHub_智能记账\backend\services\transaction_service.py", "rb") as f:
    content = f.read()
content = content.replace(b'keyword = safe_str(query.get("keyword"), 100)', b'keyword = safe_str(query.get("keyword"), "")')
with open(r"D:\GitHub_智能记账\backend\services\transaction_service.py", "wb") as f:
    f.write(content)
print("Fixed transaction_service.py")

with open(r"D:\GitHub_智能记账\backend\services\reminder_service.py", "rb") as f:
    content = f.read()
if b'keyword = safe_str(query.get("keyword"), 100)' in content:
    content = content.replace(b'keyword = safe_str(query.get("keyword"), 100)', b'keyword = safe_str(query.get("keyword"), "")')
    with open(r"D:\GitHub_智能记账\backend\services\reminder_service.py", "wb") as f:
        f.write(content)
    print("Fixed reminder_service.py")
else:
    print("No match in reminder_service.py")
