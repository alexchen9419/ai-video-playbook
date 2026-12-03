# 把 ai-video-playbook 安裝成 Agent Skill（Windows PowerShell）
#
# 從 GitHub 直接裝（預設裝到 Claude Code 與通用的 ~/.agents/skills）：
#   irm https://raw.githubusercontent.com/alexchen9419/ai-video-playbook/main/install.ps1 | iex
# 指定目標／順便建環境：
#   & ([scriptblock]::Create((irm https://raw.githubusercontent.com/alexchen9419/ai-video-playbook/main/install.ps1))) -Target claude,cursor -Setup
# 在 clone 下來的 repo 裡：
#   powershell -ExecutionPolicy Bypass -File install.ps1 -Target all
#
# -Target：claude、agents（Codex、Cursor、OpenCode、Zed 等共用）、gemini、copilot、cursor、opencode、all，或一個資料夾路徑
param(
  [string[]]$Target = @("claude", "agents"),
  [switch]$Setup,
  [string]$Repo = "https://github.com/alexchen9419/ai-video-playbook.git"
)
$ErrorActionPreference = "Stop"
$Name = "ai-video-playbook"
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

# 來源：本機 repo（這個腳本旁邊有 SKILL.md）或從 GitHub clone
$Src = $null; $Tmp = $null
if ($PSScriptRoot -and (Test-Path (Join-Path $PSScriptRoot "SKILL.md"))) {
  $Src = $PSScriptRoot
} else {
  if (-not (Get-Command git -ErrorAction SilentlyContinue)) { throw "找不到 git，請先安裝 Git，或下載 repo 的 zip 解壓後執行裡面的 install.ps1" }
  $Tmp = Join-Path ([IO.Path]::GetTempPath()) ("aivp_" + [guid]::NewGuid().ToString("N"))
  git clone --depth 1 $Repo $Tmp
  if ($LASTEXITCODE -ne 0) { throw "git clone 失敗：$Repo" }
  $Src = $Tmp
}

$Installed = @()
foreach ($t in $Target) {
  $base = if ($Dirs.Contains($t)) { $Dirs[$t] } else { $t }
  $dest = Join-Path $base $Name
  if ((Resolve-Path $Src).Path -eq [IO.Path]::GetFullPath($dest)) { Write-Host "略過（來源就是目標）：$dest"; continue }
  New-Item -ItemType Directory -Force $dest | Out-Null
  # /MIR 同步；保留目標裡的 .venv 與使用者產生的 build/成品
  robocopy $Src $dest /MIR /XD .git .venv build 成品 .archify __pycache__ /XF *.log /NFL /NDL /NJH /NJS /NP | Out-Null
  if ($LASTEXITCODE -ge 8) { throw "複製失敗（robocopy $LASTEXITCODE）：$dest" }
  $global:LASTEXITCODE = 0
  Write-Host "✓ 已安裝：$dest"
  $Installed += $dest
}
if ($Tmp) { Remove-Item -Recurse -Force $Tmp }

if ($Setup -and $Installed.Count -gt 0) {
  Push-Location $Installed[0]
  try { & powershell -ExecutionPolicy Bypass -File setup.ps1 } finally { Pop-Location }
  Write-Host "環境建在 $($Installed[0])\.venv；其他目標若要用，進那個資料夾再跑一次 setup.ps1。"
} elseif ($Installed.Count -gt 0) {
  Write-Host ""
  Write-Host "下一步：建環境（只要一次）"
  Write-Host "  cd `"$($Installed[0])`"; powershell -ExecutionPolicy Bypass -File setup.ps1"
}
Write-Host "重新開啟 AI 工具後，說「幫我做一支講解影片」之類的需求就會用到這個 skill。"
