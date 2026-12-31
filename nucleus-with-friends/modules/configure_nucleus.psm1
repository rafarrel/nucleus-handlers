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

$LowestSteamId = 76561197960265728 # every Steam ID is above this
$PlayerCount = 32 # how many players get an ID, plenty for one PC

# This line is added to Settings.ini along with the new IDs. If it's already
# there, an earlier run set them, so they're left alone.
$SetByThisScript = "SetBy=Nucleus With Friends"

# Gives each player in Nucleus a random Steam ID. Every install starts with the
# same ones, and players in the same game can't share an ID.
function Set-SteamIds($Folder) {
  $settingsFile = "$Folder\Settings.ini"
  $settings = Get-Content $settingsFile -Raw

  # If an earlier run already set the IDs, leave them alone.
  if ($settings.Contains($SetByThisScript)) {
    Write-Host "   Your players already have their own Steam IDs."
    return
  }

  # If they've added a game, they may have saves, so ask before changing IDs.
  $gamesList = Get-Content "$Folder\content\userprofile.json" -Raw `
    -ErrorAction SilentlyContinue
  $hasGames = $gamesList -match '"GameGuid"'

  if ($hasGames -and -not (Confirm-SteamIdChange)) {
    Write-Host "   Your Steam IDs weren't changed." -ForegroundColor Yellow
    return
  }

  # Pick a random ID for player 1, then count up from it for the others.
  #
  # Players on different PCs only clash if the first IDs on each PC are within
  # 31 of each other, which is about a 1 in 34 million chance. If all 32 IDs
  # were random, any of them could match, making it more likely: about 1 in 2
  # million.
  $firstId = $LowestSteamId + (Get-Random -Minimum 1)
  $section = "[SteamIDs]`r`n$SetByThisScript`r`n"

  for ($i = 0; $i -lt $PlayerCount; $i++) {
    $section += "Player_$($i + 1)=$($firstId + $i)`r`n"
  }

  # Replace [SteamIDs] in Settings.ini, or add it if it isn't there yet.
  $otherSettings = $settings -replace "(?m)^\[SteamIDs\][^\[]*", ""
  $newSettings = $otherSettings.TrimEnd() + "`r`n" + $section
  Set-Content $settingsFile $newSettings -NoNewline

  Write-Host "   Your players have their own Steam IDs, starting at $firstId."
}

function Confirm-SteamIdChange {
  Write-Host "   Looks like you've used Nucleus before.`n"
  Write-Host "   Nucleus gives everyone the same Steam IDs by default, but to"
  Write-Host "   play online, they have to be unique. Answer yes unless you've"
  Write-Host "   already set your own.`n"
  Write-Host "   Some games might keep saves under your Steam ID. If yours do,"
  Write-Host "   any saves linked to the old ID won't show up under the new"
  Write-Host "   one. To get them back, either:`n"
  Write-Host "    - Copy them to your new ID (the README explains how)"
  Write-Host "    - Go to Settings > Players in Nucleus and pick your old ID"
  Write-Host "      from the Steam ID dropdown when playing offline`n"

  return (Read-Host "   Change your Steam IDs? (y/n)") -match "^y"
}

Export-ModuleMember -Function Set-NucleusConfig
