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
  "Invoke-Installer",
  "Get-RestartNeeded"
)
