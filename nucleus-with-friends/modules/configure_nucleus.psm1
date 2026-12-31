# Configures Nucleus Co-op to play with friends on other PCs.

$ErrorActionPreference = "Stop"

function Set-NucleusConfig($Folder) {
  # If Nucleus is open, it could save its old settings over the new ones.
  if (Get-Process "NucleusCoop" -ErrorAction SilentlyContinue) {
    throw "Nucleus is open. Close it, then run setup.bat again."
  }

  Set-SteamIds $Folder
}

# ---------- Steam IDs ----------

$LowestSteamId = 76561197960265728
$MaxPlayers = 32
$SetByThisScript = "SetBy=Nucleus With Friends"

# Gives each player in Nucleus a random Steam ID. Every install starts with the
# same ones, and players in the same game can't share an ID.
function Set-SteamIds($Folder) {
  $settingsFile = "$Folder\Settings.ini"
  $settings = Get-Content $settingsFile -Raw

  # Keep the IDs from an earlier run, so friends always have the same ones.
  if ($settings.Contains($SetByThisScript)) {
    Write-Host "   Your players already have their own Steam IDs."
    return
  }

  # Ask first if they've added a game, because they may have saves.
  $gamesList = Get-Content "$Folder\content\userprofile.json" -Raw `
    -ErrorAction SilentlyContinue
  $hasGames = $gamesList -match '"GameGuid"'

  if ($hasGames -and -not (Confirm-SteamIdChange)) {
    Write-Host ("`n   Your Steam IDs weren't changed. You can't play online " +
      "with friends who`n   have the same ones.") -ForegroundColor Yellow
    return
  }

  # Pick a random ID for player 1, then count up from it for the others.
  $firstId = $LowestSteamId + (Get-Random -Minimum 1 -Maximum 2000000000)
  $section = "[SteamIDs]`r`n$SetByThisScript`r`n"

  for ($i = 0; $i -lt $MaxPlayers; $i++) {
    $section += "Player_$($i + 1)=$($firstId + $i)`r`n"
  }

  # Replace the section if it's there. New installs don't have one yet.
  $otherSettings = $settings -replace "(?m)^\[SteamIDs\][^\[]*", ""
  $newSettings = $otherSettings.TrimEnd() + "`r`n" + $section
  Set-Content $settingsFile $newSettings -NoNewline

  Write-Host "   Your players have their own Steam IDs, starting at $firstId."
}

function Confirm-SteamIdChange {
  Write-Host "   Looks like you've used Nucleus before.`n"
  Write-Host "   Nucleus gives everyone the same Steam IDs by default, but to"
  Write-Host "   play online, yours have to be different from your friends'."
  Write-Host "   Answer yes unless you've already set your own.`n"
  Write-Host "   Some games might keep saves under your Steam ID. If yours do,"
  Write-Host "   your old saves won't show up after the change. To get them"
  Write-Host "   back, either:`n"
  Write-Host "    - Copy them to your new ID (the README explains how)"
  Write-Host "    - Go to Settings > Players in Nucleus and pick your old ID"
  Write-Host "      from the Steam ID dropdown`n"

  return (Read-Host "   Change your Steam IDs? (y/n)") -match "^y"
}

Export-ModuleMember -Function Set-NucleusConfig
