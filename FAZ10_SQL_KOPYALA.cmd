@echo off
setlocal
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -Command "Get-Content -LiteralPath '%~dp0SUPABASE_PHASE10_TEK_SEFER.sql' -Raw | Set-Clipboard"
if errorlevel 1 (
  echo SQL panoya kopyalanamadi.
  pause
  exit /b 1
)
start "" "https://supabase.com/dashboard/project/obuvjnneyaamvwpaqhrm/sql/new"
echo.
echo Faz 10 SQL panoya eksiksiz kopyalandi.
echo Supabase SQL Editor acildiginda CTRL+V yapip Run dugmesine basin.
echo.
pause
