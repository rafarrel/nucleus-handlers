# Shared code for downloading files and running installers, so that each module
# doesn't need its own copy.

$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue" # downloads are very slow without this
[Net.ServicePointManager]::SecurityProtocol = "Tls12" # GitHub needs this

$RestartNeeded = $false

# Downloads a file from the web and saves it on this PC.
function Save-WebFile($Url, $Path) {
  Write-Host "   Downloading $(Split-Path $Path -Leaf)..."
  Invoke-WebRequest -Uri $Url -OutFile $Path -UseBasicParsing
}

# Downloads a file from a GitHub repository's latest release and checks that it
# matches the hash on GitHub. The file name can have wildcards.
function Save-GitHubRelease($Repository, $FileName, $Path) {
  $release = Invoke-RestMethod `
    "https://api.github.com/repos/$Repository/releases/latest"
  $file = $release.assets |
    Where-Object { $_.name -like $FileName } |
    Select-Object -First 1

  if (-not $file) {
    throw "$FileName isn't in the latest release of $Repository."
  }

  $megabytes = [Math]::Ceiling($file.size / 1MB)
  Write-Host "   Found $($file.name) $($release.tag_name) ($megabytes MB)"
  Save-WebFile $file.browser_download_url $Path

  $hash = (Get-FileHash $Path -Algorithm SHA256).Hash

  if ("sha256:$hash" -ne $file.digest) {
    throw ("$($file.name) doesn't match its hash on GitHub, so it wasn't " +
      "used. Run setup.bat again.")
  }
}

# Stops the setup if a file isn't signed by the publisher it should be from.
function Assert-SignedBy($Publisher, $Path) {
  $signature = Get-AuthenticodeSignature $Path
  $signer = $signature.SignerCertificate.Subject

  if ($signature.Status -ne "Valid" -or $signer -notlike "*$Publisher*") {
    $name = Split-Path $Path -Leaf
    throw "$name isn't signed by $Publisher, so it wasn't run."
  }
}

# Runs an installer and stops the setup if it reports an error.
function Invoke-Installer($File, $Arguments) {
  $newerVersionInstalled = 1638
  $needsRestart = 3010
  $successCodes = 0, $newerVersionInstalled, $needsRestart

  $process = Start-Process $File $Arguments -Wait -PassThru

  if ($process.ExitCode -notin $successCodes) {
    throw "$File failed with exit code $($process.ExitCode)."
  }

  if ($process.ExitCode -eq $needsRestart) {
    $script:RestartNeeded = $true
  }
}

# Whether an installer has asked for the PC to be restarted.
function Get-RestartNeeded {
  return $RestartNeeded
}

Export-ModuleMember -Function @(
  "Save-WebFile",
  "Save-GitHubRelease",
  "Assert-SignedBy",
  "Invoke-Installer",
  "Get-RestartNeeded"
)
