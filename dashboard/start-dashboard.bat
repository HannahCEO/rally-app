@echo off
title Rally owners dashboard
cd /d "%~dp0"
echo.
echo  Starting the Rally owners dashboard. The first time, installing takes a few minutes...
echo.
if not exist ".env.local" (
  echo  The .env.local file with your Supabase keys is missing from this folder.
  echo  Copy it into this folder, next to this file, then double-click this file again.
  echo.
  pause
  exit /b
)
if not exist "node_modules" call npm install
if exist ".next" rmdir /s /q ".next"
echo.
echo  Building the dashboard...
call npm run build
if errorlevel 1 (
  echo.
  echo  BUILD FAILED. Copy the red text above and send it to Claude.
  echo.
  pause
  exit /b
)
echo.
echo  Ready. Open http://localhost:3000 in your web browser.
echo  Keep this window open while you use the dashboard. Close it to stop.
echo.
start "" http://localhost:3000
call npm run start
pause
