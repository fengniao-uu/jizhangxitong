with open(r"D:\GitHub_智能记账\backend\db\sqlite_adapter.py", "rb") as f:
    content = f.read()
old = b'kw = "%" + filters["keyword"] + "%"'
new = b'kw = "%" + str(filters["keyword"]) + "%"'
if old in content:
    content = content.replace(old, new)
    with open(r"D:\GitHub_智能记账\backend\db\sqlite_adapter.py", "wb") as f:
        f.write(content)
    print("Fixed")
else:
    print("Not found")
