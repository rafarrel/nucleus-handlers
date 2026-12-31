@echo off
rem Turns the VPN on for online play, and off again afterwards.
rem
rem This needs administrator rights, to join and leave the network.
rem
rem   manage_vpn.bat on <network ID>      Turns the VPN on and starts the check.
rem   manage_vpn.bat off <network ID>     Turns the VPN off and stops the check.
rem   manage_vpn.bat check <network ID>   Turns the VPN off if Nucleus is closed.

set "command=%1"
set "network=%2"
set "zerotier=%ProgramFiles(x86)%\ZeroTier\One\zerotier-cli.bat"

if "%command%"=="on" (
  call "%zerotier%" join %network%
  schtasks /change /tn "Nucleus VPN Check" /enable
  exit /b
)

if "%command%"=="check" (
  tasklist /fi "imagename eq NucleusCoop.exe" | find "NucleusCoop.exe" >nul && exit /b

  rem Nucleus might only be restarting, so wait 10 seconds and look again. The
  rem ping is only used as a timer, because timeout needs a console window.
  ping -n 11 127.0.0.1 >nul
  tasklist /fi "imagename eq NucleusCoop.exe" | find "NucleusCoop.exe" >nul && exit /b
)

rem The command is off, or the check found that Nucleus is closed.
call "%zerotier%" leave %network%
schtasks /change /tn "Nucleus VPN Check" /disable
