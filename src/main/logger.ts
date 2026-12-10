import fs from 'fs';
import path from 'path';
import os from 'os';
import { app } from 'electron';

export type LogLevel = 'INFO' | 'WARN' | 'ERROR';

const MAX_LOG_BYTES = 512 * 1024; // 512 KB rotating log cap

function getLogDir(): string {
  const base = app ? app.getPath('userData') : path.join(process.cwd(), '.data');
  const dir = path.join(base, 'logs');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

export function getLogFilePath(): string {
  return path.join(getLogDir(), 'deskcanvas.log');
}

function rotateIfNeeded(logFile: string) {
  try {
    if (!fs.existsSync(logFile)) return;
    const stats = fs.statSync(logFile);
    if (stats.size >= MAX_LOG_BYTES) {
      const rotated = `${logFile}.old`;
      if (fs.existsSync(rotated)) fs.unlinkSync(rotated);
      fs.renameSync(logFile, rotated);
    }
  } catch {
    // Ignore rotation errors to never crash host app
  }
}

export function writeLog(level: LogLevel, scope: string, message: string, detail?: unknown) {
  const ts = new Date().toISOString();
  let suffix = '';
  if (detail !== undefined) {
    if (detail instanceof Error) {
      suffix = ` | ${detail.message}`;
    } else if (typeof detail === 'string') {
      suffix = ` | ${detail}`;
    } else {
      try {
        suffix = ` | ${JSON.stringify(detail)}`;
      } catch {
        suffix = '';
      }
    }
  }

  const line = `[${ts}] [${level}] [${scope}] ${message}${suffix}`;
  if (level === 'ERROR') console.error(line);
  else if (level === 'WARN') console.warn(line);
  else console.log(line);

  try {
    const logFile = getLogFilePath();
    rotateIfNeeded(logFile);
    fs.appendFileSync(logFile, line + '\n', 'utf-8');
  } catch {
    // Logging failure must never crash application
  }
}

export function readRecentLogs(maxLines = 40): string[] {
  try {
    const logFile = getLogFilePath();
    if (!fs.existsSync(logFile)) return [];
    const content = fs.readFileSync(logFile, 'utf-8');
    const lines = content.split(/\r?\n/).filter(Boolean);
    return lines.slice(-maxLines);
  } catch {
    return [];
  }
}

export function getWindowsBuildInfo() {
  const release = os.release(); // e.g. 10.0.22631
  const parts = release.split('.').map(n => parseInt(n, 10));
  const build = Number.isFinite(parts[2]) ? parts[2] : 0;
  const isWin11 = parts[0] === 10 && build >= 22000;
  const label =
    process.platform === 'win32'
      ? isWin11
        ? `Windows 11 (Build ${build})`
        : `Windows 10 / NT (${release})`
      : `${process.platform} (${release})`;
  return { platform: process.platform, release, build, isWin11, label };
}
