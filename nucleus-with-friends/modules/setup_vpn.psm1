# Installs a VPN (ZeroTier) and sets it up to only be on during online play.

$ErrorActionPreference = "Stop"
Import-Module "$PSScriptRoot\installer_helpers.psm1"

$ZeroTierCli = "${env:ProgramFiles(x86)}\ZeroTier\One\zerotier-cli.bat"

function Install-Vpn($NucleusFolder, $TempFolder) {
  Install-ZeroTier $TempFolder
  $networkId = Join-Network
  Add-VpnTasks $networkId

  # Both shortcuts open Nucleus. The regular one is for playing locally with the
  # VPN off, and the other is for playing online with it on.
  Add-Shortcut "Nucleus Co-op" "Nucleus VPN Off" $NucleusFolder
  Add-Shortcut "Nucleus Co-op (Online)" "Nucleus VPN On" $NucleusFolder
  Write-Host "   Nucleus Co-op and Nucleus Co-op (Online) are in the Start menu."

  # Joining the network turned the VPN on. That was only to ask its owner to
  # approve this PC, so turn it off now. The online shortcut turns it back on.
  Start-ScheduledTask "Nucleus VPN Off"
}

# ---------- Install ----------

# This version is from before the December 2026 breach at ZeroTier. Its hash is
# from Microsoft's winget catalog, so the check doesn't depend on ZeroTier.
$ZeroTierUrl = "https://download.zerotier.com/RELEASES/1.16.2/dist/ZeroTierOne.msi"
$ZeroTierHash = "42514072B0FE44B8F66E0395BCD23A0B1D1642C28ED00831F1527B2F41B14670"

function Install-ZeroTier($TempFolder) {
  # Check for its service, because uninstalling ZeroTier leaves some files behind.
  if (Get-Service "ZeroTier*") {
    Write-Host "   ZeroTier is already installed."
    return
  }

  $msi = Join-Path $TempFolder "ZeroTier.msi"
  Save-WebFile $ZeroTierUrl $msi

  if ((Get-FileHash $msi -Algorithm SHA256).Hash -ne $ZeroTierHash) {
    throw "ZeroTier's installer doesn't match its known hash, so it wasn't run."
  }

  Invoke-Installer "msiexec.exe" "/i `"$msi`" /qn /norestart"
}

# ---------- Join ----------

# Joins a network, so that its owner can approve this PC, and returns its ID.
function Join-Network {
  do {
    $networkId = Read-Host "   Paste the ZeroTier network ID (16 characters)"
    $networkId = $networkId.Trim()
  } until ($networkId -match "^[0-9a-f]{16}$")

  # Let a failed attempt be retried instead of ending the setup.
  $ErrorActionPreference = "Continue"

  # ZeroTier takes a moment to start after it's installed, so keep trying until
  # the network answers.
  for ($i = 0; $i -lt 30; $i++) {
    $result = & {
      & $ZeroTierCli join $networkId
      & $ZeroTierCli listnetworks
    } 2>&1 | Out-String

    # ACCESS_DENIED means that the owner hasn't approved this PC yet.
    if ($result -match "$networkId .* (OK|ACCESS_DENIED) ") {
      Write-Host "   Asked to join network $networkId."
      return $networkId
    }

    Start-Sleep 2 # Seconds
  }

  throw ("ZeroTier couldn't join the network. Check the network ID, or try " +
    "restarting this PC, then run setup.bat again.`n`nZeroTier said: $result")
}

# ---------- Scheduled tasks ----------

$VpnFolder = "$env:ProgramFiles\Nucleus With Friends"

# Adds a scheduled task for each command in manage_vpn.bat. 
#
# Joining and leaving a network requires administrator privileges, so the tasks 
# run as the system. That way, nobody gets an administrator prompt when they play.
function Add-VpnTasks($NetworkId) {
  # Only administrators can change files in Program Files, so other programs
  # can't edit what the tasks run.
  New-Item $VpnFolder -ItemType Directory -Force | Out-Null
  Copy-Item "$PSScriptRoot\manage_vpn.bat" $VpnFolder -Force

  $system = New-ScheduledTaskPrincipal -UserId "S-1-5-18" -RunLevel Highest
  $battery = @{
    AllowStartIfOnBatteries = $true
    DontStopIfGoingOnBatteries = $true
  }

  foreach ($command in "On", "Off", "Check") {
    $arguments = "$($command.ToLower()) $NetworkId"
    $task = @{
      TaskName = "Nucleus VPN $command"
      Principal = $system
      Action = New-ScheduledTaskAction -Execute "cmd.exe" `
        -Argument "/c `"`"$VpnFolder\manage_vpn.bat`" $arguments`""
      Settings = New-ScheduledTaskSettingsSet @battery
    }

    # The check runs every minute, but only once manage_vpn.bat enables it.
    if ($command -eq "Check") {
      $task.Settings = New-ScheduledTaskSettingsSet @battery -Disable
      $task.Trigger = New-ScheduledTaskTrigger -Once -At (Get-Date) `
        -RepetitionInterval (New-TimeSpan -Minutes 1)
    }

    Register-ScheduledTask @task -Force | Out-Null
  }

  # Let anyone who's signed in run the tasks that the shortcuts use. By default,
  # only administrators can.
  $scheduler = New-Object -ComObject Schedule.Service
  $scheduler.Connect()

  foreach ($command in "On", "Off") {
    $task = $scheduler.GetFolder("\").GetTask("Nucleus VPN $command")
    $permissions = $task.GetSecurityDescriptor(4) # 4 is the access list

    # This means (allow;;read and run;;;anyone signed in).
    $signedInCanRun = "(A;;GRGX;;;IU)"
    $task.SetSecurityDescriptor($permissions + $signedInCanRun, 0)
  }
}

# ---------- Shortcuts ----------

# Adds a shortcut that turns the VPN on or off, then opens Nucleus. 
#
# $VpnTask is the name of the scheduled task that turns it on or off.
function Add-Shortcut($Name, $VpnTask, $NucleusFolder) {
  $nucleus = "$NucleusFolder\NucleusCoop.exe"

  # Create it in the Start menu for everyone who uses this PC.
  $startMenu = [Environment]::GetFolderPath("CommonPrograms")
  $shell = New-Object -ComObject WScript.Shell
  $shortcut = $shell.CreateShortcut("$startMenu\$Name.lnk")

  # Turn the VPN on or off, then open Nucleus.
  $shortcut.TargetPath = "$env:SystemRoot\System32\cmd.exe"
  $shortcut.Arguments = '/c schtasks /run /tn "{0}" & start "" "{1}"' -f
    $VpnTask, $nucleus
  $shortcut.WorkingDirectory = $NucleusFolder

  # Use the Nucleus icon instead of cmd's, and start cmd minimized.
  $shortcut.IconLocation = $nucleus
  $shortcut.WindowStyle = 7 # Minimized

  $shortcut.Save()
}

Export-ModuleMember -Function Install-Vpn
