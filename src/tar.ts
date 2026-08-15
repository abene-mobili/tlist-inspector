import { Buffer } from 'node:buffer';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

const BLOCK_SIZE = 512;

export type EntryType = 'file' | 'directory' | 'symlink' | 'other';

export type TarEntry = {
  path: string;
  size: number;
  type: EntryType;
  mode: number;
  mtime: number;
  duplicate: boolean;
};

export type ArchiveSummary = {
  entries: TarEntry[];
  duplicates: TarEntry[];
  totalBytes: number;
  fileCount: number;
  directoryCount: number;
};

function readString(block: Uint8Array, offset: number, length: number): string {
  const raw = Buffer.from(block.buffer, block.byteOffset + offset, length);
  const end = raw.indexOf(0);
  return raw.subarray(0, end === -1 ? raw.length : end).toString('utf8').trim();
}

function readOctal(block: Uint8Array, offset: number, length: number): number {
  const text = readString(block, offset, length).replace(/\0/g, '').trim();
  return text.length === 0 ? 0 : Number.parseInt(text, 8);
}

function isZero(block: Uint8Array): boolean {
  for (const byte of block) {
    if (byte !== 0) return false;
  }
  return true;
}

function entryType(flag: number): EntryType {
  if (flag === 53) return 'directory';
  if (flag === 50) return 'symlink';
  if (flag === 48 || flag === 0) return 'file';
  return 'other';
}

export function parseTar(data: Uint8Array): TarEntry[] {
  const entries: TarEntry[] = [];
  const seen = new Map<string, number>();
  let offset = 0;

  while (offset + BLOCK_SIZE <= data.length) {
    const block = data.subarray(offset, offset + BLOCK_SIZE);
    if (isZero(block)) break;

    const name = readString(block, 0, 100);
    if (name.length === 0) break;
    const prefix = readString(block, 345, 155);
    const path = prefix.length > 0 ? `${prefix}/${name}` : name;
    const size = readOctal(block, 124, 12);
    const count = seen.get(path) ?? 0;
    seen.set(path, count + 1);

    entries.push({
      path,
      size,
      type: entryType(block[156]),
      mode: readOctal(block, 100, 8),
      mtime: readOctal(block, 136, 12),
      duplicate: count > 0,
    });

    offset += BLOCK_SIZE + Math.ceil(size / BLOCK_SIZE) * BLOCK_SIZE;
  }

  return entries;
}

export function summarize(entries: TarEntry[]): ArchiveSummary {
  const duplicates = entries.filter((entry) => entry.duplicate);
  const files = entries.filter((entry) => entry.type === 'file');
  return {
    entries,
    duplicates,
    totalBytes: files.reduce((total, entry) => total + entry.size, 0),
    fileCount: files.length,
    directoryCount: entries.filter((entry) => entry.type === 'directory').length,
  };
}

export function readArchive(path: string): TarEntry[] {
  const raw = readFileSync(path);
  const data = path.endsWith('.gz') ? gunzipSync(raw) : raw;
  return parseTar(data);
}
