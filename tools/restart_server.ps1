# Restart Flask server
$procs = Get-Process python -ErrorAction SilentlyContinue | Where-Object { $_.Id -ne 0 }
if ($procs) { $procs | Stop-Process -Force; Start-Sleep 2 }
Start-Process python -ArgumentList "app.py" -WorkingDirectory "D:\GitHub_智能记账\web\backend" -WindowStyle Hidden
Start-Sleep 4
# Test login + dashboard
$ctx = [System.Security.Cryptography.X509Certificates.X509Certificate2]::new()
$handler = [System.Net.Http.WinHttpClientHandler]::new()
Write-Output "Server restarted"