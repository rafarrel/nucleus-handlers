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

    // Without this fix, cursors leave trails when Windows display scaling is
    // above 100%.
    ProtoInput.SetDrawFakeCursorFix(handle, true);
    ProtoInput.SetDrawFakeCursor(handle, true);
    ProtoInput.SetRawInputBypass(handle, false);
  }

  // Locking input moves the real focus to Nucleus, so tell each game instance
  // that it's still active. Only do this for a moment, because repeating it
  // deselects buttons as they're clicked.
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
// The game goes fullscreen at startup unless "Window Type" is 0 (Windowed) in
// SettingsData.sav, regardless of what the launch options say. 
// 
// This sets it to 0, adding it if it's missing. 
// 
// Returns null if the file isn't laid out as expected.
function setWindowed(save) {
  // These convert between numbers and how Unreal save files store them. For
  // example, 267 is stored as the bytes 11, 1, 0, 0, because
  // 11 + (1 * 256) = 267.
  function bytesToInt(at) {
    return save.charCodeAt(at) + save.charCodeAt(at + 1) * 256;
  }

  function intToBytes(n) {
    return String.fromCharCode(n % 256, Math.floor(n / 256), 0, 0);
  }

  var windowed = 0; // the value that Window Type should have
  var intSize = 4; // bytes in a number
  var emptySize = 5; // unused bytes between the list's size and count

  // Unreal stores the graphics settings as a list: its size in bytes, 5 empty
  // bytes, the number of entries, then the entries.
  var listAt = save.indexOf("SavedGraphics\0");
  var valueType = "IntProperty\0";
  var sizeAt = save.indexOf(valueType, listAt) + valueType.length + intSize;
  var countAt = sizeAt + intSize + emptySize;
  var entriesAt = countAt + intSize;

  // The size doesn't include itself or the first empty byte. The list is the
  // last thing in the file, so it should be followed by the word None.
  var endAt = sizeAt + intSize + 1 + bytesToInt(sizeAt);
  var endMarker = "None\0";

  if (listAt < 0 || save.substr(endAt + intSize, endMarker.length) !== endMarker) {
    return null;
  }

  // Each entry is the length of its name, the name, then its value.
  var name = "Window Type\0";
  var valueAt = save.indexOf(name, entriesAt) + name.length;

  if (valueAt > entriesAt && valueAt < endAt) {
    return save.slice(0, valueAt) + intToBytes(windowed) + save.slice(valueAt + intSize);
  }

  // Window Type is missing, so add it just before Max FPS, where the game
  // puts it.
  var insertAt = save.indexOf("Max FPS\0", entriesAt) - intSize;

  if (insertAt < entriesAt) {
    return null;
  }

  var entry = intToBytes(name.length) + name + intToBytes(windowed);

  return save.slice(0, sizeAt) +
    intToBytes(bytesToInt(sizeAt) + entry.length) +
    save.slice(sizeAt + intSize, countAt) +
    intToBytes(bytesToInt(countAt) + 1) +
    save.slice(entriesAt, insertAt) +
    entry +
    save.slice(insertAt);
}

Game.Play = function() {
  Context.StartArguments =
    " -windowed" +
    " -ResX=" + Context.Width +
    " -ResY=" + Context.Height +
    " -WinX=" + Context.PosX +
    " -WinY=" + Context.PosY;

  var configFolder = Context.EnvironmentPlayer + Context.UserProfileConfigPath + "\\Windows\\";

  // Unreal reapplies its saved resolution after launch, so make that match too.
  var userSettings = configFolder + "GameUserSettings.ini";
  if (System.IO.File.Exists(userSettings)) {
    var section = "/Script/Engine.GameUserSettings";
    Context.ModifySaveFile(userSettings, userSettings, Nucleus.SaveType.INI, [
      new Nucleus.IniSaveInfo(section, "ResolutionSizeX", Context.Width),
      new Nucleus.IniSaveInfo(section, "ResolutionSizeY", Context.Height),
      new Nucleus.IniSaveInfo(section, "LastUserConfirmedResolutionSizeX", Context.Width),
      new Nucleus.IniSaveInfo(section, "LastUserConfirmedResolutionSizeY", Context.Height),
      new Nucleus.IniSaveInfo(section, "FullscreenMode", 2),
      new Nucleus.IniSaveInfo(section, "LastConfirmedFullscreenMode", 2),
      new Nucleus.IniSaveInfo(section, "PreferredFullscreenMode", 2)
    ]);
  } else {
    Context.Log("the cabin game: settings file not found at " + userSettings);
  }

  // Unreal crops the top and bottom of the view in wide windows, which looks
  // zoomed in. Keep the full height instead, except in tall windows.
  var axis = Context.AspectRatioDecimal < 1.2 ? "AspectRatio_MaintainXFOV" : "AspectRatio_MaintainYFOV";
  var engineSettings = configFolder + "Engine.ini";
  Context.ModifySaveFile(engineSettings, engineSettings, Nucleus.SaveType.INI, [
    new Nucleus.IniSaveInfo("/Script/Engine.LocalPlayer", "AspectRatioAxisConstraint", axis)
  ]);

  // Resizable windows show resize arrows when a cursor touches their edges.
  var gameConfig = configFolder + "Game.ini";
  Context.ModifySaveFile(gameConfig, gameConfig, Nucleus.SaveType.INI, [
    new Nucleus.IniSaveInfo("/Script/EngineSettings.GeneralProjectSettings", "bAllowWindowResize", "False")
  ]);

  // This is the player's own copy, not the normal Steam save.
  var savedSettings = Context.EnvironmentPlayer + Context.UserProfileSavePath + "\\SettingsData.sav";
  if (System.IO.File.Exists(savedSettings)) {
    var latin1 = System.Text.Encoding.GetEncoding("ISO-8859-1"); // one character per byte
    var windowed = setWindowed(System.IO.File.ReadAllText(savedSettings, latin1));
    if (windowed !== null) {
      System.IO.File.WriteAllText(savedSettings, windowed, latin1);
    } else {
      Context.Log("the cabin game: unexpected layout, left unchanged: " + savedSettings);
    }
  } else {
    Context.Log("the cabin game: game settings not found at " + savedSettings);
  }
};
