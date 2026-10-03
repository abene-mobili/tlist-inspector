# tlist-inspector

Tarball Inspector lists entries in a tar or tar.gz archive, prints byte sizes, and flags paths that appear more than once. It is a small Node utility with no npm dependencies.

## Quick start

```sh
node --experimental-strip-types src/cli.ts bundle.tar.gz --dupes
```

The archive can be plain `.tar` or gzip-compressed `.tar.gz`. The CLI prints one row per entry and exits after the summary.

Sample output:

```text
     4096  directory  configs
      812  file       configs/ssh_config
      812  file       configs/ssh_config  [dupe]
       44  file       README.md
      128  file       keys/id_ed25519

3 files, 1 directories, 984 bytes

Duplicate paths:
  configs/ssh_config
```

## What it reports

- Entry type: file, directory, symlink, or other.
- Uncompressed size from the tar header.
- Duplicate paths, marked from the second occurrence onward.
- Totals for regular files and directories.

The parser reads 512-byte headers directly. It understands the common `ustar` prefix field, skips file data by the declared size, and stops at the first zero block. Gzip input is detected by the `.gz` suffix.

## Options

| Flag | Meaning |
| --- | --- |
| `--dupes` | Print the duplicate-path section. |
| `--json` | Print the summary as JSON. |
| `--help` | Show usage text. |

Exit codes: `0` for a readable archive, `2` for bad arguments or read errors.

## Project layout

- `src/tar.ts` parses headers and builds the summary.
- `src/cli.ts` handles flags, printing, and exit codes.
- `tests/tar.test.ts` builds tar blocks in memory.
- `package.json` defines the check and test scripts.

## Development

```sh
npm test
npm run check
```

The tests do not need fixture archives. They create tar buffers, then check entry sizes, directory counts, and duplicate marking. The source uses only Node built-ins: `node:fs`, `node:zlib`, `node:buffer`, and `node:test`.

## Limits

This is a listing tool, not an extractor. It does not validate checksums, resolve symlinks, or parse every PAX extended header. Use it for quick inspection of build artifacts, SSH config bundles, and release tarballs.

## Notes

- Paths are reported exactly as stored in the archive.
- Sizes are uncompressed bytes.
- A duplicate is any later entry with the same path string.
- Output is line-oriented for easy piping to `grep` or `awk`.
