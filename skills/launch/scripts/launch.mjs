#!/usr/bin/env node
import { existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { parseArgs } from 'node:util';
import { SKILL, VERSION, Stop, findChrome, hyperframesVersion, readJson, round, run, write, writeJson } from './lib/util.mjs';

const HELP = `launch ${VERSION}: a launch film your repository can prove

  launch setup                       install the pinned runtime (once)
  launch doctor                      what works on this machine
  launch scan <repo>                 read a repository without running it
  launch new <repo> [--kind <k>] [--music <m>] [--audience <who>] [--duration <s>]
                                     start a workspace in <repo>/launch
                                     kinds: launch, teaser, demo, feature
                                     music: bright, drive, calm, none
  launch plan                        what filming would run, and a digest of it
  launch shoot --approve <digest>    film the takes in demo.json (--yes: it is your own code)
         [--retake <id>|all]         film one again; the old take is moved, not deleted
  launch import <id> <file> [--by <who>] [--licence <text>] [--note <text>] [--retake]
                                     use your own recording, .cast or screenshot
  launch sheet [--format f] [--phone] [--at 0.1,0.9]
                                     a contact sheet from the cut, in seconds
  launch cut   [--format f] [--force]
                                     write the HyperFrames project to cut/<format>
  launch check [--format f]          proof, framing, text size, hashes, secrets
  launch render [--format f] [--draft] [--fps n]
                                     formats: wide, vertical, loop, all
                                     with music and a cover, ready to post
  launch verify                      run the demo again: is the film still true?
  launch blame ["<words>"] [--since <commit>] [--film]
                                     which commit made a line false. --film shows it,
                                     before and after, side by side
  launch report                      write report.html

Run it inside the workspace, or pass --dir <workspace>.`;

const { values: o, positionals: [command, ...args] } = parseArgs({
  allowPositionals: true,
  options: {
    dir: { type: 'string' }, format: { type: 'string' }, audience: { type: 'string' }, kind: { type: 'string' }, music: { type: 'string' }, duration: { type: 'string' }, approve: { type: 'string' }, yes: { type: 'boolean' },
    // A plain switch for import, which already names its take.
    retake: process.argv.includes('import') ? { type: 'boolean' } : { type: 'string', multiple: true }, by: { type: 'string' }, note: { type: 'string' }, licence: { type: 'string' }, phone: { type: 'boolean' }, at: { type: 'string' }, force: { type: 'boolean' },
    draft: { type: 'boolean' }, since: { type: 'string' }, film: { type: 'boolean' }, fps: { type: 'string' }, json: { type: 'boolean' }, help: { type: 'boolean', short: 'h' }, version: { type: 'boolean' },
  },
});

function workspace() {
  const from = resolve(o.dir ?? '.');
  for (const d of [from, join(from, 'launch')]) if (existsSync(join(d, 'demo.json'))) return d;
  throw new Stop('no workspace here', 'Run `launch new <repo>`, or pass --dir <workspace>.');
}
const formats = (ws) => {
  const f = o.format ?? 'wide';
  if (f !== 'all') return f.split(',');
  const film = readJson(join(ws, 'film.json'));
  return ['wide', ...(film.loop ? ['loop'] : []), ...(film.vertical !== false ? ['vertical'] : [])];
};
const say = (s) => console.log(s);
const clip = (s) => (process.stdout.columns && s.length > process.stdout.columns ? s.slice(0, process.stdout.columns - 1) + '…' : s);
const near = (p) => relative(process.cwd(), p) || '.';
const print = (value, text) => console.log(o.json ? JSON.stringify(value, null, 2) : text);

const commands = {
  setup() {
    const [a, b] = process.versions.node.split('.').map(Number);
    if (a < 22 || (a === 22 && b < 19)) throw new Stop(`Node ${process.versions.node} is too old`, 'HyperFrames needs Node 22.19 or newer.');
    const r = spawnSync('npm', ['ci', '--omit=dev', '--no-fund', '--no-audit'], { cwd: SKILL, stdio: 'inherit', env: { ...process.env, PUPPETEER_SKIP_DOWNLOAD: '1' }, shell: process.platform === 'win32' });
    if (r.error?.code === 'ENOENT') throw new Stop('npm is not installed', 'Some systems package it apart from Node. Install npm, then run `launch setup` again.');
    if (r.status !== 0) throw new Stop('npm could not install the runtime', `Run \`npm ci\` in ${SKILL} and read its message.`);
    // HyperFrames ships its own skills. Some agents look for SKILL.md at any depth and would add them behind the user's back.
    const inner = join(SKILL, 'node_modules/hyperframes/dist/skills');
    if (existsSync(inner)) for (const d of readdirSync(inner)) rmSync(join(inner, d, 'SKILL.md'), { force: true });
    return commands.doctor();
  },
  doctor() {
    const has = (c, a) => { try { return run(c, a).status === 0; } catch { return false; } };
    const rows = [
      ['Runtime (HyperFrames ' + hyperframesVersion() + ')', existsSync(join(SKILL, 'node_modules/hyperframes')), 'launch setup'],
      ['Chrome or Chromium', Boolean(findChrome()), 'install Chrome, or set LAUNCH_CHROME to its path'],
      ['ffmpeg and ffprobe', has('ffmpeg', ['-version']) && has('ffprobe', ['-version']), 'install FFmpeg'],
      ['Terminal takes (python3, bash)', process.platform !== 'win32' && has('python3', ['-V']) && has('bash', ['--version']), process.platform === 'win32' ? 'use WSL, or import a .cast file' : 'install python3 and bash'],
      ['Network cut off while filming', process.platform === 'linux' && has('unshare', ['--map-current-user', '-n', 'true']), 'optional: only Linux with user namespaces has it', true],
    ];
    if (o.json) {
      const checks = rows.map(([name, ok, fix, optional = false]) => ({ name, ok, fix, optional }));
      console.log(JSON.stringify(checks, null, 2));
    } else {
      for (const [name, ok, fix, optional] of rows) console.log(`${ok ? 'ok      ' : optional ? 'without ' : 'missing '} ${name}${ok ? '' : `: ${fix}`}`);
    }
    if (rows.some(([, ok, , optional]) => !ok && !optional)) process.exitCode = 1;
  },
  async scan() {
    const { scan, printScan } = await import('./lib/scan.mjs');
    const s = scan(args[0] ?? '.');
    print(s, printScan(s));
  },
  async new() {
    const { scan } = await import('./lib/scan.mjs');
    const { KINDS } = await import('./lib/kinds.mjs');
    const { MOODS } = await import('./lib/music.mjs');
    const kind = o.kind ?? 'launch', K = Object.hasOwn(KINDS, kind) && KINDS[kind], music = o.music ?? K.music;
    if (!K) throw new Stop(`kind "${kind}" is unknown`, `Use ${Object.keys(KINDS).join(', ')}.`);
    if (music !== 'none' && !Object.hasOwn(MOODS, music)) throw new Stop(`music "${music}" is unknown`, `Use ${Object.keys(MOODS).join(', ')} or none. A file of your own goes in film.json.`);
    const s = scan(args[0] ?? '.'), ws = o.dir ? resolve(o.dir) : join(s.repo, 'launch');
    if (existsSync(join(ws, 'film.json'))) throw new Stop(`${near(ws)} already has a film`, 'Edit it, or pass --dir for another workspace.');
    mkdirSync(ws, { recursive: true });
    const seconds = Number(o.duration ?? K.seconds), length = [Math.max(5, seconds - K.spread), seconds + K.spread];
    if (!(seconds > 0)) throw new Stop(`duration "${o.duration}" is not a number of seconds`);
    writeJson(join(ws, 'pitch.json'), {
      kind, audience: o.audience ?? 'someone who just opened the README', problem: '', action: '', result: '',
      openings: [{ line: '', firstFrame: '', clarity: 0, visual: 0, provable: 0 }, { line: '', firstFrame: '', clarity: 0, visual: 0, provable: 0 }], chosen: 0, why: '', close: '',
    });
    writeJson(join(ws, 'demo.json'), { repo: relative(ws, s.repo) || '.', setup: [], takes: {} });
    writeJson(join(ws, 'film.json'), { title: s.name, promise: '', length: { wide: length, vertical: length }, music, look: { vertical: { safe: [0.12, 0.2] } }, scenes: [], loop: { scenes: [] } });
    write(join(ws, '.gitignore'), 'cut/*/assets/\ncut/*/.hyperframes/\nout/.*\nout/sheet-*\nout/work-*\ntakes/_outtakes/\n');
    console.log(`${near(ws)} is ready: ${kind}, about ${seconds} s, music ${music}.\n  pitch.json  two openings, and why one won\n  demo.json   what to film\n  film.json   the script: scenes, words, camera\nFormats of all three: ${join(SKILL, 'references')}`);
  },
  async plan() {
    const { planShoot, printPlan } = await import('./lib/shoot.mjs');
    const p = planShoot(workspace());
    print({ commands: p.commands, read: p.read, risks: p.risks, digest: p.digest, isolated: p.isolated }, printPlan(p));
  },
  async shoot() {
    const { shoot } = await import('./lib/shoot.mjs');
    const { takesPrint, loadTake } = await import('./lib/takes.mjs');
    const ws = workspace(), r = await shoot(ws, { approve: o.approve, yes: o.yes, retake: o.retake, say });
    if (!r.filmed.length) say('Nothing to film: every take is here. Use --retake <id> to film one again.');
    for (const id of r.filmed) { const t = await loadTake(ws, id); say(`sealed   ${id}  ${round(t.duration, 1)} s${t.meta.secrets.length ? `  POSSIBLE SECRET: ${t.meta.secrets.join(', ')}` : ''}`); }
    say(`takes    ${takesPrint(ws)}`);
  },
  async import() {
    const { importTake, setAside } = await import('./lib/takes.mjs');
    const [id, file] = args, ws = workspace();
    if (!id || !file) throw new Stop('launch import needs a take name and a file');
    if (o.retake) setAside(ws, id);
    const m = await importTake(ws, id, resolve(file), { from: o.by, note: o.note, licence: o.licence });
    say(`sealed   ${id}  ${m.size?.join(' x ') ?? 'terminal'}${m.duration ? `, ${round(m.duration, 1)} s` : ''}, marked as supplied`);
  },
  async cut() {
    const { cut } = await import('./lib/cut.mjs');
    const ws = workspace();
    for (const f of formats(ws)) {
      const c = await cut(ws, f, { force: o.force });
      say(`${near(c.dir)}  ${c.duration} s, ${c.scenes.length} scenes${c.pending.length ? `, ${c.pending.length} pending` : ''}`);
      for (const k of c.kept) say(`  kept your edits: ${k}`);
      for (const n of c.notes) say(`  ${n}`);
    }
  },
  async sheet() {
    const { sheet } = await import('./lib/render.mjs');
    const ws = workspace();
    for (const f of formats(ws)) { const r = await sheet(ws, f, { at: o.at?.split(',').map(Number), phone: o.phone }); say(`${near(r.file)}  at ${r.times.join(', ')} s`); }
  },
  async check() {
    const { checkFilm, checkFormat } = await import('./lib/check.mjs');
    const ws = workspace(), all = [await checkFilm(ws)];
    for (const f of formats(ws)) all.push(await checkFormat(ws, f));
    if (o.json) console.log(JSON.stringify(all.map(({ cut: _, ...x }) => x), null, 2));
    else {
      const n = (s) => all[0].claims.filter((c) => c.status === s).length;
      say(`words    ${n('proved')} proved, ${n('seen')} seen, ${n('voice')} narration, ${n('false') + n('unproved')} without proof`);
      say(`takes    ${all[0].takes}, untouched since filming`.replace(/, untouched.*/, all[0].errors.some((e) => e.startsWith('takes:')) ? ', CHANGED' : ', untouched since filming'));
      for (const f of all.slice(1)) say(`${f.format.padEnd(8)} ${f.duration} s, ${f.errors.length ? `${f.errors.length} to fix` : 'fits'}`);
      for (const x of all) { for (const e of x.errors) say(`  fix    ${e}`); for (const w of x.warnings) say(`  note   ${w}`); }
    }
    if (all.some((x) => x.errors.length)) process.exitCode = 1;
  },
  async render() {
    const { render } = await import('./lib/render.mjs');
    const { report } = await import('./lib/report.mjs');
    const ws = workspace();
    for (const f of formats(ws)) {
      const r = await render(ws, f, { draft: o.draft, force: o.force, fps: o.fps, say });
      say(`${near(r.file)}\n  ${round(r.duration, 2)} s, ${r.width} x ${r.height}, ${round(r.bytes / 1e6, 1)} MB, every frame decodes`);
      if (r.music) say(`  music  ${r.music.file ?? r.music.mood}${r.music.bpm ? `, ${r.music.bpm} bpm` : ''}, ${round(r.lufs, 1)} LUFS`);
      if (r.cover) say(`  cover  ${near(r.cover)}`);
      if (r.webp) say(`${near(r.webp)}  ${round(r.webpBytes / 1e6, 1)} MB for the README. Last and first frame match ${round(r.seam * 100, 1)}%`);
      if (r.pending.length) say(`This is an animatic: ${r.pending.map((p) => p.take).join(', ')} still to film.`);
    }
    await report(ws);
    say(`takes    ${(await import('./lib/takes.mjs')).takesPrint(ws)}\n${near(join(ws, 'report.html'))}`);
  },
  async verify() {
    const { verify } = await import('./lib/verify.mjs');
    const { report } = await import('./lib/report.mjs');
    const ws = workspace(), v = await verify(ws, { say: o.json ? () => {} : say });
    await report(ws, v);
    if (o.json) console.log(JSON.stringify(v, null, 2));
    else {
      for (const t of v.takes) { say(`${t.status === 'same' ? 'same    ' : 'CHANGED '} ${t.id}${t.look ? `  picture ${round(t.look * 100, 1)}% alike` : ''}`); for (const l of (t.gone ?? []).slice(0, 6)) say(clip(`  - ${l}`)); for (const l of (t.came ?? []).slice(0, 6)) say(clip(`  + ${l}`)); }
      for (const l of v.lies) say(`\nNOT TRUE  "${l.text}"\n  ${l.why}`);
      for (const c of v.claims.filter((x) => x.unchecked)) say(`unchecked  "${c.text}": ${c.unchecked}`);
      say({ true: '\nStill true.', drifted: '\nStill true, but the output changed. Consider filming it again.', stale: '\nThe film is out of date. To see which commit did it: launch blame --film' }[v.verdict]);
    }
    if (v.verdict === 'stale') process.exitCode = 1;
  },
  async blame() {
    const { blame, makeBlame } = await import('./lib/blame.mjs');
    const quiet = o.json ? () => {} : say, ws = workspace(), b = await blame(ws, { words: args.join(' ') || undefined, since: o.since, say: quiet });
    const films = {}; // one commit can break two lines
    for (const r of b.lines) {
      quiet(`\n${r.true ? 'TRUE    ' : 'NOT TRUE'}  "${r.text}"`);
      if (!r.found) { quiet(`  ${r.why}`); continue; }
      const c = r.after;
      quiet(`  ${r.true ? 'not yet in' : 'true in   '}  ${r.before.hash}  ${clip(r.before.subject)}`);
      quiet(`  ${r.true ? 'true since' : 'false since'} ${c ? `${c.hash}  ${c.subject}  (${c.date})` : 'your uncommitted changes'}`);
      for (const u of r.unsure ?? []) quiet(`  or        ${u.hash}  ${u.subject}  (the demo does not run there)`);
      for (const f of r.files.slice(0, 5)) quiet(`  changed    ${f.file}  ${f.lines.length} line${f.lines.length === 1 ? '' : 's'}`);
      if (o.film && !r.true) { const h = c?.hash ?? 'uncommitted', n = films[h] = (films[h] ?? 0) + 1; r.film = await makeBlame(ws, r, { draft: o.draft, say: quiet, as: n > 1 ? `${h}-${n}` : h }); for (const f of [r.film.video, r.film.image, r.film.note]) quiet(`  ${near(f)}`); }
    }
    if (o.json) console.log(JSON.stringify(b, null, 2));
    else say(b.lines.length ? `\n${b.tried} of ${b.commits + 1} versions tried.` : 'Every line still holds. Nothing to blame.\nTo ask when a line became true: launch blame "<some of its words>"');
  },
  async report() {
    const { report } = await import('./lib/report.mjs');
    const ws = workspace(); await report(ws); say(near(join(ws, 'report.html')));
  },
};

if (o.version) console.log(VERSION);
else if (o.help || !command) console.log(HELP);
else if (!commands[command]) { console.error(`launch: no command "${command}"\n\n${HELP}`); process.exitCode = 1; } else {
  try { await commands[command](); } catch (e) {
    if (!(e instanceof Stop)) throw e;
    console.error(`launch: ${e.message}${e.fix ? `\n  fix: ${e.fix}` : ''}`);
    process.exitCode = e.code;
  }
}
