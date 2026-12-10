import { spawn, ChildProcessByStdio } from 'child_process';
import { Writable, Readable } from 'stream';
import { writeLog } from './logger';
import { getActiveInputLocale } from './win32-workerw';

export interface QuickSystemStatus {
  wifiSsid: string;
  wifiConnected: boolean;
  bluetoothDevice: string;
  bluetoothOn: boolean;
  brightness: number;
  brightnessSupported: boolean;
  volume: number;
  muted: boolean;
  inputLang: string;
  inputRegion: string;
}

const DEFAULT_STATUS: QuickSystemStatus = {
  wifiSsid: 'Wi-Fi',
  wifiConnected: true,
  bluetoothDevice: 'Bluetooth',
  bluetoothOn: false,
  brightness: 80,
  brightnessSupported: false,
  volume: 50,
  muted: false,
  inputLang: 'ENG',
  inputRegion: 'US'
};

const PS_QUICK_SCRIPT = `
$ErrorActionPreference = 'SilentlyContinue'
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;

[Guid("5CDF2C82-841E-4546-9722-0CF74078229A"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IAudioEndpointVolume {
  int RegisterControlChangeNotify(IntPtr pNotify);
  int UnregisterControlChangeNotify(IntPtr pNotify);
  int GetChannelCount(out uint pnChannelCount);
  int SetMasterVolumeLevel(float fLevelDB, Guid pguidEventContext);
  int SetMasterVolumeLevelScalar(float fLevel, Guid pguidEventContext);
  int GetMasterVolumeLevel(out float pfLevelDB);
  int GetMasterVolumeLevelScalar(out float pfLevel);
  int SetChannelVolumeLevel(uint nChannel, float fLevelDB, Guid pguidEventContext);
  int SetChannelVolumeLevelScalar(uint nChannel, float fLevel, Guid pguidEventContext);
  int GetChannelVolumeLevel(uint nChannel, out float pfLevelDB);
  int GetChannelVolumeLevelScalar(uint nChannel, out float pfLevel);
  int SetMute([MarshalAs(UnmanagedType.Bool)] bool bMute, Guid pguidEventContext);
  int GetMute(out bool pbMute);
}

[Guid("D666063F-1587-4E43-81F1-B948E807363F"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDevice {
  int Activate(ref Guid iid, int dwClsCtx, IntPtr pActivationParams, [MarshalAs(UnmanagedType.IUnknown)] out object ppInterface);
}

[Guid("A95664D2-9614-4F35-A746-DE8DB63617E6"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
interface IMMDeviceEnumerator {
  int EnumAudioEndpoints(int dataFlow, int dwStateMask, out IntPtr ppDevices);
  int GetDefaultAudioEndpoint(int dataFlow, int role, out IMMDevice ppEndpoint);
}

[ComImport, Guid("BCDE0395-E52F-467C-8E3D-C4579291692E")]
class MMDeviceEnumerator {}

public class DcAudioHelper {
  private static IAudioEndpointVolume GetVol() {
    var enumerator = (IMMDeviceEnumerator)(new MMDeviceEnumerator());
    IMMDevice dev;
    enumerator.GetDefaultAudioEndpoint(0, 1, out dev);
    Guid iid = typeof(IAudioEndpointVolume).GUID;
    object o;
    dev.Activate(ref iid, 23, IntPtr.Zero, out o);
    return (IAudioEndpointVolume)o;
  }
  public static int GetVolume() {
    float level;
    GetVol().GetMasterVolumeLevelScalar(out level);
    return (int)Math.Round(level * 100);
  }
  public static void SetVolume(int pct) {
    float v = Math.Max(0f, Math.Min(1f, pct / 100f));
    Guid g = Guid.Empty;
    GetVol().SetMasterVolumeLevelScalar(v, g);
  }
  public static bool GetMute() {
    bool m;
    GetVol().GetMute(out m);
    return m;
  }
  public static void SetMute(bool m) {
    Guid g = Guid.Empty;
    GetVol().SetMute(m, g);
  }
}
'@

$lastNetCheck = [DateTime]::MinValue
$cachedSsid = ''
$cachedWifiOk = $false
$cachedBtDev = ''
$cachedBtOn = $false

while (($line = [Console]::In.ReadLine()) -ne $null) {
  $cmd = $line.Trim()
  if ($cmd -eq 'QUIT') { break }

  try {
    $brightOverride = $null
    if ($cmd.StartsWith('VOL:')) {
      $v = [int]$cmd.Substring(4)
      [DcAudioHelper]::SetVolume($v)
    } elseif ($cmd -eq 'MUTE_TOGGLE') {
      $cur = [DcAudioHelper]::GetMute()
      [DcAudioHelper]::SetMute(-not $cur)
    } elseif ($cmd.StartsWith('BRIGHT:')) {
      $b = [Math]::Max(0, [Math]::Min(100, [int]$cmd.Substring(7)))
      $m = Get-CimInstance -Namespace root/WMI -ClassName WmiMonitorBrightnessMethods | Select-Object -First 1
      if ($m) { $m | Invoke-CimMethod -MethodName WmiSetBrightness -Arguments @{ Timeout = 1; Brightness = [byte]$b } | Out-Null }
      $brightOverride = $b
    }

    $now = [DateTime]::UtcNow
    if (($now - $lastNetCheck).TotalSeconds -ge 8 -or $cmd -eq 'REFRESH') {
      $lastNetCheck = $now
      $wlanOut = (netsh wlan show interfaces | Out-String)
      $ssidMatch = [regex]::Match($wlanOut, '(?m)^\\s*SSID\\s*:\\s*(.+)$')
      $stateMatch = [regex]::Match($wlanOut, '(?m)^\\s*State\\s*:\\s*(.+)$')
      $cachedSsid = if ($ssidMatch.Success) { $ssidMatch.Groups[1].Value.Trim() } else { '' }
      $cachedWifiOk = ($stateMatch.Success -and $stateMatch.Groups[1].Value.Trim() -match 'connected')

      $btList = Get-PnpDevice -Class Bluetooth -Status OK
      $btActive = $btList | Where-Object { $_.FriendlyName -and $_.FriendlyName -notmatch 'Adapter|Enumerator|RFCOMM|Protocol|LE ' } | Select-Object -First 1
      $cachedBtOn = [bool]($btList.Count -gt 0)
      $cachedBtDev = if ($btActive) { [string]$btActive.FriendlyName } elseif ($cachedBtOn) { 'Bluetooth' } else { 'Off' }
    }

    $vol = [DcAudioHelper]::GetVolume()
    $muted = [DcAudioHelper]::GetMute()
    if ($null -ne $brightOverride) {
      $brVal = [int]$brightOverride
      $brOk = $true
    } else {
      $brObj = Get-CimInstance -Namespace root/WMI -ClassName WmiMonitorBrightness | Select-Object -First 1
      $brVal = if ($brObj) { [int]$brObj.CurrentBrightness } else { 85 }
      $brOk = [bool]$brObj
    }

    $out = @{
      wifiSsid = if ($cachedSsid) { $cachedSsid } else { 'Wi-Fi' }
      wifiConnected = $cachedWifiOk
      bluetoothDevice = $cachedBtDev
      bluetoothOn = $cachedBtOn
      brightness = $brVal
      brightnessSupported = $brOk
      volume = $vol
      muted = $muted
    } | ConvertTo-Json -Compress
    [Console]::Out.WriteLine($out)
  } catch {
    [Console]::Out.WriteLine('{"volume":50,"muted":false,"brightness":80,"brightnessSupported":false}')
  }
}
`;

type QuickWorkerProc = ChildProcessByStdio<Writable, Readable, null>;
let worker: QuickWorkerProc | null = null;
let stdoutBuf = '';
let pendingResolve: ((line: string) => void) | null = null;
let queueChain: Promise<any> = Promise.resolve();

function ensureWorker(): QuickWorkerProc | null {
  if (process.platform !== 'win32') return null;
  if (worker && !worker.killed && worker.exitCode === null) return worker;

  try {
    const encoded = Buffer.from(PS_QUICK_SCRIPT, 'utf16le').toString('base64');
    const proc: QuickWorkerProc = spawn(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-EncodedCommand', encoded],
      { windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] }
    );
    worker = proc;
    stdoutBuf = '';

    proc.stdout.on('data', chunk => {
      stdoutBuf += chunk.toString('utf8');
      let nl = stdoutBuf.indexOf('\n');
      while (nl !== -1) {
        const line = stdoutBuf.slice(0, nl).trim();
        stdoutBuf = stdoutBuf.slice(nl + 1);
        if (line.startsWith('{') && pendingResolve) {
          const r = pendingResolve;
          pendingResolve = null;
          r(line);
        }
        nl = stdoutBuf.indexOf('\n');
      }
    });

    proc.on('exit', () => {
      if (pendingResolve) {
        const r = pendingResolve;
        pendingResolve = null;
        r('');
      }
      if (worker === proc) worker = null;
    });

    return proc;
  } catch (err) {
    writeLog('WARN', 'QuickControls', 'Failed starting quick controls worker', err);
    worker = null;
    return null;
  }
}

function runWorkerCommand(cmd: string): Promise<string> {
  queueChain = queueChain.then(
    () =>
      new Promise<string>(resolve => {
        const proc = ensureWorker();
        if (!proc || !proc.stdin.writable) return resolve('');
        let settled = false;
        const timer = setTimeout(() => {
          if (!settled) {
            settled = true;
            if (pendingResolve === onLine) pendingResolve = null;
            resolve('');
          }
        }, 7500);
        const onLine = (line: string) => {
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            resolve(line);
          }
        };
        pendingResolve = onLine;
        try {
          proc.stdin.write(cmd + '\n');
        } catch {
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            pendingResolve = null;
            resolve('');
          }
        }
      })
  );
  return queueChain;
}

function parseQuickStatus(raw: string): QuickSystemStatus {
  const locale = getActiveInputLocale();
  if (!raw) {
    return { ...DEFAULT_STATUS, inputLang: locale.lang, inputRegion: locale.region };
  }
  try {
    const parsed = JSON.parse(raw);
    return {
      wifiSsid: String(parsed.wifiSsid || 'Wi-Fi'),
      wifiConnected: Boolean(parsed.wifiConnected),
      bluetoothDevice: String(parsed.bluetoothDevice || 'Bluetooth'),
      bluetoothOn: Boolean(parsed.bluetoothOn),
      brightness: Number.isFinite(parsed.brightness) ? parsed.brightness : 80,
      brightnessSupported: Boolean(parsed.brightnessSupported),
      volume: Number.isFinite(parsed.volume) ? parsed.volume : 50,
      muted: Boolean(parsed.muted),
      inputLang: locale.lang,
      inputRegion: locale.region
    };
  } catch {
    return { ...DEFAULT_STATUS, inputLang: locale.lang, inputRegion: locale.region };
  }
}

export async function getQuickSystemStatus(refresh = false): Promise<QuickSystemStatus> {
  const raw = await runWorkerCommand(refresh ? 'REFRESH' : 'QUERY');
  return parseQuickStatus(raw);
}

export async function setSystemVolume(percent: number): Promise<QuickSystemStatus> {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const raw = await runWorkerCommand(`VOL:${clamped}`);
  return parseQuickStatus(raw);
}

export async function toggleSystemMute(): Promise<QuickSystemStatus> {
  const raw = await runWorkerCommand('MUTE_TOGGLE');
  return parseQuickStatus(raw);
}

export async function setSystemBrightness(percent: number): Promise<QuickSystemStatus> {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const raw = await runWorkerCommand(`BRIGHT:${clamped}`);
  return parseQuickStatus(raw);
}

export function shutdownQuickControls() {
  if (worker && !worker.killed) {
    try {
      worker.stdin.write('QUIT\n');
    } catch {}
    try {
      worker.kill();
    } catch {}
    worker = null;
  }
}
