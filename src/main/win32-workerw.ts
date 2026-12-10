import koffiRaw from 'koffi';
const koffi: any = koffiRaw;

let user32: any = null;
let dwmapi: any = null;
let kernel32: any = null;
try {
  user32 = koffi.load('user32.dll');
} catch (e) {
  console.warn('[DeskCanvas] koffi failed to load user32.dll:', e);
}
try {
  dwmapi = koffi.load('dwmapi.dll');
} catch {}
try {
  kernel32 = koffi.load('kernel32.dll');
} catch {}

let findWindowW: any;
let sendMessageTimeoutW: any;
let enumWindows: any;
let findWindowExW: any;
let setParent: any;
let setWindowPos: any;
let getWindowLongPtrW: any;
let setWindowLongPtrW: any;
let isWindowVisible: any;
let isIconic: any;
let showWindow: any;
let setForegroundWindow: any;
let getWindowTextW: any;
let getWindowTextLengthW: any;
let getWindowThreadProcessId: any;
let getForegroundWindow: any;
let getWindowRect: any;
let rectType: any;
let dwmGetWindowAttribute: any;
let postMessageW: any;
let isZoomed: any;
let getKeyboardLayout: any;
let openProcess: any;
let queryFullProcessImageNameW: any;
let closeHandle: any;

let enumWindowsProc: any;

if (dwmapi) {
  try {
    dwmGetWindowAttribute = dwmapi.func(
      'long DwmGetWindowAttribute(intptr_t hwnd, uint32_t dwAttribute, _Out_ uint32_t *pvAttribute, uint32_t cbAttribute)'
    );
  } catch {}
}

if (kernel32) {
  try {
    openProcess = kernel32.func('intptr_t OpenProcess(uint32_t dwDesiredAccess, bool bInheritHandle, uint32_t dwProcessId)');
    queryFullProcessImageNameW = kernel32.func(
      'bool QueryFullProcessImageNameW(intptr_t hProcess, uint32_t dwFlags, void *lpExeName, _Inout_ uint32_t *lpdwSize)'
    );
    closeHandle = kernel32.func('bool CloseHandle(intptr_t hObject)');
  } catch {}
}

if (user32) {
  try {
    rectType = koffi.struct('WIN32_RECT', {
      left: 'long',
      top: 'long',
      right: 'long',
      bottom: 'long'
    });
    enumWindowsProc = koffi.proto('bool __stdcall EnumWindowsProc(intptr_t hwnd, intptr_t lParam)');
    findWindowW = user32.func('intptr_t FindWindowW(str16 lpClassName, str16 lpWindowName)');
    sendMessageTimeoutW = user32.func(
      'intptr_t SendMessageTimeoutW(intptr_t hWnd, uint32_t Msg, intptr_t wParam, intptr_t lParam, uint32_t fuFlags, uint32_t uTimeout, _Out_ intptr_t *lpdwResult)'
    );
    enumWindows = user32.func('bool EnumWindows(EnumWindowsProc *lpEnumFunc, intptr_t lParam)');
    findWindowExW = user32.func(
      'intptr_t FindWindowExW(intptr_t hWndParent, intptr_t hWndChildAfter, str16 lpszClass, str16 lpszWindow)'
    );
    setParent = user32.func('intptr_t SetParent(intptr_t hWndChild, intptr_t hWndNewParent)');
    setWindowPos = user32.func(
      'bool SetWindowPos(intptr_t hWnd, intptr_t hWndInsertAfter, int X, int Y, int cx, int cy, uint32_t uFlags)'
    );
    getWindowLongPtrW = user32.func('intptr_t GetWindowLongPtrW(intptr_t hWnd, int nIndex)');
    setWindowLongPtrW = user32.func(
      'intptr_t SetWindowLongPtrW(intptr_t hWnd, int nIndex, intptr_t dwNewLong)'
    );
    isWindowVisible = user32.func('bool IsWindowVisible(intptr_t hWnd)');
    isIconic = user32.func('bool IsIconic(intptr_t hWnd)');
    showWindow = user32.func('bool ShowWindow(intptr_t hWnd, int nCmdShow)');
    setForegroundWindow = user32.func('bool SetForegroundWindow(intptr_t hWnd)');
    getWindowTextW = user32.func('int GetWindowTextW(intptr_t hWnd, void *lpString, int nMaxCount)');
    getWindowTextLengthW = user32.func('int GetWindowTextLengthW(intptr_t hWnd)');
    getWindowThreadProcessId = user32.func(
      'uint32_t GetWindowThreadProcessId(intptr_t hWnd, _Out_ uint32_t *lpdwProcessId)'
    );
    getForegroundWindow = user32.func('intptr_t GetForegroundWindow()');
    getWindowRect = user32.func('bool GetWindowRect(intptr_t hWnd, _Out_ WIN32_RECT *lpRect)');
    postMessageW = user32.func('bool PostMessageW(intptr_t hWnd, uint32_t Msg, intptr_t wParam, intptr_t lParam)');
    isZoomed = user32.func('bool IsZoomed(intptr_t hWnd)');
    getKeyboardLayout = user32.func('intptr_t GetKeyboardLayout(uint32_t idThread)');
  } catch (err) {
    console.error('[DeskCanvas] Error defining Win32 API functions:', err);
  }
}

export function readHwnd(hwndBuffer: Buffer): number {
  if (hwndBuffer.length >= 8) {
    return Number(hwndBuffer.readBigInt64LE(0));
  }
  return hwndBuffer.readInt32LE(0);
}

const HWND_BOTTOM = 1;
const HWND_NOTOPMOST = -2;
const SWP_NOSIZE = 0x0001;
const SWP_NOMOVE = 0x0002;
const SWP_NOACTIVATE = 0x0010;
const GWL_EXSTYLE = -20;
const WS_EX_TOOLWINDOW = 0x00000080;
const WS_EX_APPWINDOW = 0x00040000;

export function sendToDesktopBottom(hwndBuffer: Buffer): boolean {
  if (!setWindowPos) return false;
  try {
    const hwnd = readHwnd(hwndBuffer);
    return Boolean(setWindowPos(hwnd, HWND_BOTTOM, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE | SWP_NOACTIVATE));
  } catch (err) {
    console.error('[DeskCanvas] sendToDesktopBottom failed:', err);
    return false;
  }
}

export function bringWindowNormal(hwndBuffer: Buffer): boolean {
  if (!setWindowPos) return false;
  try {
    const hwnd = readHwnd(hwndBuffer);
    setWindowPos(hwnd, HWND_NOTOPMOST, 0, 0, 0, 0, SWP_NOMOVE | SWP_NOSIZE);
    if (showWindow) showWindow(hwnd, 5);
    if (setForegroundWindow) setForegroundWindow(hwnd);
    return true;
  } catch {
    return false;
  }
}

export function setToolWindowStyle(hwndBuffer: Buffer, enable: boolean): boolean {
  if (!getWindowLongPtrW || !setWindowLongPtrW) return false;
  try {
    const hwnd = readHwnd(hwndBuffer);
    let style = Number(getWindowLongPtrW(hwnd, GWL_EXSTYLE));
    if (enable) {
      style = (style | WS_EX_TOOLWINDOW) & ~WS_EX_APPWINDOW;
    } else {
      style = (style & ~WS_EX_TOOLWINDOW) | WS_EX_APPWINDOW;
    }
    setWindowLongPtrW(hwnd, GWL_EXSTYLE, style);
    return true;
  } catch (err) {
    console.error('[DeskCanvas] setToolWindowStyle failed:', err);
    return false;
  }
}

export function attachToDesktopWorkerW(hwndBuffer: Buffer): boolean {
  if (!user32 || !findWindowW) {
    return false;
  }

  try {
    const hwnd = readHwnd(hwndBuffer);
    const hProgman = findWindowW('Progman', null);
    if (!hProgman) return false;

    const result = [0];
    sendMessageTimeoutW(hProgman, 0x052c, 0, 0, 0x0000, 1000, result);

    let workerwHwnd = 0;
    const cb = koffi.register((topHwnd: number) => {
      const defView = findWindowExW(topHwnd, 0, 'SHELLDLL_DefView', null);
      if (defView !== 0) {
        workerwHwnd = findWindowExW(0, topHwnd, 'WorkerW', null);
        return false;
      }
      return true;
    }, koffi.pointer(enumWindowsProc));

    try {
      enumWindows(cb, 0);
    } finally {
      koffi.unregister(cb);
    }

    if (workerwHwnd !== 0) {
      setParent(hwnd, workerwHwnd);
      return true;
    } else {
      setParent(hwnd, hProgman);
      return true;
    }
  } catch (err) {
    console.error('[DeskCanvas] Failed to parent to WorkerW:', err);
    return false;
  }
}

export function detachFromDesktopWorkerW(hwndBuffer: Buffer): boolean {
  if (!user32 || !setParent) return false;
  try {
    const hwnd = readHwnd(hwndBuffer);
    setParent(hwnd, 0);
    sendToDesktopBottom(hwndBuffer);
    return true;
  } catch (err) {
    console.error('[DeskCanvas] Failed to detach from WorkerW:', err);
    return false;
  }
}

export interface RunningWindowItem {
  hwnd: number;
  pid: number;
  title: string;
  exePath?: string;
  iconDataUrl?: string;
  isMinimized: boolean;
  isMaximized: boolean;
  isActive: boolean;
}

const PROCESS_QUERY_LIMITED_INFORMATION = 0x1000;
const pidPathCache = new Map<number, string>();

export function getProcessExePath(pid: number): string | undefined {
  if (!pid || !openProcess || !queryFullProcessImageNameW || !closeHandle) return undefined;
  if (pidPathCache.has(pid)) return pidPathCache.get(pid);
  let handle = 0;
  try {
    handle = Number(openProcess(PROCESS_QUERY_LIMITED_INFORMATION, false, pid));
    if (!handle) return undefined;
    const buf = Buffer.alloc(1024);
    const size = [512];
    const ok = queryFullProcessImageNameW(handle, 0, buf, size);
    if (ok && size[0] > 0) {
      const exePath = buf.toString('utf16le', 0, size[0] * 2).trim();
      if (exePath) {
        if (pidPathCache.size >= 150) {
          const oldest = pidPathCache.keys().next().value;
          if (oldest !== undefined) pidPathCache.delete(oldest);
        }
        pidPathCache.set(pid, exePath);
        return exePath;
      }
    }
  } catch {
  } finally {
    if (handle) {
      try {
        closeHandle(handle);
      } catch {}
    }
  }
  return undefined;
}

const IGNORED_TITLES = new Set([
  'Program Manager',
  'Windows Input Experience',
  'Settings',
  'Microsoft Text Input Application',
  'Search',
  'Start',
  'NVIDIA GeForce Overlay',
  'AsHotplugCtrl',
  'Windows Shell Experience Host',
  'PopupHost'
]);

const DWMWA_CLOAKED = 14;

export function listRunningWindows(excludePid?: number): RunningWindowItem[] {
  if (!enumWindows || !isWindowVisible || !getWindowTextW || !getWindowTextLengthW) {
    return [];
  }

  const fgHwnd = getForegroundWindow ? Number(getForegroundWindow()) : 0;
  const results: RunningWindowItem[] = [];
  const buf = Buffer.alloc(512);
  const cb = koffi.register((hwnd: number) => {
    try {
      if (!isWindowVisible(hwnd)) return true;
      const len = getWindowTextLengthW(hwnd);
      if (len <= 0) return true;

      if (getWindowLongPtrW) {
        const exStyle = Number(getWindowLongPtrW(hwnd, GWL_EXSTYLE));
        if ((exStyle & WS_EX_TOOLWINDOW) !== 0 && (exStyle & WS_EX_APPWINDOW) === 0) {
          return true;
        }
      }

      if (dwmGetWindowAttribute) {
        const cloaked = [0];
        const hr = dwmGetWindowAttribute(hwnd, DWMWA_CLOAKED, cloaked, 4);
        if (hr === 0 && cloaked[0] !== 0) {
          return true;
        }
      }

      const pidOut = [0];
      if (getWindowThreadProcessId) {
        getWindowThreadProcessId(hwnd, pidOut);
      }
      const pid = pidOut[0] || 0;
      if (excludePid && pid === excludePid) return true;

      buf.fill(0);
      const copied = getWindowTextW(hwnd, buf, 255);
      if (copied > 0) {
        const title = buf.toString('utf16le', 0, copied * 2).trim();
        if (title && !IGNORED_TITLES.has(title) && !title.includes('DeskCanvas')) {
          const minimized = isIconic ? Boolean(isIconic(hwnd)) : false;
          const maximized = isZoomed ? Boolean(isZoomed(hwnd)) : false;
          const exePath = getProcessExePath(pid);
          results.push({
            hwnd,
            pid,
            title,
            exePath,
            isMinimized: minimized,
            isMaximized: maximized,
            isActive: hwnd === fgHwnd
          });
        }
      }
    } catch {}
    return true;
  }, koffi.pointer(enumWindowsProc));

  try {
    enumWindows(cb, 0);
  } finally {
    koffi.unregister(cb);
  }

  return results;
}

export function focusRunningWindow(hwnd: number): boolean {
  if (!hwnd || !showWindow || !setForegroundWindow) return false;
  try {
    if (isIconic && isIconic(hwnd)) {
      showWindow(hwnd, 9); // SW_RESTORE
    } else {
      showWindow(hwnd, 5); // SW_SHOW
    }
    return Boolean(setForegroundWindow(hwnd));
  } catch {
    return false;
  }
}

export function minimizeRunningWindow(hwnd: number): boolean {
  if (!hwnd || !showWindow) return false;
  try {
    return Boolean(showWindow(hwnd, 6)); // SW_MINIMIZE
  } catch {
    return false;
  }
}

export function maximizeOrRestoreWindow(hwnd: number): boolean {
  if (!hwnd || !showWindow) return false;
  try {
    if (isZoomed && isZoomed(hwnd)) {
      return Boolean(showWindow(hwnd, 9)); // SW_RESTORE
    }
    return Boolean(showWindow(hwnd, 3)); // SW_MAXIMIZE
  } catch {
    return false;
  }
}

const WM_CLOSE = 0x0010;

export function closeRunningWindow(hwnd: number): boolean {
  if (!hwnd || !postMessageW) return false;
  try {
    return Boolean(postMessageW(hwnd, WM_CLOSE, 0, 0));
  } catch {
    return false;
  }
}

export function minimizeAllWindows(excludePid?: number): number[] {
  const wins = listRunningWindows(excludePid);
  const minimizedHwnds: number[] = [];
  for (const w of wins) {
    if (!w.isMinimized) {
      if (minimizeRunningWindow(w.hwnd)) {
        minimizedHwnds.push(w.hwnd);
      }
    }
  }
  return minimizedHwnds;
}

export function setWindowsTaskbarVisible(visible: boolean): boolean {
  if (!findWindowW || !showWindow) return false;
  try {
    const cmd = visible ? 5 : 0; // SW_SHOW : SW_HIDE
    const primaryTray = findWindowW('Shell_TrayWnd', null);
    if (primaryTray) {
      showWindow(primaryTray, cmd);
    }
    if (findWindowExW) {
      let secondary = findWindowExW(0, 0, 'Shell_SecondaryTrayWnd', null);
      while (secondary) {
        showWindow(secondary, cmd);
        secondary = findWindowExW(0, secondary, 'Shell_SecondaryTrayWnd', null);
      }
    }
    return Boolean(primaryTray);
  } catch {
    return false;
  }
}

export function getActiveInputLocale(): { lang: string; region: string } {
  try {
    if (!getKeyboardLayout || !getForegroundWindow || !getWindowThreadProcessId) {
      return { lang: 'ENG', region: 'US' };
    }
    const fg = getForegroundWindow();
    const tid = fg ? getWindowThreadProcessId(fg, [0]) : 0;
    const hkl = Number(getKeyboardLayout(tid || 0));
    const langId = hkl & 0xffff;
    const primaryLang = langId & 0x03ff;
    if (langId === 0x0409) return { lang: 'ENG', region: 'US' };
    if (langId === 0x0809) return { lang: 'ENG', region: 'UK' };
    if (langId === 0x4009) return { lang: 'ENG', region: 'IN' };
    if (primaryLang === 0x09) return { lang: 'ENG', region: 'US' };
    if (primaryLang === 0x39) return { lang: 'HIN', region: 'IN' };
    return { lang: 'ENG', region: 'US' };
  } catch {
    return { lang: 'ENG', region: 'US' };
  }
}

export function isForegroundFullscreen(
  screenWidth: number,
  screenHeight: number,
  excludePid?: number
): boolean {
  if (!getForegroundWindow || !getWindowRect || !rectType) return false;
  try {
    const fg = getForegroundWindow();
    if (!fg) return false;

    if (excludePid && getWindowThreadProcessId) {
      const pidOut = [0];
      getWindowThreadProcessId(fg, pidOut);
      if (pidOut[0] === excludePid) return false;
    }

    if (getWindowTextW && getWindowTextLengthW) {
      const len = getWindowTextLengthW(fg);
      if (len > 0) {
        const buf = Buffer.alloc(256);
        const copied = getWindowTextW(fg, buf, 127);
        const title = copied > 0 ? buf.toString('utf16le', 0, copied * 2).trim() : '';
        if (title === 'Program Manager') return false;
      }
    }

    const r = { left: 0, top: 0, right: 0, bottom: 0 };
    if (!getWindowRect(fg, r)) return false;
    const w = r.right - r.left;
    const h = r.bottom - r.top;
    return w >= screenWidth && h >= screenHeight;
  } catch {
    return false;
  }
}
