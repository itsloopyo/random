# headshot-runtime

Webcam head tracking to build into your own app or game. Camera frames go in, and a 6DoF
head pose comes out: position in centimetres, rotation in degrees.

It runs inside your app, so your users have no separate tracker to install. Pick the way in
that matches what you are building:

| You are making | Use | See |
|---|---|---|
| A web page or browser game | `@itsloopyo/headshot`, the npm package | [In a web page](#in-a-web-page) |
| An Electron app | The npm package, with its native tracker program beside the app | [In an Electron app](#in-an-electron-app) |
| A Godot 4.3+ game | The Godot addon, a `HeadshotTracker` node | [In a game engine](#in-a-game-engine) |
| A Unity 2021.3+ game | The Unity package, a `HeadshotTracker` component | [In a game engine](#in-a-game-engine) |
| An Unreal Engine 5.8 game | The Unreal plugin, a game instance subsystem | [In a game engine](#in-a-game-engine) |
| A program in C, C++, C# or anything that calls C | `headshot_engine`, a shared library with a C API | [From C](#from-c) |
| A program in another language that can start a process | `headshot-tracker`, JSON lines on stdin and stdout | [Without Electron](#without-electron) |
| A Rust program | The `headshot` and `headshot-ort` crates | [In a native app (Rust)](#in-a-native-app-rust) |
| An Android app | The JNI library and its Kotlin class | [In an Android app](#in-an-android-app) |
| An iPhone or iPad app | ARKit's face tracking, centred and smoothed here | [On iPhone and iPad](#on-iphone-and-ipad) |

In every one a pose is x, y and z in centimetres and yaw, pitch and roll in degrees, on
OpenTrack's axes.

```js
import { startHeadTracker } from '@itsloopyo/headshot';

const tracker = await startHeadTracker({ onPose: () => {} });

function draw() {
  const pose = tracker.poseAt(); // { x, y, z, yaw, pitch, roll, ... } or null
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
```

## Add it to a game with Claude Code

Each release's packages are published on https://github.com/itsloopyo/rt-testing, with a Claude
Code plugin. Its one skill, `head-tracking`, looks at a project, says everything it is about to
change, the credit the models' licence requires included, and waits for a go-ahead. Then it
installs that release's package, or upgrades the one there, and wires it up: the view, a setting
for the player, a camera choice, recenter and the credit.

```sh
claude --plugin-url https://github.com/itsloopyo/rt-testing/releases/latest/download/claude_plugin.zip
```

Then "add head tracking to my game", or "upgrade head tracking". It covers Godot, Unity and
Unreal projects, web games, Electron apps, games on their own engine (the C library) and
Capacitor iPhone and iPad apps, and says what is ready for Android. Another coding agent can
unpack that `claude_plugin.zip` and follow its `skills/head-tracking/SKILL.md`. The skill's
source is `distribution/claude-plugin/skills/head-tracking`: `SKILL.md`, and a guide for each
kind of project in `platforms`.

To try the skill from this checkout on a project of your own, with nothing published:

```sh
pixi run -e native try-skill godot C:/games/my-godot-game
pixi run -e native try-skill unity C:/games/my-unity-game --agent "claude --model sonnet"
pixi run -e native try-skill web C:/games/my-three-game --agent codex
pixi run -e native try-skill c C:/games/my-engine --agent "opencode --prompt" --prompt "Check the head tracking."
```

It builds the package named (`godot`, `unity`, `unreal`, `c`, `web` or `android`, as
`release.json` names them), makes the plugin with only that package in
`release/engines/try-<package>`, and starts the agent in the project without pixi's environment,
asking it to add head tracking unless `--prompt` says otherwise. Claude Code, with or without
`--agent`, starts with the plugin loaded and `release/engines` added with `--add-dir`. Any other
agent gets the prompt as its last argument, with the path of the skill's `SKILL.md` added.
Claude Code has to be installed either way: making the plugin runs `claude plugin validate`.

The skill then works as it would from a release, except:

- The package is this checkout's code under `Cargo.toml`'s version, which is the last release's
  until the next one is cut. To try an upgrade, use a project with an older release. A project
  the trial installs into holds a build no release has: use a copy, not a game you ship from.
- The package has libraries for this machine only, so the skill says other systems get no
  tracking where a release would cover them.
- It looks for no newer release.
- Claude Code reads the skill's own files without asking. They are outside the project, so
  without `--add-dir` each read needs approval: a headless `claude -p` run was refused them.
- `android` installs nothing: it shows what the skill tells an Android project.

The packages build with the pixi tasks `tools/try_skill.py` names, and need what those need:
Unreal Engine 5.8 for `unreal`, Windows x64 for `c`, Windows or macOS and Docker for `web`, and
Docker for `android`. On Windows the first build of any of them but `android` also builds ONNX
Runtime from source (`tools/build_onnxruntime.py`), which takes an hour or more, once per user.

## Try it

You need Docker and [pixi](https://pixi.sh). Build the package first:

```sh
pixi run package
```

### In a web page

Run `pixi run demo`, open http://127.0.0.1:8090/demo/hello.html and allow the camera. The page
is `packages/headshot/demo/hello.html`, the smallest whole use of the package:

```html
<button id="recenter">Recenter</button>
<pre id="out">Starting...</pre>
<script type="module">
  import { startHeadTracker } from '../dist/index.js';

  const out = document.getElementById('out');
  let centred = false;
  const tracker = await startHeadTracker({ onPose: () => {}, onCentre: () => (centred = true) });
  document.getElementById('recenter').onclick = () => tracker.recenter();
  // ...then each frame, tracker.poseAt() gives { yaw, pitch, roll, x, y, z, ... } or null.
</script>
```

Rotation shows straight away. Position stays at zero until there is a centre: the tracker
takes one the first time your head holds still, and Recenter takes a new one. A page has to
come from a web server, as here: opened straight from disk, the tracker's workers can't load.
`http://127.0.0.1:8090/demo/` is a fuller demo: a small first person shooter where your head
looks and the mouse aims, with the tracker's status.

### In a terminal

On a Mac with Apple silicon, or on Windows (x64), build the native tracker too, then start it
by hand:

```sh
pixi run native
pixi run package
(echo '{"type":"start"}'; cat) | packages/headshot/dist/host/darwin-arm64/headshot-tracker
```

On Windows the program is `packages/headshot/dist/host/win32-x64/headshot-tracker.exe`, run
from Git Bash. It prints a `ready` line, a `started` line naming the camera, then a `frame`
line for each camera frame with the `pose` in it (`null` while there is no head). Type
`{"type":"recenter"}` and Enter to recenter, and Ctrl+C to stop.

## In a web page

### Build the package

With Docker and [pixi](https://pixi.sh) installed:

```sh
pixi run package
```

This writes `packages/headshot/dist`. `index.js` and its types are what your page imports.
`assets/` (about 80 MB) holds the tracker's workers, its WebAssembly, ONNX Runtime Web and the
models. Ship `dist` with your app as one folder. The tracker loads `assets/` from beside
`index.js`, from your own app's files: nothing is downloaded from the internet. If a bundler
moves `index.js` away from `assets/`, pass the folder's address as `assetsUrl`. It has to be on
the page's own origin.

The page does not need to be cross-origin isolated.

### Track a head

```js
import { startHeadTracker } from '@itsloopyo/headshot';

const tracker = await startHeadTracker({
  onPose: () => {},
  onError: (e) => console.error(e),
});
const DEG = Math.PI / 180;

// camera: a three.js camera. Yaw and sway turn and move the other way on three.js's axes.
function draw() {
  const pose = tracker.poseAt();
  if (pose) camera.rotation.set(pose.pitch * DEG, -pose.yaw * DEG, pose.roll * DEG, 'YXZ');
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);
```

`startHeadTracker` opens the camera and loads the nets at the same time, and resolves once
both are ready.

| Option | What it is |
|--------|------------|
| `onPose` | Called for each frame the tracker reads, with the pose, or `null` when that frame gave none. Required. |
| `onError` | Called once if the tracker fails, after it has stopped. Unset, the error is reported as uncaught. |
| `assetsUrl` | Where `dist/assets` is served from. Unset, the `assets` folder beside `index.js`. |
| `backend` | `'wasm'` (the CPU), `'webgpu'` or `'native'`. Unset or `'auto'`: the native tracker if `native` is given and it starts; otherwise, on a phone or tablet whose browser has WebGPU (unless `cpuWorkers` is given), whichever of `'webgpu'` and `'wasm'` is the faster when timed at the start, and `'wasm'` everywhere else. |
| `native` | The app's native tracker, in an Electron app. See [In an Electron app](#in-an-electron-app). |
| `cpuWorkers` | How many workers run the pose net on the CPU. Unset, the core count less two, from 1 to 4. |
| `fovDeg` | The camera's diagonal field of view in degrees. Unset, 56 (`DEFAULT_FOV_DEG`). |
| `smoothing` | See [Smoothing](#smoothing). |
| `poseReads` | How many times a tracked frame reads the head with the pose net: `'four'` (unset), `'spread'` (six), `'all'` (19) or `'one'`. With more than one, the first read gives the head's place and size and its rotation is the average of the others', so more reads average more of the pose net's noise out of the rotation and are more work for the pose net every frame. In the browser and in the native tracker; a tracker with no pose net (ARKit, Vision) takes no notice of it. |
| `video` | A playing `<video>` of the camera. Unset, the tracker opens a camera itself and closes it at `stop()`. |
| `cameraId` | Which camera to open, an id from `listCameras()`. Unset, the default camera. |
| `onCentre`, `centre` | See [The centre](#the-centre). |
| `cameraTilt`, `onCameraTilt` | See [The camera's tilt](#the-cameras-tilt). |

The tracker:

| Member | What it does |
|--------|--------------|
| `poseAt(nowMs?)` | The pose to draw now, or `null` while no head is tracked. Call it once per drawn frame: it fills in between camera frames so the view doesn't step at the camera's rate. |
| `recenter()` | Takes the next tracked frame as the centre. Resolves `true` once taken, `false` if no head was tracked within a quarter of a second. |
| `setFov(deg)` | Changes the field of view from the next frame. Drops the centre. |
| `setSmoothing(smoothing)` | Changes the filter. |
| `setPoseReads(reads)` | Changes how many times a frame the pose net reads the head, as the `poseReads` option, from the next frame read. The centre stays; the tracker can give no pose for a few frames while it measures how far apart the new reads are. A name it does not know throws a `RangeError`. On a tracker whose `poseNet` is `null` it does nothing more than check the name. |
| `stop()` | Stops tracking, and closes the camera if the tracker opened it. |
| `tracking` | Whether a head is being tracked. |
| `status` | Diagnostics: the crop, the localizer's box and score, `rate_hz` against `camera_hz`, `behind`, the pose net's time and capture-to-pose latency. |
| `backend` | `'wasm'`, `'webgpu'` or `'native'`. |
| `simd`, `cpuWorkers` | On the CPU, `'relaxed'` or `'plain'` SIMD (plain is about a fifth of the speed), and the worker count. |
| `poseNet` | The pose net in use: `'pose-c4'`. `null` for ARKit and Vision. |
| `poseReads` | The pose net's reads a frame, as started with or last set: `'one'`, `'four'`, `'spread'` or `'all'`. `null` for ARKit and Vision. |
| `frames` | Where camera frames are read: `'worker'`, `'page'` or `'native'`. |

`listCameras()` returns `{ id, label }` for each camera. It is empty until the page has camera
permission.

### The pose

On OpenTrack's axes, relative to the centre. No gain or response curve is applied: add your
own if you want one.

| Field | What it is |
|-------|------------|
| `x`, `y`, `z` | Sway, heave and surge, in centimetres. |
| `yaw`, `pitch`, `roll` | Degrees. |
| `qw`, `qx`, `qy`, `qz` | The same rotation as a quaternion. |
| `captureMs` | When the frame was captured, on `performance.now()`'s clock. |
| `recentered` | True on the first pose from a new centre. |

### Smoothing

```js
tracker.setSmoothing({ filter: 'hold', amount: 1.0, holdMoves: 1.0, afterHold: 1.0, afterHoldFilter: 'accela' });
```

Those are the defaults, exported as `DEFAULT_SMOOTHING`.

| Field | What it is |
|-------|------------|
| `filter` | `'steady'`, `'hold'`, `'accela'`, `'one-euro'` or `'off'`. |
| `amount` | For `hold`, `accela` and `one-euro`: 0 lightest to 1 heaviest. `steady` has no amount. |
| `holdMoves` | For `hold`: how firmly an axis the head isn't moving is held while another moves, 0 to 1. |
| `afterHold` | For `hold`: the amount of a second filter run after it, 0 for none. |
| `afterHoldFilter` | That filter: `'accela'` (the default) or `'one-euro'`. |

No filter runs twice. `off` is the pose as the tracker read it.

`steady` is a Kalman filter on each axis that judges from the picture in the head's box
whether the head is moving: still, it averages the net's frame-to-frame noise away; moving,
it followed a turn 7 to 10 ms behind the pose on the owner's recordings. It has no amount.

`hold` runs on `steady`'s output. It reads from the face whether the head is moving. It holds a
still head steady and follows a moving one without the lag a fixed filter adds to slow turns.

The filter after it smooths a moving head, and the pose trails the head by more the higher
`afterHold` is. The default is `accela` at 1 with `holdMoves` at 1. On the owner's
recordings, with `hold` at 0.5 and `holdMoves` at 0.5, `accela` at 0.65 trailed a turn of 5 to
20 degrees a second by about 0.14 s and a faster one by about 0.09 s. `one-euro` at 0.75
trailed by as much and was smoother on a move, but a still head swayed under it by about a
tenth of a degree in yaw where under `accela` it swayed by a hundredth.

`accela` and `one-euro` run on the pose as read, not on `steady`'s output: they were tuned on
it.

### The centre

The pose is relative to a centre. The tracker takes one the first time the head holds still,
and again only when `recenter()` is called. Until there is one, the position stays at zero. To
start later sessions already centred, keep it:

```js
const tracker = await startHeadTracker({
  onPose: () => {},
  centre: localStorage.getItem('headshot-centre') ?? undefined,
  onCentre: (centre) => localStorage.setItem('headshot-centre', centre),
});
```

A centre is only valid for the same camera at the same field of view. One from another tracker
version or field of view makes the start reject with `CentreRefusedError`.

### The camera's tilt

The tracker finds which way is up and levels the centre by it, so a lean toward the screen reads
as forward however the head was pitched at the centre. A head's turns are read in its own frame at
the centre, so a turn reads as yaw however the camera (a laptop's lid leant back, a webcam looking
down from a monitor) is pitched, with the tilt known or not. The levelled centre is given to `onCentre` again. It is
kept as version 2, which versions of the tracker from before it refuse. `cameraTilt: false`
turns this off.

`onCameraTilt` is called with `{ measuring: true }` when the tilt starts being worked out (the
centre is not levelled meanwhile), then with what was found:

- from the frames: `rollDeg`, `pitchDeg` (positive when the camera looks up), `fovDeg` (the
  diagonal field of view it measured, which the tracker does not take up) and their spreads
  `rollSdDeg`, `pitchSdDeg` and `logFocalSd`. In the browser also `ranOn`, `"webgpu"` or
  `"cpu"`, and `gpuRefused` when there was a GPU and it was not used, with why.
- from a phone's or tablet's gravity: `rollDeg`, `pitchDeg` and `source: "gravity"`.
- `{ error }` if it could not be found. Tracking goes on unlevelled.

In a phone's or tablet's browser, with the front camera, the tracker levels by the device's
gravity (`devicemotion`) when the page gets motion events within a second of the start, and
reads it again when the screen turns. iOS sends them only once the page has asked with
`DeviceMotionEvent.requestPermission()` from a tap; the package never asks, so ask before the
start if you want it. The mapping from the device's axes to the camera's is derived from the
W3C spec and has not been checked on a device.

Otherwise the tilt net (`assets/models/geocalib`, 31 MB, under its own CC BY 4.0 licence beside
it) is fetched once the first pose is out, runs in a worker of its own on one frame a second
until it has three, and is then let go. It runs on the GPU where the browser has WebGPU and a
read there after the first takes under 3 s, unless the app chose `backend: 'wasm'`, and
otherwise on one CPU thread. On a desktop:

| | GPU (WebGPU) | CPU, one thread |
|---|---|---|
| a read | 1.5 s the first, about 0.1 s after | 6 to 8 s each |
| start to `onCameraTilt` | about 10 s | about 30 s |

On the CPU the worker uses up to 512 MB of WebAssembly memory, the package's cap; a Node run of
the net held about 800 MB in all. Tracking goes on meanwhile, sharing the CPU. Whether a
phone's GPU runs the net has not been checked. When the frames turn with the screen, the
measured tilt is turned with them; frames that turn a way the tracker is not told (the other
way about, unsaid) are measured again. ARKit does not measure it.

### Loading ahead of time

Load the nets on a loading screen, with no camera open, so starting later only opens the
camera:

```js
import { prepareHeadTracker } from '@itsloopyo/headshot';

const prepared = await prepareHeadTracker();
// later:
const tracker = await prepared.start({ onPose: () => {} });
```

A prepared tracker starts once; `startable` says whether it still can. A camera that fails to
open leaves it startable. `dispose()` releases it unstarted.

### Busy pages

On a desktop the default backend runs the pose net on the CPU in workers, not on the GPU, so a
game holding the GPU doesn't starve it. Ask for `'webgpu'` there only on a page that leaves the
GPU idle. On a phone or tablet with WebGPU the tracker times a frame's pose reads on both at the
start and keeps the faster: an Android phone took over 200 ms on its GPU against 53 on its CPU,
and an iPhone whose CPU read slowly tracked well on its GPU. A phone or tablet is
what the browser says: an Android, iPhone or iPad user agent, or `userAgentData.mobile`. If the
GPU cannot load or run the pose net, the console says why and the CPU is used. The choice is
made once, at the start, on a blank frame's reads, as many as the tracker starts with (four
unless `poseReads` says otherwise), and a later `setPoseReads` does not make it again; the GPU's
first read, which compiles its shaders, is waited for however long it takes.
`status.behind` turns true when the tracker has read under 85% of the camera's frames for a
second, and false again above 95%.

### Demo

`pixi run demo` builds the package and serves `packages/headshot/demo` at
http://127.0.0.1:8090/demo/. It is a yard to walk round and shoot targets in, drawn with WebGL 2
and no libraries, where the look and the aim are two things: the mouse aims the gun, and your
head turns the view one to one on top of that and leans it as far as 20 cm. The gun stays where
the mouse put it while you look away, and a reticle marks where the round will land, so it
crosses the screen as your head turns. W A S D walk, Space jumps, Shift sprints, C crouches, the left button fires,
the right button raises the sights and the next press lowers them, R reloads, Home recenters and Esc brings back the menu.
Started with a finger, it plays with thumbs: one on the left of the picture walks, one on the
right aims, and Fire, Jump and Sights are buttons. The demo tracks on the CPU; `?backend=webgpu`
or `?backend=auto` in the address picks another backend.
The menu sets the smoothing as `setSmoothing` takes it, starting from `DEFAULT_SMOOTHING`. It
also sets the reads a frame, 4, 6 or 19, as `setPoseReads` takes them (`'four'`, `'spread'`,
`'all'`), and they change on the running tracker. The browser keeps both for the next visit.
The smoothing's Defaults button forgets the kept smoothing, so from then on the menu starts from
whatever `DEFAULT_SMOOTHING` is in the package it loads.

With the sights up it works as the head-tracking mods' default aim mode, sights locked. The view
zooms in 1.5 times, and the head's turn and the lean across the view are scaled down by the
same ratio so they move the picture as far as at the hip. The head still turns the view, and
the gun stays on the aim: with your head turned it sits off to one side, sights still lined up.
A lean sideways or up and down moves the gun and the round's start point with the eye, so the
sights stay lined up wherever you lean.
Leaning in brings the eye up to the sights, and stops short of the back of the gun.

`demo.js` is the page, the controls and the few lines that put the head's pose on top of the
aim and place the reticle. `ads.js` is the sights: JavaScript ports of cameraunlock-core's
`AdsFade`, its `LeanHandover` in sights locked, and its zoom compensation. `world.js` is the yard and its rules, and
`render.js` the drawing.

The window (`window.html`) and RC racing (`racing.html`) are labs, not yet shown to everyone:
open the demo as http://127.0.0.1:8090/demo/?labs, and a row of buttons at the top of the menu
switches between them and the yard for the rest of the visit. Opening either page by its own
address shows the row too. The window and RC racing draw the scene from where
your head is, through the screen's own rectangle, so the screen works as a window onto a scene
behind it: desktop VR with a webcam, as an off-axis projection (`offaxis.js`). How true it looks rests on three numbers in their menus: the screen's width, your
distance from it and the camera's field of view. The browser keeps them, and the yard uses the
same field of view. Full screen makes the window the whole screen. Before the camera starts, the
view drifts by itself.

- **The window** is a room behind the screen with five lights to find, each by one move: raise
  your head to look over a low wall, duck to see under a high table, lean to see behind a
  column, lean right to see along a hall through a doorway, and come in close to the screen to
  reach the light at the end of the hall, which is in sight from the start. `window-world.js` is the room.
- **RC racing** is a model circuit on a table behind the screen, seen from where you sit. The
  arrows or W A S D drive, R puts the car back on the track, and on a touch screen there are
  buttons. Your head looks: rise to see over the flask, and duck to look in under the bridge of
  books. The laps are timed, and the browser keeps the best. Until the first race the car drives
  itself. `racing-world.js` is the table, the car and the laps.

A demo opened from another's menu while the camera is on starts it again on the same camera and
centre. `shared.js` holds what the demos share: the smoothing and reads menus and what is
carried from one to the next. `shell.js` is the page around the window and RC racing, and
`scene.js` their drawing.

To put the demo on a website, serve `demo` and `dist` beside each other, as they are in
`packages/headshot`, over HTTPS: a browser lets a page open the camera only on HTTPS or on
localhost. A page on another site that shows the demo in an iframe has to give the iframe
`allow="camera"`, or the browser refuses it the camera.

The menu of each demo ends with the credit the Headshot Model Licence asks for wherever the
models are given out, "Head tracking by Headshot" and this repository's address, and links to
the code's licence, the models' licence and the third-party notices in `dist`. `hello.html`
carries the credit on its last line. Keep them when you put the demo on a site.

Each release puts the demo, as built for that release, on this repository's GitHub Pages site
(the `pages` job in `.github/workflows/release.yml`), at
https://itsloopyo.github.io/headshot-runtime/demo/. The site is `release/pages`, which
`tools/release_assets.py` writes: `demo` and `dist` without `dist/host` and `dist/ios`. The site
is public, models included. Pages has to be set to deploy from GitHub Actions, and the
`github-pages` environment has to allow the release tags (`v*`) to deploy. The `pages` job runs
after the release is published, so if it fails the release is out and only the job needs
re-running, within a day while its upload is kept.

## In an Electron app

The page can track in the browser as above, but the package also includes a native tracker,
`headshot-tracker`, which the app runs beside itself. It opens the camera and runs the nets on
native ONNX Runtime (Core ML on Apple silicon), on its own high-priority threads, and the page
gets the same API and the same poses. Nothing is installed on the user's machine: the program,
ONNX Runtime and the models are files in the package.

### Build it

Build on each system you ship for. It opens the camera on a Mac with Apple silicon and on
Windows (x64); built anywhere else it says so and stops, and the page tracks in the browser.
(`pixi run native` stops on an Intel Mac: Microsoft's ONNX Runtime package has no library for
it.) macOS needs Xcode's command line tools. Windows needs Visual Studio 2022's C++ build tools,
git and CMake: there the first run builds ONNX Runtime from source, which takes an hour or more.

```sh
pixi run native     # the tracker for this machine
pixi run package    # the package, with every native tracker built so far
```

This adds `dist/host`:

| Path | What it is |
|------|------------|
| `index.js` | The Node side: finds the tracker, starts it, lists cameras. |
| `electron-main.js` | `serveHeadTracker`, for the Electron main process. |
| `electron-preload.cjs` | The preload lines, for a non-sandboxed preload to `require`. |
| `models/` | The native models. |
| `darwin-arm64/` etc. | The program, ONNX Runtime and their licences, per system. |

### Wire it up

Main process:

```js
import { ipcMain } from 'electron';
import { serveHeadTracker } from '@itsloopyo/headshot/host/electron-main';

serveHeadTracker({ ipcMain });
```

Preload script (a sandboxed preload can't `require` a file, so the lines are written out):

```js
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('headTracker', {
  open: async (listener) => {
    // (A line with another tracker's number is one an earlier tracker wrote, still on its way: dropped.)
    let mine;
    ipcRenderer.removeAllListeners('headshot:line');
    ipcRenderer.on('headshot:line', (_event, number, line) => {
      if (number === mine) listener(line);
    });
    const number = await ipcRenderer.invoke('headshot:open');
    if (number === false) return false;
    mine = number;
    return true;
  },
  send: (line) => ipcRenderer.send('headshot:send', line),
  close: () => ipcRenderer.send('headshot:close'),
  cameras: () => ipcRenderer.invoke('headshot:cameras'),
});
```

Page:

```js
import { listCameras, prepareHeadTracker } from '@itsloopyo/headshot';

const prepared = await prepareHeadTracker({ native: window.headTracker });
// Native camera ids differ from the browser's: list them for the tracker you got.
const cameras = await listCameras(prepared.backend === 'native' ? window.headTracker : undefined);
const tracker = await prepared.start({ cameraId: cameras[0]?.id, onPose: () => {} });
```

If there is no native tracker for the machine, or it doesn't start, the page tracks in the
browser and logs why; `backend: 'native'` rejects instead.

Things to know:

- The tracker ends when its page stops it, reloads or closes, or the app quits.
- A page that can reach it can turn the camera on without Electron's permission checks. If your
  app shows pages it didn't write, pass `allow` to decide per request. A command it refuses ends
  that page's tracker with an error.
- With electron-builder, list the system folders and `models` under `asarUnpack`: a program
  can't run from inside an asar archive. If you move `dist/host`, pass its folder as `dir`.
- On macOS the camera is requested in your app's name, so `Info.plist` needs
  `NSCameraUsageDescription`. Hardened-runtime signing has not been tried.
- `HEADSHOT_COREML` in the app's environment picks where the nets run on a Mac: `ane` (the
  default), `gpu`, `all`, `cpu` or `off` (ONNX Runtime's CPU).
- `HEADSHOT_CAMERA_TILT=off` in the app's environment turns off measuring the camera's tilt
  ([The camera's tilt](#the-cameras-tilt)); so does `cameraTilt: false` at the start.
- On macOS, `pixi run vision` builds `headshot-vision`, which reads the head with Apple's Vision
  framework instead of the Headshot nets. Start it with `serveHeadTracker({ ..., tracker:
  'vision' })`. It measures the camera's tilt with the same `camera-tilt` line and
  `HEADSHOT_CAMERA_TILT`, and writes `camera-tilt-measuring` when it starts, on the Core ML nets `pixi run -e native native-coreml` writes into
  `darwin-arm64/geocalib`. Those take 16:9 and 4:3 frames on macOS 13 or later; for any other
  frame, Mac or system the `camera-tilt` line has an `error` and the centre is not levelled.

### Without Electron

`@itsloopyo/headshot/host` has `startNativeTracker` and `nativeCameras`; give the page a
`native` of four functions (`NativeHost` in the types).

Or run `headshot-tracker` yourself. It takes lines of JSON on stdin (`start`, `recenter`,
`fov`, `smoothing`, `pose-reads`, `centre`, `cameras`, `camera-tilt`, `stop`) and writes lines of JSON on stdout (`ready`,
`started`, `start-failed`, a `frame` for each camera frame the tracker reads and for one at
which a recenter was answered (a frame let go as too late while fresher ones come, or skipped
by the tracker's pace, has none), `centre-set`, `centre-refused`,
`cameras`, `ended`, `error`, `camera-tilt-measuring`, `camera-tilt`). `crates/headshot-native/src/main.rs` defines them.
`camera-tilt-measuring` comes when the camera opens and its tilt starts being measured, and
`camera-tilt` once it is measured, a few seconds after: `rollDeg`,
`pitchDeg` (positive when the camera looks up), `fovDeg` (the diagonal field of view it
measured, which the tracker does not take up: send `fov` to use it, though the centre goes with
it) and each one's spread, `rollSdDeg`, `pitchSdDeg`, `logFocalSd`. If it can't be measured the
line has only `error`, and tracking goes on with the centre unlevelled. A `ready` line with
`"cameraTilt":true` says the tilt will be measured; `{"type":"camera-tilt","measure":false}`
turns it off (and ends a measuring under way) until `{"type":"camera-tilt","measure":true}`,
which has it measured from the next `start`. A tracker whose `ready` line has no `cameraTilt`
predates the command and is sent none, so `cameraTilt: false` does not reach it.
`{"type":"pose-reads","reads":"all"}` sets how many times a frame the pose net reads the head,
from the next frame read: `"one"`, `"four"` (what it reads until told), `"spread"` or `"all"`. Any
other name is answered with an `error` line, as any line that is no command is. It exits when stdin closes. `headshot-tracker cameras` lists cameras;
`headshot-tracker bench` times the nets.

## In a game engine

Each engine has its own README with the full list of what it offers:
[Godot](engines/godot/README.md), [Unity](engines/unity/README.md),
[Unreal](engines/unreal/README.md). All three load `headshot_engine` (see [From C](#from-c))
into the game's own process, and behave the same way:

- The nets load when the game starts. No camera opens until the game turns tracking on, so ask
  the player first.
- The head turns and moves a pivot between the camera rig and the camera (Godot, Unity), or the
  first local player's view through a camera modifier (Unreal), set each frame from where it
  stood. With no head in view it eases back.
- Recenter is a call for the game to bind to its own input. Each camera's centre is kept per
  field of view and given back the next time that camera opens.
- Every failure is a status or a log line, never a crash: a platform the plugin has no library
  for, no camera, a camera denied or in use. While an XR headset drives the view, the tracker
  does nothing.
- The camera is the game's to offer the player: each lists the cameras, and opens the one picked
  by id. With none picked, on Windows it takes the first camera that gives a picture within 3 s,
  a virtual one such as NDI's only when there is no real camera; elsewhere the system's default.
- It works with any OpenTrack compatible tracker: while tracking is on it listens on UDP port 4242,
  and from a sender's first packet follows it in place of the webcam, which it closes. One second
  after the last packet the webcam opens again. A sender on this machine is only eased between
  frames; one on another machine gets cameraunlock-core's remote smoothing.

Each release's engine packages are published on https://github.com/itsloopyo/rt-testing, and
the plugin's skill installs them into a project, or upgrades them, and wires them up
([Add it to a game with Claude Code](#add-it-to-a-game-with-claude-code)).

To build a package yourself:

| Engine | Build it | Then |
|---|---|---|
| Godot 4.3+ | `pixi run -e native godot-addon` | Copy `engines/godot/project/addons/headshot` into your project's `addons`. |
| Unity 2021.3+ | `pixi run -e native unity-package` | Package Manager, "Add package from disk", `engines/unity/com.itsloopyo.headshot/package.json`. |
| Unreal 5.8 | `pixi run -e native unreal-plugin` | Copy `target/unreal/Headshot` into your project's `Plugins`. |

Each build is for the machine it runs on. Godot also needs CMake and a C++ compiler; Unreal needs
Unreal Engine 5.8 installed. Build on each platform you ship for.

## From C

`crates/headshot-engine` is the tracker as one shared library (`headshot_engine.dll`,
`libheadshot_engine.so`, `libheadshot_engine.dylib`) with a C API,
`crates/headshot-engine/include/headshot_engine.h`. It opens the camera itself, or takes frames
you push in, and never calls back: you poll it once a frame. The engine plugins are built on it,
and anything that can call C can use it the same way (C#'s `DllImport`, Python's `ctypes`).

```sh
pixi run -e native cargo build --release --locked -p headshot-engine
```

`pixi run -e native c-library` builds it as a package, on Windows x64 only so far, in
`target/c-library/headshot`: the library with ONNX Runtime's, the header, `Native.cs`, the
models and the licences. Each release publishes that package on the downloads repository, with
the README and `example.c` in `distribution/c-library`.

Ship it with ONNX Runtime's library beside it (`pixi run -e native native-onnxruntime` puts it
in `packages/headshot/build/native/<platform>`, built from source on Windows), the three models from
`models/` it reads (`head-localizer.onnx`, `head-landmarks.onnx` and `pose-c4-int8conv.onnx`) with
`models/LICENSE`, and the `models/geocalib` folder as it is, licence included.

```c
#include "headshot_engine.h"

headshot_config config = { sizeof config };
config.models_dir = "models";       // onnxruntime_path NULL: the one beside headshot_engine
headshot_session *session;
if (headshot_session_new(&config, &session) != HEADSHOT_OK) {
    char why[512];
    headshot_engine_last_error(why, sizeof why);
}
headshot_session_start(session, NULL);  // the default camera, once the nets have loaded

// Once a frame:
headshot_event event = { sizeof event };
char message[512];
while (headshot_session_next_event(session, &event, message, sizeof message) == 1) {
    // HEADSHOT_EVENT_STARTED, _START_FAILED, _CENTRE_TAKEN, _FAILED, ...
}
headshot_pose pose = { sizeof pose };
if (headshot_session_pose_at(session, headshot_engine_now_ns(), &pose) == 1) {
    // pose.x, pose.y, pose.z in centimetres; pose.yaw, pose.pitch, pose.roll in degrees
}

headshot_session_recenter(session);  // when the player asks
headshot_session_free(session);      // and never unload the library after
```

The header's opening comment gives the rules: one session per process, every struct starts
with its `size`, strings are UTF-8. By default the session measures the camera's tilt and
levels the centre by it, as [the native tracker does](#the-cameras-tilt). It needs `models/geocalib`
copied into `models_dir` as it is, licence included. `HEADSHOT_EVENT_CENTRE_LEVELLED` says when to
keep the centre again, and `config.camera_tilt = HEADSHOT_CAMERA_TILT_OFF` turns it off.
`engines/unity/com.itsloopyo.headshot/Runtime/Native.cs` is the whole API from C#.

## In a native app (Rust)

`headshot` is the tracker; `headshot-ort` runs its nets on ONNX Runtime, loaded at run time from
a shared library your app ships (`onnxruntime.dll`, `libonnxruntime.so`, `libonnxruntime.dylib`).
You open the camera and pass the luma plane, one byte per pixel, with a capture time in
nanoseconds on the same clock as `now_ns`.

```rust
use headshot::output::Output;
use headshot::smoothing::Engine;
use headshot::tracker::{Frame, Lane, Tracker, DEFAULT_FOV_DEG};
use headshot_ort::{block_on, now_ns, Files, FrameNets, LaneNets};

let files = Files { onnxruntime: "onnxruntime.dll".into(), models: "models".into() };
let mut tracker = Tracker::new(FrameNets::load(&files)?, now_ns, DEFAULT_FOV_DEG);
let mut lane = Lane::new(LaneNets::load(&files)?, now_ns);
let mut output = Output::webcam_default();
// Steady runs inside the tracker, which reads the picture; hold also registers the face
// between frames. Set both again whenever the engine changes.
tracker.set_steadying(output.engine().steadies());
tracker.set_registering(output.engine() == Engine::Hold);

for (luma, width, height, capture_ns) in frames {
    if !tracker.admit(&Frame { luma: &luma, width, height, capture_ns })? {
        continue; // a repeat, or a frame ahead of the tracker's pace
    }
    let job = tracker.take_lane_job();
    let tracked = block_on(tracker.track())?;
    if let Some(job) = job {
        tracker.lane_answer(block_on(lane.run(job)));
    }
    let signals = tracked.map(|_| tracker.signals());
    let (_centre, pose) = output.step(tracked.as_ref(), signals.as_ref(), now_ns());
    if let Some(pose) = pose {
        // pose.x, pose.y, pose.z in centimetres; pose.yaw, pose.pitch, pose.roll in degrees
    }
}
```

`output.calibration.press(now_ns())` recenters. The lane job (the localizer, which finds the
head in the whole frame) is run inline here for brevity; a real host runs it on another thread
and hands the answer back whenever it lands. `crates/headshot-native` is a complete host.
`poseAt`'s in-between filling is only in the npm package.

An app that sends the poses over OpenTrack UDP, or listens on its port (4242 by default), can
let another tracker sending there take precedence with `headshot::give_way::GiveWay`. Each look,
pass it when the camera started and when a sender other than the camera was last heard. It
says to stop the camera once another tracker has sent within the last second, and to start it
again after that tracker has been quiet for 10 seconds. It opens no socket: the app listens
and tells its own packets from another tracker's by their source address.

## In an Android app

`pixi run android-lib` builds `libheadshot_jni.so` for `arm64-v8a` and `armeabi-v7a` into
`android/build/jniLibs`. Add that to your `jniLibs`, `android/kotlin` to your sources and the
three models to your assets, and depend on `com.microsoft.onnxruntime:onnxruntime-android` 1.22
or later.

```kotlin
val tracker = HeadshotTracker.open(modelsDir, fovDeg = 70.0) // a folder holding HeadshotTracker.MODELS
// The defaults are the runtime's; change only what the app wants, e.g. the engine and knob.
tracker.setSmoothing(HeadshotTracker.Smoothing(engine = HeadshotTracker.Engine.STEADY))

// On the camera's thread, for each frame: its luma plane, upright and not mirrored.
when (val read = tracker.frame(luma, width, height, captureNs)) {
    is HeadshotTracker.Read.Tracked -> {
        // read.pose is not centred: take it relative to your own centre first.
        val pose = tracker.smooth(read.pose) // null after a restart() made meanwhile
    }
    else -> {}
}

tracker.close()
```

A phone stood before the player can take its centre from `HeadshotCentre`, which levels it by the
phone's rotation sensor and takes the phone's own moves out of the pose:

```kotlin
val centre = HeadshotCentre()
centre.sessionReset() // tracking started: the first frame is the centre, a recenter follows

// For each tracked pose, on one thread:
centre.setSensor(qw, qx, qy, qz, displayRotationDeg, headingTrusted = true) // SensorManager.getQuaternionFromVector
// The display rotation this frame was captured at: for a front camera under CameraX, its
// imageInfo.rotationDegrees less the camera's sensorRotationDegrees.
val step = centre.step(read.pose, frameDisplayRotationDeg)
if (step.taken != HeadshotCentre.Taken.No) tracker.restartSmoothing()
val pose = tracker.smooth(step.pose)
// centre.pending() is the recenter waiting on a still head: show a prompt while it is set.

centre.request(HeadshotCentre.Reason.MANUAL) // timed from the next frame
```

A turn about gravity reads as yaw however the phone or the head was tipped at the centre, and
tipping the phone (back, forward or in the screen's plane) past 5 degrees for 1.5 s, or swinging
it past 15 degrees, asks for a recenter once it settles; turning it does not.
`HeadshotSmoother` runs Accela or One-Euro on another tracker's poses (`DEFAULT_ENGINE` at
`DEFAULT_KNOB` until set; `paramsFor(knob)` gives the runtime's parameters for a knob), and
`HeadshotCamera.chooseFormat` picks the camera format by the same rule as the other hosts.

Without `HeadshotCentre`, the centre is the app's own. The models are read
from files, so copy them out of your assets first. `captureNs` is on `CLOCK_BOOTTIME`
(`SystemClock.elapsedRealtimeNanos`). `restart()` is for frames that turn another way at the
same size, and `setPoseReads` takes `"four"` (the default), `"spread"` (six reads a frame),
`"all"` (19) or `"one"`. `HeadshotTracker.DEFAULT_FOV_DEG` is the field of view to open with
until the camera's own is known. Ship the crate licences from `android/build/licenses` with the library.

`"one"` reads the narrow crop alone, for a phone that cannot read four inside the camera's frame
time. With no windows to compare it loses the check that turns away a crop whose windows
disagree, which keeps a non-face from being taken for a head; a new lock publishes after about
0.9 s instead of about 0.27 s; and a lock that drifts onto something moving is dropped only by
the verifier's 2 s timeout.

## On iPhone and iPad

The head comes from ARKit's face tracking, not the Headshot nets; this repository centres and
smooths it. The package's Capacitor plugin (`packages/headshot/src/ios/HeadshotARKitPlugin.swift`)
runs the ARSession and needs `HeadshotFFI.xcframework`, built on a Mac by `pixi run -e native
native`. Both land in `dist/ios`: add the Swift file to your app's sources, link the
xcframework and register the plugin. `swift/HeadshotARKit` is a Swift package over the same
library, and `crates/headshot-ffi/include/headshot.h` is its C API.

The head's turns are read about gravity, so a turn in front of a tipped device reads as yaw.
`HeadTracker` needs nothing for it: ARKit's world is levelled by gravity. The plugin gives the
hand-held centre gravity's up each frame from ARKit's view matrix; headphones' turn there is
levelled by the up when they were lined up with the face. An app that hands
`headshot_arkit_step` poses in the camera's own frame gives the device's up in that frame with
`headshot_arkit_set_camera_up`, from its gravity sensor.

ARKit's poses are smoothed as the Headshot tracker's are, Hold then the filter after it, with
still told from moving by the pose's own speed. An app that sets the smoothing takes its start from the
runtime: `headshot_default_smoothing(&s)` gives every setting, `headshot_arkit_set_all_smoothing`
sets them, and `headshot_arkit_filters_for(knob, vision, &filters)` gives Accela's and One Euro's
numbers at a knob, for an app that runs one of them alone (`vision` for Apple Vision's poses on a
device with no TrueDepth camera).

## How it works

Three nets. The localizer finds the head in the frame. The pose net reads position, size and
rotation from a 129x129 crop of it, four times a frame (once narrow, and through three windows
whose rotations are averaged). The landmark net checks the crop holds a face.

A fourth net, [GeoCalib](https://github.com/cvg/GeoCalib)'s, reads which way is up and how
wide the view is at every pixel of a whole frame. `crates/headshot/src/camera_tilt.rs` fits the
camera's roll, pitch and focal length to that, as GeoCalib does, and the centre is levelled by
the result: leans are then measured level, not along the camera's axes. (The head's turns are
read in its own frame at the centre, which needs no tilt.) On 92 grey
frames from 23 iPhone sessions, each read as taken and again rolled 8 degrees and cropped, held
to ARKit's gravity: pitch within 1.2 degrees at the median and 3.7 at the 90th percentile, the
vertical field of view within 8% at the median.

The tracker owns no threads, clock or inference runtime: it reaches the nets through async
traits (`PoseNets`, `Landmarks`, `LocalizerNets`), so the same code runs natively and in the
browser.

| Path | What it is |
|------|------------|
| `crates/headshot` | The tracker. |
| `crates/headshot-ort` | Its nets on native ONNX Runtime. |
| `crates/headshot-native` | `headshot-tracker`, the native tracker program. |
| `crates/headshot-host` | The camera and threads around the tracker, which the program and the engine library share. |
| `crates/headshot-engine` | `headshot_engine`, the shared library with the C API. |
| `engines/godot`, `engines/unity`, `engines/unreal` | The game engine plugins. |
| `crates/headshot-wasm` | The tracker compiled to WebAssembly. |
| `crates/headshot-posenet` | The pose net in WebAssembly int8 SIMD, for the browser's CPU path. |
| `crates/headshot-jni`, `android/kotlin` | The Android library. |
| `crates/headshot-ffi`, `swift/HeadshotARKit` | The iOS C API and Swift package. |
| `packages/headshot` | The npm package. |
| `vision` | `headshot-vision`, the macOS Vision framework tracker. |
| `models/` | The Headshot models, and in `models/geocalib` GeoCalib's (CC BY 4.0). |

## Building

Everything builds in Docker containers through pixi, except what has to build on the machine
it is for: the tasks of the `native` environment (`pixi run -e native ...`), such as `native`,
`native-test`, `vision`, `ios-xcframework` and the engine packages and their tests.

| Task | What it does |
|------|--------------|
| `pixi run test` | The Rust tests, then builds the package and tests its native host side, and clippy, which fails on any warning. |
| `pixi run package` | Same as `test`; the package is the `dist` it leaves. |
| `pixi run lint` | Clippy. |
| `pixi run native` | The native tracker for this machine. |
| `pixi run native-test` | Its tests. |
| `pixi run demo` | Builds the package and serves the demo. |
| `pixi run android-lib` | The Android library. |
| `pixi run ios-lib` | The iOS static libraries. |
| `pixi run -e native ios-xcframework` | On a Mac: the xcframework the plugin links. |
| `pixi run -e native godot-addon` | The Godot addon for this machine. |
| `pixi run -e native godot-test` | Its tests in Godot (needs `godot` on the PATH and `HEADSHOT_REPLAY_HCR`). |
| `pixi run -e native unity-package` | The Unity package's libraries and models for this machine. |
| `pixi run -e native unreal-plugin` | The Unreal plugin for this machine (needs Unreal Engine 5.8). |
| `pixi run -e native unreal-test` | Its tests in the Unreal editor (needs `HEADSHOT_REPLAY_HCR`). |
| `pixi run -e native c-library` | The C library package (Windows x64 only so far), in `target/c-library/headshot`. |
| `pixi run release patch\|minor\|major` | Cuts a release (`tools/release.py`). |
| `pixi run -e native publish-engines vX.Y.Z` | After a release: every package and the Claude Code plugin, on the downloads repository, as a prerelease. |
| `pixi run -e native publish-engines-local` | The same, tested and built into `release/engines` only, to try the skill. Publishes nothing. |
| `pixi run -e native try-skill <package> <project>` | The skill tried on a project of yours, with that package alone (`tools/try_skill.py`). Publishes nothing. |

A release is two steps. `pixi run release` runs the suite, bumps the version, tags it and
pushes, and the tag's workflow publishes this repository's GitHub Release. Once that is out,
`publish-engines`, on a Windows machine with Godot, Unreal Engine 5.8 and an editor of each Unity LTS line
(`engines/unity/README.md`), and with the tag checked out, tests and builds the Godot, Unity and Unreal packages, builds the
C library package, and publishes them on https://github.com/itsloopyo/rt-testing as a prerelease,
with the npm package and the Android library from this repository's release and with
`claude_plugin.zip`, after checking that each file GitHub serves is the one built. This
repository is private, so that is where a game's developer gets every one of them. The plugin
carries the address and SHA-256 of each package, so it only ever installs that release's files.
Once the prerelease has been tried, `python -I tools/publish_engines.py vX.Y.Z --promote` makes
it the latest release, points rt-testing's README and marketplace
(`claude plugin marketplace add itsloopyo/rt-testing`) at it, and checks that the address above
serves its plugin. `pixi run -e native publish-engines-local` tests and builds it all into
`release/engines` at `Cargo.toml`'s version without publishing, to try the skill with
`claude --plugin-dir release/engines/claude-plugin`. The engine packages and the C library
have Windows x64 libraries only for now.

## Status

- Browser: the default CPU path has run in Chrome and Electron on macOS. On Windows only WebGPU
  has run, in Chromium. Other browsers have not been tried.
- Native tracker: tracked a head on Windows 11 (x64). On macOS (Apple silicon) it has run only
  with the screen locked, on black frames, so not yet with a face in front of the camera.
- Android library: built and run on Linux against recordings, not yet on a phone.
- Game engines, all on Windows (x64) only so far, and none yet in an exported or packaged game:
  - Godot: its tests pass in Godot 4.7.2 headless; a recording pushed through it gives the
    native tracker's poses.
  - Unreal: its tests pass in the Unreal 5.8 editor, the same recording among them, with Unreal's
    own ONNX Runtime loaded beside it.
  - Unity: its editor tests pass in batch mode in Unity 2021.3, 2022.3, 6000.0, 6000.3 and 6000.6,
    the same recording among them. Not yet run with a live camera.
- iOS plugin: run in an app on an iPad; its poses have not yet been checked on a device. The
  Swift package has not been built.
- Accuracy with the defaults and the pose net v0.0.3 ran, on a held-out recording with
  marker-measured head poses (3,548 frames, turns past 45 degrees included): median rotation
  error 3.75 degrees, 90th percentile 7.72, median depth error 4.2%. The pose net is now
  pose-c4, and these figures have not been redone with it.

## Licence

The code is MIT (`LICENSE`). Parts of `smoothing.rs`, `tracker.rs`, `preprocess.rs` and
`quat.rs` in `crates/headshot` are ported from [opentrack](https://github.com/opentrack/opentrack)
and are also under its ISC licence; see `THIRD-PARTY-NOTICES.md`. The face points the Vision
tracker fits to (`crates/headshot-ffi/src/pnp.rs`) are taken from
[ICT-FaceKit](https://github.com/ICT-VGL/ICT-FaceKit)'s mesh, under its MIT licence.
`THIRD-PARTY-NOTICES.md` also lists what went into training the models.

The models are **not** MIT. They are under the Headshot Model Licence in `models/LICENSE`. In
short, they are free, with a credit, in:

- any game, however big or profitable
- free mods for games
- tools and plugins for game developers
- anything else non-commercial

Not allowed unless itsloopyo agrees in writing:

- standalone head trackers, free or paid
- using the models to train other tracking models
- business or government use outside games and game development
- charging for the models, or for a plugin or mod built on them

The credit is the words "Head tracking by Headshot" and this repository's address, in your
credits, about screen or notices, or in your documentation or download page if you have none
of those. The licence text goes with every copy of the models: `models/LICENSE` beside them,
or its text in your documentation or third-party notices.

The camera tilt net, `models/geocalib/geocalib-pinhole-int8w.onnx`, is not one of the Headshot
models. It is a changed copy of [GeoCalib](https://github.com/cvg/GeoCalib)'s weights by
Alexander Veicht, Paul-Edouard Sarlin, Philipp Lindenberger and Marc Pollefeys, under CC BY 4.0:
ship `models/geocalib/LICENSE` with it, which credits them. The Core ML programs made from it for
`headshot-vision` ship with the same file beside them. `crates/headshot/src/camera_tilt.rs`
reproduces parts of GeoCalib's Apache-2.0 code (see `THIRD-PARTY-NOTICES.md`).

`models/LICENSE` is the wording that counts; this is only a summary. Contact:
itsloopyo at outlook.com
