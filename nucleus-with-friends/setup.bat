@echo off
rem Sets up a PC to play Nucleus Co-op games with friends on another network.
rem
rem Run it as administrator. It's safe to run again, because anything that's
rem already installed is left alone.

if not exist "%~dp0modules\main.ps1" (
  echo modules\main.ps1 couldn't be found.
  echo Unzip the whole folder, then run setup.bat from there.
  pause
  exit /b 1
)

powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0modules\main.ps1"
