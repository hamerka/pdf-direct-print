# One-time installation; execute deliberately from the plugin folder.
$ErrorActionPreference = 'Stop'
$root = $PSScriptRoot
$native = Join-Path $root 'native'
$node = (Get-Command node.exe -ErrorAction Stop).Source
$npm = (Get-Command npm.cmd -ErrorAction Stop).Source
$arch = (& $node -p 'process.arch').Trim()
if ($LASTEXITCODE -ne 0 -or $arch -notin @('x64','arm64')) { throw 'Wymagany Node.js dla Windows x64 albo ARM64.' }
if (-not (Test-Path (Join-Path $root 'nativeworker.js'))) { throw 'Brak nativeworker.js. Najpierw skopiuj pliki wtyczki.' }
New-Item -ItemType Directory -Force -Path $native | Out-Null
$utf8 = New-Object System.Text.UTF8Encoding($false)
$config = Join-Path $native 'node-path.json'
Remove-Item $config -ErrorAction SilentlyContinue
[IO.File]::WriteAllText((Join-Path $native 'package.json'), '{"name":"pdp-native-runtime","private":true,"version":"0.6.0","dependencies":{"koffi":"3.3.8"}}', $utf8)
& $npm install --prefix $native --omit=dev --no-audit --no-fund
if ($LASTEXITCODE -ne 0) { throw 'Nie udało się zainstalować Koffi.' }
$tag = 'chromium/8086'
$encoded = [Uri]::EscapeDataString($tag)
$assetName = "pdfium-win-$arch.tgz"
$expected = @{
    x64 = '1fd8af952832dbb0eb16d9249f68fe09e5f5ebf7c3dd9f6066ea2720cc28487d'
    arm64 = '1799b8034e6d64946fec0ae79f3edfc8ba58ccd80c70a46194803b1eba408344'
}[$arch]
$url = "https://github.com/bblanchon/pdfium-binaries/releases/download/$encoded/$assetName"
$tmp = Join-Path ([IO.Path]::GetTempPath()) ('pdp-native-' + [Guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $tmp | Out-Null
try {
    $archive = Join-Path $tmp $assetName
    Invoke-WebRequest -UseBasicParsing -Uri $url -OutFile $archive
    if ((Get-FileHash $archive -Algorithm SHA256).Hash.ToLowerInvariant() -ne $expected) { throw 'Suma kontrolna PDFium nie jest zgodna.' }
    & tar.exe -xzf $archive -C $tmp
    if ($LASTEXITCODE -ne 0) { throw 'Nie udało się rozpakować PDFium.' }
    $dll = Join-Path $tmp 'bin\pdfium.dll'
    if (-not (Test-Path $dll)) { throw 'Brak pdfium.dll w archiwum.' }
    Copy-Item $dll (Join-Path $native 'pdfium.dll') -Force
    $licenses = Join-Path $native 'pdfium-distribution'
    New-Item -ItemType Directory -Force -Path $licenses | Out-Null
    Get-ChildItem -Path $tmp -Force | Where-Object { $_.Name -match '^(LICENSE|NOTICE|README|VERSION|AUTHORS)' -or $_.Name -eq 'licenses' } | Copy-Item -Destination $licenses -Recurse -Force
    # Load exact DLL and check required exports in an independent Node process.
    & $node (Join-Path $root 'check-vector.cjs')
    if ($LASTEXITCODE -ne 0) { throw 'PDFium/Koffi nie przeszedł kontroli ładowania.' }
    [IO.File]::WriteAllText($config, (ConvertTo-Json -InputObject $node -Compress), $utf8)
    Write-Host 'PDFium i Koffi zainstalowane. Możesz uruchomić Obsidiana.' -ForegroundColor Green
} finally { Remove-Item $tmp -Recurse -Force -ErrorAction SilentlyContinue }
