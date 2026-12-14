import test from 'node:test';
import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { parseTar, summarize } from '../src/tar.ts';

type Fixture = {
  name: string;
  body?: string;
  type?: string;
};

function octal(value: number, width: number): string {
  return value.toString(8).padStart(width - 1, '0') + '\0';
}

function header(name: string, size: number, type: string): Buffer {
  const block = Buffer.alloc(512, 0);
  block.write(name, 0, 100, 'utf8');
  block.write(octal(0o644, 8), 100, 8, 'utf8');
  block.write(octal(0, 8), 108, 8, 'utf8');
  block.write(octal(0, 8), 116, 8, 'utf8');
  block.write(octal(size, 12), 124, 12, 'utf8');
  block.write(octal(0, 12), 136, 12, 'utf8');
  block.write('        ', 148, 8, 'utf8');
  block[156] = type.charCodeAt(0);
  block.write('ustar\0', 257, 6, 'utf8');
  block.write('00', 263, 2, 'utf8');
  return block;
}

function archive(fixtures: Fixture[]): Buffer {
  const chunks: Buffer[] = [];
  for (const fixture of fixtures) {
    const body = Buffer.from(fixture.body ?? '', 'utf8');
    chunks.push(header(fixture.name, body.length, fixture.type ?? '0'));
    if (body.length > 0) {
      chunks.push(body);
      const pad = (512 - (body.length % 512)) % 512;
      if (pad > 0) chunks.push(Buffer.alloc(pad));
    }
  }
  chunks.push(Buffer.alloc(1024));
  return Buffer.concat(chunks);
}

test('lists file sizes and directory entries', () => {
  const entries = parseTar(archive([
    { name: 'configs/', type: '5' },
    { name: 'configs/ssh_config', body: 'Host *\n' },
  ]));
  assert.equal(entries.length, 2);
  assert.equal(entries[0].type, 'directory');
  assert.equal(entries[1].size, 7);
  const summary = summarize(entries);
  assert.equal(summary.fileCount, 1);
  assert.equal(summary.directoryCount, 1);
  assert.equal(summary.totalBytes, 7);
});

test('marks later duplicate paths', () => {
  const entries = parseTar(archive([
    { name: 'a.conf', body: 'one' },
    { name: 'b.conf', body: 'two' },
    { name: 'a.conf', body: 'three' },
  ]));
  assert.equal(entries[0].duplicate, false);
  assert.equal(entries[2].duplicate, true);
  assert.equal(summarize(entries).duplicates.length, 1);
});

test('keeps first occurrence clean', () => {
  const entries = parseTar(archive([
    { name: 'nested/conf', body: 'first' },
    { name: 'nested/conf', body: 'second' },
  ]));
  assert.equal(entries[0].duplicate, false);
  assert.equal(entries[1].duplicate, true);
  assert.equal(entries.filter((entry) => entry.duplicate).length, 1);
});

test('stops at the zero block', () => {
  const raw = archive([{ name: 'one.txt', body: 'hello' }]);
  const withTail = Buffer.concat([raw, Buffer.from('ignored')]);
  const entries = parseTar(withTail);
  assert.equal(entries.length, 1);
  assert.equal(entries[0].path, 'one.txt');
});
