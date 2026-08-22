import { readArchive, summarize } from './tar.ts';

type Options = {
  archive: string;
  dupes: boolean;
  json: boolean;
  help: boolean;
};

const USAGE = [
  'tlist <archive.tar.gz> [--dupes] [--json]',
  '',
  'List tar archive entries with sizes and duplicate paths.',
].join('\n');

function parseArgs(argv: string[]): Options {
  const options: Options = { archive: '', dupes: false, json: false, help: false };
  for (const arg of argv) {
    if (arg === '--dupes') options.dupes = true;
    else if (arg === '--json') options.json = true;
    else if (arg === '--help' || arg === '-h') options.help = true;
    else if (arg.startsWith('-')) throw new Error(`unknown flag: ${arg}`);
    else if (options.archive.length > 0) throw new Error('only one archive is supported');
    else options.archive = arg;
  }
  return options;
}

export function main(argv: string[]): number {
  try {
    const options = parseArgs(argv);
    if (options.help) {
      console.log(USAGE);
      return 0;
    }
    if (options.archive.length === 0) throw new Error('missing archive path');

    const summary = summarize(readArchive(options.archive));
    if (options.json) {
      console.log(JSON.stringify(summary, null, 2));
      return 0;
    }

    for (const entry of summary.entries) {
      const marker = entry.duplicate ? '  [dupe]' : '';
      console.log(`${entry.size.toString().padStart(9)}  ${entry.type.padEnd(9)}  ${entry.path}${marker}`);
    }
    console.log(`\n${summary.fileCount} files, ${summary.directoryCount} directories, ${summary.totalBytes} bytes`);
    if (options.dupes) {
      console.log('\nDuplicate paths:');
      if (summary.duplicates.length === 0) console.log('  none');
      else for (const entry of summary.duplicates) console.log(`  ${entry.path}`);
    }
    return 0;
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error));
    console.error(USAGE);
    return 2;
  }
}

const code = main(process.argv.slice(2));
if (code !== 0) process.exitCode = code;
