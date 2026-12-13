@echo off
title Rally owners dashboard
cd /d "%~dp0"
echo.
echo  Starting the Rally owners dashboard. The first time, installing takes a few minutes...
echo.
if not exist ".env.local" (
  echo  The .env.local file with your Supabase keys is missing from this folder.
  echo  See docs\PHASE-2-TRY-IT.md, then double-click this file again.
  echo.
  pause
  exit /b
)
if not exist "node_modules" call npm install
call npm run build
echo.
echo  Open http://localhost:3000 in your web browser.
echo  Keep this window open while you use the dashboard. Close it to stop.
echo.
start "" http://localhost:3000
call npm run start
pause
