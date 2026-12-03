# Update every installed copy of ai-video-playbook (Windows PowerShell).
# This file is ASCII-only on purpose (see install.ps1).
#
# Inside an installed skill folder:
#   powershell -ExecutionPolicy Bypass -File update.ps1            # update if a newer version exists
#   powershell -ExecutionPolicy Bypass -File update.ps1 -Check     # only report versions
# From GitHub:
#   irm https://raw.githubusercontent.com/alexchen9419/ai-video-playbook/main/update.ps1 | iex
#
# Finds installs in the standard skill folders (claude, agents, gemini, copilot, cursor, opencode)
# plus any -Target folder paths, compares SKILL.md metadata.version with the repo, and reinstalls
# outdated copies (keeping .venv). If requirements.txt changed, it re-runs pip in each existing .venv.
param(
  [string[]]$Target = @(),
  [switch]$Check,
  [switch]$Force,
  [string]$Repo = "https://github.com/alexchen9419/ai-video-playbook.git"
)
# Body runs in a script block so `return` (not `exit`) ends it: `exit` would close the window under `irm | iex`.
& {
  $ErrorActionPreference = "Stop"
  $Name = "ai-video-playbook"
  $Bases = @("$HOME\.claude\skills", "$HOME\.agents\skills", "$HOME\.gemini\skills", "$HOME\.copilot\skills",
             "$HOME\.cursor\skills", "$HOME\.config\opencode\skills")
  $Bases += @($Target | ForEach-Object { $_ -split "," } | Where-Object { $_ })

  function Get-SkillVersion([string]$text) {
    $m = [regex]::Match($text, '(?m)^\s*version:\s*"?([0-9][0-9.]*)"?')
    if ($m.Success) { return [version]$m.Groups[1].Value } else { return [version]"0.0" }
  }

  # Installed copies
  $Found = @()
  foreach ($b in $Bases) {
    $d = Join-Path $b $Name
    $f = Join-Path $d "SKILL.md"
    if (Test-Path $f) {
      $full = (Resolve-Path $d).Path
      if ($Found | Where-Object { $_.Dir -eq $full }) { continue }
      if (Test-Path (Join-Path $d ".git")) { Write-Host "Skipped (git checkout, use git pull): $full"; continue }
      $Found += [pscustomobject]@{ Base = $b; Dir = $full; Version = Get-SkillVersion ([IO.File]::ReadAllText($f)) }
    }
  }
  if ($Found.Count -eq 0) { Write-Host "No installed copy of $Name found. Install it with install.ps1 first."; return }

  # Latest version: shallow clone (also used for the update itself)
  if (-not (Get-Command git -ErrorAction SilentlyContinue)) { throw "git not found. Install Git first." }
  $Tmp = Join-Path ([IO.Path]::GetTempPath()) ("aivp_" + [guid]::NewGuid().ToString("N"))
  git -c core.quotepath=false clone -q --depth 1 $Repo $Tmp
  if ($LASTEXITCODE -ne 0) { throw "git clone failed: $Repo" }
  try {
    $Latest = Get-SkillVersion ([IO.File]::ReadAllText((Join-Path $Tmp "SKILL.md")))
    Write-Host "Latest version: $Latest"
    $Outdated = @()
    foreach ($x in $Found) {
      $state = if ($x.Version -lt $Latest) { "update available" } elseif ($Force) { "reinstall (-Force)" } else { "up to date" }
      Write-Host ("  {0}  {1}  ({2})" -f $x.Version, $x.Dir, $state)
      if ($x.Version -lt $Latest -or $Force) { $Outdated += $x }
    }
    if ($Check -or $Outdated.Count -eq 0) { return }

    $NewReq = (Get-FileHash (Join-Path $Tmp "requirements.txt")).Hash
    foreach ($x in $Outdated) {
      $req = Join-Path $x.Dir "requirements.txt"
      $oldReq = if (Test-Path $req) { (Get-FileHash $req).Hash } else { "" }
      & powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $Tmp "install.ps1") -Target $x.Base
      if ($LASTEXITCODE -ne 0) { throw "install.ps1 failed for $($x.Dir)" }
      $py = Join-Path $x.Dir ".venv\Scripts\python.exe"
      if ((Test-Path $py) -and $oldReq -ne $NewReq) {
        Write-Host "requirements.txt changed: updating packages in $($x.Dir)\.venv"
        & $py -m pip install -q -r $req
      }
      Write-Host "[OK] $($x.Version) -> $Latest : $($x.Dir)"
    }
    Write-Host "Restart your AI tool so it reloads the skill."
  } finally {
    Remove-Item -Recurse -Force $Tmp -ErrorAction SilentlyContinue
  }
}
