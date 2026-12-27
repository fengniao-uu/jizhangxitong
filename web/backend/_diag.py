import urllib.request,ssl,json,re
ctx=ssl.create_default_context();ctx.check_hostname=False;ctx.verify_mode=ssl.CERT_NONE
req=urllib.request.Request("https://127.0.0.1:18923/",headers={"Cache-Control":"no-cache"})
r=urllib.request.urlopen(req,context=ctx)
html=r.read().decode("utf-8")
scripts=re.findall(r"src=\"([^\"]+)\"",html)
styles=re.findall(r"href=\"(css/[^\"]+)\"",html)
print("Scripts:",scripts)
print("Styles:",styles)
m=re.search(r"<title>(.*?)</title>",html)
print("Title:",m.group(1) if m else "none")

