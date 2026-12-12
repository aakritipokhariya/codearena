@echo off
setlocal
cd /d "%~dp0"
title CodeArena launcher
echo.
echo  ==============================================
echo     CodeArena - one-click local launcher
echo  ==============================================
echo.

rem ---------- find Python ----------
set "PY="
py -3 -c "import sys" >nul 2>nul && set "PY=py -3"
if not defined PY python -c "import sys" >nul 2>nul && set "PY=python"
if not defined PY if exist "%USERPROFILE%\anaconda3\python.exe" set "PY=%USERPROFILE%\anaconda3\python.exe"
if not defined PY if exist "%LOCALAPPDATA%\anaconda3\python.exe" set "PY=%LOCALAPPDATA%\anaconda3\python.exe"
if not defined PY if exist "%ProgramData%\anaconda3\python.exe" set "PY=%ProgramData%\anaconda3\python.exe"
if not defined PY (
  echo [X] Python was not found. Install it from https://www.python.org/downloads/ ^(tick "Add to PATH"^) and run this again.
  start "" https://www.python.org/downloads/
  pause
  exit /b 1
)
echo [OK] Python: %PY%

rem ---------- find Node.js ----------
set "NPM="
for /f "delims=" %%i in ('where npm.cmd 2^>nul') do if not defined NPM set "NPM=%%i"
if not defined NPM if exist "%ProgramFiles%\nodejs\npm.cmd" set "NPM=%ProgramFiles%\nodejs\npm.cmd" & set "PATH=%ProgramFiles%\nodejs;%PATH%"
if not defined NPM (
  echo [X] Node.js was not found. Install the LTS version from https://nodejs.org and run this again.
  start "" https://nodejs.org
  pause
  exit /b 1
)
echo [OK] Node.js found

rem ---------- backend ----------
cd backend
if not exist .env (
  echo [..] Creating backend\.env for local demo ^(SQLite database + local code runner^)
  > .env echo DATABASE_URL=sqlite:///codearena.db
  >> .env echo JWT_SECRET_KEY=local-dev-secret-change-me
  >> .env echo JUDGE_MODE=local
  >> .env echo CORS_ORIGINS=*
)
if not exist venv\Scripts\python.exe (
  echo [..] Creating Python virtual environment...
  %PY% -m venv venv || (echo [X] Could not create venv & pause & exit /b 1)
)
echo [..] Installing backend packages ^(first run takes a minute^)...
venv\Scripts\python -m pip install -q --disable-pip-version-check -r requirements.txt || (echo [X] pip install failed & pause & exit /b 1)
venv\Scripts\python seed.py || (echo [X] Database setup failed & pause & exit /b 1)
netstat -ano | findstr ":5000 " | findstr LISTENING >nul && (echo [OK] Backend already running on port 5000) || start "CodeArena backend (Flask :5000)" cmd /k "venv\Scripts\python app.py"
cd ..

rem ---------- frontend ----------
cd frontend
if not exist node_modules\.bin\vite.cmd (
  echo [..] Installing frontend packages ^(first run takes 1-2 minutes^)...
  call "%NPM%" install --no-audit --no-fund || (echo [X] npm install failed & pause & exit /b 1)
)
netstat -ano | findstr ":5173 " | findstr LISTENING >nul && (echo [OK] Frontend already running on port 5173) || start "CodeArena frontend (Vite :5173)" cmd /k ""%NPM%" run dev"
cd ..

rem ---------- open VS Code and the website ----------
where code >nul 2>nul && start "" code "%~dp0"
echo [..] Waiting for the servers to start...
timeout /t 8 /nobreak >nul
start "" http://localhost:5173
echo.
echo  CodeArena is running at  http://localhost:5173
echo  Keep the two server windows open. Close them to stop the app.
echo.
pause
