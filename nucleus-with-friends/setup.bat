@echo off
rem This script starts the setup tool. Run it with administrator privileges.

if not exist "%~dp0modules\main.ps1" (
  echo modules\main.ps1 couldn't be found.
  echo Unzip the whole folder, then run setup.bat from there.
  pause
  exit /b 1
)

fltmc >nul 2>&1
if errorlevel 1 (
  echo This needs administrator rights.
  echo Right-click setup.bat and choose "Run as administrator".
  pause
  exit /b 1
)

powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0modules\main.ps1"
