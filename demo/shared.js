// SPDX-License-Identifier: MIT
// Copyright (c) 2026 itsloopyo

// What the demos share as one is left for the next: the menu's smoothing, pose net and reads a
// frame, the camera's field of view, and, for the rest of the visit, the centre, and the camera when a demo
// is opened from another's menu with it on, so the new one starts where that one left off. A
// browser with no storage, or none for this page, keeps each for as long as the page lasts.

import { DEFAULT_SMOOTHING } from '../dist/index.js';

function read(store, key) {
  try {
    return JSON.parse(store().getItem(key) ?? 'null');
  } catch {
    return null;
  }
}
function write(store, key, value) {
  try {
    if (value === null) store().removeItem(key);
    else store().setItem(key, JSON.stringify(value));
  } catch {
    // (No storage in this browser: it lasts until the page goes.)
  }
}
const local = () => localStorage, session = () => sessionStorage;

// The smoothing controls in the menu (#filter, #amount, #hold-moves, #after-filter, #after-hold,
// .hold-only rows and #smoothing-defaults), started from what this browser kept. `changed` is
// told each new choice. Gives what the controls are set to now.
const SMOOTHING_KEY = 'headshot-demo-smoothing';
export function smoothingControls(changed) {
  const filterPick = document.getElementById('filter');
  const amountRow = document.getElementById('amount-row');
  const amount = document.getElementById('amount');
  const holdMoves = document.getElementById('hold-moves');
  const afterFilterPick = document.getElementById('after-filter');
  const afterHold = document.getElementById('after-hold');
  const holdOnly = document.querySelectorAll('#smoothing .hold-only');
  const current = () => ({
    filter: filterPick.value,
    amount: amount.valueAsNumber / 100,
    holdMoves: holdMoves.valueAsNumber / 100,
    afterHold: afterHold.valueAsNumber / 100,
    afterHoldFilter: afterFilterPick.value,
  });
  function show(s) {
    filterPick.value = s.filter;
    afterFilterPick.value = s.afterHoldFilter;
    amount.value = String(Math.round(s.amount * 100));
    holdMoves.value = String(Math.round(s.holdMoves * 100));
    afterHold.value = String(Math.round(s.afterHold * 100));
    for (const slider of [amount, holdMoves, afterHold]) slider.nextElementSibling.textContent = slider.value;
    amountRow.hidden = filterPick.value === 'steady' || filterPick.value === 'off';
    for (const row of holdOnly) row.hidden = filterPick.value !== 'hold';
  }
  function chosen() {
    const s = current();
    show(s);
    write(local, SMOOTHING_KEY, s);
    changed(s);
  }
  show({ ...DEFAULT_SMOOTHING, ...read(local, SMOOTHING_KEY) });
  // (A kept filter this page no longer offers leaves its picker empty.)
  if (!filterPick.value || !afterFilterPick.value) show(DEFAULT_SMOOTHING);
  for (const input of [filterPick, amount, holdMoves, afterFilterPick, afterHold]) input.addEventListener('input', chosen);
  document.getElementById('smoothing-defaults').addEventListener('click', () => {
    show(DEFAULT_SMOOTHING);
    chosen();
  });
  return current;
}

// The menu's pose net (#pose-net): the package's pose-c4 or tch_m, or OpenTrack's, offered only
// by a demo server on this machine where its file has been put in packages/headshot/local/ by
// hand. (It has no published licence, so it is kept out of the repository and is for comparing
// here.) A new choice drops the centre, which the old net read, and `changed` is told. Gives the
// net chosen now, its start options, and `ready`, which settles once it is known whether
// OpenTrack's is there: a tracker is started only after it, so it starts on the net shown.
const POSE_NET_KEY = 'headshot-demo-pose-net';
const OPENTRACK_NET = '../local/opentrack-pose.onnx';
export function poseNetControl(changed) {
  const pick = document.getElementById('pose-net');
  const kept = read(local, POSE_NET_KEY);
  if (kept === 'pose-c4' || kept === 'tch_m') pick.value = kept;
  let picked = false;
  pick.addEventListener('change', () => {
    picked = true;
    write(local, POSE_NET_KEY, pick.value);
    dropCentre();
    changed();
  });
  const onThisMachine = location.hostname === 'localhost' || location.hostname === '127.0.0.1';
  const ready = !onThisMachine
    ? Promise.resolve()
    : fetch(OPENTRACK_NET, { method: 'HEAD' }).then(
        (r) => {
          if (!r.ok) return;
          pick.add(new Option("OpenTrack's (on this machine)", 'opentrack'));
          if (kept === 'opentrack' && !picked) pick.value = kept;
        },
        (e) => console.info(`headshot demo: could not look for OpenTrack's pose net: ${e.message}`),
      );
  const chosen = () => pick.value;
  const options = () => (pick.value === 'opentrack' ? { poseNetUrl: OPENTRACK_NET } : { poseNet: pick.value });
  return { chosen, options, ready };
}
// A tracker's `poseNet` as the status line names it.
export const poseNetName = (poseNet) => (poseNet?.endsWith('/local/opentrack-pose.onnx') ? "OpenTrack's" : poseNet);

// The menu's reads a frame (#pose-reads): how many times a tracked frame reads the head with the
// pose net, as `setPoseReads` takes it, started from what this browser kept. `changed` is told
// each new choice. Gives the reads chosen now.
const POSE_READS_KEY = 'headshot-demo-pose-reads';
export function poseReadsControl(changed) {
  const pick = document.getElementById('pose-reads');
  const kept = read(local, POSE_READS_KEY);
  if (kept === 'four' || kept === 'spread' || kept === 'all') pick.value = kept;
  pick.addEventListener('change', () => {
    write(local, POSE_READS_KEY, pick.value);
    changed(pick.value);
  });
  return () => pick.value;
}

// The camera's diagonal field of view in degrees, as the tracker takes it: the package's 56
// until a window demo's menu sets another.
const FOV_KEY = 'headshot-demo-fov';
export const cameraFov = () => remembered(FOV_KEY, 56);
export const keepCameraFov = (fovDeg) => remember(FOV_KEY, fovDeg);

// The centre the tracker last gave, with the camera and field of view it is for: only a start
// on both of those is given it, as the tracker refuses a centre from another field of view.
const CENTRE_KEY = 'headshot-demo-centre';
export function keptCentre(cameraId, fovDeg) {
  const kept = read(session, CENTRE_KEY);
  return kept && kept.camera === cameraId && kept.fov === fovDeg ? kept.centre : undefined;
}
export const keepCentre = (centre, cameraId, fovDeg) => write(session, CENTRE_KEY, { centre, camera: cameraId, fov: fovDeg });
export const dropCentre = () => write(session, CENTRE_KEY, null);

// The window and RC racing are labs, not yet for everyone: the menu's row of demos, which leads
// to them, shows only once the visit has asked for them with ?labs in the address, or has opened
// one of them (`lab`, from their own pages).
const LABS_KEY = 'headshot-demo-labs';
export function showLabs(lab) {
  const asked = lab || new URLSearchParams(location.search).has('labs');
  if (asked) write(session, LABS_KEY, true);
  document.querySelector('nav.demos').hidden = !(asked || read(session, LABS_KEY));
}

// A link in the menu's row of demos hands the next demo the camera in use, `cameraInUse()` ('' for
// the browser's default, null for none). The next demo takes it once, as it loads, so a reload or
// a copy of the tab starts with the camera off.
const CAMERA_KEY = 'headshot-demo-camera';
export function handCameraOn(cameraInUse) {
  for (const link of document.querySelectorAll('nav.demos a')) link.addEventListener('click', () => write(session, CAMERA_KEY, cameraInUse()));
}
export function cameraHandedOn() {
  const handed = read(session, CAMERA_KEY);
  write(session, CAMERA_KEY, null);
  return handed;
}

// A setting this browser keeps for every visit.
export const remembered = (key, fallback) => read(local, key) ?? fallback;
export const remember = (key, value) => write(local, key, value);
