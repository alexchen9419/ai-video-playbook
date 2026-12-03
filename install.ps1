# Install ai-video-playbook as an Agent Skill (Windows PowerShell).
# This file is ASCII-only on purpose: `irm | iex` in Windows PowerShell 5.1 mis-decodes UTF-8.
#
# From GitHub (default targets: Claude Code + the shared ~/.agents/skills):
#   irm https://raw.githubusercontent.com/alexchen9419/ai-video-playbook/main/install.ps1 | iex
# Choose targets / also build the Python environment:
#   & ([scriptblock]::Create((irm https://raw.githubusercontent.com/alexchen9419/ai-video-playbook/main/install.ps1))) -Target claude,cursor -Setup
# From a cloned repo:
#   powershell -ExecutionPolicy Bypass -File install.ps1 -Target all
#
# -Target: claude, agents (Codex, Cursor, OpenCode, Zed...), gemini, copilot, cursor, opencode, all, or a folder path
param(
  [string[]]$Target = @("claude", "agents"),
  [switch]$Setup,
  [string]$Repo = "https://github.com/alexchen9419/ai-video-playbook.git"
)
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

if ($Setup -and $Installed.Count -gt 0) {
  Push-Location $Installed[0]
  try { & powershell -ExecutionPolicy Bypass -File setup.ps1 } finally { Pop-Location }
  Write-Host "Python environment: $($Installed[0])\.venv (run setup.ps1 in other targets if you use them)."
} elseif ($Installed.Count -gt 0 -and -not (Test-Path (Join-Path $Installed[0] ".venv"))) {
  Write-Host ""
  Write-Host "Next: build the environment once:"
  Write-Host "  cd `"$($Installed[0])`"; powershell -ExecutionPolicy Bypass -File setup.ps1"
}
Write-Host "Restart your AI tool, then ask it to make a video (e.g. 'make an explainer video')."
