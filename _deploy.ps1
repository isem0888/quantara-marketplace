$ErrorActionPreference = 'Continue'
$dir = "D:\Quantara Marketplace"
Set-Location $dir

Write-Host ""
Write-Host "  ============================================" -ForegroundColor Cyan
Write-Host "   QUANTARA MARKETPLACE - DEPLOY TO VERCEL   " -ForegroundColor Cyan
Write-Host "  ============================================" -ForegroundColor Cyan
Write-Host ""

# ── STEP 1: Git ──────────────────────────────────────
Write-Host "  [1/3] Git setup..." -ForegroundColor Yellow
git init 2>&1 | Out-Null
git config user.email "deploy@quantara.io" 2>&1 | Out-Null
git config user.name  "Quantara"           2>&1 | Out-Null
git add -A 2>&1 | Out-Null
$commitOut = git commit -m "Quantara Marketplace - initial deploy" 2>&1
Write-Host "        $commitOut" -ForegroundColor Gray
Write-Host "        Git ready." -ForegroundColor Green
Write-Host ""

# ── STEP 2: Vercel CLI ───────────────────────────────
Write-Host "  [2/3] Installing Vercel CLI..." -ForegroundColor Yellow
npm install -g vercel 2>&1 | Out-Null
Write-Host "        Vercel CLI ready." -ForegroundColor Green
Write-Host ""

# ── STEP 3: Deploy ───────────────────────────────────
Write-Host "  [3/3] Deploying to Vercel..." -ForegroundColor Yellow
Write-Host "        A browser will open for login if needed." -ForegroundColor Gray
Write-Host ""

$result = vercel --prod --yes --name quantara-marketplace 2>&1
$result | ForEach-Object { Write-Host "  $_" }

# Save result to log
$result | Out-File "$dir\deploy_log.txt" -Encoding UTF8

Write-Host ""
Write-Host "  ============================================" -ForegroundColor Cyan
Write-Host "   DONE! Your site URL is shown above." -ForegroundColor Green
Write-Host "   Also saved to: deploy_log.txt" -ForegroundColor Gray
Write-Host "  ============================================" -ForegroundColor Cyan
Write-Host ""
Read-Host "  Press ENTER to close"
