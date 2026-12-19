$ErrorActionPreference = 'Stop'
Push-Location -LiteralPath (Resolve-Path -LiteralPath "$PSScriptRoot/../..")
try {
  if ((git branch --show-current) -ne 'chibinauts/main') { throw 'Wrong checkout branch.' }
  $changes = git status --porcelain
  if ($LASTEXITCODE -ne 0 -or $changes) { throw 'Commit or save your changes before updating.' }
  git pull --ff-only https://github.com/mcbradd/Chibinauts.git main
  if ($LASTEXITCODE -ne 0) { throw 'Update stopped. Review local and remote history.' }
} finally {
  Pop-Location
}
