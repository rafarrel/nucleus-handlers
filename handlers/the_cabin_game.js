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
// The game's real window title ends in two spaces.
Game.Hook.ForceFocusWindowName = "the_cabin_game  ";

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
  "Once all instances have loaded, press END to lock input so each player " +
  "controls their own instance.\n\n" +
  "Keep the window type set to Windowed in the game's settings. If you " +
  "change it by accident, restart the game through Nucleus.\n\n" +
  "The resolution is set automatically for each player, so there's no need " +
  "to change it in the game's settings. The main menu background may look " +
  "stretched in split screen, but the game itself will look normal.\n\n" +
  "Have fun!";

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
// the window that was clicked last gets input, instead of every player's
// window.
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

// Locking input moves the real focus to Nucleus, so tell each game instance
// that it's still active. Only do this for a moment, because repeating it
// deselects buttons as they're clicked.
function tellGamesTheyAreActive() {
  for (var i = 0; i < PlayerList.Count; i++) {
    ProtoInput.StartFocusMessageLoop(
      PlayerList[i].ProtoInputInstanceHandle,
      25, // milliseconds
      true, // WM_ACTIVATE
      true, // WM_ACTIVATEAPP
      false, // WM_NCACTIVATE
      false, // WM_SETFOCUS
      false // WM_MOUSEACTIVATE
    );
  }

  System.Threading.Thread.Sleep(200); // milliseconds

  for (var j = 0; j < PlayerList.Count; j++) {
    ProtoInput.StopFocusMessageLoop(PlayerList[j].ProtoInputInstanceHandle);
  }
}

// Nucleus resizes, moves and removes the border of each window, one step at a
// time. This counts how many of those steps are done for all players.
function countWindowStepsDone() {
  var steps = 0;

  for (var i = 0; i < PlayerList.Count; i++) {
    var data = PlayerList[i].ProcessData;

    if (!data) {
      continue;
    }

    steps += data.Status;

    if (data.Finished) {
      steps++;
    }
  }

  return steps;
}

var windowStepsDone = 0;
var lockedTimer = null; // runs while input is locked

function startLockedTimer() {
  // Sends cursor updates to every player's window, so that their cursors appear
  // in the game's menus. Windows only sends them to the window under the real
  // mouse, which Nucleus holds in the top left corner of the screen while input
  // is locked.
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

  // Nucleus can still be setting up the windows for about 30 seconds after the
  // games open. If input is already locked, each step can make that game think
  // it's no longer active, so its mouse stops working.
  function keepGamesActiveDuringSetup() {
    var stepsDone = countWindowStepsDone();

    if (stepsDone !== windowStepsDone) {
      windowStepsDone = stepsDone;
      tellGamesTheyAreActive();
    }
  }

  if (lockedTimer === null) {
    // System.Threading.Timer would be simpler, but it isn't safe here. It could
    // run at the same time as the lock and unlock code.
    var timerType = System.Type.GetType(
      "System.Windows.Forms.Timer, " +
      "System.Windows.Forms, " +
      "Version=4.0.0.0, " +
      "Culture=neutral, " +
      "PublicKeyToken=b77a5c561934e089"
    );
    lockedTimer = System.Activator.CreateInstance(timerType);
    lockedTimer.Interval = 100; // milliseconds
    lockedTimer.add_Tick(sendCursorUpdatesToEveryWindow);
    lockedTimer.add_Tick(keepGamesActiveDuringSetup);
  }

  lockedTimer.Start();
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

  windowStepsDone = countWindowStepsDone();
  tellGamesTheyAreActive();
  startLockedTimer();
};

Game.ProtoInput.OnInputUnlocked = function() {
  if (lockedTimer !== null) {
    lockedTimer.Stop();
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
// Sets "Window Type" to 0 (Windowed) in the text of SettingsData.sav.
// Returns null if the file isn't laid out as expected.
function setWindowed(save) {
  // Unreal save files store numbers as 4 bytes. For example, 12 is 12, 0, 0, 0.
  function number(n) {
    return String.fromCharCode(n, 0, 0, 0);
  }

  // They store text as its length, then the text, then a 0 to mark the end.
  function text(value) {
    return number(value.length + 1) + value + "\0";
  }

  var name = text("Window Type");
  var windowed = number(0);
  var nameAt = save.indexOf(name);

  if (nameAt >= 0) {
    var valueAt = nameAt + name.length;
    return (
      save.slice(0, valueAt) +
      windowed +
      save.slice(valueAt + windowed.length)
    );
  }

  // New players don't have any graphics settings yet, and older versions of the
  // game didn't have Window Type. Give both a new list with only that setting.
  var contents =
    number(0) + // how many settings to remove
    number(1) + // how many settings to add
    name + windowed; // the setting to add and its value

  var graphicsSettings =
    text("SavedGraphics") + // the list's name
    text("MapProperty") + number(2) + // it's made of 2 types:
    text("StrProperty") + number(0) + // names, which are text
    text("IntProperty") + number(0) + // values, which are numbers
    number(contents.length) + "\0" + // size in bytes, then an empty byte
    contents;

  var listAt = save.indexOf(text("SavedGraphics"));
  var endAt = save.lastIndexOf(text("None"));

  if (endAt < 0) {
    return null;
  }

  return (
    save.slice(0, listAt < 0 ? endAt : listAt) +
    graphicsSettings +
    save.slice(endAt)
  );
}

Game.Play = function() {
  Context.StartArguments =
    " -windowed" +
    " -ResX=" + Context.Width +
    " -ResY=" + Context.Height +
    " -WinX=" + Context.PosX +
    " -WinY=" + Context.PosY;

  var configFolder =
    Context.EnvironmentPlayer +
    Context.UserProfileConfigPath +
    "\\Windows\\";

  // Unreal crops the top and bottom of the view in wide windows, which looks
  // zoomed in. Show more of the game instead, so nothing is cut off.
  //
  // Each window's width divided by its height, on a 16:9 monitor:
  //
  //   +-------+     +---+---+     +---+---+
  //   |       |     |   |   |     |   |   |
  //   +-------+     +---+---+     |   |   |
  //   |       |     |   |   |     |   |   |
  //   +-------+     +---+---+     +---+---+
  //     3.56          1.78          0.89
  //  more on the     same as     more above
  //     sides      full screen    and below
  //
  // MaintainYFOV shows the same height as full screen and adjusts the width.
  // MaintainXFOV shows the same width as full screen and adjusts the height.

  var axis = "AspectRatio_MaintainYFOV";

  // Windows narrower than 16:9 would lose the sides that way.
  if (Context.AspectRatioDecimal < 16 / 9) {
    axis = "AspectRatio_MaintainXFOV";
  }

  var engineSettings = configFolder + "Engine.ini";
  Context.ModifySaveFile(engineSettings, engineSettings, Nucleus.SaveType.INI, [
    new Nucleus.IniSaveInfo(
      "/Script/Engine.LocalPlayer",
      "AspectRatioAxisConstraint",
      axis
    )
  ]);

  // Resizable windows show resize arrows when a cursor touches their edges.
  var gameConfig = configFolder + "Game.ini";
  Context.ModifySaveFile(gameConfig, gameConfig, Nucleus.SaveType.INI, [
    new Nucleus.IniSaveInfo(
      "/Script/EngineSettings.GeneralProjectSettings",
      "bAllowWindowResize",
      "False"
    )
  ]);

  // -windowed only applies while the game starts. It then switches to the
  // window mode in its own settings, which is fullscreen unless the player
  // changed it.
  //
  // To keep it windowed, the code below changes that setting in the player's
  // SettingsData.sav.
  //
  // This is the player's own copy, so their normal Steam settings stay the
  // same.
  var settingsFile =
    Context.EnvironmentPlayer +
    Context.UserProfileSavePath +
    "\\SettingsData.sav";

  if (!System.IO.File.Exists(settingsFile)) {
    Context.Log("The Cabin Game: settings file not found: " + settingsFile);
    return;
  }

  var oneCharPerByte = System.Text.Encoding.GetEncoding("ISO-8859-1");
  var settings = System.IO.File.ReadAllText(settingsFile, oneCharPerByte);
  var windowedSettings = setWindowed(settings);

  if (windowedSettings === null) {
    Context.Log(
      "The Cabin Game: settings file not recognized, left unchanged: " +
      settingsFile
    );
    return;
  }

  System.IO.File.WriteAllText(settingsFile, windowedSettings, oneCharPerByte);
};
