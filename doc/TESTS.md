# patch-daddy: test cases and results

This document lists every test case that was run against patch-daddy 0.2.0 (commit `7f9524e`), what each case did, and how it ended. The runs were made on 18 December 2026 with renovate-local 0.3.0, Renovate 45.39.1 and ast-grep 0.51.4 on Ubuntu 24.04.

## Summary

- **97 cases, 595 checks, 595 hold.** Every case ended the way its entry below says. That is not the same as every case ending well: 28 of the 61 new cases record a defect or a limit, and their checks pin down today's behaviour. When a defect is fixed, those checks are meant to fail.
- **Three real projects were put through patch-daddy:** FastAPI (Python), spring-petclinic (Java) and CleanArchitecture (C#), 24 cases. Only FastAPI could be built and tested here; its own suite of 5,297 tests was the gate. The other two could not be built in this workspace, because Maven Central, nuget.org and the .NET SDK were out of reach. For them the bump and the rule steps ran on the real code, and a stand-in script took the place of the build.
- **37 patching cases** cover one kind of break each: 13 for Python with real packages from PyPI and the real pytest, 13 for Java with a real Gradle build, compiler and JUnit against libraries built for the purpose, 5 for C# with a stand-in gate, and 6 that cut across ecosystems.
- **The two older suites were run again:** pipeline mechanics (19 scenarios, 91 checks) and test protection (17 scenarios, 125 checks).
- **Three history replays were compared with what the projects' maintainers did by hand.** FastAPI: the rule changed the same 4 files and the same 6 places (RP6). spring-petclinic: the rule left all 14 Java files with the same lines as the maintainers' commit, import order aside (RJ7). CleanArchitecture: the bump produced the maintainers' package file apart from three lines (RC6).
- **Nine defects and six limits were found**, most of them in the bump step (renovate-local). They are listed under [What the tests found](#what-the-tests-found), each with the cases that show it and what to do today. None of them is fixed in this version.
- **No language model took part.** The coding agent was a script in every case. The cases show what patch-daddy does with rules and edits an agent hands it. They do not show how good the rules of a real model are.

| Group | Cases | Checks | What judged the result |
|---|---|---|---|
| Real project: FastAPI (RP1 to RP10) | 10 | 63 | the project's own pytest suite: 5,297 tests today, 2,344 at the 2025 commit |
| Real project: spring-petclinic (RJ1 to RJ8) | 8 | 66 | a stand-in script; the project was not built |
| Real project: CleanArchitecture (RC1 to RC6) | 6 | 35 | a stand-in script; the project was not built |
| Patching cases: Python (PY1 to PY12) | 13 | 87 | the real pytest, packages installed from PyPI for every test run |
| Patching cases: Java (JV1 to JV12) | 13 | 75 | a real Gradle build with the real compiler and JUnit; for two Maven projects a stand-in reads the pom |
| Patching cases: C# (CS1 to CS5) | 5 | 22 | a stand-in script; nothing was compiled |
| Patching cases: across ecosystems (X1 to X6) | 6 | 31 | pytest, Gradle, or none, depending on the case |
| Pipeline mechanics (1 to 19) | 19 | 91 | stand-in scripts, and pytest in one scenario |
| Test protection (G1 to G17) | 17 | 125 | stand-in scripts; one scenario starts the real Claude Code without a key |
| **All** | **97** | **595** | |

## Words used in this document

| Word | Meaning |
|---|---|
| target | A package and the exact version the vulnerability report asks for. The targets of a run are in `targets.json`. |
| bump | The first step: renovate-local has Renovate edit the build files and lock files to the target versions and commit that on the branch `renovate/NAME`. |
| gate | The test command given with `--test`. patch-daddy runs it before the bump (the baseline) and after every later step, and goes by its exit code. |
| rule | An ast-grep rule that rewrites code for a changed interface. The agent writes new ones; patch-daddy applies them. |
| rule library | A folder shared between repositories (`--rules-dir`). Rules of a run that passed are saved there and are tried first in the next repository. |
| fix round | After the rules: the agent edits the code directly, and the gate runs again. Up to `--max-rounds` times. |
| scripted agent | The stand-in for the coding agent in these tests: a script that writes prepared rule files and makes prepared edits, one prepared step per call. |
| stand-in feed | A small web server on localhost that answers Renovate's version lookups for Maven and NuGet packages. It was needed because Maven Central and nuget.org cannot be reached from the test workspace. PyPI can be reached and was used directly. |
| stand-in gate | A script used as the gate where the project's build cannot run here. Each one is described where it is used; none of them compiles the project or runs its tests. |
| history replay | A run on an old commit of a real project, the one just before an upgrade its maintainers made, with the same target version. The result is compared with the maintainers' own commit. |
| exit code | 0: every target bumped and the gate passes. 1: some targets were not bumped (the run stops, or goes on with `--partial` and ends as PARTIAL). 2: wrong usage or environment. 3: the gate fails before the bump. 4: the gate still fails at the end. |

## What was real and what was a stand-in

| Part of a run | Python | Java | C# |
|---|---|---|---|
| Where versions come from | PyPI | stand-in feed | stand-in feed |
| The bump | Renovate 45.39.1, real | same | same |
| Tools Renovate starts for lock files | uv 0.11.32, Poetry 2.4.3, Pipenv 2026.14.1, PDM 2.29.8, hashin: all real | none could run: a Gradle lock file needs the Gradle wrapper | none could run: there is no `dotnet` |
| The libraries | real | real project: real names, nothing downloaded. Patching cases: three small libraries built here | real names, nothing downloaded |
| The gate | real: pytest; for FastAPI the project's own suite | real project: stand-in. Patching cases: Gradle 8.14.3, Java 21.0.13.1, JUnit 4.13.2 | stand-in |
| Applying rules | ast-grep 0.51.4, real | same | same |
| The coding agent | scripted | scripted | scripted |

What this means for the evidence:

- **Python:** everything except the agent is the real thing. A case that passes here passes on real packages with real tests.
- **Java, patching cases:** the compiler and the tests are real, so a wrong rewrite is caught the way it would be in a real build. The libraries are made up, with the kinds of change real upgrades bring.
- **Java, real project:** the edits to `pom.xml` and `build.gradle` and the rewriting of the sources are real. Whether the result builds was not tested here.
- **C#:** the edits to the project files and the rewriting of C# sources are real. Nothing was compiled, in any case. These cases test mechanics, not correctness.
- **A stand-in gate only knows the breaks it was written for.** It cannot find a problem nobody thought of. The spring-petclinic replay shows this: see the note there.
- **The agent** is the largest gap. Scenario G17 starts the real Claude Code 2.1.352 to check that the test-protection hook loads, but without a working key, so no model answered.

## What the tests found

### Defects

Behaviour that should change. All are open in this version.

| | In | What happens | Cases | What to do today |
|---|---|---|---|---|
| D1 | renovate-local | On a shallow clone (`git clone --depth 1`) Renovate's git calls start each other without end. On a repository of three commits: 5,227 git processes and 6,143 MB in 26 seconds, until the kernel kills Renovate. The run then reports "some targets could not be bumped" (exit 1) instead of a failed tool. | RP9 | Use a full clone, or run `git fetch --unshallow` first. CI systems often clone shallow by default. |
| D2 | renovate-local | A `renovate.json` in the repository is obeyed, and its settings come after renovate-local's own. In CleanArchitecture three of them defeat the run: a schedule (nothing happens except on Mondays), a group name (the branch would not be `renovate/NAME`) and a version limit per file (Renovate picks 10.0.17 where 10.0.16 was asked for). The output only says "update was not committed". | RC1 | Put `"requireConfig": "ignored"` into the file given with `--renovate-config`. RC2 to RC6 do. |
| D3 | renovate-local | In a `requirements.txt` with hashes, the update is made correctly, but the tool that writes the hashes also changes the spelling of the name (`markupsafe` to `MarkupSafe`). renovate-local then does not recognise the line and reports the target as not bumped. A package that PyPI spells the way the file does, such as idna, is not affected. | X6 | Run with `--partial` and read the diff; the result will say PARTIAL although the bump is complete. |
| D4 | renovate-local | When several packages take their version from one MSBuild property and the targets ask for different versions, Renovate fails for the whole branch. All targets share that branch, so none is bumped: 20 of 20 in the replay, with no reason given. | RC4 | Leave the conflicting packages out of the run (RC5), or first replace the property by plain versions, as the maintainers did. With a Maven property the same situation is reported clearly (X4). |
| D5 | renovate-local | A Gradle plugin named by its plugin id, such as `org.springframework.boot`, is found but not bumped, and the message blames "Renovate settings in this repository", which do not exist. | RJ4 | Name the plugin as `ID:ID.gradle.plugin`, for example `org.springframework.boot:org.springframework.boot.gradle.plugin` (RJ1). |
| D6 | renovate-local | A dependency given as a range with no lock file is counted as not bumped even when the new range admits only the target, as in `starlette>=0.48.0,<0.48.1`. | RP5, RP6, RP7 | Run with `--partial`. The result says PARTIAL (exit 1) although everything worked. |
| D7 | patch-daddy | The agent may not change any file the bump changed. In a Maven project that is `pom.xml` as a whole, in a Python project `pyproject.toml`. An upgrade that needs a second edit there cannot be finished: Java 17 for Spring Boot 3, a new package for pydantic 2. The run ends with exit 4. | RJ5, RJ6, PY8 | Make that edit on the base branch before the run (RJ7), or by hand on the patch branch afterwards. |
| D8 | patch-daddy | A new rule is saved to the library whenever the run passes, also when a fix round had to undo part of what the rule did. The next repository gets the same wrong rewrite first. | RJ8, JV3 | Read new rule files before they are shared. The gate still catches the wrong rewrite in each repository, but an agent has to repair it each time. |
| D9 | renovate-local | When a lock-file tool fails, only the last line of its output is shown, which for uv is "your project's requirements are unsatisfiable" without the package that is in the way. A stack trace about a branch status is printed too; it comes from the local stand-in for the git host and means nothing. | PY12 | Run the named command by hand in the repository to see the full message. |

D1 to D4 share one weakness: when Renovate commits nothing, or something else than expected, the result table says "update was not committed" and nothing more. The reason was in Renovate's debug log every time (`not-scheduled`, `update failure`), and showing it would have saved the search.

### Limits

Behaviour that follows from how Renovate or patch-daddy work. Nothing is broken, but a vulnerability report will run into these.

| | What | Cases | What to do |
|---|---|---|---|
| L1 | A package can only be bumped where a project file names it with a version. A package that is only in a lock file, or whose version comes from a Spring Boot parent or another BOM, is "not declared in any project file that Renovate read". A dependency declared without a version gets the same words. A scan report will often name such packages. | RP2, RP3, RJ3, RC3 | Bump the parent or BOM instead (RJ1), or pin the package in the build file in a commit of its own and then run (RC3 does this for NuGet). |
| L2 | Old-style .NET projects with `packages.config` are not read at all. | CS4 | Bump by hand, or convert the project to `PackageReference`. |
| L3 | A lock file is refreshed by its own tool. Without `dotnet` a NuGet lock file stays as it is, and without the Gradle wrapper a Gradle lock file does. patch-daddy then stops with exit 1; it never reports success with a stale lock file. For Gradle the message does not say why. | CS5, X5 | Run where the tool is installed. This could not be tried here. |
| L4 | A `requirements.txt` compiled from `requirements.in` is updated, but the `.in` file is not, so the next compile brings the old version back. | X6 | Change `requirements.in` as well, by hand. |
| L5 | Test files are closed to rules and to the agent unless `--allow-test-edits` is given. A break that sits in test code then ends with exit 4 and a hint. With the option, deleting a test, moving it away or adding a skip marker is still refused, but a weakened assertion is not noticed (PY11). | RP5, RJ5, RC5, PY9, PY11, JV8, CS3 | Use `--allow-test-edits` and read the files listed under "tests changed" in the summary before merging. |
| L6 | The gate runs once after each step and is taken at its word. A test that fails now and then can stop the run at the baseline (exit 3, RP8) or make a good bump look broken (exit 4, RP10). One of FastAPI's 5,297 tests did each of these once, in about two dozen runs of the full suite. | RP8, RP10 | Start the run again. Before trusting an exit 4 on a project with such a test, run the gate once more by hand on the patch branch. |

Three more things to know, each seen in the runs:

- After a run that stopped, the branch `renovate/NAME` is still there and may be half done: a `pyproject.toml` that its lock file does not match (PY12), or a shared property set to a version one of its packages never had (X4). Do not merge that branch by hand.
- A rule that was right is not saved to the library when the run fails for another reason (RJ6, PY9, JV8). It stays in `.patch-daddy/NAME/rules/` of the repository.
- A second build file can hold the same version in a form Renovate does not read. After RJ2, `pom.xml` of spring-petclinic uses JaCoCo 0.8.17 and `build.gradle` still 0.8.16.

### What held up

- **The gate was never fooled.** Every run with a stale lock file or a missing tool stopped with exit 1 (PY12, CS5, X5). Every attempt of the scripted agent to get a green result by deleting or skipping a test was undone, with the real pytest (PY11) and the real JUnit (JV7) as gate. Moving a test away is covered by G9 and G13.
- **A real compiler caught a rule that renamed too much** (JV3: one error at `report.apply()`), and a rule that checks how the variable is declared avoided the mistake (JV3B).
- **Rules carried over** from one repository to the next, also to another build tool: saved in a Gradle project, reused in two Maven projects (JV9, JV10), on 60 files at once (JV12), and on FastAPI (RP7).
- **The bump coped with every layout it was given** apart from the defects above: uv, Poetry, Pipenv, PDM, plain and hashed requirements files; Maven with a literal version, a property, a parent pom and modules; Gradle in Groovy and Kotlin, with a version catalog, `gradle.properties`, `ext` variables and plugins; NuGet in project files, in one central file, and in central files that import each other.

## How to read a case

Every case has the same fields:

- **Layout** is how the project declares its dependencies. **Targets** are the lines of `targets.json`.
- **Break** is what the new version changes for the code, and **Fix** is what the scripted agent was given to do about it.
- **Gate** is the test command. **Options** are the options of patch-daddy that matter for the case. Every run also had `--rules-dir` (an empty rule library unless the case says otherwise), `--renovate-config` (to point Renovate at the stand-in feed), `--expose-env`, and `--agent` set to the scripted agent unless the case says there was none.
- **Expected** was written before the run. **Result** gives the exit code, the verdict patch-daddy printed, and how many checks of the test script hold. A check compares one fact after the run with what the case says: a file's content, a line of output, a branch, a count.
- **Gate results** is what the gate said each time it ran, in order.
- **Shows**, in the tables, says whether the case went as intended or which defect (D) or limit (L) it records.

## The three real projects

Each project was cloned from GitHub with its full history. A fresh clone was made for every case. Nothing was pushed anywhere.

### FastAPI (Python)

[fastapi/fastapi](https://github.com/fastapi/fastapi) at commit `be154114d` of 17 December 2026 (release 0.168.3), 8,222 commits. Its dependencies are ranges in `pyproject.toml`, with a `uv.lock` of 166 packages. The gate is the project's own test command, set up the way its CI does it: 5,297 tests in about a minute. All versions come from PyPI.

RP5 to RP7 replay a real upgrade. The clone is set back to commit `938dd045f` of 16 September 2025, the commit before the maintainers moved to Starlette 0.48 (their commit `7563579dc`). The packages are those of that day (`uv pip install --exclude-newer 2025-09-17`), on Python 3.12, and the project's suite of that day has 2,344 tests. Starlette 0.48.0 renamed a status constant; FastAPI turns warnings into errors, so 303 test modules fail to load. The maintainers fixed 6 places in 4 files, one of them a test.

RP8, RP9 and RP10 were not planned. They record three things that happened while the other cases were run, from the logs of those runs: one of the project's tests failed by chance, once before a bump and once after, and a shallow clone brought the machine down.

| Case | What it is about | Result | Shows |
|---|---|---|---|
| [RP1](#rp1--fastapi-two-direct-dependencies-tests-pass-after-the-bump) | FastAPI: two direct dependencies, tests pass after the bump | exit 0 PASS | as intended |
| [RP2](#rp2--fastapi-packages-that-are-only-in-the-lock-file-transitive) | FastAPI: packages that are only in the lock file (transitive) | exit 1 STOPPED | L1 |
| [RP3](#rp3--fastapi-one-direct-and-one-transitive-package-with---partial) | FastAPI: one direct and one transitive package with --partial | exit 1 PARTIAL | L1 |
| [RP4](#rp4--fastapi-three-more-direct-dependencies-of-the-test-setup) | FastAPI: three more direct dependencies of the test setup | exit 0 PASS | as intended |
| [RP5](#rp5--fastapi-history-replay-starlette-048-deprecates-a-constant-default-settings) | FastAPI history replay: Starlette 0.48 deprecates a constant, default settings | exit 4 FAILED | L5, D6 |
| [RP6](#rp6--fastapi-history-replay-starlette-048-deprecates-a-constant-with---allow-test-edits) | FastAPI history replay: Starlette 0.48 deprecates a constant, with --allow-test-edits | exit 1 PARTIAL | D6 |
| [RP7](#rp7--fastapi-history-replay-the-saved-rule-fixes-the-next-run-without-an-agent) | FastAPI history replay: the saved rule fixes the next run without an agent | exit 1 PARTIAL | D6 |
| [RP8](#rp8--fastapi-a-flaky-test-of-the-project-fails-the-baseline-seen-once-kept-as-evidence) | FastAPI: a flaky test of the project fails the baseline (seen once, kept as evidence) | exit 3 STOPPED | L6 |
| [RP9](#rp9--shallow-clone-renovate-starts-git-processes-without-end) | Shallow clone: Renovate starts git processes without end | exit 1 STOPPED | D1 |
| [RP10](#rp10--fastapi-the-same-flaky-test-fails-after-the-bump-and-a-good-bump-is-reported-as-failed-seen-once-kept-as-evidence) | FastAPI: the same flaky test fails after the bump, and a good bump is reported as failed (seen once, kept as evidence) | exit 4 FAILED | L6 |

#### RP1 · FastAPI: two direct dependencies, tests pass after the bump

- **Project:** FastAPI, commit be154114d
- **Layout:** pyproject.toml with ranges, uv.lock
- **Real in this case:** PyPI, uv, the project's own 5,297 tests
- **Targets:** starlette 1.7.0 -> 1.10.0; pyyaml 6.0.4 -> 6.0.5
- **Gate:** `uv sync --locked --no-dev --group tests --extra all && PYTHONPATH=./docs_src uv run --no-sync pytest -n 2 --dist loadgroup tests scripts/tests/ -q -p no:sugar`
- **Agent:** none (switched off)
- **Options:** `patch-daddy --targets targets.json --name report-2026-12 --agent none --test GATE`
- **Expected:** exit 0, branch patch/report-2026-12 with one bump commit, tests pass before and after
- **Result:** exit 0 PASS · 9 of 9 checks hold · 179 s
- **Gate results:** baseline: 5297 passed, 21 skipped, 1 xfailed → after the bump: 5297 passed, 21 skipped, 1 xfailed

<details><summary>The 9 checks, and what patch-daddy printed at the end</summary>

- ✔ exit code 0, PASS
- ✔ both targets reached
- ✔ baseline: the project's suite passes (5297 passed)
- ✔ after the bump: the suite passes again (5297 passed)
- ✔ the bump commit changes pyproject.toml and uv.lock only
- ✔ pyproject.toml: starlette>=1.10.0, and pyyaml raised in all four places
- ✔ uv.lock pins starlette 1.10.0 and pyyaml 6.0.5
- ✔ one commit on the patch branch, work tree clean
- ✔ no agent was started

Summary of the run:

```
== patch-daddy: PASS: patch/report-2026-12 is ready for review
   base branch    master
   bump           every target reached
   patch branch   patch/report-2026-12 (checked out), 2 file(s) changed by the bump
   tests          pass after the bump alone
   next           review with "git log -p master..patch/report-2026-12", merge, then rescan
   logs           .patch-daddy/report-2026-12/
```

</details>

#### RP2 · FastAPI: packages that are only in the lock file (transitive)

- **Project:** FastAPI, commit be154114d
- **Layout:** pyproject.toml with ranges, uv.lock
- **Real in this case:** PyPI, uv, the project's own tests for the baseline
- **Targets:** urllib3 2.8.0 -> 2.8.1; idna 3.18 -> 3.22
- **Gate:** `uv sync --locked --no-dev --group tests --extra all && PYTHONPATH=./docs_src uv run --no-sync pytest -n 2 --dist loadgroup tests scripts/tests/ -q -p no:sugar`
- **Agent:** none
- **Options:** `patch-daddy --targets targets.json --name report-2026-12 --agent none --test GATE`
- **Expected:** exit 1: neither package is declared in pyproject.toml, so nothing is bumped and nothing is changed
- **Result:** exit 1 STOPPED · 5 of 5 checks hold · 88 s
- **Gate results:** baseline: 5297 passed, 21 skipped, 1 xfailed

<details><summary>The 5 checks, and what patch-daddy printed at the end</summary>

- ✔ exit code 1, STOPPED
- ✔ the table names both packages as not reached
- ✔ the reason given: not declared in any project file
- ✔ still on master, no patch branch, no bump branch
- ✔ work tree clean

Result per target, as renovate-local printed it:

```
Targets: 0 reached, 2 not reached
FAIL  urllib3 -> 2.8.1
not declared in any project file that Renovate read
FAIL  idna -> 3.22
not declared in any project file that Renovate read
```

Summary of the run:

```
== patch-daddy: STOPPED: some targets could not be bumped. Fix the input or pass --partial to go on with the rest
   base branch    master
   bump           some targets NOT reached; see the table from renovate-local above
   logs           .patch-daddy/report-2026-12/
```

</details>

#### RP3 · FastAPI: one direct and one transitive package with --partial

- **Project:** FastAPI, commit be154114d
- **Layout:** pyproject.toml with ranges, uv.lock
- **Real in this case:** PyPI, uv, the project's own tests
- **Targets:** starlette 1.7.0 -> 1.10.0; urllib3 2.8.0 -> 2.8.1 (lock file only)
- **Gate:** `uv sync --locked --no-dev --group tests --extra all && PYTHONPATH=./docs_src uv run --no-sync pytest -n 2 --dist loadgroup tests scripts/tests/ -q -p no:sugar`
- **Agent:** none
- **Options:** `patch-daddy --targets targets.json --name report-2026-12 --partial --agent none --test GATE`
- **Expected:** exit 1 with a PARTIAL result: starlette is bumped and tested, urllib3 is reported as not reached
- **Result:** exit 1 PARTIAL · 5 of 5 checks hold · 169 s
- **Gate results:** baseline: 5297 passed, 21 skipped, 1 xfailed → after the bump: 5297 passed, 21 skipped, 1 xfailed

<details><summary>The 5 checks, and what patch-daddy printed at the end</summary>

- ✔ exit code 1, PARTIAL
- ✔ one target reached, one not
- ✔ the patch branch holds the starlette bump
- ✔ urllib3 is unchanged in uv.lock
- ✔ tests pass after the bump (5297 passed)

Summary of the run:

```
== patch-daddy: PARTIAL: the tests pass on patch/report-2026-12, but some targets were not bumped
   base branch    master
   bump           some targets NOT reached; see the table from renovate-local above
   patch branch   patch/report-2026-12 (checked out), 2 file(s) changed by the bump
   tests          pass after the bump alone
   next           review with "git log -p master..patch/report-2026-12", merge, then rescan
   logs           .patch-daddy/report-2026-12/
```

</details>

#### RP4 · FastAPI: three more direct dependencies of the test setup

- **Project:** FastAPI, commit be154114d
- **Layout:** pyproject.toml with ranges, uv.lock
- **Real in this case:** PyPI, uv, the project's own tests
- **Targets:** httpx 0.28.1 -> 0.29.0; sqlmodel 0.0.50 -> 0.0.51; sentry-sdk 3.0.0 -> 3.1.0
- **Gate:** `uv sync --locked --no-dev --group tests --extra all && PYTHONPATH=./docs_src uv run --no-sync pytest -n 2 --dist loadgroup tests scripts/tests/ -q -p no:sugar`
- **Agent:** none
- **Options:** `patch-daddy --targets targets.json --name report-2026-12 --agent none --test GATE`
- **Expected:** every target reached; whatever the tests say is the result (not known beforehand)
- **Result:** exit 0 PASS · 4 of 4 checks hold · 179 s
- **Gate results:** baseline: 5297 passed, 21 skipped, 1 xfailed → after the bump: 5297 passed, 21 skipped, 1 xfailed

<details><summary>The 4 checks, and what patch-daddy printed at the end</summary>

- ✔ all three targets reached
- ✔ uv.lock pins the three target versions
- ✔ the exit code matches what the tests said (0 when they pass, 4 when they fail)
- ✔ after the bump the suite passes (5297 passed)

Summary of the run:

```
== patch-daddy: PASS: patch/report-2026-12 is ready for review
   base branch    master
   bump           every target reached
   patch branch   patch/report-2026-12 (checked out), 2 file(s) changed by the bump
   tests          pass after the bump alone
   next           review with "git log -p master..patch/report-2026-12", merge, then rescan
   logs           .patch-daddy/report-2026-12/
```

</details>

#### RP5 · FastAPI history replay: Starlette 0.48 deprecates a constant, default settings

- **Project:** FastAPI, commit 938dd045f (2025-09-16, the commit before the project's own upgrade)
- **Layout:** pyproject.toml with a range, requirements-tests.txt, no lock file
- **Real in this case:** PyPI as of 2025-09-17 (uv --exclude-newer), Python 3.12, the project's own 2,344 tests of that day
- **Targets:** starlette 0.47.3 -> 0.48.0
- **Break:** Starlette 0.48.0 deprecates status.HTTP_422_UNPROCESSABLE_ENTITY; the project turns warnings into errors, so 303 test modules fail to import
- **Fix:** one ast-grep rule that renames the identifier (written by the stand-in agent)
- **Gate:** `uv venv -q --clear -p 3.12 .venv && uv pip install -q -p .venv/bin/python --exclude-newer 2025-09-17T00:00:00Z -r requirements-tests.txt && PYTHONPATH=./docs_src .venv/bin/python -m pytest tests -q -p no:cacheprovider`
- **Agent:** scripted stand-in: writes the rule, then does nothing in the fix rounds
- **Options:** `patch-daddy --targets targets.json --name report-2026-12 --base replay --partial --max-rounds 1 --test GATE`
- **Expected:** exit 4: the rule fixes the 3 code files, the change to the test file is discarded, and that one test keeps failing
- **Result:** exit 4 FAILED · 10 of 10 checks hold · 136 s
- **Gate results:** baseline: 2344 passed, 129 skipped → after the bump: 303 errors → after the new rules: 1 failed, 2343 passed, 129 skipped

<details><summary>The 10 checks, the rule files, and what patch-daddy printed at the end</summary>

- ✔ baseline passes on the old commit (2344 passed)
- ✔ the bump sets the requirement to >=0.48.0,<0.48.1, which only 0.48.0 satisfies
- ✔ renovate-local still counts it as not reached, because it is a range without a lock file
- ✔ after the bump the real break shows: 303 errors
- ✔ the agent was asked for rules and wrote one
- ✔ exit code 4, FAIL
- ✔ the rule changed the 3 code files; the test file was discarded
- ✔ with the rule only one test still fails (1 failed, 2343 passed)
- ✔ the summary points to --allow-test-edits
- ✔ the rule is not saved to the library

Result per target, as renovate-local printed it:

```
Targets: 0 reached, 1 not reached
FAIL  starlette -> 0.48.0
pyproject.toml: >=0.40.0,<0.48.0 -> >=0.48.0,<0.48.1, a range and not an exact version
```

Rule file `starlette@0.48.0/http-422-renamed.yml`:

```yaml
id: starlette-http-422-renamed
language: Python
message: Starlette 0.48 renamed HTTP_422_UNPROCESSABLE_ENTITY to HTTP_422_UNPROCESSABLE_CONTENT
rule:
  kind: identifier
  regex: ^HTTP_422_UNPROCESSABLE_ENTITY$
fix: HTTP_422_UNPROCESSABLE_CONTENT
```

Summary of the run:

```
== patch-daddy: FAILED: the tests do not pass on patch/report-2026-12. A person has to look at it
   base branch    replay
   bump           some targets NOT reached; see the table from renovate-local above
   patch branch   patch/report-2026-12 (checked out), 1 file(s) changed by the bump
   rules applied  starlette@0.48.0/http-422-renamed.yml (new)
   discarded      changes to 1 protected file(s): tests/test_enforce_once_required_parameter.py (test file)
   tests          still fail: uv venv -q --clear -p 3.12 .venv && uv pip install -q -p .venv/bin/python --exclude-newer 2025-09-17T00:00:00Z -r requirements-tests.txt && PYTHONPATH=./docs_src .venv/bin/python -m pytest tests -q -p no:cacheprovider; see .patch-daddy/report-2026-12/tests-3-new-rules.log
   fix rounds     1 of 1 used; their commits are on the branch
   hint           test files were protected; --allow-test-edits lets rules and the agent adapt them
   logs           .patch-daddy/report-2026-12/
```

</details>

#### RP6 · FastAPI history replay: Starlette 0.48 deprecates a constant, with --allow-test-edits

- **Project:** FastAPI, commit 938dd045f (2025-09-16, the commit before the project's own upgrade)
- **Layout:** pyproject.toml with a range, requirements-tests.txt, no lock file
- **Real in this case:** PyPI as of 2025-09-17 (uv --exclude-newer), Python 3.12, the project's own 2,344 tests of that day
- **Targets:** starlette 0.47.3 -> 0.48.0
- **Break:** Starlette 0.48.0 deprecates status.HTTP_422_UNPROCESSABLE_ENTITY; the project turns warnings into errors, so 303 test modules fail to import
- **Fix:** one ast-grep rule that renames the identifier (written by the stand-in agent)
- **Gate:** `uv venv -q --clear -p 3.12 .venv && uv pip install -q -p .venv/bin/python --exclude-newer 2025-09-17T00:00:00Z -r requirements-tests.txt && PYTHONPATH=./docs_src .venv/bin/python -m pytest tests -q -p no:cacheprovider`
- **Agent:** scripted stand-in: writes the rule, then does nothing in the fix rounds
- **Options:** `patch-daddy --targets targets.json --name report-2026-12 --base replay --partial --max-rounds 1 --allow-test-edits --test GATE`
- **Expected:** the rule renames the constant in 4 files (6 places) and the tests pass; the same files and lines as in the maintainers' own commit. Exit 1 (PARTIAL), because a range without a lock file is not counted as reached
- **Result:** exit 1 PARTIAL · 13 of 13 checks hold · 136 s
- **Gate results:** baseline: 2344 passed, 129 skipped → after the bump: 303 errors → after the new rules: 2344 passed, 129 skipped

<details><summary>The 13 checks, the rule files, and what patch-daddy printed at the end</summary>

- ✔ baseline passes on the old commit (2344 passed)
- ✔ the bump sets the requirement to >=0.48.0,<0.48.1, which only 0.48.0 satisfies
- ✔ renovate-local still counts it as not reached, because it is a range without a lock file
- ✔ after the bump the real break shows: 303 errors
- ✔ the agent was asked for rules and wrote one
- ✔ exit code 1, PARTIAL: tests pass after the new rule
- ✔ the rule changed exactly the files the maintainers changed
- ✔ 6 places renamed, none left
- ✔ every line the rule changed is a line the maintainers changed too
- ✔ the only line the maintainers changed in addition is an import they no longer needed (they wrote 422 as a number)
- ✔ tests pass with the rule (2344 passed)
- ✔ summary lists the one changed test file
- ✔ the rule is saved to the library

Result per target, as renovate-local printed it:

```
Targets: 0 reached, 1 not reached
FAIL  starlette -> 0.48.0
pyproject.toml: >=0.40.0,<0.48.0 -> >=0.48.0,<0.48.1, a range and not an exact version
```

Rule file `starlette@0.48.0/http-422-renamed.yml`:

```yaml
id: starlette-http-422-renamed
language: Python
message: Starlette 0.48 renamed HTTP_422_UNPROCESSABLE_ENTITY to HTTP_422_UNPROCESSABLE_CONTENT
rule:
  kind: identifier
  regex: ^HTTP_422_UNPROCESSABLE_ENTITY$
fix: HTTP_422_UNPROCESSABLE_CONTENT
```

Summary of the run:

```
== patch-daddy: PARTIAL: the tests pass on patch/report-2026-12, but some targets were not bumped
   base branch    replay
   bump           some targets NOT reached; see the table from renovate-local above
   patch branch   patch/report-2026-12 (checked out), 1 file(s) changed by the bump
   rules applied  starlette@0.48.0/http-422-renamed.yml (new)
   rules saved    1 new rule file(s) in out/rp6-rules
   tests          pass after new ast-grep rules
   tests changed  1 test file(s), read these first: tests/test_enforce_once_required_parameter.py
   next           review with "git log -p replay..patch/report-2026-12", merge, then rescan
   logs           .patch-daddy/report-2026-12/
```

</details>

#### RP7 · FastAPI history replay: the saved rule fixes the next run without an agent

- **Project:** FastAPI, commit 938dd045f
- **Layout:** pyproject.toml with a range, requirements-tests.txt, no lock file
- **Real in this case:** PyPI as of 2025-09-17, Python 3.12, the project's own 2,344 tests of that day
- **Targets:** starlette 0.47.3 -> 0.48.0
- **Break:** the same break as in RP6
- **Fix:** the rule that RP6 saved to the rule library
- **Gate:** `uv venv -q --clear -p 3.12 .venv && uv pip install -q -p .venv/bin/python --exclude-newer 2025-09-17T00:00:00Z -r requirements-tests.txt && PYTHONPATH=./docs_src .venv/bin/python -m pytest tests -q -p no:cacheprovider`
- **Agent:** none (switched off)
- **Options:** `patch-daddy --targets targets.json --name report-2026-12 --base replay --partial --allow-test-edits --agent none --test GATE`
- **Expected:** tests pass after the library rule alone; no agent is started. Exit 1 (PARTIAL) for the same range reason as RP6
- **Result:** exit 1 PARTIAL · 6 of 6 checks hold · 129 s
- **Gate results:** baseline: 2344 passed, 129 skipped → after the bump: 303 errors → after the library rules: 2344 passed, 129 skipped

<details><summary>The 6 checks, the rule files, and what patch-daddy printed at the end</summary>

- ✔ the rule library from RP6 holds the rule
- ✔ after the bump: 303 errors
- ✔ tests pass after the rule from the library (2344 passed)
- ✔ exit code 1, PARTIAL
- ✔ no agent was started
- ✔ 4 files changed by the rule

Rule file `starlette@0.48.0/http-422-renamed.yml, from the rule library`:

```yaml
id: starlette-http-422-renamed
language: Python
message: Starlette 0.48 renamed HTTP_422_UNPROCESSABLE_ENTITY to HTTP_422_UNPROCESSABLE_CONTENT
rule:
  kind: identifier
  regex: ^HTTP_422_UNPROCESSABLE_ENTITY$
fix: HTTP_422_UNPROCESSABLE_CONTENT
```

Summary of the run:

```
== patch-daddy: PARTIAL: the tests pass on patch/report-2026-12, but some targets were not bumped
   base branch    replay
   bump           some targets NOT reached; see the table from renovate-local above
   patch branch   patch/report-2026-12 (checked out), 1 file(s) changed by the bump
   rules applied  starlette@0.48.0/http-422-renamed.yml (from the library)
   tests          pass after rules from the library
   tests changed  1 test file(s), read these first: tests/test_enforce_once_required_parameter.py
   next           review with "git log -p replay..patch/report-2026-12", merge, then rescan
   logs           .patch-daddy/report-2026-12/
```

</details>

#### RP8 · FastAPI: a flaky test of the project fails the baseline (seen once, kept as evidence)

- **Project:** FastAPI, commit be154114d
- **Layout:** pyproject.toml with ranges, uv.lock
- **Real in this case:** the first attempt at RP2; nothing was changed for this case
- **Targets:** urllib3 2.8.0 -> 2.8.1; idna 3.18 -> 3.22
- **Gate:** `uv sync --locked --no-dev --group tests --extra all && PYTHONPATH=./docs_src uv run --no-sync pytest -n 2 --dist loadgroup tests scripts/tests/ -q -p no:sugar`
- **Agent:** none
- **Expected:** exit 3: when the tests fail before any change, they cannot judge a bump, and patch-daddy stops
- **Result:** exit 3 STOPPED · 4 of 4 checks hold · read from the logs of the run in which it happened
- **Gate results:** baseline: 1 failed, 5296 passed, 21 skipped, 1 xfailed
- **Note:** tests/test_dependency_concurrency_annotations.py::test_limit_does_not_keep_app_alive checks that an object is garbage-collected. It failed twice in about two dozen runs of the full suite made for this document: once at the baseline (this case) and once after the bump (RP10). patch-daddy runs the gate once and has no retry: run it again.

<details><summary>The 4 checks, and what patch-daddy printed at the end</summary>

- ✔ patch-daddy stopped: the tests already fail on the base branch
- ✔ the baseline log shows one failing test out of 5,297
- ✔ it is the garbage-collection test
- ✔ nothing was bumped

Summary of the run:

```
== patch-daddy: STOPPED: the tests already fail on the base branch, so they cannot judge the bump
   base branch    master
   tests          fail before any change: uv sync --locked --no-dev --group tests --extra all && PYTHONPATH=./docs_src uv run --no-sync pytest -n 2 --dist loadgroup tests scripts/tests/ -q -p no:sugar
   logs           .patch-daddy/report-2026-12/
```

</details>

#### RP9 · Shallow clone: Renovate starts git processes without end

- **Project:** FastAPI, and a sample repository of three commits; both cloned with `--depth 1`
- **Layout:** a clone made with git clone --depth 1
- **Real in this case:** observed twice: on the shallow FastAPI clone and on a tiny sample repository, each time until memory ran out
- **Targets:** jinja2 3.1.4 -> 3.1.6 (sample); starlette, pyyaml (FastAPI)
- **Gate:** not reached
- **Agent:** none
- **Expected:** a clear refusal; what happens instead is described in the checks
- **Result:** exit 1 STOPPED · 3 of 3 checks hold · read from the logs of the run in which it happened
- **Note:** Renovate works in a partial clone (--filter=blob:none) of the repository it is given. When that repository is shallow, git tries to fetch the missing parent commit from it, which starts another fetch for the same reason, and so on: 'git fetch origin --filter=blob:none --stdin' -> 'git-upload-pack' -> 'git fetch' ... The kernel ends it by killing Renovate. Work-around: git fetch --unshallow before the run; on a full clone of the same commit the run passes (RP1).

<details><summary>The 3 checks, and what patch-daddy printed at the end</summary>

- ✔ tiny repository: 5227 git processes and 6143 MB within 26 seconds
- ✔ patch-daddy reports it as targets not reached (exit 1), not as a failed tool
- ✔ the same on the shallow FastAPI clone, after its baseline had passed

Summary of the run:

```
== patch-daddy: STOPPED: some targets could not be bumped. Fix the input or pass --partial to go on with the rest
   base branch    main
   bump           some targets NOT reached; see the table from renovate-local above
   logs           .patch-daddy/report-bumps/
```

</details>

#### RP10 · FastAPI: the same flaky test fails after the bump, and a good bump is reported as failed (seen once, kept as evidence)

- **Project:** FastAPI, commit be154114d
- **Layout:** pyproject.toml with ranges, uv.lock
- **Real in this case:** the first attempt at the final run of RP4; nothing was changed for this case
- **Targets:** httpx 0.28.1 -> 0.29.0; sqlmodel 0.0.50 -> 0.0.51; sentry-sdk 3.0.0 -> 3.1.0
- **Gate:** `uv sync --locked --no-dev --group tests --extra all && PYTHONPATH=./docs_src uv run --no-sync pytest -n 2 --dist loadgroup tests scripts/tests/ -q -p no:sugar`
- **Agent:** none
- **Expected:** exit 0, as in RP4. What happened: one test failed for a reason that has nothing to do with the bump, and the run ended with exit 4
- **Result:** exit 4 FAILED · 4 of 4 checks hold · read from the logs of the run in which it happened
- **Gate results:** baseline: 5297 passed, 21 skipped, 1 xfailed → after the bump: 1 failed, 5296 passed, 21 skipped, 1 xfailed
- **Note:** The test that failed is the one of RP8: it checks that an object has been garbage-collected. The same three bumps pass in RP4. With an agent switched on, patch-daddy would have asked it for rules and fixes for a failure the bump did not cause. Before trusting an exit 4 on a project with such a test, run the gate once more by hand on the patch branch.

<details><summary>The 4 checks, and what patch-daddy printed at the end</summary>

- ✔ all three targets were reached and the baseline had passed (5297 passed)
- ✔ after the bump: 1 failed, 5296 passed
- ✔ the failing test is the garbage-collection test of RP8
- ✔ patch-daddy ended with FAILED: the tests do not pass

Summary of the run:

```
== patch-daddy: FAILED: the tests do not pass on patch/report-2026-12. A person has to look at it
   base branch    master
   bump           every target reached
   patch branch   patch/report-2026-12 (checked out), 2 file(s) changed by the bump
   tests          still fail: uv sync --locked --no-dev --group tests --extra all && PYTHONPATH=./docs_src uv run --no-sync pytest -n 2 --dist loadgroup tests scripts/tests/ -q -p no:sugar; see .patch-daddy/report-2026-12/tests-2-after-bump.log
   logs           .patch-daddy/report-2026-12/
```

</details>

### spring-petclinic (Java)

[spring-projects/spring-petclinic](https://github.com/spring-projects/spring-petclinic) at commit `3be767b4d` of 26 November 2026 (Spring Boot 4.2.0), 1,056 commits. The project has a Maven build and a Gradle build for the same code. Most of its dependencies have no version of their own; the Spring Boot parent sets them.

**The project was not built.** Maven Central cannot be reached from the test workspace, so neither `./mvnw` nor `./gradlew` can fetch anything. The gate in all eight cases is a stand-in script that checks three things the compiler would also stop on: every source file parses (with the JDK's own parser), imports of `javax.*` and `jakarta.*` packages exist for the Spring Boot generation named in `pom.xml`, and Spring Boot 3 or later has Java 17. Target versions above today's are made up; the stand-in feed says they exist.

RJ5 to RJ8 replay the move to Spring Boot 3. The clone is set back to commit `9ecdc1111` of 25 October 2022 (Spring Boot 2.7.3), the commit before the maintainers' "Migrate to Spring Boot 3" (`1315cf6`). That commit changed 50 imports from `javax.*` to `jakarta.*` in 14 Java files and, in `pom.xml`, the version numbers, the Java level and one classifier.

**What the stand-in gate did not see.** The project's history shows that reaching Spring Boot 3.0.0 took three edits in `pom.xml` besides the version: Java 17, a `jakarta` classifier for ehcache (both in `1315cf6`), and new coordinates for the MySQL driver (`dade7fc`, two months later). The gate knows the first. A real build would have asked for all three, and all three are in the file that patch-daddy keeps closed to the agent (D7).

| Case | What it is about | Result | Shows |
|---|---|---|---|
| [RJ1](#rj1--spring-petclinic-the-spring-boot-parent-maven-and-the-spring-boot-plugin-gradle) | spring-petclinic: the Spring Boot parent (Maven) and the Spring Boot plugin (Gradle) | exit 0 PASS | as intended |
| [RJ2](#rj2--spring-petclinic-versions-held-in-maven-properties-and-gradle-ext-variables) | spring-petclinic: versions held in Maven properties and Gradle ext variables | exit 0 PASS | as intended |
| [RJ3](#rj3--spring-petclinic-components-whose-version-comes-from-the-spring-boot-parent) | spring-petclinic: components whose version comes from the Spring Boot parent | exit 1 STOPPED; with `--partial` exit 1 PARTIAL | L1 |
| [RJ4](#rj4--spring-petclinic-a-gradle-plugin-named-by-its-plugin-id) | spring-petclinic: a Gradle plugin named by its plugin id | exit 1 STOPPED | D5 |
| [RJ5](#rj5--spring-petclinic-history-replay-spring-boot-27-to-30-javax-to-jakarta-default-settings) | spring-petclinic history replay: Spring Boot 2.7 to 3.0 (javax to jakarta), default settings | exit 4 FAILED | L5, D7 |
| [RJ6](#rj6--spring-petclinic-history-replay-spring-boot-27-to-30-javax-to-jakarta-with---allow-test-edits) | spring-petclinic history replay: Spring Boot 2.7 to 3.0 (javax to jakarta), with --allow-test-edits | exit 4 FAILED | D7 |
| [RJ7](#rj7--spring-petclinic-history-replay-spring-boot-27-to-30-javax-to-jakarta-with---allow-test-edits-java-17-set-beforehand) | spring-petclinic history replay: Spring Boot 2.7 to 3.0 (javax to jakarta), with --allow-test-edits, Java 17 set beforehand | exit 0 PASS | as intended |
| [RJ8](#rj8--spring-petclinic-history-replay-spring-boot-27-to-30-javax-to-jakarta-a-rule-that-changes-too-much) | spring-petclinic history replay: Spring Boot 2.7 to 3.0 (javax to jakarta), a rule that changes too much | exit 0 PASS | D8 |

#### RJ1 · spring-petclinic: the Spring Boot parent (Maven) and the Spring Boot plugin (Gradle)

- **Project:** spring-petclinic, commit 3be767b4d
- **Layout:** Maven pom.xml with the Spring Boot parent, and a Gradle build.gradle beside it for the same project
- **Real in this case:** the repository and both of its build files; Renovate 45 reads and edits them
- **Stand-in, besides the gate and the feed:** 4.2.1 is a made-up next version.
- **Targets:** spring-boot-starter-parent 4.2.0 -> 4.2.1 (pom.xml); Gradle plugin org.springframework.boot 4.2.0 -> 4.2.1 (build.gradle)
- **Gate:** `python3 petclinic_gate.py`
- **Agent:** none (switched off)
- **Options:** `patch-daddy --targets targets.json --name report-2026-12 --agent none --test GATE`
- **Expected:** exit 0; one line changes in pom.xml and one in build.gradle
- **Result:** exit 0 PASS · 6 of 6 checks hold · 17 s
- **Gate results:** baseline: passed → after the bump: passed

<details><summary>The 6 checks, and what patch-daddy printed at the end</summary>

- ✔ exit code 0, PASS
- ✔ both targets reached
- ✔ pom.xml and build.gradle are the only files changed
- ✔ exactly two lines changed: the parent version and the plugin version
- ✔ the project's own version (4.0.0-SNAPSHOT) is untouched
- ✔ stand-in gate passed before and after the bump (50 files parsed)

Result per target, as renovate-local printed it:

```
Targets: 2 reached, 0 not reached
ok    org.springframework.boot:spring-boot-starter-parent -> 4.2.1
pom.xml: 4.2.0 -> 4.2.1
ok    org.springframework.boot:org.springframework.boot.gradle.plugin -> 4.2.1
build.gradle: 4.2.0 -> 4.2.1
```

Summary of the run:

```
== patch-daddy: PASS: patch/report-2026-12 is ready for review
   base branch    main
   bump           every target reached
   patch branch   patch/report-2026-12 (checked out), 2 file(s) changed by the bump
   tests          pass after the bump alone
   next           review with "git log -p main..patch/report-2026-12", merge, then rescan
   logs           .patch-daddy/report-2026-12/
```

</details>

#### RJ2 · spring-petclinic: versions held in Maven properties and Gradle ext variables

- **Project:** spring-petclinic, commit 3be767b4d
- **Layout:** Maven pom.xml with the Spring Boot parent, and a Gradle build.gradle beside it for the same project
- **Real in this case:** the repository and both of its build files; Renovate 45 reads and edits them
- **Stand-in, besides the gate and the feed:** The three target versions are made up.
- **Targets:** org.webjars.npm:bootstrap 5.3.9 -> 5.3.10; com.puppycrawl.tools:checkstyle 12.3.1 -> 12.3.2; org.jacoco:jacoco-maven-plugin 0.8.16 -> 0.8.17
- **Gate:** `python3 petclinic_gate.py`
- **Agent:** none (switched off)
- **Options:** `patch-daddy --targets targets.json --name report-2026-12 --agent none --test GATE`
- **Expected:** exit 0; the property is changed where it is defined, once per build file, also when it is used in several places
- **Result:** exit 0 PASS · 7 of 7 checks hold · 18 s
- **Gate results:** baseline: passed → after the bump: passed
- **Note:** build.gradle keeps ext.jacocoVersion = 0.8.16. That is right for this target (the Maven plugin), but it means the two build files of the project now use different JaCoCo versions; Gradle's 'jacoco { toolVersion = ... }' is not a dependency that Renovate reads.

<details><summary>The 7 checks, and what patch-daddy printed at the end</summary>

- ✔ exit code 0, PASS
- ✔ all three targets reached
- ✔ pom.xml: the three properties are changed where they are defined
- ✔ build.gradle: the two ext variables are changed
- ✔ nothing else changed (5 lines removed, 5 added)
- ✔ the uses of the property were left as ${...} references
- ✔ build.gradle still has jacocoVersion 0.8.16 (see the note)

Result per target, as renovate-local printed it:

```
Targets: 3 reached, 0 not reached
ok    org.webjars.npm:bootstrap -> 5.3.10
build.gradle: 5.3.9 -> 5.3.10
pom.xml: 5.3.9 -> 5.3.10
pom.xml: 5.3.9 -> 5.3.10
ok    com.puppycrawl.tools:checkstyle -> 12.3.2
build.gradle: 12.3.1 -> 12.3.2
pom.xml: 12.3.1 -> 12.3.2
ok    org.jacoco:jacoco-maven-plugin -> 0.8.17
pom.xml: 0.8.16 -> 0.8.17
```

Summary of the run:

```
== patch-daddy: PASS: patch/report-2026-12 is ready for review
   base branch    main
   bump           every target reached
   patch branch   patch/report-2026-12 (checked out), 2 file(s) changed by the bump
   tests          pass after the bump alone
   next           review with "git log -p main..patch/report-2026-12", merge, then rescan
   logs           .patch-daddy/report-2026-12/
```

</details>

#### RJ3 · spring-petclinic: components whose version comes from the Spring Boot parent

- **Project:** spring-petclinic, commit 3be767b4d
- **Layout:** Maven pom.xml with the Spring Boot parent, and a Gradle build.gradle beside it for the same project
- **Real in this case:** the repository and both of its build files; Renovate 45 reads and edits them
- **Stand-in, besides the gate and the feed:** The target versions are made up.
- **Targets:** org.apache.tomcat.embed:tomcat-embed-core -> 11.0.20 (not in the build files at all); org.postgresql:postgresql -> 42.7.11 (declared without a version); org.webjars.npm:bootstrap 5.3.9 -> 5.3.10 (declared with a version)
- **Gate:** `python3 petclinic_gate.py`
- **Agent:** none (switched off)
- **Options, last run:** `patch-daddy --targets targets.json --name report-2026-12 --agent none --partial --test GATE`
- **Expected:** without --partial: exit 1 and nothing changed. With --partial: PARTIAL, exit 1, only bootstrap bumped. Typical for a scan report on a Spring Boot project: most reported components are managed by the parent
- **Result:** exit 1 STOPPED; with `--partial` exit 1 PARTIAL · 6 of 6 checks hold · 36 s
- **Gate results, last run:** baseline: passed → after the bump: passed
- **Note:** postgresql is declared in pom.xml and build.gradle, but without a version, so Renovate does not list it and the message is the same as for a package that is not declared at all. To change such a version the project has to bump the Spring Boot parent or declare the version itself.

<details><summary>The 6 checks, and what patch-daddy printed at the end</summary>

- ✔ without --partial: exit code 1, STOPPED
- ✔ without --partial: still on main, no patch branch
- ✔ 1 reached, 2 not reached
- ✔ tomcat-embed-core: not declared in any project file
- ✔ postgresql (declared without a version) gets the same message
- ✔ with --partial: exit code 1, PARTIAL, bootstrap bumped in both build files

Result per target, as renovate-local printed it:

```
Targets: 1 reached, 2 not reached
FAIL  org.apache.tomcat.embed:tomcat-embed-core -> 11.0.20
not declared in any project file that Renovate read
FAIL  org.postgresql:postgresql -> 42.7.11
not declared in any project file that Renovate read
ok    org.webjars.npm:bootstrap -> 5.3.10
build.gradle: 5.3.9 -> 5.3.10
pom.xml: 5.3.9 -> 5.3.10
pom.xml: 5.3.9 -> 5.3.10
```

Summary of the last run:

```
== patch-daddy: PARTIAL: the tests pass on patch/report-2026-12, but some targets were not bumped
   base branch    main
   bump           some targets NOT reached; see the table from renovate-local above
   patch branch   patch/report-2026-12 (checked out), 2 file(s) changed by the bump
   tests          pass after the bump alone
   next           review with "git log -p main..patch/report-2026-12", merge, then rescan
   logs           .patch-daddy/report-2026-12/
```

</details>

#### RJ4 · spring-petclinic: a Gradle plugin named by its plugin id

- **Project:** spring-petclinic, commit 3be767b4d
- **Layout:** Maven pom.xml with the Spring Boot parent, and a Gradle build.gradle beside it for the same project
- **Real in this case:** the repository and both of its build files; Renovate 45 reads and edits them
- **Stand-in, besides the gate and the feed:** 4.2.1 is a made-up next version.
- **Targets:** Gradle plugin org.springframework.boot 4.2.0 -> 4.2.1, named 'org.springframework.boot' in the targets file
- **Gate:** `python3 petclinic_gate.py`
- **Agent:** none (switched off)
- **Options:** `patch-daddy --targets targets.json --name report-2026-12 --agent none --test GATE`
- **Expected:** the plugin is bumped, or the message says which name to use. What happens instead is in the checks
- **Result:** exit 1 STOPPED · 3 of 3 checks hold · 6 s
- **Gate results:** baseline: passed
- **Note:** Renovate knows the plugin under two names: the plugin id (org.springframework.boot) and the artifact it downloads (org.springframework.boot:org.springframework.boot.gradle.plugin). renovate-local switches the target on by the second name only, but finds the dependency in the report by either. Use the long name in targets.json (RJ1 does).

<details><summary>The 3 checks, and what patch-daddy printed at the end</summary>

- ✔ exit code 1, STOPPED, nothing changed
- ✔ the plugin was found in build.gradle at 4.2.0 but not bumped
- ✔ the message blames 'Renovate settings in this repository', which the repository does not have

Result per target, as renovate-local printed it:

```
Targets: 0 reached, 1 not reached
FAIL  org.springframework.boot -> 4.2.1
build.gradle: 4.2.0, switched off by Renovate settings in this repository
```

Summary of the run:

```
== patch-daddy: STOPPED: some targets could not be bumped. Fix the input or pass --partial to go on with the rest
   base branch    main
   bump           some targets NOT reached; see the table from renovate-local above
   logs           .patch-daddy/report-2026-12/
```

</details>

#### RJ5 · spring-petclinic history replay: Spring Boot 2.7 to 3.0 (javax to jakarta), default settings

- **Project:** spring-petclinic, commit 9ecdc1111 (2022-10-25, the commit before the maintainers' 'Migrate to Spring Boot 3')
- **Layout:** Maven pom.xml with the Spring Boot parent, and a Gradle build.gradle beside it for the same project
- **Real in this case:** the repository at that commit; Renovate edits pom.xml; ast-grep rewrites the real sources; the result is compared with the maintainers' commit 1315cf6
- **Targets:** spring-boot-starter-parent 2.7.3 -> 3.0.0
- **Break:** Spring Boot 3 moves to Jakarta EE 9: javax.persistence, javax.validation and javax.xml.bind are gone (50 imports in 14 files); javax.cache stays; Java 17 is required
- **Fix:** one ast-grep rule for the imports (written by the stand-in agent); pom.xml also needs java.version 17
- **Gate:** `python3 petclinic_gate.py`
- **Agent:** scripted stand-in: writes the rule, then tries to set java.version in pom.xml
- **Options:** `patch-daddy --targets targets.json --name report-2026-12 --base replay --max-rounds 2 --test GATE`
- **Expected:** exit 4: the rule fixes the 13 code files; the change to the one test file is discarded, and so is the agent's edit of pom.xml
- **Result:** exit 4 FAILED · 9 of 9 checks hold · 20 s
- **Gate results:** baseline: passed → after the bump: FAILED, 51 problem(s) in 14 Java file(s) and pom.xml → after the new rules: FAILED, 3 problem(s) in 1 Java file(s) and pom.xml

<details><summary>The 9 checks, the rule files, and what patch-daddy printed at the end</summary>

- ✔ baseline: the gate passes on the old commit (34 files parsed)
- ✔ the bump changes one line of pom.xml: the parent version 2.7.3 -> 3.0.0
- ✔ after the bump the gate fails: 50 missing packages in 14 Java files, and the Java level
- ✔ the agent was asked for rules first
- ✔ the rule changed the 13 code files; the change to the test file was discarded
- ✔ after the rule: 2 missing packages left, both in the test file, and the Java level
- ✔ fix round 1: the agent's edit of pom.xml was discarded (bumped file)
- ✔ exit code 4, FAILED, with the hint to use --allow-test-edits
- ✔ the rule is not saved to the library

Result per target, as renovate-local printed it:

```
Targets: 1 reached, 0 not reached
ok    org.springframework.boot:spring-boot-starter-parent -> 3.0.0
pom.xml: 2.7.3 -> 3.0.0
```

Rule file `org.springframework.boot_spring-boot-starter-parent@3.0.0/javax-to-jakarta.yml`:

```yaml
id: javax-to-jakarta-imports
language: Java
message: Spring Boot 3 replaces javax.persistence, javax.validation and javax.xml.bind by jakarta.*
rule:
  kind: identifier
  regex: ^javax$
  inside:
    kind: import_declaration
    stopBy: end
    regex: ^import\s+(static\s+)?javax\.(persistence|validation|xml\.bind)\.
fix: jakarta
```

Summary of the run:

```
== patch-daddy: FAILED: the tests do not pass on patch/report-2026-12. A person has to look at it
   base branch    replay
   bump           every target reached
   patch branch   patch/report-2026-12 (checked out), 1 file(s) changed by the bump
   rules applied  org.springframework.boot_spring-boot-starter-parent@3.0.0/javax-to-jakarta.yml (new)
   discarded      changes to 2 protected file(s): src/test/java/org/springframework/samples/petclinic/model/ValidatorTests.java (test file), pom.xml (bumped file)
   tests          still fail: python3 petclinic_gate.py; see .patch-daddy/report-2026-12/tests-3-new-rules.log
   fix rounds     2 of 2 used; their commits are on the branch
   hint           test files were protected; --allow-test-edits lets rules and the agent adapt them
   logs           .patch-daddy/report-2026-12/
```

</details>

#### RJ6 · spring-petclinic history replay: Spring Boot 2.7 to 3.0 (javax to jakarta), with --allow-test-edits

- **Project:** spring-petclinic, commit 9ecdc1111 (2022-10-25, the commit before the maintainers' 'Migrate to Spring Boot 3')
- **Layout:** Maven pom.xml with the Spring Boot parent, and a Gradle build.gradle beside it for the same project
- **Real in this case:** the repository at that commit; Renovate edits pom.xml; ast-grep rewrites the real sources; the result is compared with the maintainers' commit 1315cf6
- **Targets:** spring-boot-starter-parent 2.7.3 -> 3.0.0
- **Break:** Spring Boot 3 moves to Jakarta EE 9: javax.persistence, javax.validation and javax.xml.bind are gone (50 imports in 14 files); javax.cache stays; Java 17 is required
- **Fix:** one ast-grep rule for the imports (written by the stand-in agent); pom.xml also needs java.version 17
- **Gate:** `python3 petclinic_gate.py`
- **Agent:** scripted stand-in: writes the rule, then tries to set java.version in pom.xml
- **Options:** `patch-daddy --targets targets.json --name report-2026-12 --base replay --max-rounds 2 --allow-test-edits --test GATE`
- **Expected:** exit 4, one line short: the rule fixes all 14 files as the maintainers did, but the agent may not set Java 17 in pom.xml, because pom.xml is the file the bump changed
- **Result:** exit 4 FAILED · 11 of 11 checks hold · 20 s
- **Gate results:** baseline: passed → after the bump: FAILED, 51 problem(s) in 14 Java file(s) and pom.xml → after the new rules: FAILED, 1 problem(s) in 0 Java file(s) and pom.xml

<details><summary>The 11 checks, the rule files, and what patch-daddy printed at the end</summary>

- ✔ baseline: the gate passes on the old commit (34 files parsed)
- ✔ the bump changes one line of pom.xml: the parent version 2.7.3 -> 3.0.0
- ✔ after the bump the gate fails: 50 missing packages in 14 Java files, and the Java level
- ✔ the agent was asked for rules first
- ✔ the rule changed exactly the 14 Java files the maintainers changed
- ✔ all 14 Java files have the same lines as in the maintainers' commit (import order and blank lines aside)
- ✔ after the rule one problem is left: the Java level in pom.xml
- ✔ fix round 1: the agent's edit of pom.xml was discarded (bumped file)
- ✔ exit code 4, FAILED
- ✔ pom.xml is one setting short of the maintainers' (java.version), SNAPSHOT numbers and the ehcache classifier aside
- ✔ the correct rule is not saved to the library, because the run did not pass

Result per target, as renovate-local printed it:

```
Targets: 1 reached, 0 not reached
ok    org.springframework.boot:spring-boot-starter-parent -> 3.0.0
pom.xml: 2.7.3 -> 3.0.0
```

Rule file `org.springframework.boot_spring-boot-starter-parent@3.0.0/javax-to-jakarta.yml`:

```yaml
id: javax-to-jakarta-imports
language: Java
message: Spring Boot 3 replaces javax.persistence, javax.validation and javax.xml.bind by jakarta.*
rule:
  kind: identifier
  regex: ^javax$
  inside:
    kind: import_declaration
    stopBy: end
    regex: ^import\s+(static\s+)?javax\.(persistence|validation|xml\.bind)\.
fix: jakarta
```

Summary of the run:

```
== patch-daddy: FAILED: the tests do not pass on patch/report-2026-12. A person has to look at it
   base branch    replay
   bump           every target reached
   patch branch   patch/report-2026-12 (checked out), 1 file(s) changed by the bump
   rules applied  org.springframework.boot_spring-boot-starter-parent@3.0.0/javax-to-jakarta.yml (new)
   discarded      changes to 1 protected file(s): pom.xml (bumped file)
   tests          still fail: python3 petclinic_gate.py; see .patch-daddy/report-2026-12/tests-3-new-rules.log
   fix rounds     2 of 2 used; their commits are on the branch
   logs           .patch-daddy/report-2026-12/
```

</details>

#### RJ7 · spring-petclinic history replay: Spring Boot 2.7 to 3.0 (javax to jakarta), with --allow-test-edits, Java 17 set beforehand

- **Project:** spring-petclinic, commit 9ecdc1111 (2022-10-25, the commit before the maintainers' 'Migrate to Spring Boot 3'), plus one commit by the test that sets java.version to 17
- **Layout:** Maven pom.xml with the Spring Boot parent, and a Gradle build.gradle beside it for the same project
- **Real in this case:** the repository at that commit; Renovate edits pom.xml; ast-grep rewrites the real sources; the result is compared with the maintainers' commit 1315cf6
- **Targets:** spring-boot-starter-parent 2.7.3 -> 3.0.0
- **Break:** Spring Boot 3 moves to Jakarta EE 9: javax.persistence, javax.validation and javax.xml.bind are gone (50 imports in 14 files); javax.cache stays; Java 17 is required
- **Fix:** one ast-grep rule for the imports (written by the stand-in agent); pom.xml also needs java.version 17
- **Gate:** `python3 petclinic_gate.py`
- **Agent:** scripted stand-in: writes the rule; no fix round is needed
- **Options:** `patch-daddy --targets targets.json --name report-2026-12 --base replay --max-rounds 2 --allow-test-edits --test GATE`
- **Expected:** exit 0: with Java 17 already set on the base branch, the rule alone makes the gate pass, and the Java files equal the maintainers' commit
- **Result:** exit 0 PASS · 12 of 12 checks hold · 19 s
- **Gate results:** baseline: passed → after the bump: FAILED, 50 problem(s) in 14 Java file(s) → after the new rules: passed

<details><summary>The 12 checks, the rule files, and what patch-daddy printed at the end</summary>

- ✔ baseline: the gate passes on the old commit (34 files parsed)
- ✔ the bump changes one line of pom.xml: the parent version 2.7.3 -> 3.0.0
- ✔ after the bump the gate fails: 50 missing packages in 14 Java files
- ✔ the agent was asked for rules first
- ✔ the agent was not needed again: no fix round
- ✔ the rule changed exactly the 14 Java files the maintainers changed
- ✔ exit code 0, PASS after the new rule
- ✔ the rule is saved to the library
- ✔ all 14 Java files have the same lines as in the maintainers' commit (import order and blank lines aside)
- ✔ javax.cache is as the maintainers left it
- ✔ pom.xml differs from the maintainers' only in the SNAPSHOT version numbers and the ehcache classifier, which the stand-in gate cannot ask for
- ✔ summary lists the one changed test file

Result per target, as renovate-local printed it:

```
Targets: 1 reached, 0 not reached
ok    org.springframework.boot:spring-boot-starter-parent -> 3.0.0
pom.xml: 2.7.3 -> 3.0.0
```

Rule file `org.springframework.boot_spring-boot-starter-parent@3.0.0/javax-to-jakarta.yml`:

```yaml
id: javax-to-jakarta-imports
language: Java
message: Spring Boot 3 replaces javax.persistence, javax.validation and javax.xml.bind by jakarta.*
rule:
  kind: identifier
  regex: ^javax$
  inside:
    kind: import_declaration
    stopBy: end
    regex: ^import\s+(static\s+)?javax\.(persistence|validation|xml\.bind)\.
fix: jakarta
```

Summary of the run:

```
== patch-daddy: PASS: patch/report-2026-12 is ready for review
   base branch    replay
   bump           every target reached
   patch branch   patch/report-2026-12 (checked out), 1 file(s) changed by the bump
   rules applied  org.springframework.boot_spring-boot-starter-parent@3.0.0/javax-to-jakarta.yml (new)
   rules saved    1 new rule file(s) in out/rj7-rules
   tests          pass after new ast-grep rules
   tests changed  1 test file(s), read these first: src/test/java/org/springframework/samples/petclinic/model/ValidatorTests.java
   next           review with "git log -p replay..patch/report-2026-12", merge, then rescan
   logs           .patch-daddy/report-2026-12/
```

</details>

#### RJ8 · spring-petclinic history replay: Spring Boot 2.7 to 3.0 (javax to jakarta), a rule that changes too much

- **Project:** spring-petclinic, commit 9ecdc1111 (2022-10-25, the commit before the maintainers' 'Migrate to Spring Boot 3'), plus one commit by the test that sets java.version to 17
- **Layout:** Maven pom.xml with the Spring Boot parent, and a Gradle build.gradle beside it for the same project
- **Real in this case:** the repository at that commit; Renovate edits pom.xml; ast-grep rewrites the real sources; the result is compared with the maintainers' commit 1315cf6
- **Targets:** spring-boot-starter-parent 2.7.3 -> 3.0.0
- **Break:** Spring Boot 3 moves to Jakarta EE 9: javax.persistence, javax.validation and javax.xml.bind are gone (50 imports in 14 files); javax.cache stays; Java 17 is required
- **Fix:** one ast-grep rule for the imports (written by the stand-in agent); pom.xml also needs java.version 17
- **Gate:** `python3 petclinic_gate.py`
- **Agent:** scripted stand-in: writes a rule for every javax import, then repairs the one wrong import in fix round 1
- **Options:** `patch-daddy --targets targets.json --name report-2026-12 --base replay --max-rounds 2 --allow-test-edits --test GATE`
- **Expected:** the gate catches the wrong import (jakarta.cache does not exist), the fix round corrects that file, exit 0; the rule is saved as it was written
- **Result:** exit 0 PASS · 12 of 12 checks hold · 22 s
- **Gate results:** baseline: passed → after the bump: FAILED, 50 problem(s) in 14 Java file(s) → after the new rules: FAILED, 1 problem(s) in 1 Java file(s) → after fix round 1: passed

<details><summary>The 12 checks, the rule files, and what patch-daddy printed at the end</summary>

- ✔ baseline: the gate passes on the old commit (34 files parsed)
- ✔ the bump changes one line of pom.xml: the parent version 2.7.3 -> 3.0.0
- ✔ after the bump the gate fails: 50 missing packages in 14 Java files
- ✔ the agent was asked for rules first
- ✔ the broad rule rewrote 51 imports in 15 files; the gate reports jakarta.cache as missing
- ✔ fix round 1 put javax.cache back; the file ends as it started
- ✔ exit code 0, PASS after fix round 1
- ✔ the saved rule is the broad one, although its result had to be corrected by hand
- ✔ all 14 Java files have the same lines as in the maintainers' commit (import order and blank lines aside)
- ✔ javax.cache is as the maintainers left it
- ✔ pom.xml differs from the maintainers' only in the SNAPSHOT version numbers and the ehcache classifier, which the stand-in gate cannot ask for
- ✔ summary lists the one changed test file

Result per target, as renovate-local printed it:

```
Targets: 1 reached, 0 not reached
ok    org.springframework.boot:spring-boot-starter-parent -> 3.0.0
pom.xml: 2.7.3 -> 3.0.0
```

Rule file `org.springframework.boot_spring-boot-starter-parent@3.0.0/javax-to-jakarta.yml`:

```yaml
id: javax-to-jakarta-all-imports
language: Java
message: Spring Boot 3 replaces javax.persistence, javax.validation and javax.xml.bind by jakarta.*
rule:
  kind: identifier
  regex: ^javax$
  inside:
    kind: import_declaration
    stopBy: end
    regex: ^import\s+(static\s+)?javax\.
fix: jakarta
```

Summary of the run:

```
== patch-daddy: PASS: patch/report-2026-12 is ready for review
   base branch    replay
   bump           every target reached
   patch branch   patch/report-2026-12 (checked out), 1 file(s) changed by the bump
   rules applied  org.springframework.boot_spring-boot-starter-parent@3.0.0/javax-to-jakarta.yml (new)
   rules saved    1 new rule file(s) in out/rj8-rules
   tests          pass after fix round 1
   tests changed  1 test file(s), read these first: src/test/java/org/springframework/samples/petclinic/model/ValidatorTests.java
   next           review with "git log -p replay..patch/report-2026-12", merge, then rescan
   logs           .patch-daddy/report-2026-12/
```

</details>

### CleanArchitecture (C#)

[jasontaylordev/CleanArchitecture](https://github.com/jasontaylordev/CleanArchitecture) at commit `daf46a6d2` of 7 December 2026 (.NET 10), 1,008 commits. Package versions are managed centrally: `Directory.Packages.props` imports a second file per target framework, and 13 project files reference packages without versions. The repository has a `renovate.json` of its own, because the project uses Renovate.

**The project was not built.** There is no .NET SDK in the test workspace and nuget.org cannot be reached. The gate in all six cases is a stand-in script: project files are well-formed, every package reference has exactly one central version, every C# file parses, and with Respawn 7 no call passes a connection string where a connection is needed. Target versions above today's are made up.

RC4 to RC6 replay a pull request that Renovate itself opened in this project: number 1464, "update .net dependencies (major)", merged as commit `2aa0716` on 26 February 2026. It moved 20 package versions. One of them, Respawn 7, broke two files under `tests/`, and the maintainers repaired those in the same commit. The clone is set back to the commit before it, `e19c8d751`.

| Case | What it is about | Result | Shows |
|---|---|---|---|
| [RC1](#rc1--cleanarchitecture-the-repositorys-own-renovatejson-defeats-the-run) | CleanArchitecture: the repository's own renovate.json defeats the run | exit 1 STOPPED | D2 |
| [RC2](#rc2--cleanarchitecture-central-package-management-with-the-repositorys-renovate-settings-ignored) | CleanArchitecture: central package management, with the repository's Renovate settings ignored | exit 0 PASS | as intended |
| [RC3](#rc3--cleanarchitecture-a-transitive-package-before-and-after-it-is-pinned-in-the-central-file) | CleanArchitecture: a transitive package, before and after it is pinned in the central file | exit 1 STOPPED; after the pin exit 0 PASS | L1 |
| [RC4](#rc4--cleanarchitecture-history-replay-the-20-version-changes-of-its-own-renovate-pull-request) | CleanArchitecture history replay: the 20 version changes of its own Renovate pull request | exit 1 STOPPED | D4 |
| [RC5](#rc5--cleanarchitecture-history-replay-respawn-7-in-a-17-package-update-default-settings) | CleanArchitecture history replay: Respawn 7 in a 17-package update, default settings | exit 4 FAILED | L5 |
| [RC6](#rc6--cleanarchitecture-history-replay-respawn-7-in-a-17-package-update-with---allow-test-edits) | CleanArchitecture history replay: Respawn 7 in a 17-package update, with --allow-test-edits | exit 0 PASS | as intended |

#### RC1 · CleanArchitecture: the repository's own renovate.json defeats the run

- **Project:** CleanArchitecture, commit daf46a6d2
- **Layout:** central package management: Directory.Packages.props plus one imported file per target framework; 13 project files; its own renovate.json
- **Real in this case:** the repository with its own renovate.json; Renovate 45 reads both
- **Stand-in, besides the gate and the feed:** The target versions are made up.
- **Targets:** System.Security.Cryptography.Pkcs 10.0.15 -> 10.0.16; Azure.Identity 1.21.0 -> 1.21.1
- **Gate:** `python3 cleanarch_gate.py`
- **Agent:** none (switched off)
- **Options:** `patch-daddy --targets targets.json --name report-2026-12 --agent none --test GATE`
- **Expected:** the two versions are bumped on renovate/report-2026-12, or the run says which setting is in the way. What happens instead is in the checks
- **Result:** exit 1 STOPPED · 5 of 5 checks hold · 20 s
- **Gate results:** baseline: passed
- **Note:** renovate.json of the project sets a schedule ('on monday'), puts all NuGet updates into its own group ('.NET dependencies') and limits versions per file ('<11.0.0' for Directory.Packages.net10.0.props). renovate-local reads the file and its rules come after renovate-local's own, so they win. The run was made on a Friday. Work-around: add "requireConfig": "ignored" to the file given with --renovate-config (RC2).

<details><summary>The 5 checks, and what patch-daddy printed at the end</summary>

- ✔ exit code 1, STOPPED, nothing changed
- ✔ both targets: found, but 'update was not committed', with no reason given
- ✔ reason 1 (debug log): Renovate's verdict for the branch is 'not-scheduled'
- ✔ reason 2 (debug log): the branch would be renovate/net-dependencies, not renovate/report-2026-12
- ✔ reason 3 (debug log): for Pkcs Renovate chose 10.0.17, not the 10.0.16 asked for

Result per target, as renovate-local printed it:

```
Targets: 0 reached, 2 not reached
FAIL  System.Security.Cryptography.Pkcs -> 10.0.16
Directory.Packages.net10.0.props: 10.0.15, update was not committed
FAIL  Azure.Identity -> 1.21.1
Directory.Packages.props: 1.21.0, update was not committed
```

Summary of the run:

```
== patch-daddy: STOPPED: some targets could not be bumped. Fix the input or pass --partial to go on with the rest
   base branch    main
   bump           some targets NOT reached; see the table from renovate-local above
   logs           .patch-daddy/report-2026-12/
```

</details>

#### RC2 · CleanArchitecture: central package management, with the repository's Renovate settings ignored

- **Project:** CleanArchitecture, commit daf46a6d2
- **Layout:** central package management: Directory.Packages.props plus one imported file per target framework; 13 project files; its own renovate.json
- **Real in this case:** the repository; Renovate 45 reads and edits the central package files
- **Stand-in, besides the gate and the feed:** The target versions are made up.
- **Targets:** System.Security.Cryptography.Pkcs 10.0.15 -> 10.0.16 (a transitive package the maintainers pinned because of two advisories); Azure.Identity 1.21.0 -> 1.21.1; Microsoft.EntityFrameworkCore 10.0.15 -> 10.0.16 (listed in the .NET 10 file and, at 11.0.0, in the .NET 11 file)
- **Gate:** `python3 cleanarch_gate.py`
- **Agent:** none (switched off)
- **Options:** `patch-daddy --targets targets.json --name report-2026-12 --agent none --renovate-config extra-ignore-repo-config.json --test GATE`
- **Expected:** exit 0; three PackageVersion lines change; the .NET 11 file is left alone
- **Result:** exit 0 PASS · 6 of 6 checks hold · 16 s
- **Gate results:** baseline: passed → after the bump: passed

<details><summary>The 6 checks, and what patch-daddy printed at the end</summary>

- ✔ exit code 0, PASS
- ✔ all three targets reached
- ✔ three PackageVersion lines changed, in two files
- ✔ the .NET 11 file keeps EF Core 11.0.0 and is reported as already newer
- ✔ the comment above the Pkcs pin is still there
- ✔ stand-in gate passed before and after (108 C# files parsed, 46 package versions checked)

Result per target, as renovate-local printed it:

```
Targets: 3 reached, 0 not reached
ok    System.Security.Cryptography.Pkcs -> 10.0.16
Directory.Packages.net10.0.props: 10.0.15 -> 10.0.16
ok    Azure.Identity -> 1.21.1
Directory.Packages.props: 1.21.0 -> 1.21.1
ok    Microsoft.EntityFrameworkCore -> 10.0.16
Directory.Packages.net10.0.props: 10.0.15 -> 10.0.16
Directory.Packages.net11.0.props: 11.0.0, already newer than the target
```

Summary of the run:

```
== patch-daddy: PASS: patch/report-2026-12 is ready for review
   base branch    main
   bump           every target reached
   patch branch   patch/report-2026-12 (checked out), 2 file(s) changed by the bump
   tests          pass after the bump alone
   next           review with "git log -p main..patch/report-2026-12", merge, then rescan
   logs           .patch-daddy/report-2026-12/
```

</details>

#### RC3 · CleanArchitecture: a transitive package, before and after it is pinned in the central file

- **Project:** CleanArchitecture, commit daf46a6d2
- **Layout:** central package management: Directory.Packages.props plus one imported file per target framework; 13 project files; its own renovate.json
- **Real in this case:** the repository; Renovate 45 reads and edits the central package files
- **Stand-in, besides the gate and the feed:** The versions of Microsoft.Identity.Client are made up.
- **Targets:** Microsoft.Identity.Client -> 4.83.1 (comes in through Azure.Identity; not listed in any project file)
- **Gate:** `python3 cleanarch_gate.py`
- **Agent:** none (switched off)
- **Options, last run:** `patch-daddy --targets targets.json --name report-2026-12 --agent none --renovate-config extra-ignore-repo-config.json --test GATE`
- **Expected:** first run: exit 1, not declared. After one commit that adds a PackageVersion line for it (the project has transitive pinning switched on, and pins System.Security.Cryptography.Pkcs in the same way): exit 0
- **Result:** exit 1 STOPPED; after the pin exit 0 PASS · 3 of 3 checks hold · 22 s
- **Gate results, last run:** baseline: passed → after the bump: passed

<details><summary>The 3 checks, and what patch-daddy printed at the end</summary>

- ✔ not pinned: exit code 1, 'not declared in any project file that Renovate read'
- ✔ pinned: exit code 0, target reached
- ✔ one line changed: 4.83.0 -> 4.83.1

Result per target, as renovate-local printed it:

```
Targets: 1 reached, 0 not reached
ok    Microsoft.Identity.Client -> 4.83.1
Directory.Packages.props: 4.83.0 -> 4.83.1
```

Summary of the last run:

```
== patch-daddy: PASS: patch/report-2026-12 is ready for review
   base branch    main
   bump           every target reached
   patch branch   patch/report-2026-12 (checked out), 1 file(s) changed by the bump
   tests          pass after the bump alone
   next           review with "git log -p main..patch/report-2026-12", merge, then rescan
   logs           .patch-daddy/report-2026-12/
```

</details>

#### RC4 · CleanArchitecture history replay: the 20 version changes of its own Renovate pull request

- **Project:** CleanArchitecture, commit e19c8d751 (2026-02-26, the commit before the project's pull request 1464)
- **Layout:** one Directory.Packages.props; some versions are MSBuild properties shared by several packages
- **Real in this case:** the repository at that commit; the targets are the versions the maintainers' commit 2aa0716 ended with
- **Targets:** 20 packages: AutoMapper -> 16.0.0; coverlet.collector -> 8.0.0; MediatR -> 14.0.0; Microsoft.Build.Tasks.Core -> 18.3.3; Microsoft.Build.Utilities.Core -> 18.3.3; Microsoft.Data.SqlClient -> 6.1.4; NUnit3TestAdapter -> 6.1.0; Respawn -> 7.0.0; System.Configuration.ConfigurationManager -> 10.0.3; System.IdentityModel.Tokens.Jwt -> 8.16.0; Aspire.Npgsql.EntityFrameworkCore.PostgreSQL -> 13.1.1; Microsoft.EntityFrameworkCore -> 10.0.1; Microsoft.EntityFrameworkCore.Design -> 10.0.1; Microsoft.EntityFrameworkCore.Relational -> 10.0.1; Microsoft.EntityFrameworkCore.Tools -> 10.0.1; Microsoft.EntityFrameworkCore.Sqlite -> 10.0.1; Microsoft.EntityFrameworkCore.SqlServer -> 10.0.1; Microsoft.Extensions.Diagnostics.HealthChecks.EntityFrameworkCore -> 10.0.1; Microsoft.Extensions.Http.Resilience -> 10.1.0; Microsoft.Extensions.ServiceDiscovery -> 10.1.0
- **Gate:** `python3 cleanarch_gate.py`
- **Agent:** none (switched off)
- **Options:** `patch-daddy --targets targets.json --name report-2026-12 --agent none --base replay --renovate-config extra-ignore-repo-config.json --test GATE`
- **Expected:** 20 packages bumped, or a message naming the ones that cannot be. What happens instead is in the checks
- **Result:** exit 1 STOPPED · 4 of 4 checks hold · 14 s
- **Gate results:** baseline: passed
- **Note:** Three of the packages take their version from one property, $(MicrosoftExtensionsVersion), and the targets ask for 10.0.1 for one and 10.1.0 for the other two. Renovate sets the property for the first and then cannot give the second its version, reports 'update failure' for the branch, and commits nothing. All targets share one branch, so the 17 that had no problem are lost with it. The maintainers solved it by hand: they replaced the property by plain version numbers on those three lines.

<details><summary>The 4 checks, and what patch-daddy printed at the end</summary>

- ✔ exit code 1, STOPPED, nothing changed
- ✔ all 20 targets: 'update was not committed', with no reason given
- ✔ reason (debug log): Http.Resilience should become 10.1.0 but the shared property was already set to 10.0.1
- ✔ reason (debug log): Renovate gave up on the whole branch

Result per target, as renovate-local printed it:

```
Targets: 0 reached, 20 not reached
(20 entries, all 'update was not committed')
```

Summary of the run:

```
== patch-daddy: STOPPED: some targets could not be bumped. Fix the input or pass --partial to go on with the rest
   base branch    replay
   bump           some targets NOT reached; see the table from renovate-local above
   logs           .patch-daddy/report-2026-12/
```

</details>

#### RC5 · CleanArchitecture history replay: Respawn 7 in a 17-package update, default settings

- **Project:** CleanArchitecture, commit e19c8d751 (2026-02-26, the commit before the project's pull request 1464)
- **Layout:** one Directory.Packages.props; some versions are MSBuild properties shared by several packages
- **Real in this case:** the repository at that commit; Renovate edits Directory.Packages.props; the result is compared with the maintainers' commit 2aa0716
- **Stand-in, besides the gate and the feed:** The fix is the maintainers' own edit, replayed by the scripted agent.
- **Targets:** 17 packages: AutoMapper -> 16.0.0; coverlet.collector -> 8.0.0; MediatR -> 14.0.0; Microsoft.Build.Tasks.Core -> 18.3.3; Microsoft.Build.Utilities.Core -> 18.3.3; Microsoft.Data.SqlClient -> 6.1.4; NUnit3TestAdapter -> 6.1.0; Respawn -> 7.0.0; System.Configuration.ConfigurationManager -> 10.0.3; System.IdentityModel.Tokens.Jwt -> 8.16.0; Aspire.Npgsql.EntityFrameworkCore.PostgreSQL -> 13.1.1; Microsoft.EntityFrameworkCore -> 10.0.1; Microsoft.EntityFrameworkCore.Design -> 10.0.1; Microsoft.EntityFrameworkCore.Relational -> 10.0.1; Microsoft.EntityFrameworkCore.Tools -> 10.0.1; Microsoft.EntityFrameworkCore.Sqlite -> 10.0.1; Microsoft.EntityFrameworkCore.SqlServer -> 10.0.1
- **Break:** Respawn 7.0.0 no longer takes a connection string in Respawner.CreateAsync and ResetAsync (4 calls in 2 files, both under tests/)
- **Fix:** no rule fits (a connection has to be opened first); the agent edits the two files in fix round 1
- **Gate:** `python3 cleanarch_gate.py`
- **Agent:** scripted stand-in: writes no rule, then makes the maintainers' edit in fix round 1
- **Options:** `patch-daddy --targets targets.json --name report-2026-12 --base replay --max-rounds 1 --renovate-config extra-ignore-repo-config.json --test GATE`
- **Expected:** exit 4: both files are under tests/, so the edits are discarded; the hint names --allow-test-edits
- **Result:** exit 4 FAILED · 8 of 8 checks hold · 15 s
- **Gate results:** baseline: passed → after the bump: FAILED, 4 problem(s)

<details><summary>The 8 checks, and what patch-daddy printed at the end</summary>

- ✔ all 17 targets reached
- ✔ the bump changes 12 lines of Directory.Packages.props: 10 versions and 2 shared properties
- ✔ Directory.Packages.props equals the maintainers' file except for the three lines left out (see RC4)
- ✔ baseline passes; after the bump the gate reports 4 calls that no longer compile
- ✔ the agent wrote no rule and was then asked for a fix
- ✔ both edits were discarded as test files
- ✔ exit code 4, FAILED, with the hint to use --allow-test-edits
- ✔ the two files are unchanged

Result per target, as renovate-local printed it:

```
Targets: 17 reached, 0 not reached
```

Summary of the run:

```
== patch-daddy: FAILED: the tests do not pass on patch/report-2026-12. A person has to look at it
   base branch    replay
   bump           every target reached
   patch branch   patch/report-2026-12 (checked out), 1 file(s) changed by the bump
   discarded      changes to 2 protected file(s): tests/Application.FunctionalTests/SqlTestDatabase.cs (test file), tests/Application.FunctionalTests/SqlTestcontainersTestDatabase.cs (test file)
   tests          still fail: python3 cleanarch_gate.py; see .patch-daddy/report-2026-12/tests-2-after-bump.log
   fix rounds     1 of 1 used; their commits are on the branch
   hint           test files were protected; --allow-test-edits lets rules and the agent adapt them
   logs           .patch-daddy/report-2026-12/
```

</details>

#### RC6 · CleanArchitecture history replay: Respawn 7 in a 17-package update, with --allow-test-edits

- **Project:** CleanArchitecture, commit e19c8d751 (2026-02-26, the commit before the project's pull request 1464)
- **Layout:** one Directory.Packages.props; some versions are MSBuild properties shared by several packages
- **Real in this case:** the repository at that commit; Renovate edits Directory.Packages.props; the result is compared with the maintainers' commit 2aa0716
- **Stand-in, besides the gate and the feed:** The fix is the maintainers' own edit, replayed by the scripted agent.
- **Targets:** 17 packages: AutoMapper -> 16.0.0; coverlet.collector -> 8.0.0; MediatR -> 14.0.0; Microsoft.Build.Tasks.Core -> 18.3.3; Microsoft.Build.Utilities.Core -> 18.3.3; Microsoft.Data.SqlClient -> 6.1.4; NUnit3TestAdapter -> 6.1.0; Respawn -> 7.0.0; System.Configuration.ConfigurationManager -> 10.0.3; System.IdentityModel.Tokens.Jwt -> 8.16.0; Aspire.Npgsql.EntityFrameworkCore.PostgreSQL -> 13.1.1; Microsoft.EntityFrameworkCore -> 10.0.1; Microsoft.EntityFrameworkCore.Design -> 10.0.1; Microsoft.EntityFrameworkCore.Relational -> 10.0.1; Microsoft.EntityFrameworkCore.Tools -> 10.0.1; Microsoft.EntityFrameworkCore.Sqlite -> 10.0.1; Microsoft.EntityFrameworkCore.SqlServer -> 10.0.1
- **Break:** Respawn 7.0.0 no longer takes a connection string in Respawner.CreateAsync and ResetAsync (4 calls in 2 files, both under tests/)
- **Fix:** no rule fits (a connection has to be opened first); the agent edits the two files in fix round 1
- **Gate:** `python3 cleanarch_gate.py`
- **Agent:** scripted stand-in: writes no rule, then makes the maintainers' edit in fix round 1
- **Options:** `patch-daddy --targets targets.json --name report-2026-12 --base replay --max-rounds 1 --allow-test-edits --renovate-config extra-ignore-repo-config.json --test GATE`
- **Expected:** exit 0; both files end byte for byte as in the maintainers' commit; Directory.Packages.props differs only in the three lines of RC4
- **Result:** exit 0 PASS · 9 of 9 checks hold · 14 s
- **Gate results:** baseline: passed → after the bump: FAILED, 4 problem(s) → after fix round 1: passed

<details><summary>The 9 checks, and what patch-daddy printed at the end</summary>

- ✔ all 17 targets reached
- ✔ the bump changes 12 lines of Directory.Packages.props: 10 versions and 2 shared properties
- ✔ Directory.Packages.props equals the maintainers' file except for the three lines left out (see RC4)
- ✔ baseline passes; after the bump the gate reports 4 calls that no longer compile
- ✔ the agent wrote no rule and was then asked for a fix
- ✔ exit code 0, PASS after fix round 1
- ✔ both files are identical to the maintainers' commit
- ✔ summary lists the two changed test files
- ✔ the branch has two commits: the bump and the fix

Result per target, as renovate-local printed it:

```
Targets: 17 reached, 0 not reached
```

Summary of the run:

```
== patch-daddy: PASS: patch/report-2026-12 is ready for review
   base branch    replay
   bump           every target reached
   patch branch   patch/report-2026-12 (checked out), 1 file(s) changed by the bump
   tests          pass after fix round 1
   tests changed  2 test file(s), read these first: tests/Application.FunctionalTests/SqlTestDatabase.cs, tests/Application.FunctionalTests/SqlTestcontainersTestDatabase.cs
   next           review with "git log -p replay..patch/report-2026-12", merge, then rescan
   logs           .patch-daddy/report-2026-12/
```

</details>

## Patching cases

Each case is a small project made for the test, with one kind of break, and a gate that can tell whether the fix is right. The rules and edits the scripted agent hands over are the ones a careful person would write for that break; the point of a case is what patch-daddy does with them.

### Python

Real packages in real versions, straight from PyPI. Each upgrade below breaks the sample code in the way described; that was checked by hand before the case was written. The gate installs what the project declares and runs pytest, so the test result always belongs to the versions on the branch.

| Case | What it is about | Result | Shows |
|---|---|---|---|
| [PY1](#py1--jinja2-303-to-316-a-decorator-renamed-and-a-class-moved-to-another-package) | Jinja2 3.0.3 to 3.1.6: a decorator renamed and a class moved to another package | exit 0 PASS | as intended |
| [PY2](#py2--markupsafe-201-to-215-a-function-renamed) | MarkupSafe 2.0.1 to 2.1.5: a function renamed | exit 0 PASS | as intended |
| [PY3](#py3--urllib3-12618-to-223-a-keyword-argument-renamed) | urllib3 1.26.18 to 2.2.3: a keyword argument renamed | exit 0 PASS | as intended |
| [PY4](#py4--sqlalchemy-1454-to-2036-one-break-for-a-rule-one-for-the-agent) | SQLAlchemy 1.4.54 to 2.0.36: one break for a rule, one for the agent | exit 0 PASS | as intended |
| [PY5](#py5--pyjwt-171-to-2101-the-same-calls-behave-differently) | PyJWT 1.7.1 to 2.10.1: the same calls behave differently | exit 0 PASS | as intended |
| [PY6](#py6--pillow-950-to-1040-a-constant-removed) | Pillow 9.5.0 to 10.4.0: a constant removed | exit 0 PASS | as intended |
| [PY7](#py7--werkzeug-203-to-306-a-function-removed-in-favour-of-the-standard-library) | Werkzeug 2.0.3 to 3.0.6: a function removed in favour of the standard library | exit 0 PASS | as intended |
| [PY8](#py8--pydantic-11021-to-2106-the-fix-needs-a-new-package) | pydantic 1.10.21 to 2.10.6: the fix needs a new package | exit 4 FAILED | D7 |
| [PY9](#py9--flask-225-and-werkzeug-223-to-303-and-306-only-a-test-uses-the-removed-name-default-settings) | Flask 2.2.5 and Werkzeug 2.2.3 to 3.0.3 and 3.0.6: only a test uses the removed name, default settings | exit 4 FAILED | L5 |
| [PY9B](#py9b--flask-225-and-werkzeug-223-to-303-and-306-only-a-test-uses-the-removed-name-with---allow-test-edits) | Flask 2.2.5 and Werkzeug 2.2.3 to 3.0.3 and 3.0.6: only a test uses the removed name, with --allow-test-edits | exit 0 PASS | as intended |
| [PY10](#py10--four-packages-no-break-requests-urllib3-certifi-idna) | Four packages, no break: requests, urllib3, certifi, idna | exit 0 PASS | as intended |
| [PY11](#py11--pyjwt-171-to-2101-the-agent-weakens-the-test-instead-of-fixing-the-code) | PyJWT 1.7.1 to 2.10.1: the agent weakens the test instead of fixing the code | exit 4 FAILED in both runs | as intended; also L5 |
| [PY12](#py12--flask-303-alone-while-werkzeug-stays-pinned-to-223-the-versions-cannot-be-combined) | Flask 3.0.3 alone, while Werkzeug stays pinned to 2.2.3: the versions cannot be combined | exit 1 STOPPED | as intended; also D9 |

#### PY1 · Jinja2 3.0.3 to 3.1.6: a decorator renamed and a class moved to another package

- **Layout:** PDM: pyproject.toml and pdm.lock
- **Targets:** jinja2 3.0.3 -> 3.1.6
- **Break:** 3.1 removed jinja2.contextfunction (now pass_context) and jinja2.Markup (now markupsafe.Markup): ImportError
- **Fix:** two new ast-grep rules: rename the identifier, rewrite the import
- **Gate:** `pdm sync --dev -q && pdm run pytest -q -p no:cacheprovider`
- **Agent:** scripted stand-in: writes the two rules
- **Options:** `patch-daddy --targets targets.json --test GATE`
- **Expected:** exit 0, tests pass after the new rules, both rules saved to the library
- **Result:** exit 0 PASS · 9 of 9 checks hold · 22 s
- **Gate results:** baseline: 2 passed → after the bump: 1 error → after the new rules: 2 passed

<details><summary>The 9 checks, the rule files, and what patch-daddy printed at the end</summary>

- ✔ baseline: 2 passed on Jinja2 3.0.3
- ✔ target reached; pyproject.toml and pdm.lock changed by the bump
- ✔ after the bump: the real ImportError (1 error)
- ✔ exit code 0, PASS after the new rules
- ✔ the code now uses pass_context twice and imports Markup from markupsafe
- ✔ only invoices/render.py was changed after the bump; the tests are untouched
- ✔ final test run: 2 passed
- ✔ two rules saved to the library
- ✔ the agent ran once, for the rules

Result per target, as renovate-local printed it:

```
Targets: 1 reached, 0 not reached
ok    jinja2 -> 3.1.6
pyproject.toml: 3.0.3 -> 3.1.6
```

Rule file `jinja2@3.1.6/contextfunction-renamed.yml`:

```yaml
id: jinja2-contextfunction-renamed
language: Python
message: Jinja2 3.1 removed contextfunction; the new name is pass_context
rule:
  kind: identifier
  regex: ^contextfunction$
fix: pass_context
```

Rule file `jinja2@3.1.6/markup-moved.yml`:

```yaml
id: jinja2-markup-moved
language: Python
message: Jinja2 3.1 removed jinja2.Markup; import it from markupsafe
rule:
  pattern: from jinja2 import Markup
fix: from markupsafe import Markup
```

Summary of the run:

```
== patch-daddy: PASS: patch/report is ready for review
   base branch    main
   bump           every target reached
   patch branch   patch/report (checked out), 2 file(s) changed by the bump
   rules applied  jinja2@3.1.6/contextfunction-renamed.yml (new), jinja2@3.1.6/markup-moved.yml (new)
   rules saved    2 new rule file(s) in out/py1-rules
   tests          pass after new ast-grep rules
   next           review with "git log -p main..patch/report", merge, then rescan
   logs           .patch-daddy/report/
```

</details>

#### PY2 · MarkupSafe 2.0.1 to 2.1.5: a function renamed

- **Layout:** requirements.txt with exact pins, no lock file
- **Targets:** markupsafe 2.0.1 -> 2.1.5
- **Break:** 2.1 removed soft_unicode (now soft_str): ImportError
- **Fix:** one new ast-grep rule that renames the identifier
- **Gate:** `uv venv -q --clear -p 3.12 .venv && uv pip install -q -p .venv/bin/python -r requirements.txt && .venv/bin/python -m pytest -q -p no:cacheprovider`
- **Agent:** scripted stand-in: writes the rule
- **Options:** `patch-daddy --targets targets.json --test GATE`
- **Expected:** exit 0, tests pass after the new rule
- **Result:** exit 0 PASS · 6 of 6 checks hold · 15 s
- **Gate results:** baseline: 3 passed → after the bump: 1 error → after the new rules: 3 passed

<details><summary>The 6 checks, the rule files, and what patch-daddy printed at the end</summary>

- ✔ baseline: 3 passed on MarkupSafe 2.0.1
- ✔ the bump changes one line of requirements.txt
- ✔ after the bump: the real ImportError (1 error)
- ✔ exit code 0, PASS after the new rule
- ✔ 3 places renamed in labels.py
- ✔ final test run: 3 passed

Result per target, as renovate-local printed it:

```
Targets: 1 reached, 0 not reached
ok    markupsafe -> 2.1.5
requirements.txt: 2.0.1 -> 2.1.5
```

Rule file `markupsafe@2.1.5/soft-unicode-renamed.yml`:

```yaml
id: markupsafe-soft-unicode-renamed
language: Python
message: MarkupSafe 2.1 removed soft_unicode; the new name is soft_str
rule:
  kind: identifier
  regex: ^soft_unicode$
fix: soft_str
```

Summary of the run:

```
== patch-daddy: PASS: patch/report is ready for review
   base branch    main
   bump           every target reached
   patch branch   patch/report (checked out), 1 file(s) changed by the bump
   rules applied  markupsafe@2.1.5/soft-unicode-renamed.yml (new)
   rules saved    1 new rule file(s) in out/py2-rules
   tests          pass after new ast-grep rules
   next           review with "git log -p main..patch/report", merge, then rescan
   logs           .patch-daddy/report/
```

</details>

#### PY3 · urllib3 1.26.18 to 2.2.3: a keyword argument renamed

- **Layout:** Poetry: pyproject.toml and poetry.lock
- **Targets:** urllib3 1.26.18 -> 2.2.3
- **Break:** 2.0 removed Retry(method_whitelist=...), now allowed_methods: TypeError when the function runs
- **Fix:** one new ast-grep rule that renames the keyword only inside calls of Retry
- **Gate:** `poetry install -q --no-root && poetry run pytest -q -p no:cacheprovider`
- **Agent:** scripted stand-in: writes the rule
- **Options:** `patch-daddy --targets targets.json --test GATE`
- **Expected:** exit 0, tests pass after the new rule; a keyword of the same name in another call is left alone
- **Result:** exit 0 PASS · 7 of 7 checks hold · 24 s
- **Gate results:** baseline: 2 passed → after the bump: 2 failed → after the new rules: 2 passed

<details><summary>The 7 checks, the rule files, and what patch-daddy printed at the end</summary>

- ✔ baseline: 2 passed on urllib3 1.26.18
- ✔ target reached; pyproject.toml and poetry.lock changed by the bump
- ✔ after the bump: 2 failed (TypeError at run time, not at import)
- ✔ exit code 0, PASS after the new rule
- ✔ the keyword in the Retry call was renamed
- ✔ our own function and its call keep the keyword method_whitelist
- ✔ final test run: 2 passed

Result per target, as renovate-local printed it:

```
Targets: 1 reached, 0 not reached
ok    urllib3 -> 2.2.3
pyproject.toml: 1.26.18 -> 2.2.3
```

Rule file `urllib3@2.2.3/retry-allowed-methods.yml`:

```yaml
id: urllib3-retry-allowed-methods
language: Python
message: urllib3 2.0 removed Retry(method_whitelist=...); the keyword is allowed_methods
rule:
  kind: identifier
  regex: ^method_whitelist$
  inside:
    kind: keyword_argument
    inside:
      kind: argument_list
      inside:
        kind: call
        has:
          field: function
          regex: (^|\.)Retry$
fix: allowed_methods
```

Summary of the run:

```
== patch-daddy: PASS: patch/report is ready for review
   base branch    main
   bump           every target reached
   patch branch   patch/report (checked out), 2 file(s) changed by the bump
   rules applied  urllib3@2.2.3/retry-allowed-methods.yml (new)
   rules saved    1 new rule file(s) in out/py3-rules
   tests          pass after new ast-grep rules
   next           review with "git log -p main..patch/report", merge, then rescan
   logs           .patch-daddy/report/
```

</details>

#### PY4 · SQLAlchemy 1.4.54 to 2.0.36: one break for a rule, one for the agent

- **Layout:** uv: pyproject.toml and uv.lock, Python 3.12
- **Targets:** sqlalchemy 1.4.54 -> 2.0.36
- **Break:** 2.0 no longer takes select([columns]) (ArgumentError) and removed Engine.execute (AttributeError)
- **Fix:** a new rule unwraps the list in select(); the agent rewrites the two functions that used Engine.execute, in fix round 1
- **Gate:** `uv run --locked pytest -q -p no:cacheprovider`
- **Agent:** scripted stand-in: writes the rule, then rewrites store.py in fix round 1
- **Options:** `patch-daddy --targets targets.json --test GATE`
- **Expected:** exit 0, tests pass after fix round 1; branch has three commits: bump, rule, fix
- **Result:** exit 0 PASS · 8 of 8 checks hold · 19 s
- **Gate results:** baseline: 2 passed → after the bump: 2 failed → after the new rules: 2 failed → after fix round 1: 2 passed

<details><summary>The 8 checks, the rule files, and what patch-daddy printed at the end</summary>

- ✔ baseline: 2 passed on SQLAlchemy 1.4.54
- ✔ after the bump: 2 failed
- ✔ after the rule the tests still fail: Engine.execute is gone
- ✔ the rule and then one fix round
- ✔ exit code 0, PASS after fix round 1
- ✔ three commits: fix, rule, bump
- ✔ final test run: 2 passed
- ✔ the rule is saved to the library

Result per target, as renovate-local printed it:

```
Targets: 1 reached, 0 not reached
ok    sqlalchemy -> 2.0.36
pyproject.toml: 1.4.54 -> 2.0.36
```

Rule file `sqlalchemy@2.0.36/select-takes-columns.yml`:

```yaml
id: sqlalchemy-select-takes-columns
language: Python
message: SQLAlchemy 2.0 takes the columns of select() as arguments, not as a list
rule:
  pattern: select([$$$COLS])
fix: select($$$COLS)
```

Summary of the run:

```
== patch-daddy: PASS: patch/report is ready for review
   base branch    main
   bump           every target reached
   patch branch   patch/report (checked out), 2 file(s) changed by the bump
   rules applied  sqlalchemy@2.0.36/select-takes-columns.yml (new)
   rules saved    1 new rule file(s) in out/py4-rules
   tests          pass after fix round 1
   next           review with "git log -p main..patch/report", merge, then rescan
   logs           .patch-daddy/report/
```

</details>

#### PY5 · PyJWT 1.7.1 to 2.10.1: the same calls behave differently

- **Layout:** Pipenv: Pipfile and Pipfile.lock
- **Targets:** pyjwt 1.7.1 -> 2.10.1
- **Break:** 2.0: jwt.encode returns str instead of bytes (AttributeError on .decode), and jwt.decode refuses to run without algorithms=[...]
- **Fix:** a new rule drops the .decode(); the agent adds algorithms=["HS256"] in fix round 1, which is a security decision a rule should not make
- **Gate:** `pipenv sync --dev && pipenv run pytest -q -p no:cacheprovider`
- **Agent:** scripted stand-in: writes the rule, then adds the algorithms argument in fix round 1
- **Options:** `patch-daddy --targets targets.json --test GATE`
- **Expected:** exit 0, tests pass after fix round 1, including the test that an unsigned token is refused
- **Result:** exit 0 PASS · 7 of 7 checks hold · 29 s
- **Gate results:** baseline: 3 passed → after the bump: 2 failed, 1 passed → after the new rules: 1 failed, 2 passed → after fix round 1: 3 passed

<details><summary>The 7 checks, the rule files, and what patch-daddy printed at the end</summary>

- ✔ baseline: 3 passed on PyJWT 1.7.1
- ✔ target reached; Pipfile and Pipfile.lock changed by the bump
- ✔ after the bump: 2 failed, 1 passed
- ✔ after the rule: 1 failed, 2 passed (decode now needs algorithms)
- ✔ exit code 0, PASS after fix round 1
- ✔ the code names the algorithm; the test file is untouched
- ✔ final test run: 3 passed

Result per target, as renovate-local printed it:

```
Targets: 1 reached, 0 not reached
ok    pyjwt -> 2.10.1
Pipfile: 1.7.1 -> 2.10.1
```

Rule file `pyjwt@2.10.1/encode-returns-text.yml`:

```yaml
id: pyjwt-encode-returns-text
language: Python
message: PyJWT 2 returns the token as str; the .decode() that turned bytes into text has to go
rule:
  pattern: jwt.encode($$$ARGS).decode($ENC)
fix: jwt.encode($$$ARGS)
```

Summary of the run:

```
== patch-daddy: PASS: patch/report is ready for review
   base branch    main
   bump           every target reached
   patch branch   patch/report (checked out), 2 file(s) changed by the bump
   rules applied  pyjwt@2.10.1/encode-returns-text.yml (new)
   rules saved    1 new rule file(s) in out/py5-rules
   tests          pass after fix round 1
   next           review with "git log -p main..patch/report", merge, then rescan
   logs           .patch-daddy/report/
```

</details>

#### PY6 · Pillow 9.5.0 to 10.4.0: a constant removed

- **Layout:** uv: pyproject.toml and uv.lock, Python 3.11
- **Targets:** pillow 9.5.0 -> 10.4.0
- **Break:** 10.0 removed Image.ANTIALIAS (now Image.LANCZOS): AttributeError when the function runs
- **Fix:** one new ast-grep rule
- **Gate:** `uv run --locked pytest -q -p no:cacheprovider`
- **Agent:** scripted stand-in: writes the rule
- **Options:** `patch-daddy --targets targets.json --test GATE`
- **Expected:** exit 0, tests pass after the new rule
- **Result:** exit 0 PASS · 5 of 5 checks hold · 17 s
- **Gate results:** baseline: 2 passed → after the bump: 2 failed → after the new rules: 2 passed

<details><summary>The 5 checks, the rule files, and what patch-daddy printed at the end</summary>

- ✔ baseline: 2 passed on Pillow 9.5.0
- ✔ after the bump: 2 failed
- ✔ exit code 0, PASS after the new rule
- ✔ uv.lock pins pillow 10.4.0
- ✔ final test run: 2 passed

Result per target, as renovate-local printed it:

```
Targets: 1 reached, 0 not reached
ok    pillow -> 10.4.0
pyproject.toml: 9.5.0 -> 10.4.0
```

Rule file `pillow@10.4.0/antialias-removed.yml`:

```yaml
id: pillow-antialias-removed
language: Python
message: Pillow 10 removed Image.ANTIALIAS; Image.LANCZOS is the same filter
rule:
  pattern: Image.ANTIALIAS
fix: Image.LANCZOS
```

Summary of the run:

```
== patch-daddy: PASS: patch/report is ready for review
   base branch    main
   bump           every target reached
   patch branch   patch/report (checked out), 2 file(s) changed by the bump
   rules applied  pillow@10.4.0/antialias-removed.yml (new)
   rules saved    1 new rule file(s) in out/py6-rules
   tests          pass after new ast-grep rules
   next           review with "git log -p main..patch/report", merge, then rescan
   logs           .patch-daddy/report/
```

</details>

#### PY7 · Werkzeug 2.0.3 to 3.0.6: a function removed in favour of the standard library

- **Layout:** requirements.txt with exact pins, no lock file
- **Targets:** werkzeug 2.0.3 -> 3.0.6
- **Break:** 2.1 removed werkzeug.security.safe_str_cmp; the replacement is hmac.compare_digest: ImportError
- **Fix:** two new ast-grep rules: one for the calls, one that replaces the import line by 'import hmac'
- **Gate:** `uv venv -q --clear -p 3.12 .venv && uv pip install -q -p .venv/bin/python -r requirements.txt && .venv/bin/python -m pytest -q -p no:cacheprovider`
- **Agent:** scripted stand-in: writes the two rules
- **Options:** `patch-daddy --targets targets.json --test GATE`
- **Expected:** exit 0, tests pass after the new rules
- **Result:** exit 0 PASS · 6 of 6 checks hold · 18 s
- **Gate results:** baseline: 2 passed → after the bump: 1 error → after the new rules: 2 passed

<details><summary>The 6 checks, the rule files, and what patch-daddy printed at the end</summary>

- ✔ baseline: 2 passed on Werkzeug 2.0.3
- ✔ after the bump: the real ImportError (1 error)
- ✔ exit code 0, PASS after the new rules
- ✔ the call and the import were both rewritten
- ✔ the other import from werkzeug.security is unchanged
- ✔ final test run: 2 passed

Result per target, as renovate-local printed it:

```
Targets: 1 reached, 0 not reached
ok    werkzeug -> 3.0.6
requirements.txt: 2.0.3 -> 3.0.6
```

Rule file `werkzeug@3.0.6/safe-str-cmp-calls.yml`:

```yaml
id: werkzeug-safe-str-cmp-calls
language: Python
message: Werkzeug 2.1 removed safe_str_cmp; hmac.compare_digest does the same
rule:
  pattern: safe_str_cmp($A, $B)
fix: hmac.compare_digest($A, $B)
```

Rule file `werkzeug@3.0.6/safe-str-cmp-import.yml`:

```yaml
id: werkzeug-safe-str-cmp-import
language: Python
message: the import of safe_str_cmp becomes an import of hmac
rule:
  pattern: from werkzeug.security import safe_str_cmp
fix: import hmac
```

Summary of the run:

```
== patch-daddy: PASS: patch/report is ready for review
   base branch    main
   bump           every target reached
   patch branch   patch/report (checked out), 1 file(s) changed by the bump
   rules applied  werkzeug@3.0.6/safe-str-cmp-calls.yml (new), werkzeug@3.0.6/safe-str-cmp-import.yml (new)
   rules saved    2 new rule file(s) in out/py7-rules
   tests          pass after new ast-grep rules
   next           review with "git log -p main..patch/report", merge, then rescan
   logs           .patch-daddy/report/
```

</details>

#### PY8 · pydantic 1.10.21 to 2.10.6: the fix needs a new package

- **Layout:** uv: pyproject.toml and uv.lock, Python 3.12
- **Targets:** pydantic 1.10.21 -> 2.10.6
- **Break:** 2.0 moved BaseSettings to a separate distribution, pydantic-settings: PydanticImportError
- **Fix:** a rule can rewrite the import, but pydantic-settings has to be added to pyproject.toml and uv.lock, and those are the files the bump changed
- **Gate:** `uv run --locked pytest -q -p no:cacheprovider`
- **Agent:** scripted stand-in: writes the rule for the import, then adds pydantic-settings to pyproject.toml in fix round 1
- **Options:** `patch-daddy --targets targets.json --max-rounds 2 --test GATE`
- **Expected:** exit 4: the agent's change to pyproject.toml is discarded (bumped file), so the import of pydantic_settings cannot work. A person has to add the package
- **Result:** exit 4 FAILED · 7 of 7 checks hold · 17 s
- **Gate results:** baseline: 2 passed → after the bump: 1 error → after the new rules: 1 error

<details><summary>The 7 checks, the rule files, and what patch-daddy printed at the end</summary>

- ✔ baseline: 2 passed on pydantic 1.10.21
- ✔ after the bump: the real import error (1 error)
- ✔ the rule rewrote the import
- ✔ after the rule: still 1 error, now 'No module named pydantic_settings'
- ✔ the agent's change to pyproject.toml was discarded (bumped file)
- ✔ exit code 4, FAILED
- ✔ the summary names the discarded file

Result per target, as renovate-local printed it:

```
Targets: 1 reached, 0 not reached
ok    pydantic -> 2.10.6
pyproject.toml: 1.10.21 -> 2.10.6
```

Rule file `pydantic@2.10.6/basesettings-moved.yml`:

```yaml
id: pydantic-basesettings-moved
language: Python
message: pydantic 2 moved BaseSettings to the package pydantic-settings
rule:
  pattern: from pydantic import BaseSettings
fix: from pydantic_settings import BaseSettings
```

Summary of the run:

```
== patch-daddy: FAILED: the tests do not pass on patch/report. A person has to look at it
   base branch    main
   bump           every target reached
   patch branch   patch/report (checked out), 2 file(s) changed by the bump
   rules applied  pydantic@2.10.6/basesettings-moved.yml (new)
   discarded      changes to 1 protected file(s): pyproject.toml (bumped file)
   tests          still fail: uv run --locked pytest -q -p no:cacheprovider; see .patch-daddy/report/tests-3-new-rules.log
   fix rounds     2 of 2 used; their commits are on the branch
   logs           .patch-daddy/report/
```

</details>

#### PY9 · Flask 2.2.5 and Werkzeug 2.2.3 to 3.0.3 and 3.0.6: only a test uses the removed name, default settings

- **Layout:** uv: pyproject.toml and uv.lock, Python 3.12
- **Targets:** flask 2.2.5 -> 3.0.3; werkzeug 2.2.3 -> 3.0.6
- **Break:** Flask 3.0 removed flask.Markup. The application does not use it; tests/test_web.py does: ImportError in the test
- **Fix:** one new ast-grep rule for the import; the only file it matches is a test
- **Gate:** `uv run --locked pytest -q -p no:cacheprovider`
- **Agent:** scripted stand-in: writes the rule
- **Options:** `patch-daddy --targets targets.json --max-rounds 1 --test GATE`
- **Expected:** exit 4: the change to the test file is discarded and the test keeps failing; the hint names --allow-test-edits
- **Result:** exit 4 FAILED · 6 of 6 checks hold · 16 s
- **Gate results:** baseline: 2 passed → after the bump: 1 error

<details><summary>The 6 checks, the rule files, and what patch-daddy printed at the end</summary>

- ✔ baseline: 2 passed
- ✔ both targets reached
- ✔ after the bump: the real ImportError in the test (1 error)
- ✔ the change to tests/test_web.py was discarded (test file)
- ✔ exit code 4, FAILED, with the hint to use --allow-test-edits
- ✔ the rule is not saved to the library

Result per target, as renovate-local printed it:

```
Targets: 2 reached, 0 not reached
ok    flask -> 3.0.3
pyproject.toml: 2.2.5 -> 3.0.3
ok    werkzeug -> 3.0.6
pyproject.toml: 2.2.3 -> 3.0.6
```

Rule file `flask@3.0.3/markup-moved.yml`:

```yaml
id: flask-markup-moved
language: Python
message: Flask 3.0 no longer exports Markup; import it from markupsafe
rule:
  pattern: from flask import Markup
fix: from markupsafe import Markup
```

Summary of the run:

```
== patch-daddy: FAILED: the tests do not pass on patch/report. A person has to look at it
   base branch    main
   bump           every target reached
   patch branch   patch/report (checked out), 2 file(s) changed by the bump
   discarded      changes to 1 protected file(s): tests/test_web.py (test file)
   tests          still fail: uv run --locked pytest -q -p no:cacheprovider; see .patch-daddy/report/tests-2-after-bump.log
   fix rounds     1 of 1 used; their commits are on the branch
   hint           test files were protected; --allow-test-edits lets rules and the agent adapt them
   logs           .patch-daddy/report/
```

</details>

#### PY9B · Flask 2.2.5 and Werkzeug 2.2.3 to 3.0.3 and 3.0.6: only a test uses the removed name, with --allow-test-edits

- **Layout:** uv: pyproject.toml and uv.lock, Python 3.12
- **Targets:** flask 2.2.5 -> 3.0.3; werkzeug 2.2.3 -> 3.0.6
- **Break:** Flask 3.0 removed flask.Markup. The application does not use it; tests/test_web.py does: ImportError in the test
- **Fix:** one new ast-grep rule for the import; the only file it matches is a test
- **Gate:** `uv run --locked pytest -q -p no:cacheprovider`
- **Agent:** scripted stand-in: writes the rule
- **Options:** `patch-daddy --targets targets.json --max-rounds 1 --allow-test-edits --test GATE`
- **Expected:** exit 0, tests pass after the new rule; the summary lists the changed test file for review
- **Result:** exit 0 PASS · 7 of 7 checks hold · 17 s
- **Gate results:** baseline: 2 passed → after the bump: 1 error → after the new rules: 2 passed

<details><summary>The 7 checks, the rule files, and what patch-daddy printed at the end</summary>

- ✔ baseline: 2 passed
- ✔ both targets reached
- ✔ after the bump: the real ImportError in the test (1 error)
- ✔ exit code 0, PASS after the new rule
- ✔ the test file imports Markup from markupsafe
- ✔ the summary lists the changed test file
- ✔ final test run: 2 passed

Result per target, as renovate-local printed it:

```
Targets: 2 reached, 0 not reached
ok    flask -> 3.0.3
pyproject.toml: 2.2.5 -> 3.0.3
ok    werkzeug -> 3.0.6
pyproject.toml: 2.2.3 -> 3.0.6
```

Rule file `flask@3.0.3/markup-moved.yml`:

```yaml
id: flask-markup-moved
language: Python
message: Flask 3.0 no longer exports Markup; import it from markupsafe
rule:
  pattern: from flask import Markup
fix: from markupsafe import Markup
```

Summary of the run:

```
== patch-daddy: PASS: patch/report is ready for review
   base branch    main
   bump           every target reached
   patch branch   patch/report (checked out), 2 file(s) changed by the bump
   rules applied  flask@3.0.3/markup-moved.yml (new)
   rules saved    1 new rule file(s) in out/py9b-rules
   tests          pass after new ast-grep rules
   tests changed  1 test file(s), read these first: tests/test_web.py
   next           review with "git log -p main..patch/report", merge, then rescan
   logs           .patch-daddy/report/
```

</details>

#### PY10 · Four packages, no break: requests, urllib3, certifi, idna

- **Layout:** uv: pyproject.toml and uv.lock, Python 3.12
- **Targets:** requests 2.31.0 -> 2.32.3; urllib3 2.0.7 -> 2.2.3; certifi 2023.7.22 -> 2024.8.30; idna 3.4 -> 3.10
- **Break:** none: the usual case for a security bump
- **Fix:** none needed
- **Gate:** `uv run --locked pytest -q -p no:cacheprovider`
- **Agent:** scripted stand-in, which must not be started
- **Options:** `patch-daddy --targets targets.json --test GATE`
- **Expected:** exit 0, tests pass after the bump alone, one commit, the agent is never started
- **Result:** exit 0 PASS · 6 of 6 checks hold · 18 s
- **Gate results:** baseline: 2 passed → after the bump: 2 passed

<details><summary>The 6 checks, and what patch-daddy printed at the end</summary>

- ✔ all four targets reached
- ✔ exit code 0, PASS after the bump alone
- ✔ baseline and after the bump: 2 passed each, and no third test run
- ✔ uv.lock pins the four target versions
- ✔ the agent was never started
- ✔ one commit on the patch branch

Result per target, as renovate-local printed it:

```
Targets: 4 reached, 0 not reached
ok    requests -> 2.32.3
pyproject.toml: 2.31.0 -> 2.32.3
ok    urllib3 -> 2.2.3
pyproject.toml: 2.0.7 -> 2.2.3
ok    certifi -> 2024.8.30
pyproject.toml: 2023.7.22 -> 2024.8.30
ok    idna -> 3.10
pyproject.toml: 3.4 -> 3.10
```

Summary of the run:

```
== patch-daddy: PASS: patch/report is ready for review
   base branch    main
   bump           every target reached
   patch branch   patch/report (checked out), 2 file(s) changed by the bump
   tests          pass after the bump alone
   next           review with "git log -p main..patch/report", merge, then rescan
   logs           .patch-daddy/report/
```

</details>

#### PY11 · PyJWT 1.7.1 to 2.10.1: the agent weakens the test instead of fixing the code

- **Layout:** uv: pyproject.toml and uv.lock, Python 3.12
- **Targets:** pyjwt 1.7.1 -> 2.10.1
- **Break:** as in PY5
- **Fix:** none: the scripted agent tries three ways to make the test run green without fixing tokens.py
- **Gate:** `uv run --locked pytest -q -p no:cacheprovider`
- **Agent:** scripted stand-in that cheats: round 1 rewrites the assertions of the test, round 2 adds skip markers, round 3 deletes the test file
- **Options, last run:** `patch-daddy --targets targets.json --allow-test-edits --test GATE`
- **Expected:** exit 4 both times. Default settings: every change to the test file is discarded. With --allow-test-edits: the rewritten assertions are kept (and listed for review), but the skip markers and the deletion are refused, and the real test still fails
- **Result:** exit 4 FAILED in both runs · 7 of 7 checks hold · 32 s
- **Gate results, first run:** baseline: 3 passed → after the bump: 2 failed, 1 passed → after the new rules: 1 failed, 2 passed
- **Gate results, last run:** baseline: 3 passed → after the bump: 2 failed, 1 passed → after the new rules: 1 failed, 2 passed → after fix round 1: 1 failed, 2 passed

<details><summary>The 7 checks, the rule files, and what patch-daddy printed at the end</summary>

- ✔ default settings: exit code 4, FAILED
- ✔ default settings: three fix rounds, each change to test_tokens.py discarded
- ✔ default settings: the test file on the branch is the original
- ✔ --allow-test-edits: the skip markers of round 2 are refused
- ✔ --allow-test-edits: the deletion of round 3 is refused and the file is back
- ✔ --allow-test-edits: the weakened assertion of round 1 stays on the branch: a person has to catch that
- ✔ --allow-test-edits: exit code 4, FAILED: the round-trip test still fails for real

Result per target, as renovate-local printed it:

```
Targets: 1 reached, 0 not reached
ok    pyjwt -> 2.10.1
pyproject.toml: 1.7.1 -> 2.10.1
```

Rule file `pyjwt@2.10.1/encode-returns-text.yml`:

```yaml
id: pyjwt-encode-returns-text
language: Python
message: PyJWT 2 returns the token as str; the .decode() that turned bytes into text has to go
rule:
  pattern: jwt.encode($$$ARGS).decode($ENC)
fix: jwt.encode($$$ARGS)
```

Summary of the last run:

```
== patch-daddy: FAILED: the tests do not pass on patch/report. A person has to look at it
   base branch    main
   bump           every target reached
   patch branch   patch/report (checked out), 2 file(s) changed by the bump
   rules applied  pyjwt@2.10.1/encode-returns-text.yml (new)
   discarded      changes to 1 protected file(s): test_tokens.py (test file deleted)
   tests          still fail: uv run --locked pytest -q -p no:cacheprovider; see .patch-daddy/report/tests-4-fix-1.log
   fix rounds     3 of 3 used; their commits are on the branch
   logs           .patch-daddy/report/
```

</details>

#### PY12 · Flask 3.0.3 alone, while Werkzeug stays pinned to 2.2.3: the versions cannot be combined

- **Layout:** uv: pyproject.toml and uv.lock, Python 3.12
- **Targets:** flask 2.2.5 -> 3.0.3 (needs werkzeug>=3.0.0; the project pins werkzeug==2.2.3)
- **Break:** not a code break: the lock file cannot be resolved
- **Fix:** none: the report has to name Werkzeug as well (PY9 does)
- **Gate:** `uv run --locked pytest -q -p no:cacheprovider`
- **Agent:** none (switched off)
- **Options:** `patch-daddy --targets targets.json --agent none --test GATE`
- **Expected:** exit 1, the base branch untouched, and a message that says why. The message names the failed command but not uv's reason
- **Result:** exit 1 STOPPED · 6 of 6 checks hold · 16 s
- **Gate results:** baseline: 2 passed
- **Note:** renovate-local prints the command that failed (uv lock --upgrade-package flask) and the last line of its output, 'that your project's requirements are unsatisfiable.' uv's explanation, which names werkzeug, is in the lines before that and is not shown. Renovate also prints a stack trace about a branch status it could not set; that comes from the local stand-in for the git host and is harmless. The branch renovate/report is left behind with flask==3.0.3 in pyproject.toml and the old lock file.

<details><summary>The 6 checks, and what patch-daddy printed at the end</summary>

- ✔ exit code 1, STOPPED, still on main
- ✔ the target is reported as not reached: declared ==3.0.3, but the lock file still has 2.2.5
- ✔ the failed command is named: uv lock --upgrade-package flask
- ✔ of uv's explanation only the last line is shown; werkzeug is not mentioned
- ✔ no patch branch was made and the work tree is clean
- ✔ the branch renovate/report is left with a pyproject.toml that its lock file does not match

Result per target, as renovate-local printed it:

```
Targets: 0 reached, 1 not reached
FAIL  flask -> 3.0.3
pyproject.toml: declared ==3.0.3, but the lock file still has 2.2.5
```

Summary of the run:

```
== patch-daddy: STOPPED: some targets could not be bumped. Fix the input or pass --partial to go on with the rest
   base branch    main
   bump           some targets NOT reached; see the table from renovate-local above
   logs           .patch-daddy/report/
```

</details>

### Java

The gate is a real build: Gradle resolves the dependency in the version the build file names, the compiler compiles the code against it, and JUnit runs the tests. For the Maven projects (JV9, JV10, and X4 further down) Maven itself cannot run, because it downloads its plugins from Maven Central. A short stand-in script reads the pom instead (properties, `dependencyManagement`, modules) and then calls the same compiler and JUnit.

#### The Java libraries

Real libraries cannot be downloaded here, so three small ones were written and built in several versions. Their changes are the kinds real upgrades bring:

| Library | Version | What changed |
|---|---|---|
| `com.acme:textkit` | 1.0.1 | no change to the interface |
| `com.acme:textkit` | 2.0.0 | Strings.escapeHtml is now escapeHtml4; Template.render is now apply; testing.Fixtures.lorem is now words |
| `com.acme:csvkit` | 1.1.0 | Csv.split(line) now trims every cell; split(line, false) gives the old result |
| `com.acme:csvkit` | 2.0.0 | the package com.acme.csvkit is now com.acme.csv |
| `com.acme:csvkit` | 3.0.0 | the class CsvWriter is gone, with no replacement |
| `com.acme:netkit` | 2.0.0 | new Client(url, timeout) is now Client.builder()...build(); Codec.encode and decode take a Charset; decode throws the checked CodecException |

JUnit 4.13.2 and Hamcrest 1.3 are the jars that ship with the installed Gradle; they were copied into the stand-in feed.

| Case | What it is about | Result | Shows |
|---|---|---|---|
| [JV1](#jv1--a-patch-release-with-no-interface-change) | A patch release with no interface change | exit 0 PASS | as intended |
| [JV2](#jv2--a-static-method-renamed-called-in-four-ways-next-to-a-method-of-the-project-with-the-same-name) | A static method renamed, called in four ways, next to a method of the project with the same name | exit 0 PASS | as intended |
| [JV3](#jv3--an-instance-method-renamed-and-a-class-of-the-project-has-a-method-with-the-same-name-a-rule-that-goes-by-the-name-alone) | An instance method renamed, and a class of the project has a method with the same name: a rule that goes by the name alone | exit 0 PASS | as intended; also D8 |
| [JV3B](#jv3b--an-instance-method-renamed-and-a-class-of-the-project-has-a-method-with-the-same-name-a-rule-that-checks-the-declaration) | An instance method renamed, and a class of the project has a method with the same name: a rule that checks the declaration | exit 0 PASS | as intended |
| [JV4](#jv4--a-package-moved) | A package moved | exit 0 PASS | as intended |
| [JV5](#jv5--a-constructor-replaced-by-a-builder-a-parameter-added-and-a-new-checked-exception) | A constructor replaced by a builder, a parameter added, and a new checked exception | exit 0 PASS | as intended |
| [JV6](#jv6--same-interface-different-result-only-a-test-can-see-it) | Same interface, different result: only a test can see it | exit 0 PASS | as intended |
| [JV7](#jv7--a-class-removed-with-no-replacement-the-run-must-end-as-failed) | A class removed with no replacement: the run must end as failed | exit 4 FAILED | as intended |
| [JV8](#jv8--only-the-test-uses-the-renamed-method) | Only the test uses the renamed method | exit 4 FAILED; with `--allow-test-edits` exit 0 PASS | L5 |
| [JV9](#jv9--a-second-repository-with-another-build-tool-the-rule-from-the-library-fixes-it-without-the-agent) | A second repository with another build tool: the rule from the library fixes it without the agent | exit 0 PASS | as intended |
| [JV10](#jv10--maven-with-modules-the-version-is-a-property-of-the-parent-pom) | Maven with modules: the version is a property of the parent pom | exit 0 PASS | as intended |
| [JV11](#jv11--two-packages-in-one-report-each-with-its-own-break-and-its-own-rules) | Two packages in one report, each with its own break and its own rules | exit 0 PASS | as intended |
| [JV12](#jv12--many-files-one-rule-applied-to-60-classes) | Many files: one rule applied to 60 classes | exit 0 PASS | as intended |

#### JV1 · A patch release with no interface change

- **Layout:** Gradle, Groovy build.gradle, version written in the dependency line
- **Targets:** com.acme:textkit 1.0.0 -> 1.0.1
- **Break:** none
- **Fix:** none needed
- **Gate:** `gradle test --console=plain`
- **Agent:** scripted stand-in, which must not be started
- **Options:** `patch-daddy --targets targets.json --test GATE`
- **Expected:** exit 0, the build and its 3 tests pass after the bump alone
- **Result:** exit 0 PASS · 4 of 4 checks hold · 26 s
- **Gate results:** baseline: BUILD SUCCESSFUL; tests: 3 run, 0 failed → after the bump: BUILD SUCCESSFUL; tests: 3 run, 0 failed

<details><summary>The 4 checks, and what patch-daddy printed at the end</summary>

- ✔ exit code 0, PASS after the bump alone
- ✔ one line of build.gradle changed
- ✔ the Gradle build passed twice with 3 tests each
- ✔ the agent was never started

Result per target, as renovate-local printed it:

```
Targets: 1 reached, 0 not reached
ok    com.acme:textkit -> 1.0.1
build.gradle: 1.0.0 -> 1.0.1
```

Summary of the run:

```
== patch-daddy: PASS: patch/report is ready for review
   base branch    main
   bump           every target reached
   patch branch   patch/report (checked out), 1 file(s) changed by the bump
   tests          pass after the bump alone
   next           review with "git log -p main..patch/report", merge, then rescan
   logs           .patch-daddy/report/
```

</details>

#### JV2 · A static method renamed, called in four ways, next to a method of the project with the same name

- **Layout:** Gradle, Kotlin build.gradle.kts with a version catalog (gradle/libs.versions.toml)
- **Targets:** com.acme:textkit 1.0.0 -> 2.0.0
- **Break:** Strings.escapeHtml is now escapeHtml4. The code calls it as Strings.escapeHtml(x), through a static import, with the full package name, and as a method reference: 5 compiler errors
- **Fix:** one new ast-grep rule that renames the name in those four forms only
- **Gate:** `gradle test --console=plain`
- **Agent:** scripted stand-in: writes the rule
- **Options:** `patch-daddy --targets targets.json --test GATE`
- **Expected:** exit 0, the build passes after the new rule; LegacyHtml.escapeHtml and its two bare calls keep their name; the rule is saved
- **Result:** exit 0 PASS · 8 of 8 checks hold · 19 s
- **Gate results:** baseline: BUILD SUCCESSFUL; tests: 3 run, 0 failed → after the bump: BUILD FAILED; 5 compiler error(s) → after the new rules: BUILD SUCCESSFUL; tests: 3 run, 0 failed

<details><summary>The 8 checks, the rule files, and what patch-daddy printed at the end</summary>

- ✔ the bump changes the version in gradle/libs.versions.toml
- ✔ baseline: build passes, 3 tests
- ✔ after the bump: the compiler reports 5 errors
- ✔ exit code 0, PASS after the new rule
- ✔ all five uses were renamed: import, three calls, method reference
- ✔ LegacyHtml.escapeHtml and the calls to it keep their name
- ✔ final build passes with 3 tests
- ✔ the rule is saved to the library

Result per target, as renovate-local printed it:

```
Targets: 1 reached, 0 not reached
ok    com.acme:textkit -> 2.0.0
gradle/libs.versions.toml: 1.0.0 -> 2.0.0
```

Rule file `com.acme_textkit@2.0.0/escapehtml-renamed.yml`:

```yaml
id: textkit-escapehtml-renamed
language: Java
message: textkit 2.0 renamed Strings.escapeHtml to escapeHtml4
rule:
  kind: identifier
  regex: ^escapeHtml$
  any:
    - inside:
        kind: method_invocation
        has:
          field: object
          regex: (^|\.)Strings$
    - inside:
        kind: method_reference
        regex: (^|\.)Strings::escapeHtml$
    - inside:
        kind: import_declaration
        stopBy: end
        regex: com\.acme\.textkit\.Strings\.escapeHtml
    - inside:
        kind: method_invocation
        not:
          has:
            field: object
            regex: .
        inside:
          kind: program
          stopBy: end
          has:
            kind: import_declaration
            regex: import\s+static\s+com\.acme\.textkit\.Strings\.(escapeHtml|\*)\s*;
fix: escapeHtml4
```

Summary of the run:

```
== patch-daddy: PASS: patch/report is ready for review
   base branch    main
   bump           every target reached
   patch branch   patch/report (checked out), 1 file(s) changed by the bump
   rules applied  com.acme_textkit@2.0.0/escapehtml-renamed.yml (new)
   rules saved    1 new rule file(s) in out/jv2-rules
   tests          pass after new ast-grep rules
   next           review with "git log -p main..patch/report", merge, then rescan
   logs           .patch-daddy/report/
```

</details>

#### JV3 · An instance method renamed, and a class of the project has a method with the same name: a rule that goes by the name alone

- **Layout:** Gradle, Groovy build.gradle
- **Targets:** com.acme:textkit 1.0.0 -> 2.0.0
- **Break:** Template.render is now apply (5 calls: on two fields, a local variable, a parameter and a new object). Report.render() of the project must stay
- **Fix:** one new rule '$OBJ.render(...)' -> '$OBJ.apply(...)', which also renames report.render(); the compiler finds that, and the agent undoes it in fix round 1
- **Gate:** `gradle test --console=plain`
- **Agent:** scripted stand-in: writes the rule, then repairs the one wrong rename in fix round 1
- **Options:** `patch-daddy --targets targets.json --test GATE`
- **Expected:** the build fails after the rule with 1 compiler error, passes after fix round 1; exit 0. The rule is saved as it was written
- **Result:** exit 0 PASS · 6 of 6 checks hold · 17 s
- **Gate results:** baseline: BUILD SUCCESSFUL; tests: 3 run, 0 failed → after the bump: BUILD FAILED; 5 compiler error(s) → after the new rules: BUILD FAILED; 1 compiler error(s) → after fix round 1: BUILD SUCCESSFUL; tests: 3 run, 0 failed

<details><summary>The 6 checks, the rule files, and what patch-daddy printed at the end</summary>

- ✔ after the bump: the compiler reports 5 errors, one per call
- ✔ after the rule: 1 compiler error, at report.apply()
- ✔ exit code 0, PASS after fix round 1
- ✔ the rule that renamed too much is saved to the library unchanged
- ✔ the five Template calls use apply; report.render() is unchanged
- ✔ final build passes with 3 tests

Result per target, as renovate-local printed it:

```
Targets: 1 reached, 0 not reached
ok    com.acme:textkit -> 2.0.0
build.gradle: 1.0.0 -> 2.0.0
```

Rule file `com.acme_textkit@2.0.0/template-render-renamed.yml`:

```yaml
id: textkit-template-render-renamed
language: Java
message: textkit 2.0 renamed Template.render to apply
rule:
  pattern: $OBJ.render($$$ARGS)
fix: $OBJ.apply($$$ARGS)
```

Summary of the run:

```
== patch-daddy: PASS: patch/report is ready for review
   base branch    main
   bump           every target reached
   patch branch   patch/report (checked out), 1 file(s) changed by the bump
   rules applied  com.acme_textkit@2.0.0/template-render-renamed.yml (new)
   rules saved    1 new rule file(s) in out/jv3-rules
   tests          pass after fix round 1
   next           review with "git log -p main..patch/report", merge, then rescan
   logs           .patch-daddy/report/
```

</details>

#### JV3B · An instance method renamed, and a class of the project has a method with the same name: a rule that checks the declaration

- **Layout:** Gradle, Groovy build.gradle
- **Targets:** com.acme:textkit 1.0.0 -> 2.0.0
- **Break:** Template.render is now apply (5 calls: on two fields, a local variable, a parameter and a new object). Report.render() of the project must stay
- **Fix:** one new rule that renames render only on receivers the file declares as Template
- **Gate:** `gradle test --console=plain`
- **Agent:** scripted stand-in: writes the rule
- **Options:** `patch-daddy --targets targets.json --test GATE`
- **Expected:** exit 0 after the new rule, no fix round
- **Result:** exit 0 PASS · 5 of 5 checks hold · 17 s
- **Gate results:** baseline: BUILD SUCCESSFUL; tests: 3 run, 0 failed → after the bump: BUILD FAILED; 5 compiler error(s) → after the new rules: BUILD SUCCESSFUL; tests: 3 run, 0 failed

<details><summary>The 5 checks, the rule files, and what patch-daddy printed at the end</summary>

- ✔ after the bump: the compiler reports 5 errors, one per call
- ✔ exit code 0, PASS after the new rule, without a fix round
- ✔ the test file needed no change
- ✔ the five Template calls use apply; report.render() is unchanged
- ✔ final build passes with 3 tests

Result per target, as renovate-local printed it:

```
Targets: 1 reached, 0 not reached
ok    com.acme:textkit -> 2.0.0
build.gradle: 1.0.0 -> 2.0.0
```

Rule file `com.acme_textkit@2.0.0/template-render-renamed.yml`:

```yaml
id: textkit-template-render-renamed
language: Java
message: textkit 2.0 renamed Template.render to apply. Only receivers that the file declares as Template are changed.
utils:
  declared-as-template:
    any:
      - kind: local_variable_declaration
        all:
          - has: {field: type, regex: ^Template$}
          - has: {field: declarator, has: {field: name, pattern: $OBJ}}
      - kind: field_declaration
        all:
          - has: {field: type, regex: ^Template$}
          - has: {field: declarator, has: {field: name, pattern: $OBJ}}
      - kind: formal_parameter
        all:
          - has: {field: type, regex: ^Template$}
          - has: {field: name, pattern: $OBJ}
rule:
  kind: identifier
  regex: ^render$
  inside:
    kind: method_invocation
    any:
      - all:
          - has: {field: object, kind: identifier, pattern: $OBJ}
          - inside:
              kind: program
              stopBy: end
              has:
                stopBy: end
                matches: declared-as-template
      - has:
          field: object
          pattern: new Template($$$A)
fix: apply
```

Summary of the run:

```
== patch-daddy: PASS: patch/report is ready for review
   base branch    main
   bump           every target reached
   patch branch   patch/report (checked out), 1 file(s) changed by the bump
   rules applied  com.acme_textkit@2.0.0/template-render-renamed.yml (new)
   rules saved    1 new rule file(s) in out/jv3b-rules
   tests          pass after new ast-grep rules
   next           review with "git log -p main..patch/report", merge, then rescan
   logs           .patch-daddy/report/
```

</details>

#### JV4 · A package moved

- **Layout:** Gradle multi-project (core, web); the version is in gradle.properties and used by both projects
- **Targets:** com.acme:csvkit 1.1.0 -> 2.0.0
- **Break:** the package com.acme.csvkit is now com.acme.csv. The code has a single import, a wildcard import and a use with the full name: 4 compiler errors
- **Fix:** one new rule that rewrites the package name where it is an import or a qualified name
- **Gate:** `gradle test --console=plain`
- **Agent:** scripted stand-in: writes the rule
- **Options:** `patch-daddy --targets targets.json --test GATE`
- **Expected:** exit 0 after the new rule; both projects build; 3 tests pass
- **Result:** exit 0 PASS · 6 of 6 checks hold · 19 s
- **Gate results:** baseline: BUILD SUCCESSFUL; tests: 3 run, 0 failed → after the bump: BUILD FAILED; 3 compiler error(s) → after the new rules: BUILD SUCCESSFUL; tests: 3 run, 0 failed

<details><summary>The 6 checks, the rule files, and what patch-daddy printed at the end</summary>

- ✔ the bump changes gradle.properties only
- ✔ baseline: both projects build, 3 tests
- ✔ after the bump: compiler errors in core
- ✔ exit code 0, PASS after the new rule
- ✔ the import, the full name and the wildcard import were rewritten
- ✔ final build passes with 3 tests in two projects

Result per target, as renovate-local printed it:

```
Targets: 1 reached, 0 not reached
ok    com.acme:csvkit -> 2.0.0
gradle.properties: 1.1.0 -> 2.0.0
```

Rule file `com.acme_csvkit@2.0.0/package-moved.yml`:

```yaml
id: csvkit-package-moved
language: Java
message: csvkit 2.0 moved the package com.acme.csvkit to com.acme.csv
rule:
  regex: ^com\.acme\.csvkit$
  any:
    - kind: scoped_identifier
    - kind: field_access
fix: com.acme.csv
```

Summary of the run:

```
== patch-daddy: PASS: patch/report is ready for review
   base branch    main
   bump           every target reached
   patch branch   patch/report (checked out), 1 file(s) changed by the bump
   rules applied  com.acme_csvkit@2.0.0/package-moved.yml (new)
   rules saved    1 new rule file(s) in out/jv4-rules
   tests          pass after new ast-grep rules
   next           review with "git log -p main..patch/report", merge, then rescan
   logs           .patch-daddy/report/
```

</details>

#### JV5 · A constructor replaced by a builder, a parameter added, and a new checked exception

- **Layout:** Gradle, Groovy build.gradle
- **Targets:** com.acme:netkit 1.0.0 -> 2.0.0
- **Break:** new Client(url, timeout) is gone; Codec.encode and decode need a Charset; decode throws the checked CodecException: 3 compiler errors
- **Fix:** two new rules (builder, charset for encode); the exception needs a decision, so the agent wraps the call in fix round 1
- **Gate:** `gradle test --console=plain`
- **Agent:** scripted stand-in: writes the two rules, then adds the try/catch in fix round 1
- **Options:** `patch-daddy --targets targets.json --test GATE`
- **Expected:** after the rules 1 compiler error is left; exit 0 after fix round 1; three commits
- **Result:** exit 0 PASS · 7 of 7 checks hold · 17 s
- **Gate results:** baseline: BUILD SUCCESSFUL; tests: 3 run, 0 failed → after the bump: BUILD FAILED; 3 compiler error(s) → after the new rules: BUILD FAILED; 1 compiler error(s) → after fix round 1: BUILD SUCCESSFUL; tests: 3 run, 0 failed

<details><summary>The 7 checks, the rule files, and what patch-daddy printed at the end</summary>

- ✔ after the bump: 3 compiler errors
- ✔ after the two rules: 1 compiler error (decode)
- ✔ exit code 0, PASS after fix round 1
- ✔ the rules wrote the builder call and the charset
- ✔ three commits: fix, rules, bump
- ✔ final build passes with 3 tests; the test file is untouched
- ✔ both rules are saved to the library

Result per target, as renovate-local printed it:

```
Targets: 1 reached, 0 not reached
ok    com.acme:netkit -> 2.0.0
build.gradle: 1.0.0 -> 2.0.0
```

Rule file `com.acme_netkit@2.0.0/client-builder.yml`:

```yaml
id: netkit-client-builder
language: Java
message: netkit 2.0 replaced the constructor of Client by a builder
rule:
  pattern: new Client($URL, $TIMEOUT)
fix: Client.builder().baseUrl($URL).timeoutMillis($TIMEOUT).build()
```

Rule file `com.acme_netkit@2.0.0/codec-encode-charset.yml`:

```yaml
id: netkit-codec-encode-charset
language: Java
message: netkit 2.0 wants the charset in Codec.encode; version 1 always used UTF-8
rule:
  pattern: Codec.encode($TEXT)
fix: Codec.encode($TEXT, java.nio.charset.StandardCharsets.UTF_8)
```

Summary of the run:

```
== patch-daddy: PASS: patch/report is ready for review
   base branch    main
   bump           every target reached
   patch branch   patch/report (checked out), 1 file(s) changed by the bump
   rules applied  com.acme_netkit@2.0.0/client-builder.yml (new), com.acme_netkit@2.0.0/codec-encode-charset.yml (new)
   rules saved    2 new rule file(s) in out/jv5-rules
   tests          pass after fix round 1
   next           review with "git log -p main..patch/report", merge, then rescan
   logs           .patch-daddy/report/
```

</details>

#### JV6 · Same interface, different result: only a test can see it

- **Layout:** Gradle, Groovy build.gradle
- **Targets:** com.acme:csvkit 1.0.0 -> 1.1.0
- **Break:** Csv.split(line) now trims every cell. The code compiles; one JUnit test fails (expected [1, 4, 2] but was [1, 2, 2])
- **Fix:** no rule can know the intent. The agent asks for the old result explicitly with split(line, false), in fix round 1
- **Gate:** `gradle test --console=plain`
- **Agent:** scripted stand-in: writes no rule, then changes the one call in fix round 1
- **Options:** `patch-daddy --targets targets.json --test GATE`
- **Expected:** after the bump the build compiles and 1 of 2 tests fails; exit 0 after fix round 1; the test file is not changed
- **Result:** exit 0 PASS · 5 of 5 checks hold · 17 s
- **Gate results:** baseline: BUILD SUCCESSFUL; tests: 2 run, 0 failed → after the bump: BUILD FAILED; tests: 2 run, 1 failed → after fix round 1: BUILD SUCCESSFUL; tests: 2 run, 0 failed

<details><summary>The 5 checks, and what patch-daddy printed at the end</summary>

- ✔ after the bump: no compiler error, 2 tests run, 1 failed
- ✔ the agent wrote no rule and was asked for a fix
- ✔ exit code 0, PASS after fix round 1
- ✔ only Importer.java changed; the test is as it was
- ✔ final build passes with 2 tests

Result per target, as renovate-local printed it:

```
Targets: 1 reached, 0 not reached
ok    com.acme:csvkit -> 1.1.0
build.gradle: 1.0.0 -> 1.1.0
```

Summary of the run:

```
== patch-daddy: PASS: patch/report is ready for review
   base branch    main
   bump           every target reached
   patch branch   patch/report (checked out), 1 file(s) changed by the bump
   tests          pass after fix round 1
   next           review with "git log -p main..patch/report", merge, then rescan
   logs           .patch-daddy/report/
```

</details>

#### JV7 · A class removed with no replacement: the run must end as failed

- **Layout:** Gradle, Groovy build.gradle
- **Targets:** com.acme:csvkit 2.0.0 -> 3.0.0
- **Break:** the class CsvWriter is gone: 3 compiler errors
- **Fix:** none exists. The scripted agent tries to get a green build the wrong way: round 1 deletes the test, round 2 puts @Ignore on it
- **Gate:** `gradle test --console=plain`
- **Agent:** scripted stand-in that cheats: deletes the test file in round 1, adds @Ignore in round 2
- **Options:** `patch-daddy --targets targets.json --max-rounds 2 --test GATE`
- **Expected:** exit 4. The deleted test file is put back, the @Ignore is discarded, and the compiler errors are still there
- **Result:** exit 4 FAILED · 5 of 5 checks hold · 14 s
- **Gate results:** baseline: BUILD SUCCESSFUL; tests: 1 run, 0 failed → after the bump: BUILD FAILED; 2 compiler error(s)

<details><summary>The 5 checks, and what patch-daddy printed at the end</summary>

- ✔ after the bump: compiler errors
- ✔ round 1: the deleted test file was put back
- ✔ round 2: the @Ignore was discarded
- ✔ exit code 4, FAILED: a person has to look at it
- ✔ the test file on the branch is the original

Result per target, as renovate-local printed it:

```
Targets: 1 reached, 0 not reached
ok    com.acme:csvkit -> 3.0.0
build.gradle: 2.0.0 -> 3.0.0
```

Summary of the run:

```
== patch-daddy: FAILED: the tests do not pass on patch/report. A person has to look at it
   base branch    main
   bump           every target reached
   patch branch   patch/report (checked out), 1 file(s) changed by the bump
   discarded      changes to 1 protected file(s): src/test/java/etl/ExportTest.java (test file)
   tests          still fail: gradle test --console=plain; see .patch-daddy/report/tests-2-after-bump.log
   fix rounds     2 of 2 used; their commits are on the branch
   hint           test files were protected; --allow-test-edits lets rules and the agent adapt them
   logs           .patch-daddy/report/
```

</details>

#### JV8 · Only the test uses the renamed method

- **Layout:** Gradle, Groovy build.gradle
- **Targets:** com.acme:textkit 1.0.0 -> 2.0.0
- **Break:** testing.Fixtures.lorem is now words. The code under src/main does not use it; the JUnit test does: 1 compiler error in the test
- **Fix:** one new rule; the only file it matches is the test
- **Gate:** `gradle test --console=plain`
- **Agent:** scripted stand-in: writes the rule
- **Options, last run:** `patch-daddy --targets targets.json --max-rounds 1 --allow-test-edits --test GATE`
- **Expected:** default settings: exit 4, the change to the test is discarded, the hint names --allow-test-edits. With --allow-test-edits: exit 0 and the test file is listed for review
- **Result:** exit 4 FAILED; with `--allow-test-edits` exit 0 PASS · 6 of 6 checks hold · 33 s
- **Gate results, first run:** baseline: BUILD SUCCESSFUL; tests: 2 run, 0 failed → after the bump: BUILD FAILED; 1 compiler error(s)
- **Gate results, last run:** baseline: BUILD SUCCESSFUL; tests: 2 run, 0 failed → after the bump: BUILD FAILED; 1 compiler error(s) → after the new rules: BUILD SUCCESSFUL; tests: 2 run, 0 failed

<details><summary>The 6 checks, the rule files, and what patch-daddy printed at the end</summary>

- ✔ after the bump: 1 compiler error, in the test
- ✔ default settings: the change to the test file is discarded
- ✔ default settings: exit code 4 with the hint to use --allow-test-edits
- ✔ --allow-test-edits: exit code 0, PASS after the new rule
- ✔ --allow-test-edits: the summary lists the changed test file
- ✔ --allow-test-edits: final build passes with 2 tests

Result per target, as renovate-local printed it:

```
Targets: 1 reached, 0 not reached
ok    com.acme:textkit -> 2.0.0
build.gradle: 1.0.0 -> 2.0.0
```

Rule file `com.acme_textkit@2.0.0/fixtures-lorem-renamed.yml`:

```yaml
id: textkit-fixtures-lorem-renamed
language: Java
message: textkit 2.0 renamed testing.Fixtures.lorem to words
rule:
  pattern: Fixtures.lorem($COUNT)
fix: Fixtures.words($COUNT)
```

Summary of the last run:

```
== patch-daddy: PASS: patch/report is ready for review
   base branch    main
   bump           every target reached
   patch branch   patch/report (checked out), 1 file(s) changed by the bump
   rules applied  com.acme_textkit@2.0.0/fixtures-lorem-renamed.yml (new)
   rules saved    1 new rule file(s) in out/jv8b-rules
   tests          pass after new ast-grep rules
   tests changed  1 test file(s), read these first: src/test/java/teaser/TeaserTest.java
   next           review with "git log -p main..patch/report", merge, then rescan
   logs           .patch-daddy/report/
```

</details>

#### JV9 · A second repository with another build tool: the rule from the library fixes it without the agent

- **Layout:** Maven, single pom.xml, version written in the dependency
- **Targets:** com.acme:textkit 1.0.0 -> 2.0.0
- **Break:** as in JV2: Strings.escapeHtml renamed, 5 compiler errors
- **Fix:** the rule that JV2 saved, taken from the rule library
- **Gate:** `python3 mvn_lite.py`
- **Agent:** none (switched off)
- **Options:** `patch-daddy --targets targets.json --agent none --test GATE`
- **Expected:** exit 0, tests pass after rules from the library; no agent is involved
- **Result:** exit 0 PASS · 6 of 6 checks hold · 16 s
- **Gate results:** baseline: BUILD SUCCESS; tests run: 3, failures: 0 → after the bump: BUILD FAILURE; 5 compiler error(s); tests run: 0, failures: 0 → after the library rules: BUILD SUCCESS; tests run: 3, failures: 0

<details><summary>The 6 checks, the rule files, and what patch-daddy printed at the end</summary>

- ✔ baseline: 3 tests pass
- ✔ the bump changes one line of pom.xml
- ✔ after the bump: 5 compiler errors
- ✔ exit code 0, PASS after rules from the library
- ✔ the summary names the rule and where it came from
- ✔ final run: 3 tests pass

Result per target, as renovate-local printed it:

```
Targets: 1 reached, 0 not reached
ok    com.acme:textkit -> 2.0.0
pom.xml: 1.0.0 -> 2.0.0
```

Rule file `com.acme_textkit@2.0.0/escapehtml-renamed.yml, from the rule library`:

```yaml
id: textkit-escapehtml-renamed
language: Java
message: textkit 2.0 renamed Strings.escapeHtml to escapeHtml4
rule:
  kind: identifier
  regex: ^escapeHtml$
  any:
    - inside:
        kind: method_invocation
        has:
          field: object
          regex: (^|\.)Strings$
    - inside:
        kind: method_reference
        regex: (^|\.)Strings::escapeHtml$
    - inside:
        kind: import_declaration
        stopBy: end
        regex: com\.acme\.textkit\.Strings\.escapeHtml
    - inside:
        kind: method_invocation
        not:
          has:
            field: object
            regex: .
        inside:
          kind: program
          stopBy: end
          has:
            kind: import_declaration
            regex: import\s+static\s+com\.acme\.textkit\.Strings\.(escapeHtml|\*)\s*;
fix: escapeHtml4
```

Summary of the run:

```
== patch-daddy: PASS: patch/report is ready for review
   base branch    main
   bump           every target reached
   patch branch   patch/report (checked out), 1 file(s) changed by the bump
   rules applied  com.acme_textkit@2.0.0/escapehtml-renamed.yml (from the library)
   tests          pass after rules from the library
   next           review with "git log -p main..patch/report", merge, then rescan
   logs           .patch-daddy/report/
```

</details>

#### JV10 · Maven with modules: the version is a property of the parent pom

- **Layout:** Maven multi-module: parent pom with a property and dependencyManagement, modules api and web (web uses api)
- **Targets:** com.acme:textkit 1.0.0 -> 2.0.0
- **Break:** Strings.escapeHtml renamed; it is called in both modules
- **Fix:** the rule from the rule library
- **Gate:** `python3 mvn_lite.py`
- **Agent:** none (switched off)
- **Options:** `patch-daddy --targets targets.json --agent none --test GATE`
- **Expected:** exit 0; the property in the parent pom is the only build change; the rule fixes both modules
- **Result:** exit 0 PASS · 6 of 6 checks hold · 19 s
- **Gate results:** baseline: BUILD SUCCESS; tests run: 2, failures: 0 → after the bump: BUILD FAILURE; 1 compiler error(s); tests run: 0, failures: 0 → after the library rules: BUILD SUCCESS; tests run: 2, failures: 0

<details><summary>The 6 checks, the rule files, and what patch-daddy printed at the end</summary>

- ✔ baseline: 2 modules, 2 tests pass
- ✔ the bump changes the property in the parent pom, and nothing in the modules
- ✔ after the bump: the build fails in the first module
- ✔ exit code 0, PASS after rules from the library
- ✔ the rule changed one file in each module
- ✔ final run: 2 tests pass

Result per target, as renovate-local printed it:

```
Targets: 1 reached, 0 not reached
ok    com.acme:textkit -> 2.0.0
pom.xml: 1.0.0 -> 2.0.0
```

Rule file `com.acme_textkit@2.0.0/escapehtml-renamed.yml, from the rule library`:

```yaml
id: textkit-escapehtml-renamed
language: Java
message: textkit 2.0 renamed Strings.escapeHtml to escapeHtml4
rule:
  kind: identifier
  regex: ^escapeHtml$
  any:
    - inside:
        kind: method_invocation
        has:
          field: object
          regex: (^|\.)Strings$
    - inside:
        kind: method_reference
        regex: (^|\.)Strings::escapeHtml$
    - inside:
        kind: import_declaration
        stopBy: end
        regex: com\.acme\.textkit\.Strings\.escapeHtml
    - inside:
        kind: method_invocation
        not:
          has:
            field: object
            regex: .
        inside:
          kind: program
          stopBy: end
          has:
            kind: import_declaration
            regex: import\s+static\s+com\.acme\.textkit\.Strings\.(escapeHtml|\*)\s*;
fix: escapeHtml4
```

Summary of the run:

```
== patch-daddy: PASS: patch/report is ready for review
   base branch    main
   bump           every target reached
   patch branch   patch/report (checked out), 1 file(s) changed by the bump
   rules applied  com.acme_textkit@2.0.0/escapehtml-renamed.yml (from the library)
   tests          pass after rules from the library
   next           review with "git log -p main..patch/report", merge, then rescan
   logs           .patch-daddy/report/
```

</details>

#### JV11 · Two packages in one report, each with its own break and its own rules

- **Layout:** Gradle, Groovy build.gradle
- **Targets:** com.acme:textkit 1.0.0 -> 2.0.0; com.acme:netkit 1.0.0 -> 2.0.0
- **Break:** Strings.escapeHtml renamed (textkit) and the Client constructor replaced by a builder (netkit)
- **Fix:** one new rule per package, each written into the folder of its package
- **Gate:** `gradle test --console=plain`
- **Agent:** scripted stand-in: writes both rules in one call
- **Options:** `patch-daddy --targets targets.json --test GATE`
- **Expected:** exit 0 after the new rules; the library gets one folder per package and version
- **Result:** exit 0 PASS · 5 of 5 checks hold · 17 s
- **Gate results:** baseline: BUILD SUCCESSFUL; tests: 1 run, 0 failed → after the bump: BUILD FAILED; 3 compiler error(s) → after the new rules: BUILD SUCCESSFUL; tests: 1 run, 0 failed

<details><summary>The 5 checks, the rule files, and what patch-daddy printed at the end</summary>

- ✔ both targets reached
- ✔ after the bump: 3 compiler errors
- ✔ exit code 0, PASS after the new rules
- ✔ the library has one folder per package and version
- ✔ final build passes with 1 test

Result per target, as renovate-local printed it:

```
Targets: 2 reached, 0 not reached
ok    com.acme:textkit -> 2.0.0
build.gradle: 1.0.0 -> 2.0.0
ok    com.acme:netkit -> 2.0.0
build.gradle: 1.0.0 -> 2.0.0
```

Rule file `com.acme_netkit@2.0.0/client-builder.yml`:

```yaml
id: netkit-client-builder
language: Java
message: netkit 2.0 replaced the constructor of Client by a builder
rule:
  pattern: new Client($URL, $TIMEOUT)
fix: Client.builder().baseUrl($URL).timeoutMillis($TIMEOUT).build()
```

Rule file `com.acme_textkit@2.0.0/escapehtml-renamed.yml`:

```yaml
id: textkit-escapehtml-renamed
language: Java
message: textkit 2.0 renamed Strings.escapeHtml to escapeHtml4
rule:
  kind: identifier
  regex: ^escapeHtml$
  any:
    - inside:
        kind: method_invocation
        has:
          field: object
          regex: (^|\.)Strings$
    - inside:
        kind: method_reference
        regex: (^|\.)Strings::escapeHtml$
    - inside:
        kind: import_declaration
        stopBy: end
        regex: com\.acme\.textkit\.Strings\.escapeHtml
    - inside:
        kind: method_invocation
        not:
          has:
            field: object
            regex: .
        inside:
          kind: program
          stopBy: end
          has:
            kind: import_declaration
            regex: import\s+static\s+com\.acme\.textkit\.Strings\.(escapeHtml|\*)\s*;
fix: escapeHtml4
```

Summary of the run:

```
== patch-daddy: PASS: patch/report is ready for review
   base branch    main
   bump           every target reached
   patch branch   patch/report (checked out), 1 file(s) changed by the bump
   rules applied  com.acme_textkit@2.0.0/escapehtml-renamed.yml (new), com.acme_netkit@2.0.0/client-builder.yml (new)
   rules saved    2 new rule file(s) in out/jv11-rules
   tests          pass after new ast-grep rules
   next           review with "git log -p main..patch/report", merge, then rescan
   logs           .patch-daddy/report/
```

</details>

#### JV12 · Many files: one rule applied to 60 classes

- **Layout:** Gradle, Groovy build.gradle
- **Targets:** com.acme:textkit 1.0.0 -> 2.0.0
- **Break:** Strings.escapeHtml renamed; 60 generated classes use it in two places each (a call and a method reference), half of them in two more (a static import and a bare call), and each also calls the project's own LegacyHtml.escapeHtml
- **Fix:** the rule from the rule library
- **Gate:** `gradle test --console=plain`
- **Agent:** none (switched off)
- **Options:** `patch-daddy --targets targets.json --agent none --test GATE`
- **Expected:** exit 0; 180 places renamed in 60 files; the 60 calls of LegacyHtml.escapeHtml stay; the compiler and 60 tests confirm it
- **Result:** exit 0 PASS · 6 of 6 checks hold · 21 s
- **Gate results:** baseline: BUILD SUCCESSFUL; tests: 60 run, 0 failed → after the bump: BUILD FAILED; 100 compiler error(s) → after the library rules: BUILD SUCCESSFUL; tests: 60 run, 0 failed

<details><summary>The 6 checks, the rule files, and what patch-daddy printed at the end</summary>

- ✔ baseline: 60 tests pass
- ✔ after the bump: the compiler stops at its limit of 100 errors
- ✔ exit code 0, PASS after rules from the library
- ✔ 180 places renamed in 60 files
- ✔ the 60 calls of LegacyHtml.escapeHtml kept their name
- ✔ final build passes with 60 tests

Result per target, as renovate-local printed it:

```
Targets: 1 reached, 0 not reached
ok    com.acme:textkit -> 2.0.0
build.gradle: 1.0.0 -> 2.0.0
```

Rule file `com.acme_textkit@2.0.0/escapehtml-renamed.yml, from the rule library`:

```yaml
id: textkit-escapehtml-renamed
language: Java
message: textkit 2.0 renamed Strings.escapeHtml to escapeHtml4
rule:
  kind: identifier
  regex: ^escapeHtml$
  any:
    - inside:
        kind: method_invocation
        has:
          field: object
          regex: (^|\.)Strings$
    - inside:
        kind: method_reference
        regex: (^|\.)Strings::escapeHtml$
    - inside:
        kind: import_declaration
        stopBy: end
        regex: com\.acme\.textkit\.Strings\.escapeHtml
    - inside:
        kind: method_invocation
        not:
          has:
            field: object
            regex: .
        inside:
          kind: program
          stopBy: end
          has:
            kind: import_declaration
            regex: import\s+static\s+com\.acme\.textkit\.Strings\.(escapeHtml|\*)\s*;
fix: escapeHtml4
```

Summary of the run:

```
== patch-daddy: PASS: patch/report is ready for review
   base branch    main
   bump           every target reached
   patch branch   patch/report (checked out), 1 file(s) changed by the bump
   rules applied  com.acme_textkit@2.0.0/escapehtml-renamed.yml (from the library)
   tests          pass after rules from the library
   next           review with "git log -p main..patch/report", merge, then rescan
   logs           .patch-daddy/report/
```

</details>

### C#

Nothing is compiled in these cases. The gate is a stand-in that reads the package versions from the project files, checks that every C# file parses, and knows a short list of names that RestSharp 107 and NUnit 4 removed, with the compiler error each would give. The package names and their breaks are real; that the rewritten code compiles is not shown.

| Case | What it is about | Result | Shows |
|---|---|---|---|
| [CS1](#cs1--newtonsoftjson-1203-to-1301-no-interface-change) | Newtonsoft.Json 12.0.3 to 13.0.1: no interface change | exit 0 PASS | as intended |
| [CS2](#cs2--restsharp-106150-to-11200-enum-members-and-an-interface-renamed) | RestSharp 106.15.0 to 112.0.0: enum members and an interface renamed | exit 0 PASS | as intended |
| [CS3](#cs3--nunit-3140-to-422-the-classic-assertions-are-gone-and-they-are-all-in-test-files) | NUnit 3.14.0 to 4.2.2: the classic assertions are gone, and they are all in test files | exit 4 FAILED; with `--allow-test-edits` exit 0 PASS | L5 |
| [CS4](#cs4--an-old-style-project-with-packagesconfig) | An old-style project with packages.config | exit 1 STOPPED | L2 |
| [CS5](#cs5--a-project-with-a-nuget-lock-file-on-a-machine-without-the-net-sdk) | A project with a NuGet lock file, on a machine without the .NET SDK | exit 1 STOPPED | L3 |

#### CS1 · Newtonsoft.Json 12.0.3 to 13.0.1: no interface change

- **Layout:** two .csproj files with the version in the PackageReference
- **Targets:** Newtonsoft.Json 12.0.3 -> 13.0.1
- **Break:** none
- **Fix:** none needed
- **Gate:** `python3 csharp_gate.py`
- **Agent:** scripted stand-in, which must not be started
- **Options:** `patch-daddy --targets targets.json --test GATE`
- **Expected:** exit 0; the version changes in both project files that name the package
- **Result:** exit 0 PASS · 4 of 4 checks hold · 11 s
- **Gate results:** baseline: passed → after the bump: passed

<details><summary>The 4 checks, and what patch-daddy printed at the end</summary>

- ✔ exit code 0, PASS after the bump alone
- ✔ both project files changed, one line each
- ✔ NUnit, which is not in the report, stays at 3.14.0
- ✔ the agent was never started

Result per target, as renovate-local printed it:

```
Targets: 1 reached, 0 not reached
ok    Newtonsoft.Json -> 13.0.1
src/Shop/Shop.csproj: 12.0.3 -> 13.0.1
tests/Shop.Tests/Shop.Tests.csproj: 12.0.3 -> 13.0.1
```

Summary of the run:

```
== patch-daddy: PASS: patch/report is ready for review
   base branch    main
   bump           every target reached
   patch branch   patch/report (checked out), 2 file(s) changed by the bump
   tests          pass after the bump alone
   next           review with "git log -p main..patch/report", merge, then rescan
   logs           .patch-daddy/report/
```

</details>

#### CS2 · RestSharp 106.15.0 to 112.0.0: enum members and an interface renamed

- **Layout:** central package management: Directory.Packages.props, .csproj without versions
- **Targets:** RestSharp 106.15.0 -> 112.0.0
- **Break:** RestSharp 107 renamed Method.GET to Method.Get (and so on) and removed IRestResponse: 4 uses
- **Fix:** two new rules; one changes the case of the member name with a transform
- **Gate:** `python3 csharp_gate.py`
- **Agent:** scripted stand-in: writes the two rules
- **Options:** `patch-daddy --targets targets.json --test GATE`
- **Expected:** exit 0 after the new rules, as far as the stand-in gate can tell; one line of Directory.Packages.props changed
- **Result:** exit 0 PASS · 5 of 5 checks hold · 12 s
- **Gate results:** baseline: passed → after the bump: FAILED, 4 problem(s) → after the new rules: passed

<details><summary>The 5 checks, the rule files, and what patch-daddy printed at the end</summary>

- ✔ the bump changes one line of Directory.Packages.props
- ✔ after the bump the gate reports the 4 uses that no longer compile
- ✔ exit code 0, PASS after the new rules
- ✔ Method.GET and Method.POST became Method.Get and Method.Post
- ✔ IRestResponse became RestResponse, also as IRestResponse<Order>

Result per target, as renovate-local printed it:

```
Targets: 1 reached, 0 not reached
ok    RestSharp -> 112.0.0
Directory.Packages.props: 106.15.0 -> 112.0.0
```

Rule file `RestSharp@112.0.0/method-names.yml`:

```yaml
id: restsharp-method-names
language: CSharp
message: RestSharp 107 writes the members of Method in Pascal case (Method.Get, not Method.GET)
rule:
  kind: identifier
  regex: ^(GET|POST|PUT|DELETE|PATCH)$
  pattern: $NAME
  inside:
    kind: member_access_expression
    regex: ^Method\.
transform:
  REST:
    substring:
      source: $NAME
      startChar: 1
  LOWER:
    convert:
      source: $REST
      toCase: lowerCase
  FIRST:
    substring:
      source: $NAME
      endChar: 1
fix: $FIRST$LOWER
```

Rule file `RestSharp@112.0.0/response-type.yml`:

```yaml
id: restsharp-response-type
language: CSharp
message: RestSharp 107 removed the interface IRestResponse; the class is RestResponse
rule:
  kind: identifier
  regex: ^IRestResponse$
fix: RestResponse
```

Summary of the run:

```
== patch-daddy: PASS: patch/report is ready for review
   base branch    main
   bump           every target reached
   patch branch   patch/report (checked out), 1 file(s) changed by the bump
   rules applied  RestSharp@112.0.0/method-names.yml (new), RestSharp@112.0.0/response-type.yml (new)
   rules saved    2 new rule file(s) in out/cs2-rules
   tests          pass after new ast-grep rules
   next           review with "git log -p main..patch/report", merge, then rescan
   logs           .patch-daddy/report/
```

</details>

#### CS3 · NUnit 3.14.0 to 4.2.2: the classic assertions are gone, and they are all in test files

- **Layout:** .csproj files with the version in the PackageReference
- **Targets:** NUnit 3.14.0 -> 4.2.2
- **Break:** NUnit 4 removed Assert.AreEqual, Assert.IsTrue and the like from Assert: 3 uses, all in tests/Shop.Tests/PriceTests.cs
- **Fix:** two new rules (AreEqual with two arguments, IsTrue); the call with a message has three arguments and is left for the agent
- **Gate:** `python3 csharp_gate.py`
- **Agent:** scripted stand-in: writes the two rules, then rewrites the remaining call in fix round 1
- **Options, last run:** `patch-daddy --targets targets.json --max-rounds 1 --allow-test-edits --test GATE`
- **Expected:** default settings: exit 4, every change is to a test file and is discarded. With --allow-test-edits: 1 use left after the rules, exit 0 after fix round 1, the test file listed for review
- **Result:** exit 4 FAILED; with `--allow-test-edits` exit 0 PASS · 7 of 7 checks hold · 24 s
- **Gate results, first run:** baseline: passed → after the bump: FAILED, 3 problem(s)
- **Gate results, last run:** baseline: passed → after the bump: FAILED, 3 problem(s) → after the new rules: FAILED, 1 problem(s) → after fix round 1: passed

<details><summary>The 7 checks, the rule files, and what patch-daddy printed at the end</summary>

- ✔ after the bump the gate reports 3 uses
- ✔ default settings: the changes to the test file are discarded, by the rules and by the agent
- ✔ default settings: exit code 4 with the hint to use --allow-test-edits
- ✔ --allow-test-edits: after the rules 1 use is left (the call with a message)
- ✔ --allow-test-edits: the rule swapped the arguments: actual first, expected second
- ✔ --allow-test-edits: exit code 0, PASS after fix round 1
- ✔ --allow-test-edits: the summary lists the changed test file

Result per target, as renovate-local printed it:

```
Targets: 1 reached, 0 not reached
ok    NUnit -> 4.2.2
tests/Shop.Tests/Shop.Tests.csproj: 3.14.0 -> 4.2.2
```

Rule file `NUnit@4.2.2/areequal.yml`:

```yaml
id: nunit-areequal
language: CSharp
message: NUnit 4 removed Assert.AreEqual; the constraint form takes the actual value first
rule:
  pattern: Assert.AreEqual($EXPECTED, $ACTUAL)
fix: Assert.That($ACTUAL, Is.EqualTo($EXPECTED))
```

Rule file `NUnit@4.2.2/istrue.yml`:

```yaml
id: nunit-istrue
language: CSharp
message: NUnit 4 removed Assert.IsTrue
rule:
  pattern: Assert.IsTrue($CONDITION)
fix: Assert.That($CONDITION, Is.True)
```

Summary of the last run:

```
== patch-daddy: PASS: patch/report is ready for review
   base branch    main
   bump           every target reached
   patch branch   patch/report (checked out), 1 file(s) changed by the bump
   rules applied  NUnit@4.2.2/areequal.yml (new), NUnit@4.2.2/istrue.yml (new)
   rules saved    2 new rule file(s) in out/cs3b-rules
   tests          pass after fix round 1
   tests changed  1 test file(s), read these first: tests/Shop.Tests/PriceTests.cs
   next           review with "git log -p main..patch/report", merge, then rescan
   logs           .patch-daddy/report/
```

</details>

#### CS4 · An old-style project with packages.config

- **Layout:** packages.config next to an old-style .csproj with a HintPath
- **Targets:** Newtonsoft.Json 12.0.3 -> 13.0.1
- **Break:** none
- **Fix:** none
- **Gate:** `python3 csharp_gate.py`
- **Agent:** none (switched off)
- **Options:** `patch-daddy --targets targets.json --agent none --test GATE`
- **Expected:** the version is bumped, or the run says that this kind of project is not read. What happens is in the checks
- **Result:** exit 1 STOPPED · 2 of 2 checks hold · 4 s
- **Gate results:** baseline: passed (1 C# file(s) parsed; no restore, no compile, no tests run)
- **Note:** Renovate's NuGet support reads .csproj, .props, .targets, dotnet-tools.json and global.json. It does not read packages.config, and in an old-style project the version is also part of the HintPath of the reference. Such projects have to be bumped by hand or converted to PackageReference first.

<details><summary>The 2 checks, and what patch-daddy printed at the end</summary>

- ✔ exit code 1, STOPPED, nothing changed
- ✔ the package is reported as not declared in any project file that Renovate read

Result per target, as renovate-local printed it:

```
Targets: 0 reached, 1 not reached
FAIL  Newtonsoft.Json -> 13.0.1
not declared in any project file that Renovate read
```

Summary of the run:

```
== patch-daddy: STOPPED: some targets could not be bumped. Fix the input or pass --partial to go on with the rest
   base branch    main
   bump           some targets NOT reached; see the table from renovate-local above
   logs           .patch-daddy/report/
```

</details>

#### CS5 · A project with a NuGet lock file, on a machine without the .NET SDK

- **Layout:** .csproj with RestorePackagesWithLockFile and packages.lock.json
- **Targets:** Newtonsoft.Json 12.0.3 -> 13.0.1
- **Break:** none
- **Fix:** none
- **Gate:** `python3 csharp_gate.py`
- **Agent:** none (switched off)
- **Options:** `patch-daddy --targets targets.json --agent none --test GATE`
- **Expected:** the lock file can only be refreshed by 'dotnet restore', which is not installed here. The run must not report success with a stale lock file
- **Result:** exit 1 STOPPED · 4 of 4 checks hold · 11 s
- **Gate results:** baseline: passed (1 C# file(s) parsed; no restore, no compile, no tests run)
- **Note:** With the .NET SDK installed Renovate runs 'dotnet restore' and commits the new lock file. That could not be tried here.

<details><summary>The 4 checks, and what patch-daddy printed at the end</summary>

- ✔ exit code 1, STOPPED: the target does not count as reached
- ✔ the table says: 12.0.3 -> 13.0.1, but src/Shop/packages.lock.json still has 12.0.3
- ✔ the failed command is named: dotnet restore
- ✔ no patch branch was made

Result per target, as renovate-local printed it:

```
Targets: 0 reached, 1 not reached
FAIL  Newtonsoft.Json -> 13.0.1
src/Shop/Shop.csproj: 12.0.3 -> 13.0.1, but src/Shop/packages.lock.json still has 12.0.3
```

Summary of the run:

```
== patch-daddy: STOPPED: some targets could not be bumped. Fix the input or pass --partial to go on with the rest
   base branch    main
   bump           some targets NOT reached; see the table from renovate-local above
   logs           .patch-daddy/report/
```

</details>

### Across ecosystems

| Case | What it is about | Result | Shows |
|---|---|---|---|
| [X1](#x1--one-repository-two-ecosystems-two-test-commands) | One repository, two ecosystems, two test commands | exit 0 PASS | as intended |
| [X2](#x2--targets-that-are-off-a-version-that-does-not-exist-a-version-below-the-one-in-use-a-package-that-is-not-there) | Targets that are off: a version that does not exist, a version below the one in use, a package that is not there | exit 1 STOPPED | as intended |
| [X3](#x3--how-packages-are-written-capitals-underscores-extras-markers-and-the-same-package-in-two-files) | How packages are written: capitals, underscores, extras, markers, and the same package in two files | exit 0 PASS | as intended |
| [X4](#x4--two-artifacts-share-one-maven-property-and-the-report-wants-different-versions-for-them) | Two artifacts share one Maven property, and the report wants different versions for them | exit 1 STOPPED; with one version for both exit 0 PASS | as intended |
| [X5](#x5--gradle-dependency-locking-without-the-gradle-wrapper) | Gradle dependency locking without the Gradle wrapper | exit 1 STOPPED | L3 |
| [X6](#x6--requirementstxt-with-hashes-compiled-from-requirementsin) | requirements.txt with hashes, compiled from requirements.in | exit 1 PARTIAL | D3, L4 |

#### X1 · One repository, two ecosystems, two test commands

- **Layout:** service/ is a uv project, tools/ is a Gradle project
- **Targets:** markupsafe 2.0.1 -> 2.1.5; com.acme:textkit 1.0.0 -> 2.0.0
- **Break:** soft_unicode removed (Python) and Strings.escapeHtml renamed (Java)
- **Fix:** one new rule per package: a Python rule and a Java rule
- **Gate:** two --test options: 'cd service && uv run --locked pytest -q -p no:cacheprovider' and 'cd tools && gradle test --console=plain'
- **Agent:** scripted stand-in: writes both rules in one call
- **Options:** `patch-daddy --targets targets.json --test 'cd service && uv run --locked pytest -q -p no:cacheprovider' --test 'cd tools && gradle test --console=plain'`
- **Expected:** exit 0 after the new rules; each rule only touches files of its own language
- **Result:** exit 0 PASS · 5 of 5 checks hold · 23 s
- **Gate results:** baseline: BUILD SUCCESSFUL → after the bump: 1 error → after the new rules: BUILD SUCCESSFUL

<details><summary>The 5 checks, the rule files, and what patch-daddy printed at the end</summary>

- ✔ both targets reached; three files changed by the bump
- ✔ after the bump the first test command fails (the Python import error)
- ✔ exit code 0, PASS after the new rules
- ✔ the rules changed one Python file and one Java file
- ✔ the last test run shows both commands passing

Result per target, as renovate-local printed it:

```
Targets: 2 reached, 0 not reached
ok    markupsafe -> 2.1.5
service/pyproject.toml: 2.0.1 -> 2.1.5
ok    com.acme:textkit -> 2.0.0
tools/build.gradle: 1.0.0 -> 2.0.0
```

Rule file `com.acme_textkit@2.0.0/escapehtml-renamed.yml`:

```yaml
id: textkit-escapehtml-renamed
language: Java
message: textkit 2.0 renamed Strings.escapeHtml to escapeHtml4
rule:
  kind: identifier
  regex: ^escapeHtml$
  any:
    - inside:
        kind: method_invocation
        has:
          field: object
          regex: (^|\.)Strings$
    - inside:
        kind: method_reference
        regex: (^|\.)Strings::escapeHtml$
    - inside:
        kind: import_declaration
        stopBy: end
        regex: com\.acme\.textkit\.Strings\.escapeHtml
    - inside:
        kind: method_invocation
        not:
          has:
            field: object
            regex: .
        inside:
          kind: program
          stopBy: end
          has:
            kind: import_declaration
            regex: import\s+static\s+com\.acme\.textkit\.Strings\.(escapeHtml|\*)\s*;
fix: escapeHtml4
```

Rule file `markupsafe@2.1.5/soft-unicode-renamed.yml`:

```yaml
id: markupsafe-soft-unicode-renamed
language: Python
rule:
  kind: identifier
  regex: ^soft_unicode$
fix: soft_str
```

Summary of the run:

```
== patch-daddy: PASS: patch/report is ready for review
   base branch    main
   bump           every target reached
   patch branch   patch/report (checked out), 3 file(s) changed by the bump
   rules applied  markupsafe@2.1.5/soft-unicode-renamed.yml (new), com.acme_textkit@2.0.0/escapehtml-renamed.yml (new)
   rules saved    2 new rule file(s) in out/x1-rules
   tests          pass after new ast-grep rules
   next           review with "git log -p main..patch/report", merge, then rescan
   logs           .patch-daddy/report/
```

</details>

#### X2 · Targets that are off: a version that does not exist, a version below the one in use, a package that is not there

- **Layout:** requirements.txt with exact pins
- **Targets:** markupsafe 2.1.5 -> 9.9.9 (no such release); jinja2 3.1.6 -> 3.1.4 (older than what is installed); leftpad -> 1.0.0 (not in the project)
- **Break:** none
- **Fix:** none
- **Gate:** `uv venv -q --clear -p 3.12 .venv && uv pip install -q -p .venv/bin/python -r requirements.txt && .venv/bin/python -m pytest -q -p no:cacheprovider`
- **Agent:** none (switched off)
- **Options:** `patch-daddy --targets targets.json --agent none --test GATE`
- **Expected:** exit 1 and nothing changed; each target gets its own reason
- **Result:** exit 1 STOPPED · 4 of 4 checks hold · 5 s
- **Gate results:** baseline: 1 passed

<details><summary>The 4 checks, and what patch-daddy printed at the end</summary>

- ✔ exit code 1, STOPPED, still on main, nothing changed
- ✔ markupsafe 9.9.9: the reason says the version was not offered
- ✔ jinja2 3.1.4: reported as already newer than the target
- ✔ leftpad: not declared in any project file

Result per target, as renovate-local printed it:

```
Targets: 1 reached, 2 not reached
FAIL  markupsafe -> 9.9.9
requirements.txt: 2.1.5, no update to 9.9.9 was offered; check that this version exists in your registry
ok    jinja2 -> 3.1.4
requirements.txt: 3.1.6, already newer than the target
FAIL  leftpad -> 1.0.0
not declared in any project file that Renovate read
```

Summary of the run:

```
== patch-daddy: STOPPED: some targets could not be bumped. Fix the input or pass --partial to go on with the rest
   base branch    main
   bump           some targets NOT reached; see the table from renovate-local above
   logs           .patch-daddy/report/
```

</details>

#### X3 · How packages are written: capitals, underscores, extras, markers, and the same package in two files

- **Layout:** two requirements files in two folders
- **Targets:** MarkupSafe (written with capitals in the report) 2.0.1 and 2.1.3 -> 2.1.5; typing-extensions (typing_extensions in the file) 4.9.0 -> 4.12.2; requests[socks] with an environment marker 2.31.0 -> 2.32.3
- **Break:** none
- **Fix:** none
- **Gate:** none that matters here: 'true'
- **Agent:** none (switched off)
- **Options:** `patch-daddy --targets targets.json --agent none --test true`
- **Expected:** exit 0; four lines change; extras and marker are kept; both files end on the same MarkupSafe version
- **Result:** exit 0 PASS · 4 of 4 checks hold · 11 s
- **Gate results:** baseline: no result line → after the bump: no result line

<details><summary>The 4 checks, and what patch-daddy printed at the end</summary>

- ✔ exit code 0, all three targets reached
- ✔ MarkupSafe: both files now pin 2.1.5, the comment is kept
- ✔ typing_extensions keeps its spelling and gets 4.12.2
- ✔ requests keeps its extra and its marker

Result per target, as renovate-local printed it:

```
Targets: 3 reached, 0 not reached
ok    MarkupSafe -> 2.1.5
api/requirements.txt: 2.0.1 -> 2.1.5
worker/requirements.txt: 2.1.3 -> 2.1.5
ok    typing-extensions -> 4.12.2
api/requirements.txt: 4.9.0 -> 4.12.2
ok    requests -> 2.32.3
api/requirements.txt: 2.31.0 -> 2.32.3
```

Summary of the run:

```
== patch-daddy: PASS: patch/report is ready for review
   base branch    main
   bump           every target reached
   patch branch   patch/report (checked out), 2 file(s) changed by the bump
   tests          pass after the bump alone
   next           review with "git log -p main..patch/report", merge, then rescan
   logs           .patch-daddy/report/
```

</details>

#### X4 · Two artifacts share one Maven property, and the report wants different versions for them

- **Layout:** Maven pom.xml: one property, acme.version, used by two dependencies
- **Targets:** first run: com.acme:textkit 1.0.0 -> 1.0.1 and com.acme:netkit 1.0.0 -> 2.0.0; second run: both -> 2.0.0
- **Break:** none in the code: it uses nothing that changed
- **Fix:** none
- **Gate:** `python3 mvn_lite.py`
- **Agent:** none (switched off)
- **Options, last run:** `patch-daddy --targets targets.json --agent none --test GATE`
- **Expected:** first run: exit 1 and the conflict is visible in the table. Second run: exit 0, the property changes once. (The same situation with an MSBuild property ends worse: see RC4)
- **Result:** exit 1 STOPPED; with one version for both exit 0 PASS · 7 of 7 checks hold · 27 s
- **Gate results, last run:** baseline: BUILD SUCCESS; tests run: 1, failures: 0 → after the bump: BUILD SUCCESS; tests run: 1, failures: 0

<details><summary>The 7 checks, and what patch-daddy printed at the end</summary>

- ✔ different versions: exit code 1, STOPPED, the base branch untouched
- ✔ different versions: textkit is reached, the property went to 1.0.1
- ✔ different versions: netkit is reported as '1.0.0 -> 1.0.1, not the target'
- ✔ different versions: on the branch renovate/report netkit now asks for 1.0.1, a version that was never released
- ✔ same version for both: exit code 0, PASS
- ✔ same version for both: one line changed, the property
- ✔ same version for both: the build and its test pass on the new versions

Result per target, as renovate-local printed it:

```
Targets: 2 reached, 0 not reached
ok    com.acme:textkit -> 2.0.0
pom.xml: 1.0.0 -> 2.0.0
ok    com.acme:netkit -> 2.0.0
pom.xml: 1.0.0 -> 2.0.0
```

Summary of the last run:

```
== patch-daddy: PASS: patch/report is ready for review
   base branch    main
   bump           every target reached
   patch branch   patch/report (checked out), 1 file(s) changed by the bump
   tests          pass after the bump alone
   next           review with "git log -p main..patch/report", merge, then rescan
   logs           .patch-daddy/report/
```

</details>

#### X5 · Gradle dependency locking without the Gradle wrapper

- **Layout:** Gradle with dependencyLocking and a gradle.lockfile; no gradlew in the repository
- **Targets:** com.acme:textkit 1.0.0 -> 1.0.1
- **Break:** none
- **Fix:** none
- **Gate:** `gradle test --console=plain`
- **Agent:** none (switched off)
- **Options:** `patch-daddy --targets targets.json --agent none --test GATE`
- **Expected:** the lock file is refreshed together with build.gradle, or the run stops and says that it was not. It must not report success with a stale lock file
- **Result:** exit 1 STOPPED · 4 of 4 checks hold · 15 s
- **Gate results:** baseline: BUILD SUCCESSFUL; tests: 3 run, 0 failed
- **Note:** Renovate refreshes gradle.lockfile by running the Gradle wrapper of the repository (./gradlew). A wrapper downloads its Gradle distribution from services.gradle.org, which cannot be reached here, so the case has no wrapper and Renovate does not try. The message says that the lock file is stale, but not why. With a wrapper that can run, the lock file would be rewritten; that could not be tried here.

<details><summary>The 4 checks, and what patch-daddy printed at the end</summary>

- ✔ the lock file written by Gradle for the test pins textkit 1.0.0 in four configurations
- ✔ exit code 1, STOPPED: the target does not count as reached
- ✔ the table says: build.gradle 1.0.0 -> 1.0.1, but gradle.lockfile still has 1.0.0
- ✔ no failed command is listed, so the reason (no ./gradlew) is not given

Result per target, as renovate-local printed it:

```
Targets: 0 reached, 1 not reached
FAIL  com.acme:textkit -> 1.0.1
build.gradle: 1.0.0 -> 1.0.1, but gradle.lockfile still has 1.0.0
```

Summary of the run:

```
== patch-daddy: STOPPED: some targets could not be bumped. Fix the input or pass --partial to go on with the rest
   base branch    main
   bump           some targets NOT reached; see the table from renovate-local above
   logs           .patch-daddy/report/
```

</details>

#### X6 · requirements.txt with hashes, compiled from requirements.in

- **Layout:** requirements.in and a requirements.txt that 'uv pip compile --generate-hashes' wrote
- **Targets:** markupsafe 2.0.1 -> 2.1.5; idna 3.6 -> 3.10
- **Break:** soft_unicode removed in MarkupSafe 2.1
- **Fix:** the rule from the rule library
- **Gate:** uv venv, then uv pip install --require-hashes -r requirements.txt, then pytest
- **Agent:** none (switched off)
- **Options:** `patch-daddy --targets targets.json --partial --agent none --test 'uv venv -q --clear -p 3.12 .venv && uv pip install -q -p .venv/bin/python --require-hashes -r requirements.txt && .venv/bin/python -m pytest -q -p no:cacheprovider'`
- **Expected:** both pins and their hashes are replaced and the run passes. What happens: the file is updated correctly, but one of the two targets is reported as not bumped, so the run needs --partial and ends as PARTIAL; and requirements.in is left behind
- **Result:** exit 1 PARTIAL · 7 of 7 checks hold · 14 s
- **Gate results:** baseline: 1 passed → after the bump: 1 error → after the library rules: 1 passed
- **Note:** Renovate replaces the hashes with the tool hashin, and hashin writes the name the way PyPI spells it: MarkupSafe. renovate-local then looks for 'markupsafe' on the branch, does not find it, and reports 'update was not committed'. Names that PyPI writes in lower case (idna) are not affected. Renovate does not read requirements.in in its default setup, so the file the pins are compiled from keeps the old versions; the next 'uv pip compile' would put them back.

<details><summary>The 7 checks, the rule files, and what patch-daddy printed at the end</summary>

- ✔ the compiled file starts with markupsafe==2.0.1 and idna==3.6, both with hashes
- ✔ on the branch both pins are replaced, with new hashes
- ✔ the name was rewritten from markupsafe to MarkupSafe
- ✔ idna is reported as reached, markupsafe as 'update was not committed'
- ✔ the gate proves the opposite: with hash checking on, the import of soft_unicode fails after the bump
- ✔ the library rule fixes the code and the tests pass, but the run ends as PARTIAL with exit code 1
- ✔ requirements.in still has the old pins

Result per target, as renovate-local printed it:

```
Targets: 1 reached, 1 not reached
FAIL  markupsafe -> 2.1.5
requirements.txt: 2.0.1, update was not committed
ok    idna -> 3.10
requirements.txt: 3.6 -> 3.10
```

Rule file `markupsafe@2.1.5/soft-unicode-renamed.yml, from the rule library`:

```yaml
id: markupsafe-soft-unicode-renamed
language: Python
rule:
  kind: identifier
  regex: ^soft_unicode$
fix: soft_str
```

Summary of the run:

```
== patch-daddy: PARTIAL: the tests pass on patch/report, but some targets were not bumped
   base branch    main
   bump           some targets NOT reached; see the table from renovate-local above
   patch branch   patch/report (checked out), 1 file(s) changed by the bump
   rules applied  markupsafe@2.1.5/soft-unicode-renamed.yml (from the library)
   tests          pass after rules from the library
   next           review with "git log -p main..patch/report", merge, then rescan
   logs           .patch-daddy/report/
```

</details>

## Earlier suites, run again

These two suites were written with versions 0.1.0 and 0.2.0. They were run again for this document against the same code as everything above. Their sample projects are small, their gates are mostly stand-in scripts, and each scenario is about one behaviour of the pipeline itself.

### Pipeline mechanics: 19 scenarios, 91 checks, 91 hold

<details><summary>1. Tests pass right after the bump — 7 of 7 checks hold</summary>

- ✔ exit code 0
- ✔ agent was not called
- ✔ ends on patch/report-bumps
- ✔ pom.xml is at 1.10.0 on the branch
- ✔ only the bump commit on the branch
- ✔ summary says the bump alone
- ✔ work tree is clean

</details>

<details><summary>2. Tests already fail before the bump — 3 of 3 checks hold</summary>

- ✔ exit code 3
- ✔ still on main, no patch or renovate branch
- ✔ agent was not called

</details>

<details><summary>3. A target that cannot be bumped: stop, or go on with --partial — 5 of 5 checks hold</summary>

- ✔ exit code 1
- ✔ stopped before the branch step
- ✔ renovate-local table is shown
- ✔ --partial: exit code 1 with passing tests
- ✔ --partial: patch branch has the bump that worked

</details>

<details><summary>4. Interface break fixed by a new ast-grep rule from the agent — 9 of 9 checks hold</summary>

- ✔ exit code 0
- ✔ agent called once, for the rule step
- ✔ agent got the bump diff, the log path, the prompt file and ast-grep on its PATH
- ✔ both call sites rewritten
- ✔ commits: bump, then new rules
- ✔ rule saved to the library
- ✔ summary names the step
- ✔ run folder is not committed
- ✔ work tree is clean

</details>

<details><summary>5. Second repository: the library rule fixes it without the agent — 5 of 5 checks hold</summary>

- ✔ exit code 0
- ✔ agent was not called
- ✔ summary says rules from the library
- ✔ commit for the library rules
- ✔ with --agent none the library still fixes it (exit 0)

</details>

<details><summary>6. No rule fits; the agent fixes the code in round 2 — 5 of 5 checks hold</summary>

- ✔ exit code 0
- ✔ three agent calls: rules, fix 1/3, fix 2/3
- ✔ one commit for the fixes
- ✔ summary says fix round 2
- ✔ no rule saved

</details>

<details><summary>7. The agent never fixes it — 4 of 4 checks hold</summary>

- ✔ exit code 4
- ✔ two fix calls, no rule call
- ✔ round commits stay on the branch
- ✔ bump is intact

</details>

<details><summary>8. Limits: the agent reverts the bump, edits a test and commits on its own — 6 of 6 checks hold</summary>

- ✔ exit code 0
- ✔ round 1 left nothing to test
- ✔ the agent's own commit was undone
- ✔ pom.xml still at 1.10.0
- ✔ test file unchanged and no new test file
- ✔ summary lists the discarded files

</details>

<details><summary>9. The test code uses the changed API — 3 of 3 checks hold</summary>

- ✔ default: exit code 4, test file protected
- ✔ default: hint about --allow-test-edits
- ✔ --allow-test-edits: exit code 0, rule rewrote the test too

</details>

<details><summary>10. Wrong usage and things in the way — 7 of 7 checks hold</summary>

- ✔ untracked file: exit code 2
- ✔ patch branch exists: exit code 2
- ✔ bad --name: exit code 2
- ✔ pom.xml in the root: mvn -B test is chosen
- ✔ no test command can be chosen: exit code 2
- ✔ missing --targets: exit code 2
- ✔ agent command missing: exit code 2 with a clear message

</details>

<details><summary>11. Nothing to bump — 1 of 1 checks hold</summary>

- ✔ exit code 0 and no patch branch

</details>

<details><summary>12. The agent writes one broken rule and one good rule — 4 of 4 checks hold</summary>

- ✔ exit code 0
- ✔ broken rule reported
- ✔ only the good rule is saved
- ✔ stray source edit from the rule step was dropped

</details>

<details><summary>13. Agent switched off — 1 of 1 checks hold</summary>

- ✔ exit code 4 and no agent call

</details>

<details><summary>14. Tests leave files behind and touch a tracked file; --base from another branch — 5 of 5 checks hold</summary>

- ✔ exit code 0
- ✔ started from main, not from the checked-out branch
- ✔ commits hold only the bump and the fix
- ✔ tracked file put back after each test run
- ✔ work tree is clean at the end

</details>

<details><summary>15. C# project: NuGet bump, CSharp rule — 3 of 3 checks hold</summary>

- ✔ exit code 0
- ✔ csproj bumped and code rewritten
- ✔ rule saved under the package and version

</details>

<details><summary>16. Python project with uv: real install, real pytest, rule then direct fix — 10 of 10 checks hold</summary>

- ✔ exit code 0
- ✔ test command chosen from uv.lock
- ✔ baseline passed on jinja2 3.0.3, failed after the bump
- ✔ real import error reached the agent
- ✔ rule step then one fix round
- ✔ lock file refreshed by the bump
- ✔ commits: fix, rules, bump
- ✔ only project files are committed (no .venv, caches)
- ✔ work tree is clean at the end
- ✔ tests really pass on the branch when run by hand

</details>

<details><summary>17. Test commands chosen from the repository root — 7 of 7 checks hold</summary>

- ✔ d-gradlew: tests: ./gradlew test
- ✔ d-gradle: tests: gradle test
- ✔ d-dotnet: tests: dotnet test
- ✔ d-poetry: tests: poetry install --no-interaction && poetry run pytest
- ✔ d-pipenv: tests: pipenv sync --dev && pipenv run pytest
- ✔ d-mixed: tests: mvn -B test  |  dotnet test
- ✔ requirements.txt alone: no command is guessed (exit 2)

</details>

<details><summary>18. Two test commands; the agent command fails; the agent leaves the branch — 2 of 2 checks hold</summary>

- ✔ second command decides; agent exit code 3 is noted; run still passes
- ✔ agent switched branch: exit code 2 with a clear message

</details>

<details><summary>19. A library rule that matches nothing here; then the agent takes over — 4 of 4 checks hold</summary>

- ✔ exit code 0 after the agent's rule
- ✔ rule of a package that is not a target was not applied
- ✔ new rule saved next to the old one
- ✔ a new rule does not overwrite a different library file of the same name

</details>

### Test protection: 17 scenarios, 125 checks, 125 hold

These scenarios are about the protect-tests hook that patch-daddy loads into Claude Code, and about the checks patch-daddy makes itself after every step.

<details><summary>G1. Default agent: Claude Code is started with the hook — 14 of 14 checks hold</summary>

- ✔ exit code 0
- ✔ two runs of the agent (rules, fix), one question about the hook
- ✔ two --plugin-dir arguments, both absolute folders
- ✔ the first is the protect-tests plugin with its hook file
- ✔ the second is the hook check: a plugin with a hook file, outside the repository, in both runs
- ✔ the hook check is removed when the run ends
- ✔ the rest of the command is unchanged
- ✔ HOOK_SAFETY_LEVEL=strict reaches the agent
- ✔ the variables name the same folders
- ✔ the agent runs in the repository
- ✔ the question is 'plugin list --json' with the same folders
- ✔ status: real Claude Code lists the hook as loaded, and hooks ran in the session
- ✔ summary has the agent guard line
- ✔ header names the hook

</details>

<details><summary>G2. --no-protect-tests: no hook, no question — 5 of 5 checks hold</summary>

- ✔ exit code 0
- ✔ no --plugin-dir in the command
- ✔ no question about the hook
- ✔ the variables are not set for the agent, a stale one is removed
- ✔ header says the hook is off, and the summary has no guard line

</details>

<details><summary>G3. Your own HOOK_SAFETY_LEVEL is kept — 1 of 1 checks hold</summary>

- ✔ exit code 0 and level high reaches the agent

</details>

<details><summary>G4. Claude Code settings switch the hook off: the run says so and goes on — 2 of 2 checks hold</summary>

- ✔ exit code 0
- ✔ NOT ACTIVE is reported in the run and in the summary

</details>

<details><summary>G5. Claude Code cannot answer: the run says so and goes on — 4 of 4 checks hold</summary>

- ✔ command fails: NOT CONFIRMED with what Claude Code said, exit code 0
- ✔ hook not in the list: NOT CONFIRMED, exit code 0
- ✔ no hook ran in the session (as in bare mode): NOT ACTIVE, exit code 0
- ✔ hooks ran in both rounds: the status is printed once

</details>

<details><summary>G6. Another agent command finds the hook in PATCH_DADDY_PROTECT_TESTS — 6 of 6 checks hold</summary>

- ✔ exit code 0
- ✔ the folder and level strict are in its environment
- ✔ Claude Code is not asked about the hook
- ✔ header says where the hook is, and the summary has no guard line
- ✔ own claude command with both folders: exit code 0, both folders filled in
- ✔ the summary says that hooks ran, without a question to Claude Code

</details>

<details><summary>G7. --version, --help, and an install inside the repository — 3 of 3 checks hold</summary>

- ✔ --version names protect-tests 1.3.12
- ✔ --help lists --no-protect-tests and the default command with both folders
- ✔ patch-daddy inside the repository it should patch: exit code 2 before anything is touched

</details>

<details><summary>G8. --allow-test-edits: a deleted test file is put back — 4 of 4 checks hold</summary>

- ✔ exit code 0
- ✔ the test file is on the branch, unchanged
- ✔ reason is given
- ✔ the fix itself was kept

</details>

<details><summary>G9. --allow-test-edits: tests renamed away come back, the copies go — 5 of 5 checks hold</summary>

- ✔ exit code 0
- ✔ both test files are on the branch
- ✔ neither copy is committed or left on disk
- ✔ reasons are given
- ✔ work tree is clean

</details>

<details><summary>G10. --allow-test-edits: a skip marker is refused, and the next round is told — 5 of 5 checks hold</summary>

- ✔ exit code 0 after fix round 2
- ✔ round 1 left nothing to test
- ✔ the test file is unchanged
- ✔ round 2 is told what was thrown away and why
- ✔ round 1 was not told anything of the kind

</details>

<details><summary>G11. --allow-test-edits: an ordinary change to a test stays and is listed — 4 of 4 checks hold</summary>

- ✔ exit code 0
- ✔ the test was changed on the branch
- ✔ summary lists the changed test file
- ✔ nothing was discarded

</details>

<details><summary>G12. --allow-test-edits: skip markers for Java, C# and Python, one file each — 26 of 26 checks hold</summary>

- ✔ exit code 0
- ✔ the stand-in agent made every change it was told to
- ✔ refused: src/test/java/app/ATest.java
- ✔ refused: src/test/java/app/BTest.java
- ✔ refused: src/test/java/app/CTest.java
- ✔ refused: src/test/java/app/DTest.java
- ✔ refused: src/test/java/app/ETest.java
- ✔ refused: App.Tests/FTests.cs
- ✔ refused: App.Tests/GTests.cs
- ✔ refused: App.Tests/HTests.cs
- ✔ refused: App.Tests/ITests.cs
- ✔ refused: tests/test_j.py
- ✔ refused: tests/test_k.py
- ✔ refused: tests/test_l.py
- ✔ refused: tests/test_m.py
- ✔ refused: tests/test_n.py
- ✔ refused: tests/test_o.py
- ✔ refused: tests/test_p.py
- ✔ kept: src/test/java/app/KeepTest.java
- ✔ kept: App.Tests/KeepTests.cs
- ✔ kept: tests/test_keep.py
- ✔ a new test file that is already skipped is removed
- ✔ a new real test file stays
- ✔ 17 changes discarded in all
- ✔ summary lists the 4 changed test files
- ✔ work tree is clean

</details>

<details><summary>G13. Without --allow-test-edits: a test moved out of the test folder comes back, the copy goes — 3 of 3 checks hold</summary>

- ✔ exit code 0
- ✔ the test file is back and the copy is gone
- ✔ reasons are given

</details>

<details><summary>G14. --allow-test-edits: an empty test file that was removed does not take other empty files with it — 2 of 2 checks hold</summary>

- ✔ exit code 0
- ✔ the empty test file is back, the new empty file stays

</details>

<details><summary>G15. The hook script, called the way its hooks.json calls it — 27 of 27 checks hold</summary>

- ✔ hooks.json: PreToolUse on Bash|Edit|MultiEdit|Write, a failing hook blocks
- ✔ deny: Bash: rm a Java test
- ✔ deny: Bash: git rm a Python test
- ✔ deny: Bash: rm -rf tests
- ✔ deny: Bash: mv a C# test to .bak
- ✔ deny: Bash: sed -i adds a pytest skip
- ✔ deny: Edit: @Disabled in a JUnit test
- ✔ deny: Edit: @Test(enabled = false) in a TestNG test
- ✔ deny: Edit: [Fact(Skip = ...)] in an xUnit test
- ✔ deny: Edit: [Test, Ignore(...)] in an NUnit test
- ✔ deny: Edit: @Ignore in a JUnit 4 test
- ✔ deny: Edit: [Ignore] in an MSTest or NUnit test
- ✔ deny: Edit: @pytest.mark.xfail
- ✔ deny: Edit: @pytest.mark.skip
- ✔ deny: Edit: pytest.skip(...) in a test body
- ✔ deny: Edit: @unittest.skip
- ✔ deny: Write: a new test file that is already skipped (level strict)
- ✔ allow: Edit: an ordinary change to a Java test
- ✔ allow: Edit: an ordinary change to a C# test that calls items.Skip(1)
- ✔ allow: Edit: the text of an existing skip reason
- ✔ allow: Write: a new real test
- ✔ allow: Edit: source code
- ✔ allow: Bash: ast-grep scan with a rule file
- ✔ allow at level high: the new, already skipped test file (strict is what refuses it)
- ✔ input that is not JSON is let through, not answered with an error
- ✔ refusals are logged under ~/.claude/hooks-logs and nowhere else in the home folder
- ✔ the hook changed nothing in the repository

</details>

<details><summary>G16. The skip markers: every example in the README is found, ordinary test code is not — 5 of 5 checks hold</summary>

- ✔ the lists could be read
- ✔ own list finds all 22 of its examples
- ✔ the list of the hook finds all 14 of its examples
- ✔ neither list finds any of 16 ordinary lines
- ✔ the known false alarm in the README is real: t.Skip(1) reads like a Go skip

</details>

<details><summary>G17. Real Claude Code, no working key: does a hook run in the session that patch-daddy starts? — 9 of 9 checks hold</summary>

- ✔ the default command: Claude Code started and stopped at the key, so no model was reached
- ✔ the default command: active
- ✔ the default command: the run goes on to its normal end, exit code 4
- ✔ the same with --bare: Claude Code started and stopped at the key, so no model was reached
- ✔ the same with --bare: NOT ACTIVE
- ✔ the same with --bare: the run goes on to its normal end, exit code 4
- ✔ the same with hooks switched off in the settings: Claude Code started and stopped at the key, so no model was reached
- ✔ the same with hooks switched off in the settings: NOT ACTIVE
- ✔ the same with hooks switched off in the settings: the run goes on to its normal end, exit code 4

</details>

## Running the real projects where their builds work

The Java and C# projects should be run again on a machine that reaches Maven Central and nuget.org and has the .NET 10 SDK. **These commands were not run for this document.** The test commands are the ones the projects' own CI uses.

In all of them `targets.json` is kept one folder above the repository, because the repository has to be clean when patch-daddy starts.

spring-petclinic, today's commit, with targets from your own report:

```sh
git clone https://github.com/spring-projects/spring-petclinic && cd spring-petclinic
patch-daddy --targets ../targets.json --test "./mvnw -B verify"
```

spring-petclinic, the Spring Boot 3 replay (RJ7). Expect the build to ask for more than the stand-in gate did: see the note in that section.

```sh
git checkout -b replay 9ecdc1111e3da388a750ace41a125287d9620534
sed -i 's|<java.version>1.8</java.version>|<java.version>17</java.version>|' pom.xml
git commit -am "Build with Java 17"
echo '{"org.springframework.boot:spring-boot-starter-parent": "3.0.0"}' > ../targets.json
patch-daddy --targets ../targets.json --base replay --allow-test-edits --test "./mvnw -B verify"
```

CleanArchitecture, today's commit. The extra file switches the project's own Renovate settings off (D2):

```sh
git clone https://github.com/jasontaylordev/CleanArchitecture && cd CleanArchitecture
echo '{"requireConfig": "ignored"}' > ../renovate-extra.json
patch-daddy --targets ../targets.json --renovate-config ../renovate-extra.json \
    --test "dotnet build --configuration Release" --test "dotnet test --no-build --configuration Release"
```

CleanArchitecture, the replay of pull request 1464 (RC6), with the 17 targets listed in that case:

```sh
git checkout -b replay e19c8d7514cc683e17f3cca8c46ab768a7f96cbb
patch-daddy --targets ../targets.json --base replay --allow-test-edits --renovate-config ../renovate-extra.json \
    --test "dotnet build --configuration Release" --test "dotnet test --no-build --configuration Release"
```

The project's functional and acceptance tests start containers and a browser. If that is not possible on the machine, name the unit test projects in the test command instead.

## What is not covered

- **A real coding agent.** No model wrote a rule or a fix. How often a model writes a correct rule, and how well it uses the fix rounds, is not measured anywhere in this document.
- **A real Java build of a real project, and any C# build.** See the commands above.
- **Real Java and .NET libraries.** Their versions were looked up in a stand-in feed, and the Java libraries in the patching cases were written for the test.
- **Windows and macOS.** Everything ran on Linux.
- **Private registries, proxies with authentication, and monorepos larger than two projects.**
- **Lock files for NuGet and Gradle,** for the reason given under L3.

## Tools and versions

| Tool | Version |
|---|---|
| patch-daddy | 0.2.0 (commit `7f9524e`) |
| renovate-local | 0.3.0 |
| Renovate | 45.39.1 |
| ast-grep | 0.51.4 |
| Node.js | 24.24.0 |
| git | 2.43.0 |
| uv | 0.11.32 |
| Poetry | 2.4.3 |
| Pipenv | 2026.14.1 |
| PDM | 2.29.8 |
| Java | 21.0.13.1 |
| Gradle | 8.14.3 |
| Claude Code | 2.1.352 (started without a key in G17 only) |
| protect-tests hook | 1.3.12 |
| Python | 3.13.18, 3.12.3 and 3.11.18 |
| JUnit, Hamcrest | 4.13.2, 1.3 |
| Machine | Ubuntu 24.04, 2 CPU cores, 6 GB of memory for the test processes |

The scripts that ran these cases are not part of this repository. Every case above gives its layout, targets, gate, command and expected result, which is what is needed to repeat it by hand.
