# Assemble src/ en un seul index.html, qui s'ouvre par double-clic.
# Un seul fichier est necessaire : un navigateur refuse les modules separes quand la page est ouverte sans serveur.
# Calcule aussi la politique de securite (CSP) : seuls les scripts et styles assembles ici, identifies par leur empreinte, sont acceptes.
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$src = Join-Path $root 'src'
$utf8 = New-Object System.Text.UTF8Encoding $false
function Read-Source($path) { [IO.File]::ReadAllText((Join-Path $src $path), $utf8).Replace("`r`n", "`n").Trim() }
function Get-Hash($text) { "'sha256-" + [Convert]::ToBase64String([Security.Cryptography.SHA256]::Create().ComputeHash($utf8.GetBytes($text))) + "'" }

# Ordre des scripts : chaque fichier peut utiliser ceux qui le precedent
$scripts = @(
  'moteur/outils', 'moteur/geometrie', 'moteur/textures', 'moteur/materiaux',
  'produits/commun', 'produits/casque', 'produits/enceinte', 'produits/montre', 'produits/lunettes', 'produits/index',
  'moteur/surfaces', 'moteur/peau', 'moteur/cheveux', 'moteur/film',
  'moteur/ambiances', 'moteur/lettrage', 'moteur/rendu', 'moteur/mannequin', 'moteur/decors', 'moteur/chargement', 'moteur/plateau', 'moteur/cadrages', 'moteur/photo',
  'donnees/catalogue', 'donnees/lookbook',
  'interface/gabarit', 'interface/etat', 'interface/camera', 'interface/navigation', 'interface/produit', 'interface/atelier', 'interface/recit',
  'interface/comparateur', 'interface/reperes', 'interface/lookbook', 'interface/vumetres', 'interface/audio', 'interface/panier', 'interface/commande',
  'interface/fenetres', 'interface/secours', 'interface/actions',
  'boucle', 'demarrage'
)
$found = Get-ChildItem (Join-Path $src 'js') -Recurse -Filter *.js | ForEach-Object { $_.FullName.Substring($src.Length + 4).Replace('\', '/') -replace '\.js$', '' }
$missing = $found | Where-Object { $_ -ne 'facade' -and $scripts -notcontains $_ }
if ($missing) { throw "Fichier absent de la liste de build.ps1 : $missing" }

# Scripts tiers : adresses exactes et empreintes
$cdn = 'https://cdn.jsdelivr.net/npm/'
$libs = (Read-Source 'bibliotheques.txt') -split "`n" | Where-Object { $_ -match '^[+-] ' } | ForEach-Object { $p = $_ -split ' '; [pscustomobject]@{ now = $p[0] -eq '+'; url = $cdn + $p[1]; hash = $p[2] } }
$url = @{}; foreach ($n in 'three.module.min', 'three-mesh-bvh', 'three-gpu-pathtracer') { $url[$n] = ($libs | Where-Object { $_.url -match [regex]::Escape($n) } | Select-Object -First 1).url }
$jsm = $url['three.module.min'] -replace 'build/.*$', 'examples/jsm/'
$map = "{""imports"":{""three"":""$($url['three.module.min'])"",""three/addons/"":""$jsm"",""three/examples/jsm/"":""$jsm"",""three-mesh-bvh"":""$($url['three-mesh-bvh'])"",""three-gpu-pathtracer"":""$($url['three-gpu-pathtracer'])""},`n""integrity"":{`n" +
  (($libs | ForEach-Object { """$($_.url)"":""$($_.hash)""" }) -join ",`n") + "}}"
$preload = ($libs | Where-Object now | ForEach-Object { "<link rel=""modulepreload"" href=""$($_.url)"" integrity=""$($_.hash)"" crossorigin>" }) -join "`n"

$css = (Get-ChildItem (Join-Path $src 'css') -Filter *.css | Sort-Object Name | ForEach-Object { "/* ===== $($_.Name) ===== */`n" + (Read-Source "css/$($_.Name)") }) -join "`n`n"
$css = "`n$css`n"
$js = "`n" + (($scripts | ForEach-Object { "/* ===== $_.js ===== */`n" + (Read-Source "js/$_.js") }) -join "`n`n") + "`n"
$theme = Read-Source 'js/facade.js'

$scriptHosts = ($libs | ForEach-Object { ($_.url -replace '(@[\d.]+/).*$', '$1') } | Select-Object -Unique) -join ' '
$assets = 'https://cdn.jsdelivr.net/gh/mrdoob/three.js@r180/ https://cdn.jsdelivr.net/npm/@webxr-input-profiles/ https://dl.polyhaven.org/file/ph-assets/'
$csp = @(
  "default-src 'none'"
  "script-src $(Get-Hash $map) $(Get-Hash $theme) $(Get-Hash $js) $scriptHosts"
  "style-src $(Get-Hash $css)"
  "font-src 'self'"
  "img-src 'self' data: blob: $assets"
  "connect-src blob: $assets"
  "base-uri 'none'"
  "form-action 'none'"
  "require-trusted-types-for 'script'"
  "trusted-types aura"
) -join '; '

$page = Read-Source 'page.html'
foreach ($m in [regex]::Matches($page, '<!-- @html ([\w-]+) -->')) { $page = $page.Replace($m.Value, (Read-Source "html/$($m.Groups[1].Value).html")) }
if ($page -match '\son[a-z]+="|\sstyle="|javascript:') { throw "Script ou style ecrit dans le HTML, refuse par la politique de securite : $($Matches[0])" }
$page = $page.Replace('<!-- @csp -->', "<meta http-equiv=""Content-Security-Policy"" content=""$csp"">").Replace('<!-- @importmap -->', "<script type=""importmap"">$map</script>`n$preload")
$page = $page.Replace('<!-- @theme -->', "<script>$theme</script>").Replace('<!-- @css -->', "<style>$css</style>").Replace('<!-- @js -->', "<script type=""module"">$js</script>")
[IO.File]::WriteAllText((Join-Path $root 'index.html'), $page + "`n", $utf8)
Write-Output "index.html : $([math]::Round($page.Length / 1024)) Ko, $($scripts.Count) scripts, politique de securite a jour"

# Dossier a deposer chez l'hebergeur : seulement ce qui doit etre public
$online = Join-Path $root 'en-ligne'
foreach ($d in 'photos', 'polices') { New-Item -ItemType Directory -Force (Join-Path $online $d) | Out-Null }
Copy-Item (Join-Path $root 'index.html'), (Join-Path $root '_headers') $online -Force
Copy-Item (Join-Path $root 'photos\*.jpg') (Join-Path $online 'photos') -Force
Copy-Item (Join-Path $root 'polices\*') (Join-Path $online 'polices') -Force
$size = (Get-ChildItem $online -Recurse -File | Measure-Object Length -Sum).Sum
Write-Output "en-ligne : pret a deposer, $([math]::Round($size / 1MB, 1)) Mo"
