# Copia o App Balaústre (pasta App-Balaustre-Portatil, ao lado deste site)
# para irmaos/balaustre. O app continua sendo editado na pasta original;
# rode este script depois de cada mudança para atualizar o site.
#
# Uso (no PowerShell, dentro da pasta do site):  .\atualizar-app.ps1

$origem  = Join-Path (Split-Path $PSScriptRoot -Parent) "App-Balaustre-Portatil"
$destino = Join-Path $PSScriptRoot "irmaos\balaustre"

$arquivos = @(
  "index.html",
  "jszip.min.js",
  "word-template-base64.js",
  "word-header-image.js",
  "pdf.min.js",
  "pdf.worker.min.js",
  "BRASÃO.png"
)

if (-not (Test-Path $origem)) {
  Write-Error "Pasta do app não encontrada: $origem"
  exit 1
}

New-Item -ItemType Directory -Force $destino | Out-Null
$faltando = @()
foreach ($arquivo in $arquivos) {
  $de = Join-Path $origem $arquivo
  if (Test-Path -LiteralPath $de) {
    Copy-Item -LiteralPath $de -Destination (Join-Path $destino $arquivo) -Force
    Write-Output "copiado: $arquivo"
  } else {
    $faltando += $arquivo
  }
}

if ($faltando.Count) {
  Write-Warning ("Não encontrados na pasta do app: " + ($faltando -join ", "))
} else {
  Write-Output "App atualizado em irmaos\balaustre."
}
