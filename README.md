# duduf

Small Python command for pack size across Git repositories, written so the output can be committed and diffed.

duduf - pack size for Git repositories, in Python

## More docs

- [Usage](./USAGE.md)
- [Design](./DESIGN.md)

## Running it

```sh
python -m duduf sample.git
```

From code:

```python
from main import run

code = run(["--format ndjson", "sample.git"])
raise SystemExit(code)
```

Exit codes: 0 clean, 1 findings, 2 unreadable input.

## Motivation

Background. Tags can be lightweight or annotated, with different metadata. On top of that, default branch names vary between main, master and others.

## Getting it

```sh
pip install git+https://github.com/gomyx/duduf
```

Single file, standard library only. Works on Python 3.10 or newer.

## What it catches

- Shallow clones hide history that age checks depend on.
- Commit dates and author dates differ after a rebase.
- Merged branches are not always deleted on the remote.

## Flags

| Option | Effect |
|---|---|
| `--limit N` | inspect at most N refs |
| `-` | read from stdin |
| `--fail-fast` | stop at the first finding |
| `--silent` | suppress output; rely on the exit code |
| `--write` | save a repaired copy as <input>.fixed |

## Known gaps

Malformed refs are flagged, not repaired.

## Questions

**Does it work in pipelines?**
That is the main use. Check the exit code, or parse the ndjson.

**Will it modify my Git repositories?**
No. `--write` creates a separate file and leaves the original alone.

**Why one file?**
So it can be vendored into a repo and reviewed in a few minutes.

**Is the ordering deterministic?**
Findings are ordered by position, then by rule name.


## Helping out

Bug reports with a tiny reproducing ref get fixed first.

## Notes on Git repositories

Tags can be lightweight or annotated, with different metadata. Default branch names vary between main, master and others. Shallow clones hide history that age checks depend on. Commit dates and author dates differ after a rebase. Merged branches are not always deleted on the remote. Branch names can contain slashes, which look like paths.

## Sample output

```
duduf [repair] ref #1: tags can be lightweight or annotated, with different metadat
duduf [pass] ref #2: default branch names vary between main, master and others
duduf [pass] ref #3: shallow clones hide history that age checks depend on
duduf [pass] ref #4: commit dates and author dates differ after a rebase
duduf [note] ref #5: merged branches are not always deleted on the remote
duduf [pass] ref #6: branch names can contain slashes, which look like paths
duduf [repair] ref #7: tags can be lightweight or annotated, with different metadat
```

## Tests

Each rule has a fixture under tests/ and an expected report; the runner diffs them exactly. A fixed bug gets a new fixture.

## Choices made

Findings go to stdout, diagnostics to stderr. Strict by default, with flags to loosen. Flags only, no config file.

## History

- main: work in progress.
