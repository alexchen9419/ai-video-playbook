# Install ai-video-playbook as an Agent Skill (Windows PowerShell).
# This file is ASCII-only on purpose: `irm | iex` in Windows PowerShell 5.1 mis-decodes UTF-8.
#
# From GitHub (default targets: Claude Code + the shared ~/.agents/skills):
#   irm https://raw.githubusercontent.com/alexchen9419/ai-video-playbook/main/install.ps1 | iex
# It also builds the Python environment (.venv, packages, Chromium) in every target that has none,
# installing Python with winget first if it is missing, then measures how many animation renders this
# machine runs fastest in parallel (tools bench.py, 1-2 minutes, saved to ~/.ai-video-playbook/machine.json).
# Use -NoSetup to only copy files, -NoBench to skip the speed test.
# Choose targets:
#   & ([scriptblock]::Create((irm https://raw.githubusercontent.com/alexchen9419/ai-video-playbook/main/install.ps1))) -Target claude,cursor
# From a cloned repo:
#   powershell -ExecutionPolicy Bypass -File install.ps1 -Target all
#
# -Target: claude, agents (Codex, Cursor, OpenCode, Zed...), gemini, copilot, cursor, opencode, all, or a folder path
param(
  [string[]]$Target = @("claude", "agents"),
  [switch]$NoSetup,
  [switch]$NoBench,
  [switch]$Setup,   # kept for old commands; setup is now the default
  [string]$Repo = "https://github.com/alexchen9419/ai-video-playbook.git"
)
# Body runs in a script block so `return` (not `exit`) ends it: `exit` would close the window under `irm | iex`.
& {
  $ErrorActionPreference = "Stop"
  $Name = "ai-video-playbook"
  $OutDir = [string][char]0x6210 + [char]0x54C1   # the per-project output folder name used by the tools
  $Dirs = [ordered]@{
    claude   = "$HOME\.claude\skills"
    agents   = "$HOME\.agents\skills"
    gemini   = "$HOME\.gemini\skills"
    copilot  = "$HOME\.copilot\skills"
    cursor   = "$HOME\.cursor\skills"
    opencode = "$HOME\.config\opencode\skills"
  }
  $Target = @($Target | ForEach-Object { $_ -split "," } | Where-Object { $_ })
  if ($Target -contains "all") { $Target = @($Dirs.Keys) }

  # Source: the local repo (SKILL.md next to this script) or a fresh clone from GitHub
  $Src = $null; $Tmp = $null
  if ($PSScriptRoot -and (Test-Path (Join-Path $PSScriptRoot "SKILL.md"))) {
    $Src = $PSScriptRoot
  } else {
    if (-not (Get-Command git -ErrorAction SilentlyContinue)) { throw "git not found. Install Git, or download the repo zip and run install.ps1 inside it." }
    $Tmp = Join-Path ([IO.Path]::GetTempPath()) ("aivp_" + [guid]::NewGuid().ToString("N"))
    git -c core.quotepath=false clone -q --depth 1 $Repo $Tmp
    if ($LASTEXITCODE -ne 0) { throw "git clone failed: $Repo" }
    $Src = $Tmp
  }

  $Installed = @()
  foreach ($t in $Target) {
    $base = if ($Dirs.Contains($t)) { $Dirs[$t] } else { $t }
    $dest = Join-Path $base $Name
    if ((Resolve-Path $Src).Path -eq [IO.Path]::GetFullPath($dest)) { Write-Host "Skipped (source is the target): $dest"; continue }
    New-Item -ItemType Directory -Force $dest | Out-Null
    # Mirror the files; keep .venv and generated build/output folders in the target
    robocopy $Src $dest /MIR /XD .git .venv build $OutDir .archify __pycache__ /XF *.log /NFL /NDL /NJH /NJS /NP | Out-Null
    if ($LASTEXITCODE -ge 8) { throw "Copy failed (robocopy $LASTEXITCODE): $dest" }
    $global:LASTEXITCODE = 0
    Write-Host "[OK] Installed: $dest"
    $Installed += $dest
  }
  if ($Tmp) { Remove-Item -Recurse -Force $Tmp }

  if ($NoSetup -or $Installed.Count -eq 0) {
    if ($Installed.Count -gt 0) { Write-Host "Skipped environment setup (-NoSetup). Run setup.ps1 in the skill folder later." }
    return
  }

  function Test-Python {
    try { $v = & python -c "import sys; print(sys.version_info >= (3, 10))" 2>$null; return ($LASTEXITCODE -eq 0 -and "$v".Trim() -eq "True") } catch { return $false }
  }
  if (-not (Test-Python)) {
    if (-not (Get-Command winget -ErrorAction SilentlyContinue)) { throw "Python 3.10+ not found and winget is unavailable. Install Python from https://www.python.org/downloads/ and run this again." }
    Write-Host "Python 3.10+ not found: installing Python 3.12 with winget..."
    winget install -e --id Python.Python.3.12 --scope user --silent --accept-package-agreements --accept-source-agreements
    $env:Path = [Environment]::GetEnvironmentVariable("Path", "User") + ";" + [Environment]::GetEnvironmentVariable("Path", "Machine")
    if (-not (Test-Python)) { throw "Python was installed but is not on PATH yet. Open a new PowerShell window and run this again." }
  }

  foreach ($d in $Installed) {
    if (Test-Path (Join-Path $d ".venv\Scripts\python.exe")) { Write-Host "Environment already built: $d\.venv"; continue }
    Write-Host ""; Write-Host "Building the Python environment in $d (a few minutes the first time)..."
    Push-Location $d
    try { & powershell -NoProfile -ExecutionPolicy Bypass -File setup.ps1 } finally { Pop-Location }
    if ($LASTEXITCODE -ne 0) { throw "setup.ps1 failed in $d" }
  }
  # Measure the fastest parallel render count once per machine (re-run later with bench.py --force)
  $Mf = Join-Path $HOME ".ai-video-playbook\machine.json"
  if (-not $NoBench -and -not (Test-Path $Mf)) {
    $ToolDir = [string][char]0x5DE5 + [char]0x5177   # the tools folder name
    $py = Join-Path $Installed[0] ".venv\Scripts\python.exe"; $bench = Join-Path (Join-Path $Installed[0] $ToolDir) "bench.py"
    Write-Host ""; Write-Host "Measuring animation render speed (1-2 minutes)..."
    & $py $bench
    if ($LASTEXITCODE -ne 0) { Write-Host "Speed test did not finish; run it later: $py $bench"; $global:LASTEXITCODE = 0 }
  }
  Write-Host ""
  Write-Host "Done. Restart your AI tool, then ask it to make a video (e.g. 'make an explainer video')."
}
