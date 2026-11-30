# Servidor local mínimo (no requiere instalar nada). Permite instalar la app en esta computadora
# (http://localhost cuenta como origen seguro) y probarla desde otros equipos de la misma red.
param([int]$Port = 8080)
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$types = @{ '.html'='text/html; charset=utf-8'; '.js'='text/javascript; charset=utf-8'; '.css'='text/css; charset=utf-8'
  '.json'='application/json'; '.webmanifest'='application/manifest+json'; '.png'='image/png'; '.jpg'='image/jpeg'
  '.svg'='image/svg+xml'; '.mp4'='video/mp4'; '.webm'='video/webm'; '.ico'='image/x-icon'; '.txt'='text/plain; charset=utf-8' }
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
try { $listener.Start() } catch { Write-Host "No se pudo abrir el puerto $Port. Prueba: powershell -File servidor.ps1 -Port 8090"; exit 1 }
Write-Host "Kiosko Tecate en http://localhost:$Port/  (Ctrl+C para detener)"
Start-Process "http://localhost:$Port/index.html"
while ($listener.IsListening) {
  $ctx = $listener.GetContext(); $res = $ctx.Response
  try {
    $rel = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath.TrimStart('/')); if ($rel -eq '') { $rel = 'index.html' }
    $path = [IO.Path]::GetFullPath((Join-Path $root $rel))
    if (-not $path.StartsWith($root) -or -not (Test-Path $path -PathType Leaf)) { $res.StatusCode = 404 }
    else {
      $bytes = [IO.File]::ReadAllBytes($path); $ext = [IO.Path]::GetExtension($path).ToLower()
      $res.ContentType = if ($types.ContainsKey($ext)) { $types[$ext] } else { 'application/octet-stream' }
      $res.Headers.Add('Accept-Ranges', 'bytes'); $res.ContentLength64 = $bytes.Length; $res.OutputStream.Write($bytes, 0, $bytes.Length)
    }
  } catch { $res.StatusCode = 500 } finally { $res.Close() }
}
