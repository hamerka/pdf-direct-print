# Build a self-contained Windows x64 release. Only the release builder needs npm/internet.
[CmdletBinding()]
param([string]$OutputDirectory)
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$root = $PSScriptRoot
if ([string]::IsNullOrWhiteSpace($root)) {
    $root = Split-Path -Parent $MyInvocation.MyCommand.Path
}
if ([string]::IsNullOrWhiteSpace($OutputDirectory)) {
    $OutputDirectory = Join-Path $root 'dist'
}
$npm = (Get-Command npm.cmd -ErrorAction Stop).Source
$nodeVersion = '24.22.3'
$pdfTag = 'chromium/8086'
$pdfHash = '1fd8af952832dbb0eb16d9249f68fe09e5f5ebf7c3dd9f6066ea2720cc28487d'
$koffiVersion = '3.3.8'
$manifest = Get-Content (Join-Path $root 'manifest.json') -Raw | ConvertFrom-Json
if ($manifest.version -ne '0.6.2') { throw 'Unexpected plugin version.' }
$files = @('main.js','manifest.json','styles.css','nativeworker.js','check-vector.cjs','README.md','README.pl.md','CHANGELOG.md','LICENSE','THIRD_PARTY_NOTICES.md')
foreach ($file in $files) { if (-not (Test-Path -LiteralPath (Join-Path $root $file) -PathType Leaf)) { throw "Missing $file" } }
$tmp = Join-Path ([IO.Path]::GetTempPath()) ('pdp-build-' + [Guid]::NewGuid().ToString('N'))
$stage = Join-Path $tmp 'pdf-direct-print'
$native = Join-Path $stage 'native'
$nodeExtract = Join-Path $tmp 'node-distribution'
$pdfExtract = Join-Path $tmp 'pdfium-distribution'
$utf8 = New-Object System.Text.UTF8Encoding($false)
New-Item -ItemType Directory -Force -Path $native,$nodeExtract,$pdfExtract | Out-Null
try {
    foreach ($file in $files) { Copy-Item -LiteralPath (Join-Path $root $file) -Destination $stage }
    Write-Host 'Downloading portable Node.js...'
    $base = "https://nodejs.org/dist/v$nodeVersion"
    $nodeName = "node-v$nodeVersion-win-x64.zip"
    $nodeZip = Join-Path $tmp $nodeName
    $checksums = Join-Path $tmp 'SHASUMS256.txt'
    Invoke-WebRequest -UseBasicParsing -Uri "$base/$nodeName" -OutFile $nodeZip
    Invoke-WebRequest -UseBasicParsing -Uri "$base/SHASUMS256.txt" -OutFile $checksums
    $pattern = '^([0-9a-fA-F]{64})\s+\*?' + [regex]::Escape($nodeName) + '$'
    $match = @(Get-Content $checksums | Where-Object { $_ -match $pattern })
    if ($match.Count -ne 1) { throw 'Node.js archive missing from official checksum list.' }
    $expected = [regex]::Match($match[0],$pattern).Groups[1].Value
    if ((Get-FileHash $nodeZip -Algorithm SHA256).Hash -ne $expected) { throw 'Node.js checksum mismatch.' }
    Expand-Archive -LiteralPath $nodeZip -DestinationPath $nodeExtract
    $nodeFolder = Join-Path $nodeExtract "node-v$nodeVersion-win-x64"
    $node = Join-Path $native 'node.exe'
    Copy-Item -LiteralPath (Join-Path $nodeFolder 'node.exe') -Destination $node
    Copy-Item -LiteralPath (Join-Path $nodeFolder 'LICENSE') -Destination (Join-Path $native 'LICENSE-Node.js.txt')
    $version = & $node -p 'process.version'
    if ($LASTEXITCODE -ne 0 -or $version -ne "v$nodeVersion") { throw "Portable Node.js version verification failed: $version" }
    $platform = & $node -p 'process.platform'
    if ($LASTEXITCODE -ne 0 -or $platform -ne 'win32') { throw 'Unexpected Node.js platform.' }
    $arch = & $node -p 'process.arch'
    if ($LASTEXITCODE -ne 0 -or $arch -ne 'x64') { throw 'Unexpected Node.js architecture.' }
    Write-Host 'Downloading PDFium...'
    $pdfArchive = Join-Path $tmp 'pdfium-win-x64.tgz'
    $encoded = [Uri]::EscapeDataString($pdfTag)
    Invoke-WebRequest -UseBasicParsing -Uri "https://github.com/bblanchon/pdfium-binaries/releases/download/$encoded/pdfium-win-x64.tgz" -OutFile $pdfArchive
    if ((Get-FileHash $pdfArchive -Algorithm SHA256).Hash -ne $pdfHash) { throw 'PDFium checksum mismatch.' }
    & tar.exe -xzf $pdfArchive -C $pdfExtract
    if ($LASTEXITCODE -ne 0) { throw 'PDFium extraction failed.' }
    Copy-Item -LiteralPath (Join-Path $pdfExtract 'bin\pdfium.dll') -Destination $native
    $licenses = Join-Path $native 'pdfium-distribution'
    New-Item -ItemType Directory -Force -Path $licenses | Out-Null
    Get-ChildItem -LiteralPath $pdfExtract -Force | Where-Object { $_.Name -match '^(LICENSE|NOTICE|README|VERSION|AUTHORS|COPYING|COPYRIGHT)' -or $_.Name -eq 'licenses' } | Copy-Item -Destination $licenses -Recurse -Force
    if (@(Get-ChildItem -LiteralPath $licenses -Recurse -File).Count -eq 0) { throw 'PDFium license files missing.' }
    Write-Host 'Installing pinned Koffi and Windows x64 prebuilt package into staging...'
    $pkg = '{"name":"pdp-native-runtime","private":true,"version":"0.6.2","dependencies":{"koffi":"'+$koffiVersion+'","@koromix/koffi-win32-x64":"'+$koffiVersion+'"}}'
    [IO.File]::WriteAllText((Join-Path $native 'package.json'),$pkg,$utf8)
    & $npm install --prefix $native --omit=dev --ignore-scripts --no-audit --no-fund --os=win32 --cpu=x64 --registry=https://registry.npmjs.org/
    if ($LASTEXITCODE -ne 0) { throw 'Koffi installation failed.' }
    foreach ($name in @('koffi','@koromix/koffi-win32-x64')) {
        $installed = Get-Content (Join-Path $native "node_modules/$name/package.json") -Raw | ConvertFrom-Json
        if ($installed.version -ne $koffiVersion) { throw "Unexpected version of $name" }
    }
    # Verify with the bundled executable, not the system Node.js. No job is printed.
    & $node (Join-Path $stage 'check-vector.cjs')
    if ($LASTEXITCODE -ne 0) { throw 'PDFium/Koffi portable smoke test failed.' }
    $info = [ordered]@{node=$nodeVersion;pdfium='157.0.8086';koffi=$koffiVersion;platform='win32-x64';nodeArchiveSHA256=$expected;pdfiumArchiveSHA256=$pdfHash}
    [IO.File]::WriteAllText((Join-Path $native 'versions.json'),($info | ConvertTo-Json),$utf8)
    New-Item -ItemType Directory -Force -Path $OutputDirectory | Out-Null
    $out = Join-Path (Resolve-Path -LiteralPath $OutputDirectory).Path 'PDF-Direct-Print-0.6.2-Standalone-win-x64.zip'
    $tempZip = Join-Path $tmp 'release.zip'
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    [IO.Compression.ZipFile]::CreateFromDirectory($stage,$tempZip,[IO.Compression.CompressionLevel]::Optimal,$false)
    # Check the actual ZIP is relocatable and loads without the builder PATH.
    $verify = Join-Path $tmp 'verify portable with spaces'
    [IO.Compression.ZipFile]::ExtractToDirectory($tempZip,$verify)
    $oldPath = $env:PATH; $oldOptions = $env:NODE_OPTIONS; $oldNodePath = $env:NODE_PATH
    try {
        $env:PATH = "$env:SystemRoot\System32;$env:SystemRoot"
        $env:NODE_OPTIONS = ''; $env:NODE_PATH = ''
        & (Join-Path $verify 'native\node.exe') (Join-Path $verify 'check-vector.cjs')
        if ($LASTEXITCODE -ne 0) { throw 'Relocated offline runtime smoke test failed.' }
    } finally { $env:PATH=$oldPath; $env:NODE_OPTIONS=$oldOptions; $env:NODE_PATH=$oldNodePath }
    Move-Item -LiteralPath $tempZip -Destination $out -Force
    Write-Host "READY: $out" -ForegroundColor Green
    Get-FileHash -LiteralPath $out -Algorithm SHA256 | Format-List
} finally { Remove-Item -LiteralPath $tmp -Recurse -Force -ErrorAction SilentlyContinue }
