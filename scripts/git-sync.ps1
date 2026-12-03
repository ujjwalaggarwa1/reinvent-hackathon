# Helper script for micro-commit & push on the `dev` branch.
# Update $CommitMessage below before running:
#   .\scripts\git-sync.ps1

$CommitMessage = "feat(samples): support hardcoded samples on Pages and reformat README"

$ErrorActionPreference = "Stop"

$branch = (git rev-parse --abbrev-ref HEAD).Trim()
if ($branch -ne "dev") {
  Write-Error "Refusing to commit/push on branch '$branch'. Switch to 'dev' first."
  exit 1
}

git add .

$staged = git diff --cached --name-only
$blocked = $staged | Where-Object { $_ -match '(^|/)\.env(\.|$)' -and $_ -notmatch '\.env\.example$' }
if ($blocked) {
  git reset HEAD -- $blocked | Out-Null
  Write-Error "Blocked attempt to stage secret env file(s): $($blocked -join ', ')"
  exit 1
}

if (-not $staged) {
  Write-Host "No changes to commit on 'dev'."
  exit 0
}

git commit -m $CommitMessage
git push
