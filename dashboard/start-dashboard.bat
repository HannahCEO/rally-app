@echo off
title Rally owners dashboard
cd /d "%~dp0"
echo.
echo  Starting the Rally owners dashboard. The first time, installing takes a few minutes...
echo.
if not exist ".env.local" if exist "..\mobile\.env" (
  echo  Copying your Supabase keys from the app .env file...
  powershell -NoProfile -Command "(Get-Content '..\mobile\.env') -replace '^EXPO_PUBLIC_','NEXT_PUBLIC_' | Where-Object { $_ -match '^NEXT_PUBLIC_' } | Set-Content '.env.local'"
)
if not exist ".env.local" (
  echo  First time: the dashboard needs your two Supabase values.
  echo  In Supabase, click Connect, and copy each value. Paste here with a right-click, then press Enter.
  echo.
  set /p "SBURL=  1. Paste your Project URL, it ends with .supabase.co: "
  set /p "SBKEY=  2. Paste your anon or publishable key, the long code: "
)
if not exist ".env.local" (
  call :writekeys
  echo.
  echo  Saved. You won't be asked again.
  echo.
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
exit /b

:writekeys
> ".env.local" echo NEXT_PUBLIC_SUPABASE_URL=%SBURL%
>> ".env.local" echo NEXT_PUBLIC_SUPABASE_ANON_KEY=%SBKEY%
exit /b
