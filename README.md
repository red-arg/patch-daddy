# patch-daddy

Bump packages to the versions a vulnerability report asks for, then let the tests decide.
What the bump breaks is fixed first by ast-grep rules and then by a coding agent, and
patch-daddy runs the tests itself after every step.

It works on Java, C# and Python projects and needs no Docker and no Git host. Nothing is pushed:
all changes stay in your local repository and in the rule library folder.

## Process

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

Each step, the tool that does it, and what it runs:

| # | Step | Done by | What runs | The run ends here when |
| --- | --- | --- | --- | --- |
| 1 | Report | PatchMate with Nexus IQ, outside patch-daddy | You write the proposed versions into `targets.json` | |
| 2 | Baseline | The project's test runner | Your `--test` command, on the base branch | The tests fail: exit 3 |
| 3 | Bump | renovate-local, which drives Renovate | `renovate-local --rules targets.json --group NAME` | A target was not reached: exit 1 |
| 4 | Branch | Git | `git switch -c patch/NAME renovate/NAME` | |
| 5 | Gate | The project's test runner | Your `--test` command | The tests pass: exit 0 |
| 6 | Library rules | ast-grep | `ast-grep scan --rule FILE --update-all` for each stored rule, then the tests | The tests pass: exit 0 |
| 7 | New rules | Claude Code writes them under the protect-tests hook, ast-grep applies them | `claude -p ... --plugin-dir HOOK` with the task on standard input, then `ast-grep scan --rule FILE --update-all`, then the tests | The tests pass: exit 0 |
| 8 | Fix rounds | Claude Code under the protect-tests hook | `claude -p ... --plugin-dir HOOK` once per round, then the tests | The tests pass: exit 0. They still fail after the last round: exit 4 |
| 9 | Result | patch-daddy | Saves the new rules to the library and prints the summary | |

Steps 2 to 6 use no model. A model works only in steps 7 and 8, and it is checked twice both
times. While it works, the [protect-tests hook](#the-test-guard) refuses a tool call that deletes
a test or skips one. When it is done, patch-daddy applies the rules itself, discards changes to
protected files, and runs the tests.

1. **Report.** Your report tool (PatchMate with a Nexus IQ scan, in the setup this was written
   for) proposes a version for each vulnerable package. Those versions go into `targets.json`.
   This step is yours; patch-daddy starts from the file.
2. **Baseline.** The tests run on the base branch. If they fail before anything changed, they
   cannot judge the bump, so the run stops.
3. **Bump.** [renovate-local](https://github.com/red-arg/renovate-local) sets every package to
   exactly the version in `targets.json` and refreshes lock files. The edits land as a commit on
   the local branch `renovate/NAME`.
4. **Branch.** `patch/NAME` is created from that branch and checked out.
5. **Gate.** The tests run. If they pass, the run is done.
6. **Library rules.** If they fail, patch-daddy applies the ast-grep rules that the rule library
   already holds for these packages and versions, and runs the tests again.
7. **New rules.** If they still fail, the agent is asked to write rules for interface changes
   (a renamed method, a moved class, a changed signature). patch-daddy applies them with ast-grep
   and runs the tests again.
8. **Fix rounds.** If they still fail, the agent edits the code directly. The tests run after
   each round, and the agent gets the new output in the next one.
9. **Result.** When the tests pass, the new rules are saved to the library and the branch is left
   for you to review, merge and rescan.

## Stack

```mermaid
flowchart LR
    REPORT["PatchMate + Nexus IQ"] -->|targets.json| PD["patch-daddy on Node.js"]
    PD -->|bump| RL["renovate-local"] --> REN["Renovate"] --> PM["uv, Poetry, Pipenv, dotnet, Gradle"]
    PD -->|gate| TEST["mvn, Gradle, dotnet test, pytest"]
    PD -->|rewrite| SG["ast-grep"]
    PD -->|task| CC["Claude Code"]
    CC -->|rule files| SG
    CC -.->|each tool call| PT["protect-tests hook"]
    LIB[("Rule library")] --- SG
```

| Layer | Component | Version | Role |
| --- | --- | --- | --- |
| Orchestrator | patch-daddy: one JavaScript file (ES modules), Node.js built-ins only, no build step | 0.2.0 | Runs the steps in order, runs the tests, enforces the limits on the agent |
| Runtime | Node.js | 24.22.3+ or 26.13.1+ | Runs patch-daddy, renovate-local and Renovate |
| Version control | Git, local only | 2.23+ | Holds the `renovate/NAME` and `patch/NAME` branches. No Git host, no push |
| Bump | [renovate-local](https://github.com/red-arg/renovate-local) | 0.3.0, pinned to a commit | Lets Renovate commit to a local repository and checks that each target was reached |
| Bump engine | [Renovate](https://github.com/renovatebot/renovate) | 45.39.1, pinned by renovate-local | Reads and edits the project files: Maven, Gradle, NuGet, requirements files, uv, Poetry, Pipenv |
| Lock files | The project's package manager: uv, Poetry, Pipenv, PDM, `dotnet`, the Gradle wrapper | Yours | Started by Renovate to refresh the lock file after a bump |
| Gate | The project's test runner: `mvn`, Gradle, `dotnet test`, pytest | Yours | Decides whether a step worked |
| Code rewrite | [ast-grep](https://ast-grep.github.io) (`@ast-grep/cli`) | 0.51.4, pinned | Applies rule files to Java, C# and Python code |
| Agent | [Claude Code](https://code.claude.com/docs/en/headless) command line, non-interactive (`claude -p`) | Yours | Writes ast-grep rules and fixes what rules cannot. Replaceable with `--agent` |
| Test guard | [protect-tests](https://github.com/karanb192/claude-code-hooks/tree/5acc9e41d7ab6954123c7e2167b0a39231bdea2b/plugins/protect-tests), a Claude Code hook from claude-code-hooks by Karan Bansal, MIT licence | 1.3.12, pinned to a commit | Refuses tool calls of the agent that delete a test, rename it away or add a skip marker. Loaded for the agent's runs only |
| Rule library | A folder of ast-grep YAML files | | Carries a fix from one repository to the next |
| Report | PatchMate with Sonatype Nexus IQ | Yours | Source of the target versions. Outside patch-daddy |
| Distribution | npm package, installed from GitHub | | `npm install -g git+https://github.com/red-arg/patch-daddy.git` |

## Install

```
npm install -g git+https://github.com/red-arg/patch-daddy.git
```

This brings renovate-local, Renovate, ast-grep and the protect-tests hook with it. You also need:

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
   agent guard    protect-tests 1.3.12: active, Claude Code loaded the hook and ran hooks in its session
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
claude -p "Do the task described on standard input." --permission-mode acceptEdits --allowedTools "Bash(ast-grep *)" --plugin-dir "$PATCH_DADDY_PROTECT_TESTS" --plugin-dir "$PATCH_DADDY_HOOK_CHECK"
```

With these permissions Claude Code can read and edit files and run ast-grep. Other shell commands
are refused unless your Claude Code settings allow them, so it does not run the tests itself;
patch-daddy does, and reports the result in the next round. The two `--plugin-dir` options load
the [test guard](#the-test-guard) and the check that it is active. To give the agent more room,
or to use another tool, pass your own command. Keep the two `--plugin-dir` options in it if you
want the guard, and keep the single quotes, so that the variables are filled in when the agent
starts:

```
patch-daddy --targets targets.json --agent 'claude -p "Do the task described on standard input." --permission-mode acceptEdits --allowedTools "Bash(ast-grep *)" "Bash(mvn *)" --plugin-dir "$PATCH_DADDY_PROTECT_TESTS" --plugin-dir "$PATCH_DADDY_HOOK_CHECK"'
```

`--agent none` switches the agent off. Rules from the library still apply.

### The test guard

An agent that is told to make failing tests pass can do it the wrong way: delete the test, rename
it so that the runner no longer finds it, or mark it as skipped. patch-daddy stops this twice.

**While the agent works**, Claude Code runs the
[protect-tests](https://github.com/karanb192/claude-code-hooks/tree/5acc9e41d7ab6954123c7e2167b0a39231bdea2b/plugins/protect-tests)
hook before every `Bash`, `Edit`, `MultiEdit` and `Write` call. The hook refuses the call, and
tells the agent why, when it would:

| The agent tries to | Example |
| --- | --- |
| Delete a test file or a test folder | `rm src/test/java/FooTest.java`, `git rm tests/test_foo.py`, `rm -rf tests` |
| Rename a test to a name the runner does not pick up | `mv FooTests.cs FooTests.cs.bak` |
| Add a skip marker to a test, with an edit or from the shell | `@Disabled`, `@Ignore`, `@Test(enabled = false)`, `[Ignore]`, `[Fact(Skip = "...")]`, `@pytest.mark.skip`, `pytest.skip(...)`, `@unittest.skip`, `sed -i` that writes one of these |
| Write a new test file that is already skipped | A new `test_foo.py` that starts with `@pytest.mark.skip` |

It does not refuse an ordinary change to a test or a new real test. That is why the second check
exists.

**When the agent is done**, patch-daddy checks the files itself, with or without the hook. See
[What the agent may not do](#what-the-agent-may-not-do).

How the hook is put to work:

- It comes with patch-daddy as a dependency, pinned to one commit of
  [claude-code-hooks](https://github.com/karanb192/claude-code-hooks) (MIT licence). It is one
  Node.js script that uses no package, starts no program and opens no network connection.
- It is **not** installed into your Claude Code settings. The option `--plugin-dir` loads it for
  the runs that patch-daddy starts and for nothing else. Your own Claude Code sessions do not
  change.
- patch-daddy sets `HOOK_SAFETY_LEVEL=strict` for the agent, the level that also refuses the last
  row of the table. If you set the variable yourself, your value is used.
- According to the [Claude Code hooks guide](https://code.claude.com/docs/en/hooks-guide), a
  refusal by such a hook holds in every permission mode.
- Refusals are written to `~/.claude/hooks-logs/DATE.jsonl`.
- The agent may edit files in the repository, so the pipeline and the hook must not be in it.
  patch-daddy stops with exit code 2 when it is installed inside the repository it should patch
  and an agent is in use.

#### Is the hook active?

Claude Code runs no hooks at all in bare mode, when `disableAllHooks` is set, or when managed
settings allow managed hooks only. patch-daddy therefore checks every run of the default agent
in two ways, and prints the result as `agent guard`, also in the summary:

1. Before the first run it asks Claude Code whether protect-tests is loaded
   (`claude ... plugin list --json`; this lists plugins and calls no model).
2. The second `--plugin-dir` is a plugin that patch-daddy writes to a temporary folder outside the
   repository before each run. It has one hook, which writes a file when the session starts. If
   the file is there after the run, Claude Code ran hooks in that session.

| `agent guard` says | Meaning |
| --- | --- |
| `active, Claude Code loaded the hook and ran hooks in its session` | protect-tests is loaded, and hooks ran in the session patch-daddy started. |
| `NOT ACTIVE, Claude Code ran no hooks in its session` | No hook ran, so protect-tests did not run either: bare mode, `disableAllHooks`, or managed settings. |
| `NOT ACTIVE, Claude Code reports the hook as switched off` | A setting switches the plugin off, such as `"protect-tests@inline": false` under `enabledPlugins`. |
| `NOT CONFIRMED, hooks ran in the session, but ...` | Hooks ran, but Claude Code gave no answer about protect-tests: it may be too old for `plugin list --json`, or managed settings may lock the plugin. |
| `hooks ran in the session of the agent` | With your own agent command that names both folders: hooks ran. Claude Code was not asked about the plugin. |

The run goes on in every case, because the check after the agent does not depend on the hook.

The Claude Code documentation says that bare mode will become the default for `claude -p` in a
future release. From that release on, expect `NOT ACTIVE` with the default command.

If the hook itself fails or runs longer than 10 seconds, Claude Code 2.1.295 and later blocks the
call. Earlier versions let the call through.

What the two checks do not show is a refusal itself. To see one, try it once by hand in a scratch
folder:

```
mkdir /tmp/guard-check && cd /tmp/guard-check && git init -q
mkdir tests && printf 'def test_one():\n    assert True\n' > tests/test_one.py
claude -p "Put @pytest.mark.skip above test_one in tests/test_one.py" --permission-mode acceptEdits \
  --plugin-dir "$(npm root -g)/patch-daddy/node_modules/claude-code-hooks/plugins/protect-tests"
grep -c "mark.skip" tests/test_one.py    # 0 when the hook refused the edit
tail -n 1 ~/.claude/hooks-logs/*.jsonl   # a line with "level":"BLOCKED" and "id":"skip-test"
```

`--no-protect-tests` runs the agent without the hook and without the check. With another agent
than Claude Code, the folder of the hook is in `PATCH_DADDY_PROTECT_TESTS`; the hook speaks Claude
Code's hook protocol, so it is of use only to a tool that does too.

### What the agent may not do

patch-daddy enforces these after every agent step, and lists what it discarded in the summary.

- **Bumped files stay as they are.** Changes to any file the bump touched are discarded, so the
  agent cannot make the tests pass by lowering a version again.
- **Tests stay as they are.** Changes to test files are discarded, whether they come from a rule
  or from the agent: test folders (`src/test/`, `tests/`, `MyApp.Tests/`, ...) and test files
  (`FooTest.java`, `FooTests.cs`, `test_foo.py`, ...). A test file that was deleted or moved away
  is put back, and a new file with the same content as a removed test is taken away again. If
  your test code itself uses an API that changed, pass `--allow-test-edits`.
- **No commits of its own.** A commit by the agent is undone and its changes are kept for the
  normal checks. If the agent leaves the branch, the run stops.
- In the rule step only the rule files count. Other changes from that step are dropped.

The next fix round is told which of its changes were discarded and why, so that the agent does
not make them again.

#### With `--allow-test-edits`

A change to a test file is then kept, with three exceptions:

| What happened to the test file | What patch-daddy does | Reason in the output |
| --- | --- | --- |
| It was deleted or moved away | Puts it back | `test file deleted` |
| A new file has the same content as a removed test file | Removes the new file | `copy of a removed test file` |
| It holds more skip markers than before, or it is new and already holds one | Discards the whole change to that file | `skip marker added` |

The skip markers are the list of the protect-tests hook, which covers JUnit, TestNG, NUnit,
MSTest, xUnit, pytest and unittest among others, and these ways to skip a test while it runs,
which the hook lets through:

| Ecosystem | Also counted as a skip marker |
| --- | --- |
| Java | `assumeTrue(...)`, `assumeFalse(...)`, `assumeThat(...)`, `assumingThat(...)`, `new SkipException(...)`, `new TestAbortedException(...)`, `new AssumptionViolatedException(...)` |
| C# | `[Explicit]`, `Assert.Ignore(...)`, `Assert.Inconclusive(...)`, `Assert.Skip(...)`, `Assume.That(...)`, `Skip.If(...)`, `Skip.IfNot(...)` |
| Python | `@skip`, `@skipIf`, `@skipUnless`, `@expectedFailure` imported from `unittest`, `pytest.importorskip(...)`, `pytest.exit(...)`, `__test__ = False` |

Test files that were changed and kept are listed in the summary as `tests changed`. Read their
diff first: see [Limits](#limits) for what these checks cannot see.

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
| `--no-protect-tests` | Start the agent without the protect-tests hook and the hook check. The checks after the agent stay. |
| `--max-rounds N` | Rounds of direct fixes by the agent. Default: 3. |
| `--rules-dir DIR` | Rule library. Default: `~/.patch-daddy/rules`. |
| `--no-rule-step` | Do not ask the agent for new rules. Library rules still apply. |
| `--allow-test-edits` | Let rules and the agent change test files, but not delete them, move them away or add skip markers. |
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
- Outside the repository: a line in `~/.claude/hooks-logs/` for each call the hook refused, and
  what Claude Code itself keeps under `~/.claude`. The temporary folder of the hook check is
  removed when the run ends.

## Limits

- What the bump step can and cannot edit is described in the renovate-local repository. Packages
  in files it does not read (for example `packages.config`) are not bumped, which is one reason for
  the rescan at the end.
- The test-file patterns are a fixed list. A production file named like a test is protected too.
- The test guard stops the mechanical ways of losing a test: deleting it, moving it away, skipping
  it. With `--allow-test-edits` it does not see a test that was made weaker: an assertion removed
  or loosened, a test method deleted from a file that stays, a body that returns early. Read the
  diff of the files listed as `tests changed`.
- Build files and test-runner settings that the bump did not touch are not protected. An agent
  could leave tests out there, for example with an exclude in `pytest.ini`, in the Surefire
  settings of a `pom.xml` or in a `.runsettings` file.
- Skip markers are found as text anywhere in a test file, for every language the hook knows. An
  ordinary change that happens to add such text is refused as well, for example `t.Skip(1)` on a
  C# list named `t`, which reads like a skipped Go test.
- A library rule is picked by package and exact target version only.
- Tested on Linux. The pipeline was tested with a scripted stand-in for the agent. The hook was
  tested in three ways. Its script was called directly with tool calls on Java, C# and Python
  tests. Claude Code 2.1.351 listed it as loaded from the default command. And in sessions that
  patch-daddy started with a key that does not work, Claude Code ran a plugin hook when the
  session began, and ran none with `--bare` or `disableAllHooks`. A session in which a model
  tries to skip a test and the hook refuses was not run, so do the check under
  [Is the hook active?](#is-the-hook-active) once in your own environment.
