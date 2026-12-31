# Installs Nucleus Co-op and excludes its folder from Microsoft Defender scans.

$ErrorActionPreference = "Stop"
Import-Module "$PSScriptRoot\installer_helpers.psm1"

function Install-Nucleus($Folder, $TempFolder) {
  # This has to be first, or Defender may remove files during the install.
  Add-DefenderExclusion $Folder
  Install-VisualCpp $TempFolder
  Install-NucleusFiles $Folder $TempFolder
  Add-StartMenuShortcut $Folder
}

# ---------- Microsoft Defender ----------

function Add-DefenderExclusion($Folder) {
  # Without -ErrorAction Stop, these can print an error instead of reaching
  # the catch.
  try {
    Add-MpPreference -ExclusionPath $Folder -ErrorAction Stop
    $settings = Get-MpPreference -ErrorAction Stop
    $allowed = $settings.ExclusionPath -contains $Folder
  } catch {
    $allowed = $false
  }

  if ($allowed) {
    Write-Host "   Microsoft Defender won't scan $Folder."
    return
  }

  Write-Host ("   Microsoft Defender didn't accept the exclusion for this " +
    "folder:`n`n$Folder`n") -ForegroundColor Yellow
  Write-Host "   If you use another antivirus, exclude the folder in it now."

  if ((Read-Host "   Continue anyway? (y/n)") -notmatch "^y") {
    throw "$Folder isn't excluded from antivirus scans."
  }
}

# ---------- Microsoft Visual C++ ----------

$VisualCppRegistryKey = "HKLM:\SOFTWARE\WOW6432Node\Microsoft\VisualStudio\14.0\VC\Runtimes"

# Installs Visual C++, which Nucleus needs, if it's missing.
#
# This doesn't check if an installed version is too old, because Nucleus does
# that when it starts and offers to update it for the user.
function Install-VisualCpp($TempFolder) {
  foreach ($arch in "x86", "x64") {
    $build = (Get-ItemProperty "$VisualCppRegistryKey\$arch" `
      -ErrorAction SilentlyContinue).Bld

    if ($build) {
      Write-Host "   Microsoft Visual C++ $arch is already installed."
      continue
    }

    $name = "vc_redist.$arch.exe"
    $installer = Join-Path $TempFolder $name
    Save-WebFile "https://aka.ms/vc14/$name" $installer
    Assert-SignedByMicrosoft $installer
    Invoke-Installer $installer "/install /quiet /norestart"
  }
}

function Assert-SignedByMicrosoft($Path) {
  $signature = Get-AuthenticodeSignature $Path
  $signer = $signature.SignerCertificate.Subject

  if ($signature.Status -ne "Valid" -or
      $signer -notlike "*Microsoft Corporation*") {
    $name = Split-Path $Path -Leaf
    throw "$name isn't signed by Microsoft, so it wasn't run."
  }
}

# ---------- Nucleus ----------

$NucleusZipPassword = "nucleus" # published on the Nucleus releases page

function Install-NucleusFiles($Folder, $TempFolder) {
  # Check if Nucleus is already installed.
  #
  # The zip is only deleted once everything is in place, so if it's still here,
  # the last install didn't finish. It's in the Nucleus folder because Defender
  # is told not to scan that one.
  $zip = "$Folder\nucleus-setup.zip"
  $installed = (Test-Path "$Folder\NucleusCoop.exe") -and
    -not (Test-Path $zip)

  if ($installed) {
    Write-Host "   Nucleus is already installed, so its files won't be changed."
    return
  }

  # Download the latest version.
  New-Item $Folder -ItemType Directory -Force | Out-Null
  Save-GitHubRelease "SplitScreen-Me/splitscreenme-nucleus" `
    "NucleusApp.zip" $zip

  # Extract it. The zip has a password, so Expand-Archive can't open it.
  $sevenZip = Get-SevenZip $TempFolder
  & $sevenZip x $zip "-o$Folder" "-p$NucleusZipPassword" -y | Out-Null

  if ($LASTEXITCODE -ne 0) {
    throw ("Couldn't extract Nucleus. Run setup.bat again. If it keeps " +
      "failing and you use another antivirus, allow $Folder in it.")
  }

  Remove-Item $zip
}

# Returns the path to 7-Zip. If it isn't installed, this downloads the latest
# version to the temporary folder, so it isn't left on the PC.
function Get-SevenZip($TempFolder) {
  $installed = "$env:ProgramFiles\7-Zip\7z.exe"

  if (Test-Path $installed) {
    return $installed
  }

  $msi = Join-Path $TempFolder "7zip.msi"
  Save-GitHubRelease "ip7z/7zip" "7z*-x64.msi" $msi

  # /a unpacks the files without installing them.
  $unpackFolder = Join-Path $TempFolder "7zip"
  Invoke-Installer "msiexec.exe" `
    "/a `"$msi`" /qn TARGETDIR=`"$unpackFolder`""

  $sevenZip = Get-ChildItem $unpackFolder -Recurse -Filter "7z.exe" |
    Select-Object -First 1

  if (-not $sevenZip) {
    throw "Couldn't unpack 7-Zip."
  }

  return $sevenZip.FullName
}

# ---------- Start menu ----------

# Adds Nucleus to the Start menu for everyone who uses this PC.
function Add-StartMenuShortcut($Folder) {
  $startMenu = [Environment]::GetFolderPath("CommonPrograms")
  $shell = New-Object -ComObject WScript.Shell
  $shortcut = $shell.CreateShortcut("$startMenu\Nucleus Co-op.lnk")
  $shortcut.TargetPath = "$Folder\NucleusCoop.exe"
  $shortcut.WorkingDirectory = $Folder
  $shortcut.Save()

  Write-Host "   Nucleus Co-op is in the Start menu."
}

Export-ModuleMember -Function Install-Nucleus
