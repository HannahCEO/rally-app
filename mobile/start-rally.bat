@echo off
title Rally
cd /d "%~dp0"
echo.
echo  Starting Rally. The first time, installing takes a few minutes...
echo.
if not exist ".env" (
  echo  The .env file with your Supabase keys is missing from this folder.
  echo  Save it here, next to this file, then double-click this file again.
  echo.
  pause
  exit /b
)
if not exist "node_modules" call npm install
echo.
echo  When the QR code appears, scan it with your iPhone camera.
echo  Keep this window open while you test. Close it to stop the app.
echo.
call npx expo start
pause
