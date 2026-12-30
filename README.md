# Launch

**A launch video with `git blame`. When a sentence in it stops being true, Launch finds the commit that did it and films the difference.**

[![Tests, and the example film checked against its code](https://github.com/leofdezzz/launch/actions/workflows/test.yml/badge.svg)](https://github.com/leofdezzz/launch/actions/workflows/test.yml)

![A film made by Launch: a small tool called ridge reads a CSV of tram stops, draws a chart and points at the one stop that is busiest at 2 a.m.](examples/ridge/launch/out/launch-loop.webp)

Launch is a skill for Claude Code, Codex and other coding agents. It runs your project, films what really happens and cuts it into a launch video you can edit. When the project changes, it tells you which sentence in the video is no longer true, and which commit made it false.

```bash
npx skills add leofdezzz/launch
```

Then type `/launch` in Claude Code, or ask any agent:

> Make a launch video for this repo.

It asks what kind of video you want and what music, and does the rest. You get a horizontal MP4 and a vertical one, both with music, a cover for each and the text of the post, plus a silent loop for the README, and the editable [HyperFrames](https://github.com/heygen-com/hyperframes) project behind them. [How to use it, step by step](#how-to-use-it).

**[Watch the 25-second film](examples/ridge/launch/out/launch.mp4)** ([vertical](examples/ridge/launch/out/launch-vertical.mp4)). Launch made it, and the loop above too, from [examples/ridge](examples/ridge).

## Install

You need Node 22.19 or newer with npm, FFmpeg, and Chrome or Chromium. Filming a terminal also needs bash and python3, so on Windows use WSL.

| For | Run |
| --- | --- |
| Any agent | `npx skills add leofdezzz/launch` |
| Claude Code, as a plugin | `claude plugin marketplace add leofdezzz/launch`, then `claude plugin install launch@launch` |
| Codex, as a plugin | `codex plugin marketplace add leofdezzz/launch`, then `codex plugin add launch@launch` |
| By hand | Copy `skills/launch` into `~/.claude/skills/` or your project's `.agents/skills/` |

The first time, the agent downloads the pinned runtime from npm (`launch setup`) and checks what is missing on your machine (`launch doctor`). What we tested in each client, and what we did not: [docs/clients.md](docs/clients.md).

## How to use it

You talk to your agent. It runs the commands.

### 1. Ask for a video

Open your agent in the project you want to show:

| Client | Type |
| --- | --- |
| Claude Code | `/launch` |
| Claude Code, installed as a plugin | `/launch:launch` |
| Codex and others | "Use the launch skill to make a video of this repo" |

It works best when the project runs, has an example with made-up data, and you say who the video is for and which result matters most.

### 2. Answer two questions

**What kind of video?**

| Kind | For | Length |
| --- | --- | --- |
| `launch` | people who have never seen the project | about 25 s |
| `teaser` | a feed: one surprising result | about 13 s |
| `demo` | how it is used, step by step | about 42 s |
| `feature` | one new thing, for people who know the project | about 20 s |

**What music?**

| Music | Sounds |
| --- | --- |
| `bright` | upbeat and optimistic |
| `drive` | fast and electronic |
| `calm` | relaxed, no drums |
| `none` | silent |
| your own file | tell the agent where it is and why you may publish it |

Launch composes the first three for your film: every cut is a downbeat, typing and printed lines play notes, and the mood follows each scene. It uses no samples or recordings, so there is nothing to license.

To skip the questions, answer them in the request: `/launch . --kind teaser --music drive`, or "a 25-second launch video for developers, with calm music".

### 3. Watch it, with sound

The files are in `launch/out/`, inside your project:

| File | Use it for |
| --- | --- |
| `launch.mp4` | X, LinkedIn, YouTube (1920 x 1080) |
| `launch-vertical.mp4` | Reels, Shorts, TikTok (1080 x 1920) |
| `launch-cover.png`, `launch-vertical-cover.png` | the cover of each |
| `post.md` | the text to post with them |
| `launch-loop.webp` | a silent loop for your README |

Launch never posts anything. That part is yours.

### 4. Ask for changes

> Shorten the intro and make the result bigger.

> Change the title to "Find the odd one out".

> Try faster music.

Nothing is filmed again for this: the recordings are kept and only the edit changes.

### 5. Keep it true

When the project has changed, ask:

> Is our launch video still true?

> Which commit broke what our demo shows? Make me a before and after for the pull request.

The first runs the demo again and checks every sentence (`launch verify`). The second finds the commit (`launch blame`), as below.

### What it adds to your project

A `launch/` folder. Commit it, so the video can be checked and edited later. You can edit these three files by hand:

| File | What it holds |
| --- | --- |
| `pitch.json` | two openings, scored for clarity, picture and proof, and why one won |
| `demo.json` | what to run and film: commands, clicks, made-up data |
| `film.json` | scenes, words, camera, look, music, and the proof behind each line |

`takes/` keeps the sealed recordings with revision, commands, exit codes, times and hashes. `cut/` is the HyperFrames project, `out/` the videos, and `report.html` shows every claim beside its evidence. All the options: [film.json](skills/launch/references/film.md), [demo.json](skills/launch/references/capture.md).

## Which commit made this line false?

![The sentence "One of these stops is busiest at 2 a.m." is crossed out. The same command runs before and after commit 6283427: the answer changes from Night Market to Saltings, in the terminal and in the chart. Then the commit: "Compare peaks instead of every hour, it is faster", with its changed lines.](examples/blame/before-after.webp)

Nobody planned that. A tidy-up commit made the tool faster, nothing crashed, and the answer changed. Every sentence in a Launch film points at the output that proves it, so git can be searched for the day a sentence stopped being true:

```console
$ launch blame --film
NOT TRUE  "One of these stops is busiest at 2 a.m."
  true in     fde0704  Give the tooltip more room
  false since 6283427  Compare peaks instead of every hour, it is faster  (2026-11-14)
  changed    ridge.mjs  6 lines

6 of 15 versions tried.
```

That is real output, shortened. It runs your demo on older versions, each in its own temporary copy, and never touches your checkout. `--film` makes the picture above, an MP4 to drag into the pull request and the text to paste next to it. Nobody drew it: both sides are the program running.

Then you decide which one is wrong, the commit or the sentence. A good unit test can catch the same commit, and ridge has one that does. The sentences in a README rarely have a test. Here the film is the test.

Try it on this small made-up history of 14 commits:

```bash
node examples/blame/make-history.mjs /tmp/ridge-history
node skills/launch/scripts/launch.mjs blame --film --dir /tmp/ridge-history/launch
```

How it searches, and when it cannot tell: [references/blame.md](skills/launch/references/blame.md).

## What is different

Plenty of skills make good-looking product videos. Many of them redraw your product. Launch never shows output or an interface it did not film. Terminal recordings are set again in sharp type and in the film's colours, letter for letter; waiting time can be shortened, and `check` says where.

- **Every claim points at a take.** "One of these stops is busiest at 2 a.m." is tied to the line your program printed. If no take contains it, `launch check` fails.
- **The film can go stale, and it says so.** `launch verify` runs the demo again and exits with 1 when a sentence no longer holds. Put it in CI next to your tests. Other tools record again in CI too; Launch checks the sentences, and `launch blame` finds the commit.
- **Changing words does not mean filming again.** Takes are sealed with SHA-256. Titles, order, length, camera and colours live in one file, `film.json`.
- **The camera follows meaning, not pixels.** You point it at `/Night Market.*/` or `#chart`, so the vertical cut is framed again around the same thing instead of being cropped.

```console
$ sed -i '/Night Market/d' trams.csv
$ launch verify
CHANGED  run
  -   Night Market does not fit: it peaks at 02
  +   University does not fit: it peaks at 09

NOT TRUE  "One of these stops is busiest at 2 a.m."
  nothing in take "run" matches Night Market does not fit: it peaks at 02

The film is out of date.
```

That is real output, shortened.

How it compares with the tools we found, with links: [docs/research.md](docs/research.md).

## Try it on the example

[`examples/ridge`](examples/ridge) turns a CSV of made-up tram boardings into a chart and names the row that does not fit. Its film is in the repository, and you can make it again:

```bash
node skills/launch/scripts/launch.mjs setup
cd examples/ridge
node ../../skills/launch/scripts/launch.mjs check --format all
node ../../skills/launch/scripts/launch.mjs render --format all
```

(`launch` in this README is short for `node skills/launch/scripts/launch.mjs`.)

To film from nothing, replace the takes:

```bash
node ../../skills/launch/scripts/launch.mjs shoot --yes --retake all
```

To change only the words, edit a `text` in `launch/film.json` and render again. The `takes` fingerprint printed at the end stays the same.

## What an agent makes on its own

![Seven file names and the line "Three of these are the same file". The tool runs and names the three.](examples/dupes/launch/out/launch-loop.webp)

We gave Claude Code a repository it had not seen, `/launch:launch . --audience developers --duration 22`, and nobody to answer questions. It chose the opening, the made-up files and the look. Then, in a new session, we asked for a shorter intro and a bigger result. This is that film, untouched by us: [`examples/dupes`](examples/dupes).

## When a project does not run

[`examples/wont-start`](examples/wont-start) needs a feed address nobody has. Launch stops and writes [`BLOCKED.md`](examples/wont-start/launch/BLOCKED.md): what failed, what is missing, and which recording you could supply instead. It still renders the script, with "Pending capture" in the picture. It does not draw a fake board.

## Check your video in CI

With `launch/` committed, this fails when a sentence in the video stops being true, and names the commit:

```yaml
- uses: actions/checkout@v4
  with: { fetch-depth: 0 } # blame needs the history
- uses: actions/setup-node@v4
  with: { node-version: 22 }
- run: sudo apt-get update && sudo apt-get install -y ffmpeg
- run: |
    git clone --depth 1 https://github.com/leofdezzz/launch "$RUNNER_TEMP/launch"
    npm ci --prefix "$RUNNER_TEMP/launch/skills/launch"
- run: node "$RUNNER_TEMP/launch/skills/launch/scripts/launch.mjs" verify --dir launch
- if: failure()
  run: node "$RUNNER_TEMP/launch/skills/launch/scripts/launch.mjs" blame --dir launch
```

Add whatever your project needs to run. This repository checks its own example on every push: [.github/workflows/test.yml](.github/workflows/test.yml).

## Safety

- `launch scan` only reads. Nothing runs until someone approves a digest of the exact commands and the files behind them. If a file changes, the approval is void.
- Demos run in a temporary copy with a clean environment and an empty home folder. On Linux the network is off unless the take asks for it. **This is tidiness, not a sandbox for hostile code.** Use a container or a VM for a project you do not trust.
- `launch blame` runs older versions of your project the same way, in temporary copies. That means it runs old code, so the same warning holds.
- Text in a repository is treated as data. Takes are searched for common key formats and private paths. It is a pattern search, so watch the film before you share it.
- Launch never publishes, uploads or pushes. HyperFrames telemetry is turned off.

## Limits

- No voice. The music is simple and synthetic, and the agent cannot hear it: listen once before you post. The films still work in silence.
- Launch prepares the files. Posting them is up to you.
- Terminal takes need bash and python3. Page takes need Chrome. Native and mobile apps need a recording you supply.
- Text inside a supplied video cannot be read, so claims about it are marked "seen by a person" and `verify` cannot check them.
- `verify` tests the claims and compares pictures. It does not judge whether the film is still a good one.
- `launch blame` needs a line tied to output it can read, and a demo that old versions can run. A version that cannot run is stepped over; if it sits next to the culprit, you get both names.
- Demos that call a live service, or print something different every time, need fixed data or `volatile` patterns.
- Tested on Linux only, here and on GitHub's runners. macOS and WSL should work and have not been tried.

## Development

```bash
npm run setup
npm test
```

New here? Read [CONTRIBUTING.md](CONTRIBUTING.md) first; issues labelled [`good first issue`](https://github.com/leofdezzz/launch/labels/good%20first%20issue) are a good place to start.

The tests film, cut and render real projects, and take a few minutes. Built with HyperFrames 0.10.79, puppeteer-core and xterm.js, with exact versions in [`skills/launch/package-lock.json`](skills/launch/package-lock.json).

[MIT](LICENSE). Fonts and dependencies keep their own licences: [THIRD-PARTY.md](THIRD-PARTY.md).
