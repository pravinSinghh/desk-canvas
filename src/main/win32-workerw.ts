import koffiRaw from 'koffi';
const koffi: any = koffiRaw;

let user32: any = null;
try {
  user32 = koffi.load('user32.dll');
} catch (e) {
  console.warn('[DeskCanvas] koffi failed to load user32.dll:', e);
}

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

let enumWindowsProc: any;

if (user32) {
  try {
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
}

const IGNORED_TITLES = new Set([
  'Program Manager',
  'Windows Input Experience',
  'Settings',
  'Microsoft Text Input Application'
]);

export function listRunningWindows(excludePid?: number): RunningWindowItem[] {
  if (!enumWindows || !isWindowVisible || !getWindowTextW || !getWindowTextLengthW) {
    return [];
  }

  const results: RunningWindowItem[] = [];
  const buf = Buffer.alloc(512);
  const cb = koffi.register((hwnd: number) => {
    try {
      if (!isWindowVisible(hwnd)) return true;
      const len = getWindowTextLengthW(hwnd);
      if (len <= 0) return true;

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
          results.push({ hwnd, pid, title });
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
  if (!showWindow || !setForegroundWindow) return false;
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
