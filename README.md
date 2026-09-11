# tlist-inspector

Tarball Inspector lists entries in a tar or tar.gz archive, prints byte sizes, and flags paths that appear more than once. It is a small Node utility with no npm dependencies.

## Quick start

```sh
node --experimental-strip-types src/cli.ts bundle.tar.gz --dupes
```

Sample output:

```text
     4096  directory  configs
      812  file       configs/ssh_config
      812  file       configs/ssh_config  [dupe]
       44  file       README.md

2 files, 1 directories, 856 bytes

Duplicate paths:
  configs/ssh_config
```

## Options

| Flag | Meaning |
| --- | --- |
| `--dupes` | Print the duplicate-path section. |
| `--json` | Print the summary as JSON. |
| `--help` | Show usage text. |

## Development

```sh
npm test
npm run check
```
