@echo off
setlocal
cd /d "%~dp0"
title Upload CodeArena to GitHub
echo.
echo  Uploading CodeArena to https://github.com/aakritipokhariya/codearena
echo.
where git >nul 2>nul || (
  echo [X] Git is not installed. Install it from https://git-scm.com/download/win and run this again.
  start "" https://git-scm.com/download/win
  pause
  exit /b 1
)
if not exist .git git init
git config user.name >nul 2>nul || git config user.name "aakritipokhariya"
git config user.email >nul 2>nul || git config user.email "208298289+aakritipokhariya@users.noreply.github.com"
git add -A
git commit -q -m "CodeArena: online coding and evaluation platform" -m "React + Tailwind frontend, Flask + MySQL backend, Judge0 code evaluation, 12 problems, leaderboard and user dashboard." -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>" -m "Claude-Session: https://claude.ai/code/session_012kr3MrgD4xtgTGAKu2CQhV" 2>nul
git branch -M main
git remote remove origin >nul 2>nul
git remote add origin https://github.com/aakritipokhariya/codearena.git
echo [..] Pushing... if a GitHub sign-in window opens, sign in and approve.
git push -u origin main --force
if errorlevel 1 (
  echo.
  echo [X] Push failed. See the message above.
) else (
  echo.
  echo [OK] Done! Open https://github.com/aakritipokhariya/codearena
  start "" https://github.com/aakritipokhariya/codearena
)
pause
