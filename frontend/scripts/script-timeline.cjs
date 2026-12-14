// script-timeline: plans a movie script with the app's own parser and planner and shows where every scene really
// starts and ends, so a script timed to a reference video can be checked without opening the app.
//
//   npm run script:timeline -- ../spoof-scripts/pushpa-2-spoof-3d.txt --reference 10:03
//   node scripts/script-timeline.cjs <script.txt> [--reference 10:03 | 603] [--max-drift 0.5] [--json]
//
// Per scene it prints the length the script asks for (length=), the length the planner gives it, the difference
// ("drift"), when the scene starts, and when its last line and last sound effect land. A line whose at= runs past
// the end of its scene is listed too: the planner keeps every line inside its scene, so it would be cut off there.
// It exits with 1 when a scene drifts by more than --max-drift seconds (default 0.5), a line runs that far past its
// scene, or the whole movie misses --reference by more than that, and with 2 when it was not given something it can read.
//
// The script you pass is only ever read as text and handed to the parser. The code this tool runs is the app's own
// source, loaded from src/ (nothing outside it, and nothing that is not a relative import).
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const SRC = path.resolve(__dirname, '..', 'src');
const MAX_SCRIPT_BYTES = 2 * 1024 * 1024;
const MAX_REFERENCE_SECONDS = 6 * 60 * 60;
const USAGE = 'Usage: node scripts/script-timeline.cjs <script.txt> [--reference 10:03 | 603] [--max-drift 0.5] [--json]';

class UsageError extends Error {}

const cache = new Map();
function load(file) {
  if (!file.startsWith(SRC + path.sep)) throw new UsageError(`Refusing to load ${file}: it is outside src/.`);
  if (cache.has(file)) return cache.get(file).exports;
  const module = { exports: {} };
  cache.set(file, module);
  const compiled = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
    fileName: file,
  });
  const localRequire = (name) => {
    if (!name.startsWith('.')) throw new UsageError(`${path.relative(SRC, file)} imports "${name}", which this tool cannot load (it only runs plain app code).`);
    const base = path.resolve(path.dirname(file), name);
    const found = [`${base}.ts`, path.join(base, 'index.ts')].find((c) => fs.existsSync(c));
    if (!found) throw new UsageError(`${path.relative(SRC, file)} imports ${name}, which is not a .ts file under src/.`);
    return load(found);
  };
  new Function('module', 'exports', 'require', compiled.outputText)(module, module.exports, localRequire);
  return module.exports;
}

/** "10:03", "10:03.5" or "603" -> seconds; anything else is refused. */
function parseDuration(text, what) {
  const clock = /^(\d{1,3}):([0-5]?\d(?:\.\d+)?)$/.exec(text);
  const plain = /^\d+(?:\.\d+)?$/.exec(text);
  const seconds = clock ? Number(clock[1]) * 60 + Number(clock[2]) : plain ? Number(text) : NaN;
  if (!Number.isFinite(seconds) || seconds < 0 || seconds > MAX_REFERENCE_SECONDS) {
    throw new UsageError(`${what} must be seconds (603) or minutes:seconds (10:03), not "${text}".`);
  }
  return seconds;
}

function readArgs(argv) {
  const args = { file: null, reference: null, maxDrift: 0.5, json: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') args.json = true;
    else if (a === '--reference' || a === '--max-drift') {
      if (i + 1 >= argv.length) throw new UsageError(`${a} needs a value.`);
      const text = argv[++i];
      if (a === '--reference') args.reference = parseDuration(text, a);
      else if (/^\d+(?:\.\d+)?$/.test(text) && Number(text) <= 60) args.maxDrift = Number(text);
      else throw new UsageError(`--max-drift must be a number of seconds from 0 to 60, like 0.5, not "${text}".`);
    } else if (a === '--help' || a === '-h') throw new UsageError(USAGE);
    else if (a.startsWith('-') && a !== '-') throw new UsageError(`Unknown option ${a}. ${USAGE}`);
    else if (args.file === null) args.file = a;
    else throw new UsageError(`Only one script at a time. ${USAGE}`);
  }
  if (args.file === null) throw new UsageError(USAGE);
  return args;
}

function readScript(file) {
  const resolved = path.resolve(process.cwd(), file);
  let stat;
  try { stat = fs.statSync(resolved); } catch { throw new UsageError(`Cannot read ${file}: no such file.`); }
  if (!stat.isFile()) throw new UsageError(`${file} is not a file.`);
  if (stat.size > MAX_SCRIPT_BYTES) throw new UsageError(`${file} is ${stat.size} bytes; a script is read up to ${MAX_SCRIPT_BYTES}.`);
  return fs.readFileSync(resolved, 'utf8');
}

const clock = (t) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
const r2 = (n) => Math.round(n * 100) / 100;

function main() {
  const args = readArgs(process.argv.slice(2));
  const source = readScript(args.file);
  const { parseComedyScript } = load(path.join(SRC, 'app/features/story-agent/comedy-script.ts'));
  const { planMovie, movieLength } = load(path.join(SRC, 'app/features/story-agent/story-movie.ts'));

  const script = parseComedyScript(source);
  // The same plan the page makes before any voice is recorded: every character present, lines timed from their words.
  const movie = planMovie(script.scenes, () => true, (s) => s.estimatedSeconds, () => [], false, (s) => script.edits[s.number], () => null);

  let declaredTotal = 0;
  let allDeclared = movie.length > 0;
  const scenes = movie.map((m) => {
    const declared = script.edits[m.number]?.seconds ?? null;
    if (declared) declaredTotal += declared; else allDeclared = false;
    return {
      number: m.number,
      headline: m.headline,
      declared,
      planned: r2(m.duration),
      drift: declared ? r2(m.duration - declared) : null,
      start: r2(m.start),
      lastLineEnd: r2(Math.max(0, ...m.timeline.lines.map((l) => l.end))),
      lastEffect: r2(Math.max(0, ...m.fx.map((f) => f.at))),
    };
  });
  const plannedTotal = r2(movieLength(movie));
  // What the movie should add up to: the reference you gave, else (when every scene sets its length) their sum.
  const target = args.reference ?? (allDeclared ? declaredTotal : null);
  const drifting = scenes.filter((s) => s.drift !== null && Math.abs(s.drift) > args.maxDrift).map((s) => s.number);
  const offTarget = target !== null && Math.abs(plannedTotal - target) > args.maxDrift;
  // at= times are kept in the script as written; the plan has already pulled them inside their scene.
  const cutLines = [];
  for (const m of movie) {
    for (const [index, asked] of Object.entries(script.edits[m.number]?.times ?? {})) {
      if (asked.end - m.duration > args.maxDrift) cutLines.push({ scene: m.number, line: Number(index) + 1, runsTo: r2(asked.end), sceneLength: r2(m.duration) });
    }
  }
  const result = {
    title: script.title, style: script.style, badge: script.badge,
    scenes, declaredTotal: declaredTotal || null, plannedTotal, target, difference: target === null ? null : r2(plannedTotal - target),
    driftingScenes: drifting, cutLines, warnings: script.warnings, ok: drifting.length === 0 && cutLines.length === 0 && !offTarget,
  };

  if (args.json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(`${script.title} | ${script.style} | ${scenes.length} scenes | ${script.warnings.length} warnings${script.badge === null ? '' : ` | badge "${script.badge}"`}`);
    console.log('scene                         | length= | planned |  drift |   starts          | last line | last effect');
    for (const s of scenes) {
      const mark = drifting.includes(s.number) ? '!' : ' ';
      console.log(`${String(s.number).padStart(2)} ${s.headline.slice(0, 26).padEnd(26)} | ${String(s.declared ?? '-').padStart(7)} | ${s.planned.toFixed(2).padStart(7)} | ${(s.drift === null ? '-' : s.drift.toFixed(2)).padStart(6)}${mark}| ${s.start.toFixed(2).padStart(8)} (${clock(s.start).padStart(5)}) | ${s.lastLineEnd.toFixed(2).padStart(9)} | ${s.lastEffect.toFixed(2).padStart(11)}`);
    }
    console.log(`planned ${plannedTotal.toFixed(2)}s (${clock(plannedTotal)})${target === null ? '' : ` | target ${target}s (${clock(target)}) | difference ${result.difference.toFixed(2)}s`}`);
    for (const c of cutLines) console.log(`cut: scene ${c.scene}, line ${c.line} runs to ${c.runsTo.toFixed(2)}s but the scene is ${c.sceneLength.toFixed(2)}s long`);
    for (const w of script.warnings.slice(0, 25)) console.log(`warning: ${w}`);
    if (script.warnings.length > 25) console.log(`... and ${script.warnings.length - 25} more warnings`);
    const problems = [];
    if (drifting.length) problems.push(`scene${drifting.length === 1 ? '' : 's'} ${drifting.join(', ')} drift${drifting.length === 1 ? 's' : ''}`);
    if (cutLines.length) problems.push(`${cutLines.length} line${cutLines.length === 1 ? ' runs' : 's run'} past ${cutLines.length === 1 ? 'its' : 'their'} scene`);
    if (offTarget) problems.push('the movie misses its target');
    console.log(result.ok ? 'OK' : `NOT OK (tolerance ${args.maxDrift}s): ${problems.join('; ')}`);
  }
  process.exitCode = result.ok ? 0 : 1;
}

try {
  main();
} catch (error) {
  // A bad argument or file is the person's to fix; say so plainly and without a stack trace.
  console.error(error instanceof UsageError ? error.message : `script-timeline failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 2;
}
