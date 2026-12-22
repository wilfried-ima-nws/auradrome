# Serveur local de test : http://localhost:5178/ (accessible depuis cet ordinateur seulement)
# -Photos : autorise en plus l'enregistrement des photos du Lookbook (tools/photos/bake.js)
param([switch]$Photos)
$root = (Split-Path $PSScriptRoot -Parent).TrimEnd('\') + '\'
$origin = 'http://localhost:5178'
$l = New-Object System.Net.HttpListener
$l.Prefixes.Add("$origin/")
$l.TimeoutManager.EntityBody = $l.TimeoutManager.DrainEntityBody = [TimeSpan]::FromSeconds(10)
$l.Start(); Write-Output "ready $origin/"
$mime = @{ '.html'='text/html; charset=utf-8'; '.js'='text/javascript; charset=utf-8'; '.css'='text/css; charset=utf-8'; '.jpg'='image/jpeg'; '.png'='image/png'; '.woff2'='font/woff2' }
$headers = Get-Content (Join-Path $root '_headers') | Where-Object { $_ -match '^\s+([\w-]+): (.+)$' -and $_ -notmatch 'Strict-Transport' } | ForEach-Object { , @($Matches[1], $Matches[2]) }

function Save-Photo($request, $name) {
  # Seule une page de ce serveur peut enregistrer, uniquement une vraie image JPEG, de taille raisonnable
  if (-not $Photos -or $request.Headers['Origin'] -ne $origin) { return 403 }
  if ($request.ContentLength64 -le 0 -or $request.ContentLength64 -gt 5MB) { return 413 }
  $m = New-Object IO.MemoryStream; $request.InputStream.CopyTo($m); $b = $m.ToArray()
  if ($b.Length -lt 4 -or $b[0] -ne 0xFF -or $b[1] -ne 0xD8 -or $b[2] -ne 0xFF) { return 415 }
  [IO.File]::WriteAllBytes((Join-Path $root "photos\$name"), $b)
  204
}
while ($l.IsListening) {
  $c = $l.GetContext()
  try {
    foreach ($h in $headers) { $c.Response.Headers.Set($h[0], $h[1]) }
    $p = [Uri]::UnescapeDataString($c.Request.Url.AbsolutePath).TrimStart('/')
    $method = $c.Request.HttpMethod
    if ($method -eq 'POST' -and $p -match '^save/(lb-[0-9]{1,2}\.jpg)$') { $c.Response.StatusCode = Save-Photo $c.Request $Matches[1] }
    elseif ($method -notin 'GET', 'HEAD') { $c.Response.StatusCode = 405 }
    else {
      if (-not $p -or $p.EndsWith('/')) { $p += 'index.html' }
      $f = [IO.Path]::GetFullPath((Join-Path $root $p)); $type = $mime[[IO.Path]::GetExtension($f).ToLower()]
      $hidden = $p -split '[\\/]' | Where-Object { $_.StartsWith('.') }
      if ($type -and -not $hidden -and $p -notmatch ':' -and $f.StartsWith($root, 'OrdinalIgnoreCase') -and (Test-Path -LiteralPath $f -PathType Leaf)) {
        $b = [IO.File]::ReadAllBytes($f)
        $c.Response.ContentType = $type
        $c.Response.Headers.Set('Cache-Control', 'no-cache')
        $c.Response.ContentLength64 = $b.Length
        if ($method -eq 'GET') { $c.Response.OutputStream.Write($b, 0, $b.Length) }
      } else { $c.Response.StatusCode = 404 }
    }
  } catch { Write-Output "error $($_.Exception.Message)"; try { $c.Response.StatusCode = 400 } catch {} }
  try { $c.Response.Close() } catch {}
}
