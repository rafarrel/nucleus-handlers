# Installs a VPN (ZeroTier) and joins one of its networks.

$ErrorActionPreference = "Stop"
Import-Module "$PSScriptRoot\installer_helpers.psm1"

$ZeroTierCli = "${env:ProgramFiles(x86)}\ZeroTier\One\zerotier-cli.bat"

function Connect-Vpn($TempFolder) {
  Install-ZeroTier $TempFolder
  Join-Network
}

# ---------- Install ----------

# This version is from before the December 2026 breach at ZeroTier. Its hash is
# from Microsoft's winget catalog, so the check doesn't depend on ZeroTier.
$ZeroTierUrl = "https://download.zerotier.com/RELEASES/1.16.1/dist/ZeroTierOne.msi"
$ZeroTierHash = "60E609D272DF41B37517308D92AC8D95917875AFF68662DD0001792FB8B7BC7D"

function Install-ZeroTier($TempFolder) {
  if (Test-Path $ZeroTierCli) {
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

function Join-Network {
  do {
    $networkId = Read-Host "   Paste the ZeroTier network ID (16 characters)"
    $networkId = $networkId.Trim()
  } until ($networkId -match "^[0-9a-f]{16}$")

  # Let a failed attempt be retried instead of ending the setup.
  $ErrorActionPreference = "Continue"

  # ZeroTier takes a moment to start after it's installed, so keep trying.
  for ($i = 0; $i -lt 30; $i++) {
    $result = & $ZeroTierCli join $networkId 2>&1 | Out-String

    if ($result -match "200 join OK") {
      Write-Host "   Asked to join network $networkId."
      return
    }

    Start-Sleep 2 # Seconds
  }

  throw ("ZeroTier couldn't join the network. Try restarting this PC, then " +
    "run setup.bat again.`n`nZeroTier's error: $result")
}

Export-ModuleMember -Function Connect-Vpn
