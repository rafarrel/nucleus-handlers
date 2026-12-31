# This script orchestrates all the steps in the setup tool.
#
# It should be called by setup.bat instead of directly, so that it can be run as
# administrator by right-clicking, without opening PowerShell first.

$ErrorActionPreference = "Stop"

$NucleusFolder = "C:\NucleusCo-op"

# Installers are downloaded here and run as administrator. Only administrators
# can change files in Program Files, so other programs can't swap them.
$TempFolder = "$env:ProgramFiles\nucleus-setup-temp"

function Write-Step($Text) {
  Write-Host "`n== $Text" -ForegroundColor Cyan
}

try {
  $user = [Security.Principal.WindowsPrincipal] `
    [Security.Principal.WindowsIdentity]::GetCurrent()
  $administrator = [Security.Principal.WindowsBuiltInRole]::Administrator

  if (-not $user.IsInRole($administrator)) {
    throw ("This needs administrator rights. Right-click setup.bat and " +
      "choose `"Run as administrator`".")
  }

  Import-Module "$PSScriptRoot\installer_helpers.psm1"
  Import-Module "$PSScriptRoot\install_nucleus.psm1"
  Import-Module "$PSScriptRoot\configure_nucleus.psm1"
  Import-Module "$PSScriptRoot\setup_vpn.psm1"

  Write-Host "Nucleus With Friends`n" -ForegroundColor Cyan
  Write-Host "This sets up your PC to play Nucleus Co-op games with friends on"
  Write-Host "another network.`n"
  Write-Host "If you continue, it will:`n"
  Write-Host " - Install Nucleus Co-op in $NucleusFolder"
  Write-Host " - Exclude it from Microsoft Defender (which wrongly flags it)"
  Write-Host " - Install Microsoft Visual C++ if it's missing"
  Write-Host " - Install a VPN (ZeroTier) and join the network you choose`n"

  if ((Read-Host "Continue? (y/n)") -notmatch "^y") {
    return
  }

  New-Item $TempFolder -ItemType Directory -Force | Out-Null

  Write-Step "Installing Nucleus Co-op"
  Install-Nucleus -Folder $NucleusFolder -TempFolder $TempFolder

  Write-Step "Configuring Nucleus Co-op"
  Set-NucleusConfig -Folder $NucleusFolder

  Write-Step "Setting up the VPN"
  Install-Vpn -NucleusFolder $NucleusFolder -TempFolder $TempFolder

  Write-Host "`nDone!" -ForegroundColor Green
  Write-Host "`nAsk the VPN's owner to approve your PC. After that, open these"
  Write-Host "from the Start menu:`n"
  Write-Host " - Nucleus Co-op (Online) to play with friends over the internet"
  Write-Host " - Nucleus Co-op (Offline) when everyone is in the same place"

  if (Get-RestartNeeded) {
    Write-Host "`nThis PC needs to restart before you play. Save your work." `
      -ForegroundColor Yellow

    if ((Read-Host "Restart now? (y/n)") -match "^y") {
      Restart-Computer
    }
  }
} catch {
  Write-Host "`nSetup stopped: $_" -ForegroundColor Red
} finally {
  Remove-Item $TempFolder -Recurse -Force -ErrorAction SilentlyContinue
  Read-Host "`nPress Enter to close"
}
