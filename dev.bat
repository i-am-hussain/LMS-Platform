@echo off
setlocal
cd /d "%~dp0"

echo ============================================
echo   Forma - starting API and web app
echo ============================================

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed or not on PATH.
  echo Install Node.js 20.19 or newer from https://nodejs.org and try again.
  pause
  exit /b 1
)

if not exist ".env" (
  if exist ".env.example" (
    copy ".env.example" ".env" >nul
    echo Created .env from .env.example.
    echo Open .env, set MONGO_URI and JWT_SECRET, then run again.
    pause
    exit /b 1
  )
  echo Missing .env in the project root.
  echo Copy .env.example to .env, set MONGO_URI and JWT_SECRET, then run again.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo Installing dependencies...
  call npm install
  if errorlevel 1 (
    echo npm install failed.
    pause
    exit /b 1
  )
)

echo API: http://localhost:5000
echo Web: http://localhost:5173
echo Press Ctrl+C to stop both.

call npx concurrently -k -n API,WEB -c yellow,cyan "npm run dev -w server" "npm run dev -w client"

if errorlevel 1 pause
endlocal
