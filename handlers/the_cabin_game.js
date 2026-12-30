// Nucleus Co-op handler for The Cabin Game.
//
// Steam page: https://store.steampowered.com/app/4406280/the_cabin_game/
//
// This handler is designed for the Steam version of the game. Any other version
// will need testing and may require changes to this script.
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
Game.SymlinkExe = false;
Game.SymlinkFolders = true;
// Nucleus adds files to these folders, which would change the Steam install.
Game.DirSymlinkExclusions = [
  "Engine\\Binaries\\ThirdParty\\Steamworks\\Steamv157\\Win64",
  "the_cabin_game\\Binaries\\Win64"
];
Game.FileSymlinkExclusions = ["steam_api64.dll"];

// ---------- Nucleus Co-op Environment ----------
// Separate settings and saves per player.
Game.UseNucleusEnvironment = true;
Game.UserProfileConfigPath = "AppData\\Local\\the_cabin_game\\Saved\\Config";
Game.UserProfileSavePath = "AppData\\Local\\the_cabin_game\\Saved\\SaveGames";

// ---------- Focus ----------
Game.Hook.ForceFocus = false;
// Never leave this blank: if the game crashes, Nucleus searches by window title,
// and a blank one matches unrelated programs.
Game.Hook.ForceFocusWindowName = "the_cabin_game  "; // the real title ends in two spaces

// ---------- Window manipulation ----------
Game.SetWindowHookStart = true; // stop the game from resizing its own window
// Off on purpose: this minimizes and restores each window, and the first one can stay minimized.
Game.RefreshWindowAfterStart = false;
// Give the real Windows focus to Nucleus when input locks (same as alt-tabbing to it first),
// so that no game window has it and all of them rely equally on Proto Input's fake focus.
Game.ToggleUnfocusOnInputsLock = true;

// ---------- Input ----------
// The game has no controller support. XInputEnabled only makes controllers show up
// in the Nucleus UI, so one can stand in as a second player for layout tests.
Game.Hook.CustomDllEnabled = false;
Game.Hook.DInputEnabled = false;
Game.Hook.XInputEnabled = true;
Game.Hook.XInputReroute = false;

// ---------- Goldberg Emulator ----------
Game.UseGoldberg = true;

// ---------- Extra ----------
Game.HandlerInterval = 100; // milliseconds
Game.PauseBetweenProcessGrab = 5; // seconds
Game.PauseBetweenStarts = 5; // seconds
Game.HideTaskbar = true;
// Keeps the real Windows cursor hidden over the game. Otherwise it stays visible
// in the top left corner of the screen, where Nucleus holds it while input is locked.
// Proto Input still draws each player's own cursor.
Game.HideCursor = true;

Game.Description =
  "TEST BUILD. Run the game once normally before using this. Wait until every window is open and in place, then press END to lock input so each player gets their own keyboard, mouse and cursor. Click once with each mouse if its cursor is missing. Press END again to unlock, then CTRL+Q to close Nucleus and all instances.";

// ---------- Support for multiple mice and keyboards ----------
// Lets you assign keyboards and mice to players in the Nucleus UI.
Game.SupportsMultipleKeyboardsAndMice = true;
Game.LockInputAtStart = false;
Game.LockInputToggleKey = 0x23; // End
Game.LockInputSuspendsExplorer = true; // stops Alt+Tab and the Start menu triggering mid-game

// Nucleus's older input system. Several of these default to true, and they fight with
// Proto Input (dead clicks, stuck cursors), so all of them must be turned off here.
Game.HookSetCursorPos = false;
Game.HookGetCursorPos = false;
Game.HookGetKeyState = false;
Game.HookGetAsyncKeyState = false;
Game.HookGetKeyboardState = false;
Game.HookFilterRawInput = false;
Game.HookFilterMouseMessages = false;
Game.HookUseLegacyInput = false;
Game.HookDontUpdateLegacyInMouseMsg = false;
Game.HookMouseVisibility = false;
Game.HookReRegisterRawInput = false;
Game.HookReRegisterRawInputMouse = false;
Game.HookReRegisterRawInputKeyboard = false;
Game.SendNormalMouseInput = false;
Game.SendNormalKeyboardInput = false;
Game.SendScrollWheel = false;
Game.ForwardRawKeyboardInput = false;
Game.ForwardRawMouseInput = false;
Game.DrawFakeMouseCursor = false;

// ---------- Proto Input ----------
// Proto Input gives each window its own keyboard, mouse and cursor.
// It only takes over while input is locked (press End to lock or unlock).
Game.ProtoInput.InjectStartup = false;
Game.ProtoInput.InjectRuntime_RemoteLoadMethod = false;
Game.ProtoInput.InjectRuntime_EasyHookMethod = true;
Game.ProtoInput.InjectRuntime_EasyHookStealthMethod = false;
Game.ProtoInput.FreezeExternalInputWhenInputNotLocked = true;

// These three stay on all the time. If RegisterRawInputHook is ever off, the game can claim raw
// input for itself, and then its window only gets input while it is the active one.
Game.ProtoInput.RegisterRawInputHook = true;
Game.ProtoInput.GetRawInputDataHook = true;
Game.ProtoInput.MessageFilterHook = true; // its filters are only on while input is locked
// The cursor hooks also wait for the lock. A player's fake cursor starts at 0,0, so turning
// them on at launch tells the game that the mouse is in the window's corner, and it shows
// a resize arrow there.
Game.ProtoInput.GetCursorPosHook = false;
Game.ProtoInput.SetCursorPosHook = false;
Game.ProtoInput.GetKeyStateHook = false; // the three key state hooks also wait for the lock
Game.ProtoInput.GetAsyncKeyStateHook = false;
Game.ProtoInput.GetKeyboardStateHook = false;
Game.ProtoInput.CursorVisibilityHook = false;
Game.ProtoInput.ClipCursorHook = true;
Game.ProtoInput.ClipCursorHookCreatesFakeClip = true;
Game.ProtoInput.FocusHooks = true;
// Whether Nucleus draws a cursor for each player while input is locked. The game doesn't
// show one of its own, so players can't see where they point without this.
// (Game.ProtoInput.DrawFakeCursor is left off on purpose, because it draws from launch.)
var drawCursors = true;

Game.ProtoInput.SendMouseWheelMessages = true;
Game.ProtoInput.SendMouseButtonMessages = true;
Game.ProtoInput.SendMouseMovementMessages = true;
Game.ProtoInput.SendKeyboardButtonMessages = true;

Game.ProtoInput.EnableFocusMessageLoop = false;
// WM_KILLFOCUS, WM_MOUSELEAVE, WM_MOUSEHOVER. The real mouse gets parked elsewhere while
// input is locked, so without the last two the game can be told that the mouse has left.
Game.ProtoInput.BlockedMessages = [0x0008, 0x02a3, 0x02a1];

// Hooks and filters switched on when input locks and off when it unlocks.
function lockHooks() {
  var v = ProtoInput.Values;
  return [
    v.GetKeyStateHookID, v.GetAsyncKeyStateHookID, v.GetKeyboardStateHookID,
    v.GetCursorPosHookID, v.SetCursorPosHookID, v.CursorVisibilityStateHookID
  ];
}

// Left out on purpose:
// - MouseMoveFilter can badly hurt performance.
// - WindowActivateFilter turns "activated by a click" into plain "activated", and Unreal then
//   moves focus away from whatever the player just clicked.
function lockFilters() {
  var v = ProtoInput.Values;
  return [
    v.RawInputFilterID, v.MouseActivateFilterID, v.WindowActivateAppFilterID,
    v.MouseWheelFilterID, v.MouseButtonFilterID, v.KeyboardButtonFilterID
  ];
}

// Sends WM_ACTIVATE and WM_ACTIVATEAPP to every window at this interval in milliseconds.
// The other three types (WM_NCACTIVATE, WM_SETFOCUS, WM_MOUSEACTIVATE) are left off, because
// some of them can break focus instead of helping.
function focusMessages(interval) {
  for (var i = 0; i < PlayerList.Count; i++) {
    ProtoInput.StartFocusMessageLoop(PlayerList[i].ProtoInputInstanceHandle, interval, true, true, false, false, false);
  }
}

// Windows only sends cursor updates to the window under the real mouse, and Nucleus parks that
// in the top left window while input is locked. Without these, the other players' cursors stay
// hidden when they open a menu during a match.
var cursorTimer = null;
function sendCursorUpdates() {
  for (var i = 0; i < PlayerList.Count; i++) {
    var data = PlayerList[i].ProcessData;
    if (!data || !data.HWnd) continue;
    var hwnd = data.HWnd.NativePtr;
    importNamespace("Win32").Functions.PostMessage(hwnd, 0x0020, hwnd.ToInt32(), 0x02000001); // WM_SETCURSOR
  }
}
function startCursorUpdates() {
  if (cursorTimer === null) {
    // This kind of timer runs on the same thread as the lock callbacks, so they can't overlap.
    cursorTimer = System.Activator.CreateInstance(System.Type.GetType(
      "System.Windows.Forms.Timer, System.Windows.Forms, Version=4.0.0.0, Culture=neutral, PublicKeyToken=b77a5c561934e089"));
    cursorTimer.Interval = 100; // milliseconds
    cursorTimer.add_Tick(sendCursorUpdates);
  }
  cursorTimer.Start();
}

Game.ProtoInput.OnInputLocked = function() {
  var hooks = lockHooks();
  var filters = lockFilters();
  for (var i = 0; i < PlayerList.Count; i++) {
    var handle = PlayerList[i].ProtoInputInstanceHandle;
    for (var h = 0; h < hooks.length; h++) ProtoInput.InstallHook(handle, hooks[h]);
    for (var f = 0; f < filters.length; f++) ProtoInput.EnableMessageFilter(handle, filters[f]);

    // The default drawing leaves trails when Windows display scaling is above 100%.
    // The Fix version doesn't.
    ProtoInput.SetDrawFakeCursorFix(handle, true);
    ProtoInput.SetDrawFakeCursor(handle, drawCursors);
    ProtoInput.SetRawInputBypass(handle, false); // each window only gets its own devices
  }

  // Tell every window at once that it is active, then stop. Repeating this while playing
  // takes focus away from buttons as they are being clicked.
  focusMessages(25);
  System.Threading.Thread.Sleep(200);
  for (var p = 0; p < PlayerList.Count; p++) ProtoInput.StopFocusMessageLoop(PlayerList[p].ProtoInputInstanceHandle);

  startCursorUpdates();
};

Game.ProtoInput.OnInputUnlocked = function() {
  if (cursorTimer !== null) cursorTimer.Stop();

  var hooks = lockHooks();
  var filters = lockFilters();
  for (var i = 0; i < PlayerList.Count; i++) {
    var handle = PlayerList[i].ProtoInputInstanceHandle;
    for (var h = 0; h < hooks.length; h++) ProtoInput.UninstallHook(handle, hooks[h]);
    for (var f = 0; f < filters.length; f++) ProtoInput.DisableMessageFilter(handle, filters[f]);
    ProtoInput.SetDrawFakeCursor(handle, false);
    ProtoInput.StopFocusMessageLoop(handle);
    ProtoInput.SetRawInputBypass(handle, true); // normal mouse and keyboard work again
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
      while (j < text.length && bytes[i + j] === text.charCodeAt(j)) j++;
      if (j === text.length && bytes[i + j] === 0) return i;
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
  if (type < 0) return null;

  // After the type name: 4 bytes, map size, 1 byte, 4 bytes, entry count, entries.
  var sizeAt = type + 12 + 4;
  var countAt = sizeAt + 9;
  var end = sizeAt + 5 + readInt(sizeAt);
  if (find("None", end) !== end + 4) return null;

  var out = [];
  var i;
  var existing = find(name, countAt);
  if (existing > 0 && existing < end) {
    for (i = 0; i < bytes.length; i++) out.push(bytes[i]);
    for (i = 0; i < 4; i++) out[existing + name.length + 1 + i] = 0;
    return out;
  }

  var entry = intBytes(name.length + 1);
  for (i = 0; i < name.length; i++) entry.push(name.charCodeAt(i));
  entry.push(0, 0, 0, 0, 0); // end of name, then the value 0

  var maxFps = find("Max FPS", countAt); // the game writes Window Type just before this
  var insertAt = maxFps > 0 && maxFps < end ? maxFps - 4 : end;
  var size = intBytes(readInt(sizeAt) + entry.length);
  var count = intBytes(readInt(countAt) + 1);
  for (i = 0; i < bytes.length; i++) {
    if (i === insertAt) for (var e = 0; e < entry.length; e++) out.push(entry[e]);
    if (i >= sizeAt && i < sizeAt + 4) out.push(size[i - sizeAt]);
    else if (i >= countAt && i < countAt + 4) out.push(count[i - countAt]);
    else out.push(bytes[i]);
  }
  return out;
}

Game.Play = function() {
  // Open at the final size and position, so there is less to correct later.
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
