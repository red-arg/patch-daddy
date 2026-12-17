# patch-daddy

Bump packages to the versions a vulnerability report asks for, then let the tests decide.
What the bump breaks is fixed first by ast-grep rules and then by a coding agent, and
patch-daddy runs the tests itself after every step.

It works on Java, C# and Python projects and needs no Docker and no Git host. Nothing is pushed:
all changes stay in your local repository and in the rule library folder.

## The flow

```mermaid
flowchart TD
    A["targets.json from the report"] --> B{"Baseline tests"}
    B -->|fail| X3["Stop, exit 3"]
    B -->|pass| C["Bump with renovate-local"]
    C -->|target not reached| X1["Stop, exit 1"]
    C --> D["Branch patch/NAME"]
    D --> E{"Tests"}
    E -->|fail| F["Apply rules from the rule library"]
    F --> G{"Tests"}
    G -->|fail| H["Agent writes ast-grep rules, patch-daddy applies them"]
    H --> I{"Tests"}
    I -->|fail| J["Agent fixes the code, up to N rounds"]
    J --> K{"Tests"}
    K -->|fail| X4["Stop, exit 4"]
    E -->|pass| Z["Done, exit 0"]
    G -->|pass| Z
    I -->|pass| Z
    K -->|pass| Z
```

1. **Report.** Your report tool (PatchMate with a Nexus IQ scan, in the setup this was written
   for) proposes a version for each vulnerable package. Those versions go into `targets.json`.
   This step is yours; patch-daddy starts from the file.
2. **Baseline.** The tests run on the base branch. If they fail before anything changed, they
   cannot judge the bump, so the run stops.
3. **Bump.** [renovate-local](https://github.com/red-arg/renovate-local) sets every package to
   exactly the version in `targets.json` and refreshes lock files. No model is involved. The edits
   land as a commit on the local branch `renovate/NAME`.
4. **Branch.** `patch/NAME` is created from that branch and checked out.
5. **Gate.** The tests run. If they pass, the run is done.
6. **Rules.** If they fail, patch-daddy applies the ast-grep rules that the rule library already
   holds for these packages and versions. If the tests still fail, the agent is asked to write
   new rules for interface changes (a renamed method, a moved class, a changed signature).
   patch-daddy applies them with ast-grep and runs the tests again.
7. **Fix.** If the tests still fail, the agent edits the code directly. The tests run after each
   round, and the agent gets the new output in the next one.
8. **Result.** When the tests pass, the new rules are saved to the library and the branch is left
   for you to review, merge and rescan.

## Install

```
npm install -g git+https://github.com/red-arg/patch-daddy.git
```

This brings renovate-local, Renovate and ast-grep with it. You also need:

- Node.js 24 (24.22.3 or later) or 26 (26.13.1 or later), which is what Renovate needs, and Git.
- The build tool of each project (`mvn`, the Gradle wrapper, `dotnet`, `uv`, Poetry, ...), for the
  tests and for refreshing lock files.
- A coding agent on the PATH. The default is [Claude Code](https://code.claude.com/docs/en/headless)
  (`claude`).

## Use

Write the versions from the report into a JSON file. Use the package names the project files use:
`group:artifact` for Java, the package ID for NuGet, the PyPI name for Python.

```json
{
  "org.apache.commons:commons-text": "1.10.0",
  "Newtonsoft.Json": "13.0.1",
  "urllib3": "2.0.7"
}
```

Then run it in a clean checkout of the repository. Give each report its own `--name`, because
the branches are named after it:

```
patch-daddy --targets targets.json --name nexus-2026-12 --test "mvn -B test"
```

It prints each step as it goes and ends with a summary:

```
== patch-daddy: PASS: patch/nexus-2026-12 is ready for review
   base branch    main
   bump           every target reached
   patch branch   patch/nexus-2026-12 (checked out), 2 file(s) changed by the bump
   rules applied  jinja2@3.1.4/contextfunction.yml (new)
   rules saved    1 new rule file(s) in /home/me/.patch-daddy/rules
   tests          pass after fix round 1
   next           review with "git log -p main..patch/nexus-2026-12", merge, then rescan
   logs           .patch-daddy/nexus-2026-12/
```

The branch holds one commit for the bump, one for each set of rule rewrites, and one for the
agent's fixes. Merging and the rescan that confirms the findings are closed are left to you.

### Exit codes

| Code | Meaning |
| --- | --- |
| 0 | Every target was bumped and the tests pass. |
| 1 | Some targets could not be bumped. The run stops there, or goes on with `--partial`. |
| 2 | Wrong usage, or something in the environment is missing or in the way. |
| 3 | The tests already fail before the bump. |
| 4 | The tests still fail after the rules and the fix rounds. A person has to look. |

## The test command is the gate

Pass it with `--test`, once per command. Without `--test`, patch-daddy picks commands from the
files in the repository root:

| File in the root | Command |
| --- | --- |
| `pom.xml` | `mvn -B test` |
| `gradlew` | `./gradlew test` |
| `build.gradle`, `build.gradle.kts` (no wrapper) | `gradle test` |
| `*.sln`, `*.slnx`, `*.csproj`, `*.fsproj`, `*.vbproj` | `dotnet test` |
| `uv.lock` | `uv run pytest` |
| `poetry.lock` | `poetry install --no-interaction && poetry run pytest` |
| `Pipfile.lock` | `pipenv sync --dev && pipenv run pytest` |

**The command must install the dependencies it tests.** The commands above do. A bare `pytest`
does not: it would test the versions that were installed before the bump and pass for the wrong
reason. For a project with only a `requirements.txt`, pass a command that installs first.

Files a test run leaves behind (build output, caches) are added to `.git/info/exclude` of that
clone, and tracked files it changes are put back, so that neither ends up in a commit.

## The agent

The agent gets its task on standard input, and the same text is in the file named by the
environment variable `PATCH_DADDY_PROMPT_FILE`. It runs in the repository root. The default
command is:

```
claude -p "Do the task described on standard input." --permission-mode acceptEdits --allowedTools "Bash(ast-grep *)"
```

With these permissions Claude Code can read and edit files and run ast-grep. Other shell commands
are refused unless your Claude Code settings allow them, so it does not run the tests itself;
patch-daddy does, and reports the result in the next round. To give it more room, or to use
another tool, pass your own command:

```
patch-daddy --targets targets.json --agent 'claude -p "Do the task described on standard input." --permission-mode acceptEdits --allowedTools "Bash(ast-grep *)" "Bash(mvn *)"'
```

`--agent none` switches the agent off. Rules from the library still apply.

### What the agent may not do

patch-daddy enforces these after every agent step, and lists what it discarded in the summary.

- **Bumped files stay as they are.** Changes to any file the bump touched are discarded, so the
  agent cannot make the tests pass by lowering a version again.
- **Tests stay as they are.** Changes to test files are discarded, whether they come from a rule
  or from the agent: test folders (`src/test/`, `tests/`, `MyApp.Tests/`, ...) and test files
  (`FooTest.java`, `FooTests.cs`, `test_foo.py`, ...). If your test code itself uses an API that
  changed, pass `--allow-test-edits`.
- **No commits of its own.** A commit by the agent is undone and its changes are kept for the
  normal checks. If the agent leaves the branch, the run stops.
- In the rule step only the rule files count. Other changes from that step are dropped.

## The rule library

Rules are plain ast-grep YAML files, kept per package and target version:

```
~/.patch-daddy/rules/
  org.apache.commons_commons-text@1.10.0/
    escape-html.yml
  jinja2@3.1.4/
    contextfunction.yml
```

A rule the agent writes is saved here only after it changed code in a run whose tests passed in
the end. The next repository that bumps the same package to the same version gets the rule
applied before any agent is called, which is where ast-grep pays off: one model call, many
repositories. Rules are small and readable, so review them, and keep the folder in a repository of
its own if several people or CI jobs should share it (`--rules-dir`).

You can also write rules by hand and drop them into the folder for a package and version.

## Options

| Option | Meaning |
| --- | --- |
| `--targets FILE` | JSON file mapping package name to exact target version. Required. |
| `--repo PATH` | Repository to patch. Default: the current directory. |
| `--base BRANCH` | Branch to start from. Default: the branch that is checked out. |
| `--name NAME` | Name of the run; the branches are `renovate/NAME` and `patch/NAME`. Default: `report-bumps`. |
| `--test CMD` | Test command. Repeat for several. |
| `--agent CMD` | Coding agent command, or `none`. |
| `--max-rounds N` | Rounds of direct fixes by the agent. Default: 3. |
| `--rules-dir DIR` | Rule library. Default: `~/.patch-daddy/rules`. |
| `--no-rule-step` | Do not ask the agent for new rules. Library rules still apply. |
| `--allow-test-edits` | Let rules and the agent change test files. |
| `--partial` | Carry on when some targets could not be bumped. |
| `--skip-baseline` | Do not run the tests before the bump. |
| `--renovate-config FILE` | Extra Renovate settings, such as `registryUrls` for an internal mirror. |
| `--expose-env` | Pass your whole environment to the tools Renovate starts (proxy and CA settings). |
| `--author "N <e>"` | Author of the commits. |

## What a run leaves in the repository

- The branches `renovate/NAME` (the bump alone) and `patch/NAME` (checked out at the end).
- The folder `.patch-daddy/NAME/` with the test logs, the prompts, the agent's output and the new
  rules. It is listed in `.git/info/exclude`, so Git does not see it.
- Nothing is pushed and no pull request is opened.

## Limits

- What the bump step can and cannot edit is described in the renovate-local repository. Packages
  in files it does not read (for example `packages.config`) are not bumped, which is one reason for
  the rescan at the end.
- The test-file patterns are a fixed list. A production file named like a test is protected too.
- A library rule is picked by package and exact target version only.
- Tested on Linux. The pipeline was tested with a scripted stand-in for the agent; the default
  Claude Code command follows its documentation but check it once in your own environment.
