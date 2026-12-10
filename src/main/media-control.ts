import { spawn, ChildProcessByStdio } from 'child_process';
import { Writable, Readable } from 'stream';
import { writeLog } from './logger';

export interface MediaSessionSummary {
  index: number;
  source: string;
  rawSource: string;
  title: string;
  artist: string;
  status: string;
}

export interface SystemMediaState {
  available: boolean;
  source: string;
  title: string;
  artist: string;
  album: string;
  status: string;
  position: number;
  duration: number;
  thumbnailDataUrl?: string;
  sessions: MediaSessionSummary[];
}

export type MediaTransportAction = 'TOGGLE' | 'NEXT' | 'PREV';

const EMPTY_MEDIA: SystemMediaState = {
  available: false,
  source: '',
  title: '',
  artist: '',
  album: '',
  status: 'Closed',
  position: 0,
  duration: 0,
  sessions: []
};

const PS_WORKER_SCRIPT = `
$ErrorActionPreference = 'SilentlyContinue'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
[Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType=WindowsRuntime] | Out-Null
[Windows.Storage.Streams.DataReader, Windows.Storage.Streams, ContentType=WindowsRuntime] | Out-Null

$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation\`1'
})[0]

function AwaitOp($WinRtTask, $ResultType) {
  $netTask = $asTaskGeneric.MakeGenericMethod($ResultType).Invoke($null, @($WinRtTask))
  $netTask.Wait(2000) | Out-Null
  if ($netTask.IsCompleted -and -not $netTask.IsFaulted) { return $netTask.Result }
  return $null
}

$mgr = AwaitOp ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])
$preferredSource = ''
$lastThumbKey = ''

while (($line = [Console]::In.ReadLine()) -ne $null) {
  $cmd = $line.Trim()
  if ($cmd -eq 'QUIT') { break }

  try {
    if (-not $mgr) {
      $mgr = AwaitOp ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])
    }
    if (-not $mgr) {
      [Console]::Out.WriteLine('{"available":false}')
      continue
    }

    if ($cmd.StartsWith('SOURCE:')) {
      $preferredSource = $cmd.Substring(7)
      $cmd = 'QUERY'
    }

    $sessions = $mgr.GetSessions()
    $target = $null
    $sessList = @()
    $idx = 0

    foreach ($s in $sessions) {
      $pb = $s.GetPlaybackInfo()
      $st = if ($pb) { $pb.PlaybackStatus.ToString() } else { 'Closed' }
      $src = [string]$s.SourceAppUserModelId
      $p = AwaitOp ($s.TryGetMediaPropertiesAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties])
      $t = if ($p) { [string]$p.Title } else { '' }
      $a = if ($p) { [string]$p.Artist } else { '' }
      $sessList += @{ index = $idx; source = $src; title = $t; artist = $a; status = $st }
      if ($preferredSource -and $src -eq $preferredSource) {
        $target = $s
      }
      $idx++
    }

    if (-not $target) {
      foreach ($s in $sessions) {
        $pb = $s.GetPlaybackInfo()
        if ($pb -and $pb.PlaybackStatus.ToString() -eq 'Playing') {
          $target = $s
          break
        }
      }
    }
    if (-not $target) { $target = $mgr.GetCurrentSession() }

    if ($cmd -eq 'TOGGLE' -and $target) {
      AwaitOp ($target.TryTogglePlayPauseAsync()) ([bool]) | Out-Null
      Start-Sleep -Milliseconds 110
    } elseif ($cmd -eq 'NEXT' -and $target) {
      AwaitOp ($target.TrySkipNextAsync()) ([bool]) | Out-Null
      Start-Sleep -Milliseconds 130
    } elseif ($cmd -eq 'PREV' -and $target) {
      AwaitOp ($target.TrySkipPreviousAsync()) ([bool]) | Out-Null
      Start-Sleep -Milliseconds 130
    }

    if (-not $target) {
      [Console]::Out.WriteLine('{"available":false,"sessions":[]}')
      continue
    }

    $props = AwaitOp ($target.TryGetMediaPropertiesAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties])
    $pbInfo = $target.GetPlaybackInfo()
    $tl = $target.GetTimelineProperties()
    $title = if ($props) { [string]$props.Title } else { '' }
    $artist = if ($props) { [string]$props.Artist } else { '' }
    $album = if ($props) { [string]$props.AlbumTitle } else { '' }
    $source = [string]$target.SourceAppUserModelId
    $status = if ($pbInfo) { $pbInfo.PlaybackStatus.ToString() } else { 'Closed' }
    $pos = if ($tl) { [double]$tl.Position.TotalSeconds } else { 0 }
    $dur = if ($tl) { [double]$tl.EndTime.TotalSeconds } else { 0 }

    $thumbKey = "$source|$title|$artist"
    $thumbDataUrl = ''
    if ($thumbKey -ne $lastThumbKey -and $props -and $props.Thumbnail) {
      $lastThumbKey = $thumbKey
      $stream = AwaitOp ($props.Thumbnail.OpenReadAsync()) ([Windows.Storage.Streams.IRandomAccessStreamWithContentType])
      if ($stream -and $stream.Size -gt 0 -and $stream.Size -lt 1572864) {
        $reader = New-Object Windows.Storage.Streams.DataReader($stream.GetInputStreamAt(0))
        $loaded = AwaitOp ($reader.LoadAsync([uint32]$stream.Size)) ([uint32])
        if ($loaded -gt 0) {
          $bytes = New-Object byte[] $loaded
          $reader.ReadBytes($bytes)
          $mime = if ($stream.ContentType) { [string]$stream.ContentType } else { 'image/png' }
          $thumbDataUrl = "data:$mime;base64," + [Convert]::ToBase64String($bytes)
        }
        $reader.Dispose()
        $stream.Dispose()
      }
    } elseif ($thumbKey -eq $lastThumbKey) {
      $thumbDataUrl = '__KEEP__'
    }

    $payload = @{
      available = [bool]($title -or $artist -or $status -eq 'Playing')
      source = $source
      title = $title
      artist = $artist
      album = $album
      status = $status
      position = $pos
      duration = $dur
      thumbnailDataUrl = $thumbDataUrl
      sessions = $sessList
    } | ConvertTo-Json -Compress -Depth 4
    [Console]::Out.WriteLine($payload)
  } catch {
    [Console]::Out.WriteLine('{"available":false,"sessions":[]}')
  }
}
`;

type WorkerProc = ChildProcessByStdio<Writable, Readable, null>;
let worker: WorkerProc | null = null;
let stdoutBuffer = '';
let pendingResolve: ((line: string) => void) | null = null;
let queueChain: Promise<any> = Promise.resolve();
let cachedThumb: { key: string; dataUrl?: string } = { key: '', dataUrl: undefined };

function formatSourceLabel(rawSource: string): string {
  if (!rawSource) return 'System Audio';
  const clean = rawSource.replace(/\.exe$/i, '').split('!')[0];
  if (/chrome/i.test(clean)) return 'Chrome';
  if (/msedge/i.test(clean)) return 'Edge';
  if (/firefox/i.test(clean)) return 'Firefox';
  if (/spotify/i.test(clean)) return 'Spotify';
  if (/vlc/i.test(clean)) return 'VLC';
  if (/brave/i.test(clean)) return 'Brave';
  if (/opera/i.test(clean)) return 'Opera';
  const base = clean.split(/[\\.]/).filter(Boolean).pop();
  return base || clean;
}

function ensureWorker(): WorkerProc | null {
  if (process.platform !== 'win32') return null;
  if (worker && !worker.killed && worker.exitCode === null) return worker;

  try {
    const encoded = Buffer.from(PS_WORKER_SCRIPT, 'utf16le').toString('base64');
    const proc: WorkerProc = spawn(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-EncodedCommand', encoded],
      {
        windowsHide: true,
        stdio: ['pipe', 'pipe', 'ignore']
      }
    );
    worker = proc;

    stdoutBuffer = '';
    proc.stdout.on('data', chunk => {
      stdoutBuffer += chunk.toString('utf8');
      let nlIdx = stdoutBuffer.indexOf('\n');
      while (nlIdx !== -1) {
        const line = stdoutBuffer.slice(0, nlIdx).trim();
        stdoutBuffer = stdoutBuffer.slice(nlIdx + 1);
        if (line.startsWith('{') && pendingResolve) {
          const resolve = pendingResolve;
          pendingResolve = null;
          resolve(line);
        }
        nlIdx = stdoutBuffer.indexOf('\n');
      }
    });

    proc.on('exit', () => {
      if (pendingResolve) {
        const resolve = pendingResolve;
        pendingResolve = null;
        resolve('');
      }
      if (worker === proc) worker = null;
    });

    return proc;
  } catch (err) {
    writeLog('WARN', 'MediaControl', 'Failed starting Windows SMTC worker', err);
    worker = null;
    return null;
  }
}

function sendWorkerCommand(command: string): Promise<string> {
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
        }, 6500);

        const onLine = (line: string) => {
          if (!settled) {
            settled = true;
            clearTimeout(timer);
            resolve(line);
          }
        };

        pendingResolve = onLine;
        try {
          proc.stdin.write(command + '\n');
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

function parseWorkerJson(raw: string): SystemMediaState {
  if (!raw) return EMPTY_MEDIA;
  try {
    const data = JSON.parse(raw);
    const key = `${data.source || ''}|${data.title || ''}|${data.artist || ''}`;
    let thumb = cachedThumb.dataUrl;
    if (data.thumbnailDataUrl === '__KEEP__') {
      thumb = cachedThumb.key === key ? cachedThumb.dataUrl : undefined;
    } else if (typeof data.thumbnailDataUrl === 'string' && data.thumbnailDataUrl.startsWith('data:')) {
      cachedThumb = { key, dataUrl: data.thumbnailDataUrl };
      thumb = data.thumbnailDataUrl;
    } else {
      cachedThumb = { key, dataUrl: undefined };
      thumb = undefined;
    }

    const sessionsRaw = Array.isArray(data.sessions) ? data.sessions : [];
    const sessions: MediaSessionSummary[] = sessionsRaw.map((s: any, idx: number) => ({
      index: typeof s.index === 'number' ? s.index : idx,
      source: formatSourceLabel(String(s.source || '')),
      rawSource: String(s.source || ''),
      title: String(s.title || ''),
      artist: String(s.artist || ''),
      status: String(s.status || 'Closed')
    }));

    return {
      available: Boolean(data.available),
      source: formatSourceLabel(String(data.source || '')),
      title: String(data.title || ''),
      artist: String(data.artist || ''),
      album: String(data.album || ''),
      status: String(data.status || 'Closed'),
      position: Number.isFinite(data.position) ? Math.max(0, data.position) : 0,
      duration: Number.isFinite(data.duration) ? Math.max(0, data.duration) : 0,
      thumbnailDataUrl: thumb,
      sessions
    };
  } catch {
    return EMPTY_MEDIA;
  }
}

export async function getSystemMediaState(): Promise<SystemMediaState> {
  const raw = await sendWorkerCommand('QUERY');
  return parseWorkerJson(raw);
}

export async function sendSystemMediaCommand(action: MediaTransportAction): Promise<SystemMediaState> {
  const safe = action === 'TOGGLE' || action === 'NEXT' || action === 'PREV' ? action : 'QUERY';
  const raw = await sendWorkerCommand(safe);
  return parseWorkerJson(raw);
}

export async function selectSystemMediaSource(rawSource: string): Promise<SystemMediaState> {
  const safe = typeof rawSource === 'string' ? rawSource.replace(/[\r\n]/g, '') : '';
  const raw = await sendWorkerCommand(`SOURCE:${safe}`);
  return parseWorkerJson(raw);
}

export function shutdownMediaMonitor() {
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
