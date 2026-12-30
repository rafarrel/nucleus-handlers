// Nucleus Co-op handler for The Cabin Game
// Steam page: https://store.steampowered.com/app/4406280/the_cabin_game/
//
// This handler is designed for the Steam version of the game. Any other version
// will need testing and will likely require changes to this script.
//
// Section names and order follow the Nucleus handler API docs:
// https://www.splitscreen.me/docs/handler-api/

// ---------- Game Info ----------
Game.GameName = "The Cabin Game";
Game.GUID = "TheCabinGame";
Game.SteamID = "4406280";
Game.ExecutableName = "the_cabin_game-Win64-Shipping.exe";
Game.BinariesFolder = "the_cabin_game\\Binaries\\Win64";
Game.MaxPlayers = 4;

// ---------- File System ----------
Game.SymlinkGame = true;
Game.SymlinkFolders = true;
Game.DirSymlinkExclusions = [
  "Engine\\Binaries\\ThirdParty\\Steamworks\\Steamv157\\Win64",
  "the_cabin_game\\Binaries\\Win64"
];
Game.FileSymlinkExclusions = ["steam_api64.dll"];

// ---------- Nucleus Co-op Environment ----------
Game.UseNucleusEnvironment = true;
Game.UserProfileConfigPath = "AppData\\Local\\the_cabin_game\\Saved\\Config";
Game.UserProfileSavePath = "AppData\\Local\\the_cabin_game\\Saved\\SaveGames";

// ---------- Focus ----------
Game.Hook.ForceFocusWindowName = "the_cabin_game  "; // the real title ends in two spaces

// ---------- Window manipulation ----------
Game.SetWindowHookStart = true;
Game.ToggleUnfocusOnInputsLock = true;

// ---------- Input ----------
Game.Hook.CustomDllEnabled = false;

// ---------- Goldberg Emulator ----------
Game.UseGoldberg = true;

// ---------- Extra ----------
Game.HandlerInterval = 100; // milliseconds
Game.PauseBetweenProcessGrab = 5; // seconds
Game.PauseBetweenStarts = 5; // seconds
Game.HideTaskbar = true;
Game.HideCursor = true;

Game.Description =
  "Supports keyboard and mouse only.\n\n" +
  "Run the game once through Steam before using this handler.\n\n" +
  "Once all instances have loaded, press END to lock input so each player controls their own instance.";

// ---------- Support for multiple mice and keyboards ----------
Game.SupportsMultipleKeyboardsAndMice = true;
Game.LockInputSuspendsExplorer = true;

// Keep these all set to false. Nucleus's older input system is on by default
// and conflicts with Proto Input, which this handler is using.
Game.HookSetCursorPos = false;
Game.HookGetCursorPos = false;
Game.HookGetKeyState = false;
Game.HookGetAsyncKeyState = false;
Game.HookGetKeyboardState = false;
Game.HookMouseVisibility = false;
Game.HookReRegisterRawInputMouse = false;
Game.HookReRegisterRawInputKeyboard = false;
Game.SendNormalMouseInput = false;
Game.SendNormalKeyboardInput = false;
Game.DrawFakeMouseCursor = false;

// ---------- Proto Input ----------
Game.ProtoInput.InjectRuntime_EasyHookMethod = true;
Game.ProtoInput.FreezeExternalInputWhenInputNotLocked = true;

// Keep these on from launch, not just while input is locked. Otherwise, only 
// the window that was clicked last gets input, instead of every player's window.
Game.ProtoInput.RegisterRawInputHook = true;
Game.ProtoInput.GetRawInputDataHook = true;
Game.ProtoInput.MessageFilterHook = true;

Game.ProtoInput.ClipCursorHook = true;
Game.ProtoInput.ClipCursorHookCreatesFakeClip = true;
Game.ProtoInput.FocusHooks = true;

Game.ProtoInput.SendMouseWheelMessages = true;
Game.ProtoInput.SendMouseButtonMessages = true;
Game.ProtoInput.SendMouseMovementMessages = true;
Game.ProtoInput.SendKeyboardButtonMessages = true;

Game.ProtoInput.BlockedMessages = [
  0x0008, // WM_KILLFOCUS
  0x02a3, // WM_MOUSELEAVE
  0x02a1 // WM_MOUSEHOVER
];

// Enables/disables the hooks and filters that should only be active while input 
// is locked.
function setLockHooks(handle, enabled) {
  var v = ProtoInput.Values;

  // The cursor hooks are off at launch so that the game doesn't show a resize 
  // arrow.
  var hooks = [
    v.GetKeyStateHookID,
    v.GetAsyncKeyStateHookID,
    v.GetKeyboardStateHookID,
    v.GetCursorPosHookID,
    v.SetCursorPosHookID,
    v.CursorVisibilityStateHookID
  ];

  // WindowActivateFilter is left out because it makes buttons lose focus as 
  // they're clicked.
  var filters = [
    v.RawInputFilterID,
    v.MouseActivateFilterID,
    v.WindowActivateAppFilterID,
    v.MouseWheelFilterID,
    v.MouseButtonFilterID,
    v.KeyboardButtonFilterID
  ];

  hooks.forEach(function(id) {
    if (enabled) {
      ProtoInput.InstallHook(handle, id);
    } else {
      ProtoInput.UninstallHook(handle, id);
    }
  });

  filters.forEach(function(id) {
    if (enabled) {
      ProtoInput.EnableMessageFilter(handle, id);
    } else {
      ProtoInput.DisableMessageFilter(handle, id);
    }
  });
}

var cursorUpdateTimer = null; // shared so that unlocking can stop it

function startCursorUpdateTimer() {
  // Sends cursor updates to every player's window, so that their cursors appear 
  // in in-game menus. Windows only sends them to the window under the real mouse, 
  // which Nucleus holds in the top left corner of the screen while input is locked.
  function sendCursorUpdatesToEveryWindow() {
    for (var i = 0; i < PlayerList.Count; i++) {
      var data = PlayerList[i].ProcessData;

      if (!data || !data.HWnd) {
        continue;
      }

      var windowHandle = data.HWnd.NativePtr;

      importNamespace("Win32").Functions.PostMessage(
        windowHandle,
        0x0020, // WM_SETCURSOR
        windowHandle.ToInt32(),
        0x02000001 // the mouse moved inside the window
      );
    }
  }

  if (cursorUpdateTimer === null) {
    // System.Threading.Timer would be simpler, but it isn't safe here. It could 
    // run at the same time as the lock and unlock code.
    var timerType = System.Type.GetType(
      "System.Windows.Forms.Timer, " +
      "System.Windows.Forms, " +
      "Version=4.0.0.0, " +
      "Culture=neutral, " +
      "PublicKeyToken=b77a5c561934e089"
    );
    cursorUpdateTimer = System.Activator.CreateInstance(timerType);
    cursorUpdateTimer.Interval = 100; // milliseconds
    cursorUpdateTimer.add_Tick(sendCursorUpdatesToEveryWindow);
  }

  cursorUpdateTimer.Start();
}

Game.ProtoInput.OnInputLocked = function() {
  for (var i = 0; i < PlayerList.Count; i++) {
    var handle = PlayerList[i].ProtoInputInstanceHandle;
    setLockHooks(handle, true);

    // The default drawing leaves trails when Windows display scaling is above 100%.
    // The Fix version doesn't.
    ProtoInput.SetDrawFakeCursorFix(handle, true);
    ProtoInput.SetDrawFakeCursor(handle, true);
    ProtoInput.SetRawInputBypass(handle, false);
  }

  // Locking input moves the real focus to Nucleus, so tell each game that it's still active.
  // Only do this for a moment, because repeating it deselects buttons as they're clicked.
  for (var j = 0; j < PlayerList.Count; j++) {
    ProtoInput.StartFocusMessageLoop(
      PlayerList[j].ProtoInputInstanceHandle,
      25, // milliseconds
      true, // WM_ACTIVATE
      true, // WM_ACTIVATEAPP
      false, // WM_NCACTIVATE
      false, // WM_SETFOCUS
      false // WM_MOUSEACTIVATE
    );
  }

  System.Threading.Thread.Sleep(200); // milliseconds

  for (var k = 0; k < PlayerList.Count; k++) {
    ProtoInput.StopFocusMessageLoop(PlayerList[k].ProtoInputInstanceHandle);
  }

  startCursorUpdateTimer();
};

Game.ProtoInput.OnInputUnlocked = function() {
  if (cursorUpdateTimer !== null) {
    cursorUpdateTimer.Stop();
  }

  for (var i = 0; i < PlayerList.Count; i++) {
    var handle = PlayerList[i].ProtoInputInstanceHandle;
    setLockHooks(handle, false);
    ProtoInput.SetDrawFakeCursor(handle, false);
    ProtoInput.StopFocusMessageLoop(handle);
    ProtoInput.SetRawInputBypass(handle, true);
  }
};

// ---------- Game.Play ----------
// The game keeps its own "Window Type" setting in SettingsData.sav and reapplies it at
// startup, overriding everything else. If the entry is missing, it goes fullscreen, which
// stretches the picture and minimizes the window when it loses focus.
// This sets the entry to 0 (Windowed), adding it if needed. Returns null if the file
// isn't laid out as expected, so that we never write a damaged save.
function setWindowed(bytes) {
  function find(text, from) {
    for (var i = from; i + text.length < bytes.length; i++) {
      var j = 0;
      while (j < text.length && bytes[i + j] === text.charCodeAt(j)) {
        j++;
      }
      if (j === text.length && bytes[i + j] === 0) {
        return i;
      }
    }
    return -1;
  }
  function readInt(at) {
    return bytes[at] + bytes[at + 1] * 256 + bytes[at + 2] * 65536 + bytes[at + 3] * 16777216;
  }
  function intBytes(n) {
    return [n % 256, Math.floor(n / 256) % 256, Math.floor(n / 65536) % 256, Math.floor(n / 16777216) % 256];
  }

  var name = "Window Type";
  var map = find("SavedGraphics", 0);
  var type = map < 0 ? -1 : find("IntProperty", map);
  if (type < 0) {
    return null;
  }

  // After the type name: 4 bytes, map size, 1 byte, 4 bytes, entry count, entries.
  var sizeAt = type + 12 + 4;
  var countAt = sizeAt + 9;
  var end = sizeAt + 5 + readInt(sizeAt);
  if (find("None", end) !== end + 4) {
    return null;
  }

  var out = [];
  var i;
  var existing = find(name, countAt);
  if (existing > 0 && existing < end) {
    for (i = 0; i < bytes.length; i++) {
      out.push(bytes[i]);
    }
    for (i = 0; i < 4; i++) {
      out[existing + name.length + 1 + i] = 0;
    }
    return out;
  }

  var entry = intBytes(name.length + 1);
  for (i = 0; i < name.length; i++) {
    entry.push(name.charCodeAt(i));
  }
  entry.push(0, 0, 0, 0, 0); // end of name, then the value 0

  var maxFps = find("Max FPS", countAt); // the game writes Window Type just before this
  var insertAt = maxFps > 0 && maxFps < end ? maxFps - 4 : end;
  var size = intBytes(readInt(sizeAt) + entry.length);
  var count = intBytes(readInt(countAt) + 1);
  for (i = 0; i < bytes.length; i++) {
    if (i === insertAt) {
      for (var e = 0; e < entry.length; e++) {
        out.push(entry[e]);
      }
    }
    if (i >= sizeAt && i < sizeAt + 4) {
      out.push(size[i - sizeAt]);
    } else if (i >= countAt && i < countAt + 4) {
      out.push(count[i - countAt]);
    } else {
      out.push(bytes[i]);
    }
  }
  return out;
}

Game.Play = function() {
  Context.StartArguments =
    " -windowed -ResX=" + Context.Width + " -ResY=" + Context.Height + " -WinX=" + Context.PosX + " -WinY=" + Context.PosY;

  // Unreal reapplies its saved resolution after launch, so make that match too.
  var settings = Context.EnvironmentPlayer + Context.UserProfileConfigPath + "\\Windows\\GameUserSettings.ini";
  if (System.IO.File.Exists(settings)) {
    var section = "/Script/Engine.GameUserSettings";
    Context.ModifySaveFile(settings, settings, Nucleus.SaveType.INI, [
      new Nucleus.IniSaveInfo(section, "ResolutionSizeX", Context.Width),
      new Nucleus.IniSaveInfo(section, "ResolutionSizeY", Context.Height),
      new Nucleus.IniSaveInfo(section, "LastUserConfirmedResolutionSizeX", Context.Width),
      new Nucleus.IniSaveInfo(section, "LastUserConfirmedResolutionSizeY", Context.Height),
      new Nucleus.IniSaveInfo(section, "FullscreenMode", 2),
      new Nucleus.IniSaveInfo(section, "LastConfirmedFullscreenMode", 2),
      new Nucleus.IniSaveInfo(section, "PreferredFullscreenMode", 2)
    ]);
  } else {
    Context.Log("the cabin game: settings file not found at " + settings);
  }

  // By default Unreal keeps the width of the view and crops the height, which looks zoomed
  // in when the screen is split top and bottom. Keep the height instead, except for tall windows.
  var engine = Context.EnvironmentPlayer + Context.UserProfileConfigPath + "\\Windows\\Engine.ini";
  var axis = Context.AspectRatioDecimal < 1.2 ? "AspectRatio_MaintainXFOV" : "AspectRatio_MaintainYFOV";
  Context.ModifySaveFile(engine, engine, Nucleus.SaveType.INI, [
    new Nucleus.IniSaveInfo("/Script/Engine.LocalPlayer", "AspectRatioAxisConstraint", axis)
  ]);

  // Make the window a fixed size for the player. A resizable window shows resize arrows when
  // a cursor touches its corners or edges.
  var game = Context.EnvironmentPlayer + Context.UserProfileConfigPath + "\\Windows\\Game.ini";
  Context.ModifySaveFile(game, game, Nucleus.SaveType.INI, [
    new Nucleus.IniSaveInfo("/Script/EngineSettings.GeneralProjectSettings", "bAllowWindowResize", "False")
  ]);

  Context.Log(
    "the cabin game: before launch, Engine.ini exists: " + System.IO.File.Exists(engine) + ", Game.ini exists: " + System.IO.File.Exists(game)
  );

  // This is the player's own split-screen copy, not your normal save.
  var gameSettings = Context.EnvironmentPlayer + Context.UserProfileSavePath + "\\SettingsData.sav";
  if (System.IO.File.Exists(gameSettings)) {
    var windowed = setWindowed(System.IO.File.ReadAllBytes(gameSettings));
    if (windowed !== null) {
      System.IO.File.WriteAllBytes(gameSettings, windowed);
      Context.Log("the cabin game: Window Type set to Windowed");
    } else {
      Context.Log("the cabin game: unexpected layout, left unchanged: " + gameSettings);
    }
  } else {
    Context.Log("the cabin game: game settings not found at " + gameSettings);
  }
};
