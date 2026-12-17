#!/usr/bin/env node
// patch-daddy: bump packages to the versions in a vulnerability report, then let the tests decide.
//
// The flow, in order:
//   1. Baseline  run the tests on the base branch. They must pass before anything changes.
//   2. Bump      renovate-local sets the versions from the targets file on a local renovate/NAME branch.
//   3. Branch    patch/NAME is created from that branch and checked out.
//   4. Gate      run the tests.
//   5. Rules     if they fail: apply the ast-grep rules the rule library holds for these targets,
//                then have the agent write new rules for interface changes and apply those.
//   6. Fix       if they still fail: the agent edits the code directly, for a set number of rounds.
//   7. Result    once they pass, new rules are saved to the library. The branch is left for review.
//
// The tests are the gate. patch-daddy runs them itself after every step that changes code, and it
// discards any change the agent makes to the bumped files or to test files. While the agent works,
// the protect-tests hook (package claude-code-hooks) already refuses to delete or skip a test.
//
// Tested on Linux only.

import { execFileSync, spawn, spawnSync } from 'node:child_process';
import {
  appendFileSync, copyFileSync, createWriteStream, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync,
  writeFileSync,
} from 'node:fs';
import { createRequire } from 'node:module';
import { homedir, tmpdir } from 'node:os';
import { basename, delimiter, dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const require = createRequire(import.meta.url);
const self = require('../package.json');
const CLAUDE_AGENT = 'claude -p "Do the task described on standard input." --permission-mode acceptEdits '
  + '--allowedTools "Bash(ast-grep *)"';
// The shell that starts the agent fills in the two folders: the protect-tests hook, and a plugin
// of patch-daddy's own that shows whether hooks ran in the session.
const fromEnv = (name) => (process.platform === 'win32' ? `%${name}%` : `$${name}`);
const HOOK_OPTION = ` --plugin-dir "${fromEnv('PATCH_DADDY_PROTECT_TESTS')}" --plugin-dir "${fromEnv('PATCH_DADDY_HOOK_CHECK')}"`;
const EXIT = { pass: 0, unreached: 1, usage: 2, baseline: 3, tests: 4 };

const HELP = `Usage: patch-daddy --targets targets.json [options]

Bump packages to the versions in a vulnerability report, run the tests, and
have ast-grep rules and a coding agent fix what the bump broke.

Options:
  --targets FILE        JSON file mapping package name to exact target version (required)
                        e.g. {"org.apache.commons:commons-text": "1.10.0", "urllib3": "2.0.7"}
  --repo PATH           Git repository to patch (default: current directory)
  --base BRANCH         branch to start from (default: the branch that is checked out)
  --name NAME           name of this run; the branches are renovate/NAME and patch/NAME
                        (default: report-bumps)
  --test CMD            test command, the gate. Repeat it for several commands.
                        (default: chosen from the files in the repository root)
  --agent CMD           coding agent; it gets its task on standard input. "none" turns it off.
                        (default: ${CLAUDE_AGENT}
                         ${HOOK_OPTION.trim()})
  --no-protect-tests    start the agent without the protect-tests hook and the hook check
  --max-rounds N        rounds of direct fixes by the agent (default: 3)
  --rules-dir DIR       library of ast-grep rules shared between repositories
                        (default: ~/.patch-daddy/rules)
  --no-rule-step        do not ask the agent for new ast-grep rules; library rules still apply
  --allow-test-edits    let rules and the agent change test files, but not delete them, move
                        them away or add skip markers
  --partial            carry on when some targets could not be bumped
  --skip-baseline       do not run the tests before the bump
  --renovate-config FILE  extra Renovate settings, such as registryUrls for an internal mirror
  --expose-env          pass your whole environment to the tools Renovate starts (proxy, CA)
  --author "N <e>"      author of the commits (default: patch-daddy <patch-daddy@example.com>)
  --version             print the version
  --help                show this text

Exit code:
  0  every target was bumped and the tests pass
  1  some targets could not be bumped (the run stops there, or goes on with --partial)
  2  wrong usage, or something in the environment is missing or in the way
  3  the tests already fail before the bump
  4  the tests still fail after the rules and the fix rounds

Things to know:
  * The test command must install the dependencies it tests. mvn test, gradle test, dotnet test
    and uv run pytest do. A bare pytest does not.
  * The repository must be clean. It ends on the branch patch/NAME, for you to review and merge.
  * Changes the agent makes to the bumped files or to test files are discarded. With
    --allow-test-edits a test file may be changed, but not deleted, renamed away or given a
    skip marker.
  * The default agent, Claude Code, loads the protect-tests hook for its run only. The hook
    refuses to delete a test or to skip one while the agent works. The second --plugin-dir
    is a check of patch-daddy's own; with it the summary says whether hooks ran in the
    session. Another agent command finds the two folders in PATCH_DADDY_PROTECT_TESTS and
    PATCH_DADDY_HOOK_CHECK.
  * Logs, prompts and new rules of a run are in .patch-daddy/NAME inside the repository.`;

function fail(message, code = EXIT.usage) {
  console.error(`patch-daddy: ${message}`);
  process.exit(code);
}

const say = (text) => console.log(`\n== patch-daddy: ${text}`);
const note = (text) => console.log(`   ${text}`);

// ------------------------------------------------------------------------------- command line
let args;
try {
  args = parseArgs({
    options: {
      targets: { type: 'string' },
      repo: { type: 'string', default: '.' },
      base: { type: 'string' },
      name: { type: 'string', default: 'report-bumps' },
      test: { type: 'string', multiple: true },
      agent: { type: 'string' },
      'no-protect-tests': { type: 'boolean', default: false },
      'max-rounds': { type: 'string', default: '3' },
      'rules-dir': { type: 'string', default: join(homedir(), '.patch-daddy', 'rules') },
      'no-rule-step': { type: 'boolean', default: false },
      'allow-test-edits': { type: 'boolean', default: false },
      partial: { type: 'boolean', default: false },
      'skip-baseline': { type: 'boolean', default: false },
      'renovate-config': { type: 'string' },
      'expose-env': { type: 'boolean', default: false },
      author: { type: 'string', default: 'patch-daddy <patch-daddy@example.com>' },
      version: { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h', default: false },
    },
  }).values;
} catch (err) {
  fail(`${err.message}\n\n${HELP}`);
}
if (args.help) {
  console.log(HELP);
  process.exit(0);
}

// ------------------------------------------------------------------------------ bundled tools
function findRenovateLocal() {
  try {
    const file = require.resolve('renovate-local/package.json');
    const pkg = require(file);
    const bin = typeof pkg.bin === 'string' ? pkg.bin : pkg.bin['renovate-local'];
    return { script: join(dirname(file), bin), version: pkg.version };
  } catch {
    return fail('The renovate-local package is missing. Reinstall patch-daddy.');
  }
}

// The npm package copies the program into place in an install script. Where install scripts are
// switched off, the program is still in the package for this platform, or it may be on the PATH.
function findAstGrep() {
  const exe = process.platform === 'win32' ? 'ast-grep.exe' : 'ast-grep';
  const platform = `@ast-grep/cli-${process.platform}-${process.arch}`;
  const candidates = [];
  for (const pkg of ['@ast-grep/cli', platform, `${platform}-gnu`, `${platform}-musl`, `${platform}-msvc`]) {
    try {
      candidates.push(join(dirname(require.resolve(`${pkg}/package.json`)), exe));
    } catch {
      // that package is not installed
    }
  }
  candidates.push(exe);
  for (const file of candidates) {
    try {
      const out = execFileSync(file, ['--version'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
      return { file, version: out.trim().replace(/^ast-grep\s+/, '') };
    } catch {
      // try the next place
    }
  }
  return fail('ast-grep could not be started. Reinstall patch-daddy, or put ast-grep on the PATH.');
}

// The protect-tests hook for Claude Code, from the claude-code-hooks package. While the agent
// works, it refuses a tool call that deletes a test, renames it away or adds a skip marker.
// patch-daddy also borrows its list of skip markers for its own check after the agent is done.
function findProtectTests() {
  try {
    const dir = join(dirname(require.resolve('claude-code-hooks/package.json')), 'plugins', 'protect-tests');
    const { version } = require(join(dir, '.claude-plugin', 'plugin.json'));
    const { SKIP_MARKERS: markers } = require(join(dir, 'protect-tests.js'));
    if (!Array.isArray(markers) || !markers.length) throw new Error('no skip markers');
    return { dir, version, markers };
  } catch {
    return fail('The protect-tests hook (package claude-code-hooks) is missing. Reinstall patch-daddy.');
  }
}

const renovateLocal = findRenovateLocal();
const astGrep = findAstGrep();
const protectTests = findProtectTests();
if (args.version) {
  console.log(`patch-daddy ${self.version} (renovate-local ${renovateLocal.version}, ast-grep ${astGrep.version}, `
    + `protect-tests ${protectTests.version})`);
  process.exit(0);
}

// --------------------------------------------------------------------------------------- git
const GIT_OUTPUT = { encoding: 'utf8', maxBuffer: 512 * 1024 * 1024 };
let repo = resolve(args.repo);

function git(...gitArgs) {
  try {
    const out = execFileSync('git', ['-C', repo, '-c', 'core.quotePath=false', ...gitArgs], {
      ...GIT_OUTPUT, stdio: ['ignore', 'pipe', 'pipe'],
    });
    return out.replace(/\n$/, ''); // keep leading blanks: a status line can start with one
  } catch (err) {
    return fail(`git ${gitArgs.join(' ')} failed: ${String(err.stderr || err.message).trim()}`);
  }
}

function gitOk(...gitArgs) {
  try {
    execFileSync('git', ['-C', repo, ...gitArgs], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
}

// Paths that differ from the last commit, as [status, path] pairs. Untracked folders come as one entry.
const changes = (...more) => git('status', '--porcelain=v1', '-z', ...more).split('\0').filter(Boolean)
  .map((entry) => [entry.slice(0, 2), entry.slice(3)]);

// ---------------------------------------------------------------------------------- settings
if (!args.targets) fail(`--targets is required\n\n${HELP}`);
let targets;
try {
  targets = JSON.parse(readFileSync(args.targets, 'utf8'));
} catch (err) {
  fail(`Cannot read the targets file ${args.targets}: ${err.message}`);
}
if (!targets || typeof targets !== 'object' || Array.isArray(targets) || !Object.keys(targets).length) {
  fail('The targets file must be a JSON object of package name to version, with at least one entry.');
}
for (const [pkg, version] of Object.entries(targets)) {
  // a bare number such as 2.0 would arrive as 2
  if (typeof version !== 'string' || !version.trim()) fail(`Write the version of ${pkg} in the targets file as text, in quotes.`);
}
const targetsFile = resolve(args.targets);
const name = args.name;
if (!/^[a-z0-9][a-z0-9-]*$/.test(name)) fail('--name may hold lower-case letters, digits and dashes only.');
const maxRounds = Number(args['max-rounds']);
if (!Number.isInteger(maxRounds) || maxRounds < 0) fail('--max-rounds must be a whole number, 0 or more.');
const authorParts = /^\s*(.+?)\s*<([^<>]+)>\s*$/.exec(args.author);
if (!authorParts) fail('--author must look like "Name <email>".');
const author = { name: authorParts[1], email: authorParts[2] };
const useHook = !args['no-protect-tests'];
const agentCommand = args.agent ?? `${CLAUDE_AGENT}${useHook ? HOOK_OPTION : ''}`;
const useAgent = Boolean(agentCommand) && agentCommand !== 'none';
const rulesDir = resolve(args['rules-dir']);
const renovateConfig = args['renovate-config'] ? resolve(args['renovate-config']) : null;
if (renovateConfig && !existsSync(renovateConfig)) fail(`Cannot find the Renovate settings file ${renovateConfig}`);

repo = git('rev-parse', '--show-toplevel');
const bumpBranch = `renovate/${name}`;
const patchBranch = `patch/${name}`;
const startBranch = git('rev-parse', '--abbrev-ref', 'HEAD');
const base = args.base || startBranch;
if (base === 'HEAD') fail('No branch is checked out. Pass --base BRANCH.');
if (!gitOk('rev-parse', '--verify', '-q', `refs/heads/${base}`)) fail(`There is no local branch ${base}.`);
if (gitOk('rev-parse', '--verify', '-q', `refs/heads/${patchBranch}`)) {
  fail(`The branch ${patchBranch} already exists. Delete it (git branch -D ${patchBranch}) or pass another --name.`);
}

// The agent may edit files in the repository. It must not be able to edit the pipeline that
// checks it, or the hook that guards it.
if (useAgent) {
  const inRepo = (path) => {
    const rel = relative(realpathSync(repo), realpathSync(path));
    return !rel.startsWith('..') && !isAbsolute(rel);
  };
  if (inRepo(fileURLToPath(import.meta.url)) || inRepo(protectTests.dir)) {
    fail('patch-daddy is installed inside the repository it should patch, where the agent could change it. '
      + 'Install it outside, for example with npm install -g, or pass --agent none.');
  }
}

// Run files live inside the repository so that the agent can reach them, but stay out of Git.
const excludeFile = (() => {
  const file = git('rev-parse', '--git-path', 'info/exclude');
  return isAbsolute(file) ? file : join(repo, file);
})();
function keepOutOfGit(lines) {
  const known = existsSync(excludeFile) ? readFileSync(excludeFile, 'utf8').split('\n') : [];
  const fresh = lines.filter((line) => !known.includes(line));
  if (!fresh.length) return;
  mkdirSync(dirname(excludeFile), { recursive: true });
  appendFileSync(excludeFile, `${known.length && known.at(-1) !== '' ? '\n' : ''}${fresh.join('\n')}\n`);
}
keepOutOfGit(['/.patch-daddy/']);
if (changes().length) {
  fail('The repository has uncommitted or untracked files. Commit, stash or remove them first.');
}
if (base !== startBranch) git('switch', '-q', base);

const work = join(repo, '.patch-daddy', name);
rmSync(work, { recursive: true, force: true });
mkdirSync(work, { recursive: true });
const shown = (file) => {
  const rel = relative(repo, file);
  return rel.startsWith('..') ? file : rel;
};

// ------------------------------------------------------------------------------------- tests
// Commands that install the dependencies they test, picked from the files in the repository root.
function detectTests() {
  const has = (file) => existsSync(join(repo, file));
  const found = [];
  if (has('pom.xml')) found.push('mvn -B test');
  if (has('gradlew')) found.push('./gradlew test');
  else if (has('build.gradle') || has('build.gradle.kts')) found.push('gradle test');
  if (readdirSync(repo).some((file) => /\.(sln|slnx|csproj|fsproj|vbproj)$/i.test(file))) found.push('dotnet test');
  if (has('uv.lock')) found.push('uv run pytest');
  else if (has('poetry.lock')) found.push('poetry install --no-interaction && poetry run pytest');
  else if (has('Pipfile.lock')) found.push('pipenv sync --dev && pipenv run pytest');
  return found;
}

const tests = args.test?.length ? args.test : detectTests();
if (!tests.length) {
  fail('No test command could be chosen from the files in the repository root. Pass --test "COMMAND". '
    + 'The command must install the dependencies it tests.');
}

// Run a command in the repository, showing its output and keeping the end of it.
function run(command, { input, log, env = process.env } = {}) {
  return new Promise((done) => {
    const stdio = [input === undefined ? 'ignore' : 'pipe', 'pipe', 'pipe'];
    const child = Array.isArray(command)
      ? spawn(command[0], command.slice(1), { cwd: repo, env, stdio })
      : spawn(command, { cwd: repo, env, stdio, shell: true });
    const file = log ? createWriteStream(log, { flags: 'a' }) : null;
    let output = '';
    for (const [stream, out] of [[child.stdout, process.stdout], [child.stderr, process.stderr]]) {
      stream.setEncoding('utf8');
      stream.on('data', (chunk) => {
        output = (output + chunk).slice(-400_000);
        file?.write(chunk);
        out.write(chunk);
      });
    }
    if (input !== undefined) {
      child.stdin.on('error', () => {}); // the command may end without reading its input
      child.stdin.end(input);
    }
    let over = false;
    const finish = (code) => {
      if (over) return;
      over = true;
      file?.end();
      done({ code, output });
    };
    child.on('error', (err) => {
      output += `\n${err.message}`;
      finish(127);
    });
    child.on('close', (code) => finish(code ?? 1));
  });
}

const lastLines = (text, count, limit = 16_000) => text.split('\n').slice(-count).join('\n').slice(-limit).trim();
const firstLines = (text, count) => {
  const lines = text.split('\n');
  return lines.length > count ? `${lines.slice(0, count).join('\n')}\n... (${lines.length - count} more lines)` : text;
};

// Whatever a test run leaves behind is not part of the patch: new files are hidden from Git in
// this clone, and tracked files it changed are put back.
function settle() {
  const left = changes();
  const stray = left.filter(([status]) => status === '??').map(([, path]) => `/${path}`);
  keepOutOfGit(stray);
  const touched = left.filter(([status]) => status !== '??').map(([, path]) => path);
  if (touched.length) {
    git('checkout', 'HEAD', '--', ...touched);
    note(`the tests changed ${touched.length} tracked file(s); they were put back: ${touched.slice(0, 5).join(', ')}`);
  }
}

let gateRuns = 0;
async function gate(label) {
  gateRuns += 1;
  const log = join(work, `tests-${gateRuns}-${label}.log`);
  let failure = null;
  for (const command of tests) {
    say(`tests (${label}): ${command}`);
    const { code, output } = await run(command, { log });
    if (code !== 0) {
      failure = { command, code, log, tail: lastLines(output, 150) };
      break;
    }
  }
  settle();
  note(failure ? `tests FAILED (exit code ${failure.code} from: ${failure.command})` : 'tests passed');
  return failure;
}

// ------------------------------------------------------------------------------------ limits
const TEST_PATHS = [
  /(^|\/)(src\/test|tests?|__tests__|specs?|testing)\//i, // test folders
  /(^|\/)[^/]*(Tests?|[._-]tests?)\//, // MyApp.Tests/, UnitTests/, integration-tests/
  /(^|\/)[^/]*(Tests?|IT|Spec)\.(java|kt|kts|scala|groovy|cs|fs|vb)$/, // FooTest.java, FooTests.cs
  /(^|\/)(test_[^/]*|[^/]*_test|conftest)\.py$/, // test_foo.py, foo_test.py, conftest.py
];
const isTest = (path) => TEST_PATHS.some((pattern) => pattern.test(path));
let bumpFiles = new Set();
const discardedPaths = new Map(); // path -> why its change was thrown away

// Git output, or null where Git cannot answer; for questions that must not stop the run.
const tryGit = (...gitArgs) => {
  try {
    return execFileSync('git', ['-C', repo, ...gitArgs], { ...GIT_OUTPUT, stdio: ['ignore', 'pipe', 'ignore'] });
  } catch {
    return null;
  }
};
const textAtHead = (path) => tryGit('show', `HEAD:${path}`) ?? '';
const textNow = (path) => {
  try {
    return readFileSync(join(repo, path), 'utf8');
  } catch {
    return '';
  }
};
const hits = (marker, text) => text.match(new RegExp(marker.source, marker.flags.includes('g') ? marker.flags : `${marker.flags}g`))?.length ?? 0;

// Ways to skip a Java, C# or Python test while it runs, which the list of the hook leaves out.
const MORE_SKIP_MARKERS = [
  /[[,]\s*Explicit\s*[\](]/, // NUnit: the test runs only when it is asked for by name
  /\bAssert\s*\.\s*(?:Ignore|Inconclusive|Skip\w*)\s*\(/, // NUnit, MSTest, xUnit v3
  /\bAssume\s*\.\s*That\s*\(/, // NUnit
  /\bSkip\s*\.\s*If(?:Not)?\s*\(/, // Xunit.SkippableFact
  /\bassum(?:e(?:True|False|That\w*|NoException|NotNull)|ingThat)\s*\(/, // JUnit and AssertJ assumptions
  /\bnew\s+(?:SkipException|TestAbortedException|AssumptionViolatedException)\s*\(/, // TestNG, JUnit
  /\bpytest\s*\.\s*(?:importorskip|exit)\s*\(/,
  /@(?:skip|skipIf|skipUnless|expectedFailure)\b/, // from unittest import skip
  /^[ \t]*__test__\s*=\s*False\b/m, // pytest leaves the class or module out
];

// Why a change may not stay, or null when it may. Where test edits are allowed, a test file may
// still not disappear or be switched off. A skip marker counts when the file holds more of it
// than before, which is how the hook counts too.
function refusal(status, path) {
  if (bumpFiles.has(path)) return 'bumped file';
  if (!isTest(path)) return null;
  if (!args['allow-test-edits']) return 'test file';
  if (status.includes('D')) return 'test file deleted';
  const before = status === '??' ? '' : textAtHead(path);
  const after = textNow(path);
  return [...protectTests.markers, ...MORE_SKIP_MARKERS].some((marker) => hits(marker, after) > hits(marker, before))
    ? 'skip marker added' : null;
}

// After the agent or a rule ran: nothing stays committed or staged by them, and changes to
// protected files are thrown away. Returns the paths whose changes are kept, and the discarded
// ones with the reason.
function enforceLimits(headBefore) {
  if (git('rev-parse', '--abbrev-ref', 'HEAD') !== patchBranch) {
    fail(`The agent left the branch ${patchBranch}. Stopping; look at the repository before the next run.`);
  }
  if (git('rev-parse', 'HEAD') !== headBefore) {
    git('reset', '-q', '--mixed', headBefore);
    note('the agent committed its work; the commit was undone and the changes were kept');
  } else {
    git('reset', '-q');
  }
  const kept = [];
  const discarded = [];
  const drop = (status, path, why) => {
    if (status === '??') rmSync(join(repo, path), { force: true });
    else git('checkout', 'HEAD', '--', path);
    discarded.push(`${path} (${why})`);
    discardedPaths.set(path, why);
  };
  // A removed test file is put back. A new file with the same content is the test under another
  // name, such as FooTest.java.bak, and goes. Empty files are left out: they all look the same.
  const removedTests = new Set();
  const undecided = [];
  for (const [status, path] of changes('--untracked-files=all')) {
    if (status.includes('D') && isTest(path) && Number(tryGit('cat-file', '-s', `HEAD:${path}`)) > 0) {
      const blob = tryGit('rev-parse', `HEAD:${path}`)?.trim();
      if (blob) removedTests.add(blob);
    }
    const why = refusal(status, path);
    if (why) drop(status, path, why);
    else undecided.push([status, path]);
  }
  for (const [status, path] of undecided) {
    const blob = status === '??' && removedTests.size ? tryGit('hash-object', '--', path)?.trim() : null;
    if (blob && removedTests.has(blob)) {
      drop(status, path, 'copy of a removed test file');
    } else {
      kept.push(path);
    }
  }
  if (discarded.length) {
    note(`discarded ${discarded.length} change(s) to protected files: ${discarded.slice(0, 8).join(', ')}`
      + `${discarded.length > 8 ? ', ...' : ''}`);
  }
  return { kept, discarded };
}

function commit(message) {
  git('add', '-A');
  if (gitOk('diff', '--cached', '--quiet')) return false;
  git('-c', `user.name=${author.name}`, '-c', `user.email=${author.email}`, 'commit', '-q', '-m', message);
  return true;
}

// ------------------------------------------------------------------------------------- rules
const safe = (text) => String(text).replace(/[^A-Za-z0-9._-]+/g, '_');
const ruleKey = (pkg, version) => `${safe(pkg)}@${safe(version)}`;
const ruleFiles = (dir) => (existsSync(dir)
  ? readdirSync(dir).filter((file) => /\.ya?ml$/i.test(file)).sort().map((file) => join(dir, file))
  : []);

async function applyRules(files) {
  const results = [];
  for (const file of files) {
    const { code, output } = await run([astGrep.file, 'scan', '--rule', file, '--update-all'], { log: join(work, 'ast-grep.log') });
    const count = Number(/Applied (\d+) change/.exec(output)?.[1] ?? 0);
    note(code === 0 ? `rule ${shown(file)}: ${count} change(s)` : `rule ${shown(file)} was rejected by ast-grep`);
    results.push({ file, valid: code === 0, count });
  }
  return results;
}

// ------------------------------------------------------------------------------------- agent
const agentPath = astGrep.file.includes('/') || astGrep.file.includes('\\')
  ? `${dirname(astGrep.file)}${delimiter}${process.env.PATH ?? ''}`
  : process.env.PATH;

// The hook check: a plugin with one hook, which writes a file when a Claude Code session starts.
// The file shows that hooks ran in the session patch-daddy started. In bare mode, or with hooks
// switched off in its settings, Claude Code runs none, and then protect-tests does not run either.
// The plugin lives in a temporary folder outside the repository and is written afresh before
// every run, so that the agent, which may edit files in the repository, cannot change a hook.
const hookCheck = { dir: null, ran: null };
function writeHookCheck() {
  if (!hookCheck.dir) {
    const folder = mkdtempSync(join(tmpdir(), 'patch-daddy-'));
    hookCheck.dir = join(folder, 'hook-check');
    hookCheck.ran = join(folder, 'hooks-ran');
    process.on('exit', () => rmSync(folder, { recursive: true, force: true }));
  }
  const json = (file, value) => {
    mkdirSync(dirname(join(hookCheck.dir, file)), { recursive: true });
    writeFileSync(join(hookCheck.dir, file), `${JSON.stringify(value, null, 2)}\n`);
  };
  json('.claude-plugin/plugin.json', {
    name: 'patch-daddy-hook-check', version: self.version, description: 'Writes a file when a session starts, to show that hooks run.',
  });
  // Claude Code fills in CLAUDE_PLUGIN_ROOT; the text is not a template of this file.
  json('hooks/hooks.json', { hooks: { SessionStart: [{ hooks: [{ type: 'command', command: 'node "${CLAUDE_PLUGIN_ROOT}/ran.cjs"', timeout: 10 }] }] } });
  writeFileSync(join(hookCheck.dir, 'ran.cjs'), "require('fs').writeFileSync(process.env.PATCH_DADDY_HOOKS_RAN, new Date().toISOString());\n");
  rmSync(hookCheck.ran, { force: true });
}

const GUARD_VARIABLES = ['PATCH_DADDY_PROTECT_TESTS', 'PATCH_DADDY_HOOK_CHECK', 'PATCH_DADDY_HOOKS_RAN'];
function agentEnv(more = {}) {
  const env = { ...process.env, PATH: agentPath, ...more };
  for (const name of GUARD_VARIABLES) delete env[name];
  if (useHook) {
    env.PATCH_DADDY_PROTECT_TESTS = protectTests.dir;
    env.PATCH_DADDY_HOOK_CHECK = hookCheck.dir;
    env.PATCH_DADDY_HOOKS_RAN = hookCheck.ran;
    env.HOOK_SAFETY_LEVEL = process.env.HOOK_SAFETY_LEVEL ?? 'strict';
  }
  return env;
}

// Ask Claude Code whether it loads protect-tests from the folder the default command names. This
// lists plugins; nothing is sent to a model.
function askPluginList() {
  const asked = spawnSync(`claude${HOOK_OPTION} plugin list --json`, {
    cwd: repo, env: agentEnv(), encoding: 'utf8', shell: true, stdio: ['ignore', 'pipe', 'pipe'], timeout: 60_000,
  });
  const said = (text) => {
    const line = String(text ?? '').split('\n').map((part) => part.trim()).find(Boolean);
    return line ? ` (${line.slice(0, 160)})` : '';
  };
  try {
    const entry = JSON.parse(asked.stdout).find((plugin) => plugin.installPath === protectTests.dir);
    if (entry?.enabled) return { state: 'loaded', detail: '' };
    if (entry) return { state: 'off', detail: said(entry.errors?.[0]) };
    return { state: 'unknown', detail: said(asked.stderr) };
  } catch {
    return { state: 'unknown', detail: said(asked.stderr || asked.error?.message) };
  }
}

// What is known about the hook after a run of the agent. The run goes on in every case: the
// limits are enforced after each agent step with or without the hook.
const checksHooks = useHook && agentCommand.includes('PATCH_DADDY_HOOK_CHECK');
let pluginList = null;
let guardLine = null;
function guardStatus(hooksRan) {
  if (!hooksRan) return 'NOT ACTIVE, Claude Code ran no hooks in its session (bare mode, or hooks are switched off in its settings)';
  if (!pluginList) return 'hooks ran in the session of the agent';
  if (pluginList.state === 'loaded') return 'active, Claude Code loaded the hook and ran hooks in its session';
  if (pluginList.state === 'off') return `NOT ACTIVE, Claude Code reports the hook as switched off${pluginList.detail}`;
  return `NOT CONFIRMED, hooks ran in the session, but Claude Code did not say whether it loaded protect-tests${pluginList.detail}`;
}

let agentRuns = 0;
async function runAgent(step, prompt) {
  const promptFile = join(work, `prompt-${step}.md`);
  writeFileSync(promptFile, prompt);
  say(`agent (${step}): ${agentCommand}`);
  agentRuns += 1;
  if (useHook) {
    writeHookCheck();
    if (agentRuns === 1) {
      note(`PATCH_DADDY_PROTECT_TESTS=${protectTests.dir}`);
      if (args.agent === undefined) pluginList = askPluginList();
    }
  }
  const env = agentEnv({ PATCH_DADDY_PROMPT_FILE: promptFile });
  const { code } = await run(agentCommand, { input: prompt, log: join(work, `agent-${step}.log`), env });
  if (code === 127) fail(`The agent command could not be started: ${agentCommand}`);
  if (code !== 0) note(`the agent command ended with exit code ${code}`);
  if (checksHooks) {
    const status = guardStatus(existsSync(hookCheck.ran));
    if (status !== guardLine) note(`agent guard: ${status}`);
    if (!guardLine || status.startsWith('NOT ACTIVE')) guardLine = status;
  }
}

let bumpDiff = '';
const promptHead = (failure) => `You are one step in patch-daddy, an automated pipeline that patches vulnerable dependencies.
You are in the repository ${repo}, on the branch ${patchBranch}.

## What happened so far

A deterministic tool bumped dependency versions to the versions a vulnerability report asked for.
This is the diff of that bump:

\`\`\`diff
${firstLines(bumpDiff, 250)}
\`\`\`

The pipeline then ran the tests with \`${failure.command}\` and they fail (exit code ${failure.code}).
The end of the output follows; the whole log is in ${shown(failure.log)}.

\`\`\`
${failure.tail}
\`\`\`
`;

const rulePrompt = (failure, folders) => `${promptHead(failure)}
## Your task in this step: ast-grep rules for interface changes

Look for failures caused by an API of a bumped package that changed between the old and the new
version: a name that was renamed, moved to another module or namespace, or removed in favour of a
replacement, or a call whose signature changed.

For each such change, write an ast-grep rule that rewrites the old usage into the new one. Save it
as a YAML file in the folder for its package:

${folders.map(([pkg, version, dir]) => `- ${pkg} ${version}: ${shown(dir)}/`).join('\n')}

A rule file has the keys id, language, rule and fix. Several rules may share one file, separated by
a line holding only \`---\`. Example:

\`\`\`yaml
id: commons-text-escape-html
language: Java
rule:
  pattern: StringEscapeUtils.escapeHtml($ARG)
fix: StringEscapeUtils.escapeHtml4($ARG)
\`\`\`

To see what a rule matches without changing anything, run: \`ast-grep scan --rule FILE\`

## Limits

- Write rule files only. The pipeline applies them itself with \`ast-grep scan --rule FILE --update-all\`
  and throws away every other change you make in this step.
- A rule is saved and reused in other repositories that make the same bump, so it must be right for
  any code base. Leave out anything that is special to this repository.
- Write no rule for failures that are not interface changes, such as changed behaviour,
  configuration or test data. A later step deals with those.
- If nothing fits, write no file and say so in one sentence.
`;

const fixPrompt = (failure, round, ruleNotes, rejected) => `${promptHead(failure)}${ruleNotes.length ? `
These ast-grep rules were already applied to the code:

${ruleNotes.map((line) => `- ${line}`).join('\n')}
` : ''}${round > 1 ? `
Earlier fix rounds already changed the code. Those changes are committed on this branch, and the
test output above comes from the run after them.
` : ''}${rejected.length ? `
In the round before this one, the pipeline threw away your changes to these files, because they
broke the limits below. Do not make them again; find another way.

${rejected.map((line) => `- ${line}`).join('\n')}
` : ''}
## Your task: make the code work with the bumped versions

Find out why the tests fail with the new dependency versions and change the source code so that
they pass. Fix the cause in the code that uses the bumped packages.

## Limits

The pipeline enforces these. It discards changes that break them.

- Do not change the files of the bump; the versions stay as they are:
${[...bumpFiles].map((file) => `  - ${file}`).join('\n')}
${args['allow-test-edits']
    ? '- Change a test only where it uses an API that changed. Do not delete, rename away, skip or weaken tests.\n'
      + '  A change to a test file that deletes it or adds a skip marker is thrown away as a whole.'
    : '- Do not edit, add, delete or skip tests.'}
- Do not commit, and stay on the branch ${patchBranch}.
- The pipeline runs the tests itself when you are done. This is fix round ${round} of ${maxRounds}.
`;

// -------------------------------------------------------------------------------------- flow
const summary = [];
function finish(code, headline) {
  say(headline);
  for (const [label, value] of summary) note(`${label.padEnd(15)}${value}`);
  note(`${'logs'.padEnd(15)}${shown(work)}/`);
  process.exit(code);
}

say(`${self.version} on ${repo} (base branch ${base}), ${Object.keys(targets).length} target version(s)`);
note(`tests: ${tests.join('  |  ')}`);
if (useAgent) {
  const hook = `protect-tests ${protectTests.version}`;
  if (!useHook) note('agent guard: the protect-tests hook is switched off');
  else if (args.agent === undefined) note(`agent guard: ${hook}, which Claude Code loads for its run only`);
  else if (checksHooks) note(`agent guard: ${hook}, for your agent command to load; it names the hook check, so the summary will say whether hooks ran`);
  else note(`agent guard: ${hook} is in PATCH_DADDY_PROTECT_TESTS for your agent command to load`);
}
summary.push(['base branch', base]);

// 1. Baseline
if (!args['skip-baseline']) {
  const failure = await gate('baseline');
  if (failure) {
    summary.push(['tests', `fail before any change: ${failure.command}`]);
    finish(EXIT.baseline, 'STOPPED: the tests already fail on the base branch, so they cannot judge the bump');
  }
}

// 2. Bump
say(`bump with renovate-local ${renovateLocal.version}`);
const bump = await run([
  process.execPath, renovateLocal.script, '--repo', repo, '--base', base, '--rules', targetsFile,
  '--group', name, '--author', args.author,
  ...(renovateConfig ? ['--config', renovateConfig] : []), ...(args['expose-env'] ? ['--expose-env'] : []),
], { log: join(work, 'bump.log') });
if (bump.code > 1) fail(`renovate-local stopped with exit code ${bump.code}; see ${shown(join(work, 'bump.log'))}`);
const allReached = bump.code === 0;
summary.push(['bump', allReached ? 'every target reached' : 'some targets NOT reached; see the table from renovate-local above']);
if (!allReached && !args.partial) {
  finish(EXIT.unreached, 'STOPPED: some targets could not be bumped. Fix the input or pass --partial to go on with the rest');
}
if (!gitOk('rev-parse', '--verify', '-q', `refs/heads/${bumpBranch}`)) {
  summary.push(['result', 'no version had to change']);
  finish(allReached ? EXIT.pass : EXIT.unreached, allReached ? 'PASS: nothing to bump' : 'STOPPED: nothing could be bumped');
}
if (!gitOk('merge-base', '--is-ancestor', base, bumpBranch)) {
  fail(`The branch ${bumpBranch} does not start from the tip of ${base}. Delete it and run again.`);
}

// 3. Branch
git('switch', '-q', '-c', patchBranch, bumpBranch);
bumpFiles = new Set(git('diff', '-z', '--name-only', `${base}...${bumpBranch}`).split('\0').filter(Boolean));
bumpDiff = git('diff', `${base}...${bumpBranch}`);
summary.push(['patch branch', `${patchBranch} (checked out), ${bumpFiles.size} file(s) changed by the bump`]);

// 4. Gate
let failure = await gate('after-bump');
let passedAfter = 'the bump alone';
const ruleNotes = [];
let newRules = [];

// 5a. Rules the library already holds for these targets
if (failure) {
  const known = Object.entries(targets).flatMap(([pkg, version]) => ruleFiles(join(rulesDir, ruleKey(pkg, version))));
  if (known.length) {
    say(`apply ${known.length} rule file(s) from the library ${rulesDir}`);
    const head = git('rev-parse', 'HEAD');
    const results = await applyRules(known);
    enforceLimits(head);
    const used = results.filter((r) => r.valid && r.count > 0);
    if (commit(`Apply ast-grep rules from the rule library\n\n${used.map((r) => `${basename(dirname(r.file))}/${basename(r.file)}: ${r.count} change(s)`).join('\n')}`)) {
      ruleNotes.push(...used.map((r) => `${basename(dirname(r.file))}/${basename(r.file)} (from the library)`));
      failure = await gate('library-rules');
      passedAfter = 'rules from the library';
    } else {
      note('the library rules changed nothing here');
    }
  }
}

// 5b. New rules, written by the agent and applied by patch-daddy
if (failure && useAgent && !args['no-rule-step']) {
  const folders = Object.entries(targets).map(([pkg, version]) => [pkg, version, join(work, 'rules', ruleKey(pkg, version))]);
  for (const [, , dir] of folders) mkdirSync(dir, { recursive: true });
  const head = git('rev-parse', 'HEAD');
  await runAgent('rules', rulePrompt(failure, folders));
  enforceLimits(head);
  if (changes().length) { // only the rule files count in this step
    git('checkout', 'HEAD', '--', '.');
    git('clean', '-fdq');
    note('changes the agent made outside the rule folders were dropped');
  }
  const written = folders.flatMap(([, , dir]) => ruleFiles(dir));
  if (written.length) {
    say(`apply ${written.length} new rule file(s)`);
    const results = await applyRules(written);
    enforceLimits(head);
    newRules = results.filter((r) => r.valid && r.count > 0);
    if (commit(`Apply new ast-grep rules for the bumped packages\n\n${newRules.map((r) => `${basename(dirname(r.file))}/${basename(r.file)}: ${r.count} change(s)`).join('\n')}`)) {
      ruleNotes.push(...newRules.map((r) => `${basename(dirname(r.file))}/${basename(r.file)} (new)`));
      failure = await gate('new-rules');
      passedAfter = 'new ast-grep rules';
    } else {
      note('the new rules changed nothing that may be changed');
    }
  } else {
    note('the agent wrote no rule');
  }
}

// 6. Direct fixes by the agent
let fixRounds = 0;
if (failure && useAgent) {
  const fixBase = git('rev-parse', 'HEAD');
  let rejected = [];
  for (let round = 1; round <= maxRounds && failure; round += 1) {
    const head = git('rev-parse', 'HEAD');
    await runAgent(`fix-${round}`, fixPrompt(failure, round, ruleNotes, rejected));
    const { kept, discarded } = enforceLimits(head);
    rejected = discarded;
    fixRounds = round;
    if (!commit(`patch-daddy fix round ${round}`)) {
      note('the agent changed nothing that may be changed');
      continue;
    }
    note(`the agent changed ${kept.length} file(s)`);
    failure = await gate(`fix-${round}`);
    passedAfter = `fix round ${round}`;
  }
  if (!failure && git('rev-parse', 'HEAD') !== fixBase) { // one commit for the fixes instead of one per round
    git('reset', '-q', '--soft', fixBase);
    commit(`Fix code for the bumped packages\n\nWritten by the coding agent in ${fixRounds} round(s); the tests pass.`);
  }
}

// 7. Result
if (guardLine) summary.push(['agent guard', `protect-tests ${protectTests.version}: ${guardLine}`]);
if (ruleNotes.length) summary.push(['rules applied', ruleNotes.join(', ')]);
if (discardedPaths.size) {
  const listed = [...discardedPaths].slice(0, 6).map(([path, why]) => `${path} (${why})`).join(', ');
  summary.push(['discarded', `changes to ${discardedPaths.size} protected file(s): ${listed}`]);
}
if (failure) {
  summary.push(['tests', `still fail: ${failure.command}; see ${shown(failure.log)}`]);
  if (fixRounds) summary.push(['fix rounds', `${fixRounds} of ${maxRounds} used; their commits are on the branch`]);
  if ([...discardedPaths.keys()].some(isTest) && !args['allow-test-edits']) {
    summary.push(['hint', 'test files were protected; --allow-test-edits lets rules and the agent adapt them']);
  }
  finish(EXIT.tests, `FAILED: the tests do not pass on ${patchBranch}. A person has to look at it`);
}

const saved = [];
for (const rule of newRules) {
  const dir = join(rulesDir, basename(dirname(rule.file)));
  mkdirSync(dir, { recursive: true });
  let target = join(dir, basename(rule.file));
  for (let n = 2; existsSync(target) && readFileSync(target, 'utf8') !== readFileSync(rule.file, 'utf8'); n += 1) {
    target = join(dir, basename(rule.file).replace(/(\.ya?ml)$/i, `-${n}$1`));
  }
  copyFileSync(rule.file, target);
  saved.push(target);
}
if (saved.length) summary.push(['rules saved', `${saved.length} new rule file(s) in ${rulesDir}`]);
summary.push(['tests', `pass after ${passedAfter}`]);
const changedTests = git('diff', '-z', '--name-only', `${bumpBranch}..HEAD`).split('\0').filter((path) => path && isTest(path));
if (changedTests.length) {
  summary.push(['tests changed', `${changedTests.length} test file(s), read these first: ${changedTests.slice(0, 6).join(', ')}`
    + `${changedTests.length > 6 ? ', ...' : ''}`]);
}
summary.push(['next', `review with "git log -p ${base}..${patchBranch}", merge, then rescan`]);
finish(allReached ? EXIT.pass : EXIT.unreached,
  allReached ? `PASS: ${patchBranch} is ready for review` : `PARTIAL: the tests pass on ${patchBranch}, but some targets were not bumped`);
