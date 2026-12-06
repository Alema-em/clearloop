# Feeds each prompt file to Cursor's command-line agent, then runs the tests. Stops on the first failure.
# Before using: install the Cursor CLI and check its command name and flags with:  cursor-agent --help
# (it may be called "cursor-agent" or "agent"; adjust $agent and the flags below to match your version).
# WARNING: flags that skip approvals let the agent run commands without asking. Use only in this repo.
$agent = "cursor-agent"
$files = Get-ChildItem prompts\0[1-9]-*.md | Sort-Object Name
foreach ($f in $files) {
  Write-Host "=== Running $($f.Name) ==="
  $prompt = Get-Content $f.FullName -Raw
  & $agent -p $prompt
  if ($LASTEXITCODE -ne 0) { Write-Host "Agent failed on $($f.Name)"; break }
  npm test
  if ($LASTEXITCODE -ne 0) { Write-Host "Tests failed after $($f.Name)"; break }
  npm run typecheck
  if ($LASTEXITCODE -ne 0) { Write-Host "Typecheck failed after $($f.Name)"; break }
}
