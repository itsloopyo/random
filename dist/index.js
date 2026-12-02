// SPDX-License-Identifier: MIT
// Copyright (c) 2026 itsloopyo
import { openCamera, stopStream } from './camera.js';
import { CentreRefusedError, checkFov, checkPoseReads, checkSmoothing, DEFAULT_POSE_READS, handheld } from './checks.js';
import { PoseFeed } from './feed.js';
import { CameraFrames } from './frames.js';
import { GravityReader } from './gravity.js';
import { NativeTakenOver, prepareNative } from './native.js';
export { STALE_MS } from './fresh.js';
export { arkitHost } from './arkit.js';
export { CentreRefusedError, DEFAULT_POSE_READS } from './checks.js';
export { listCameras } from './camera.js';
/** The smoothing a tracker runs unless it is given one: "hold" at an amount of 0.5, holdMoves 0.2, with "one-euro"
 *  after it at an afterHold of 0.25. */
export const DEFAULT_SMOOTHING = Object.freeze({ filter: 'hold', amount: 0.5, holdMoves: 0.2, afterHold: 0.25, afterHoldFilter: 'one-euro' });
/** The camera's diagonal field of view in degrees a tracker takes unless it is given one: opentrack's default. */
export const DEFAULT_FOV_DEG = 56;
/** The most pose reads a frame can take (the core's tracker::POSE_READS_PER_FRAME), which a pose worker takes one at a time: more workers would sit idle. */
const MOST_CPU_WORKERS = 19;
function checkPrepare(options) {
    if (options.fovDeg !== undefined)
        checkFov(options.fovDeg);
    if (options.smoothing)
        checkSmoothing(options.smoothing);
    if (options.poseReads !== undefined)
        checkPoseReads(options.poseReads);
    if (options.backend !== undefined && !['wasm', 'webgpu', 'native', 'auto'].includes(options.backend)) {
        throw new RangeError(`headshot: no backend called ${JSON.stringify(options.backend)}: it is "wasm", "webgpu", "native" or "auto"`);
    }
    if (options.backend === 'native' && !options.native)
        throw new RangeError('headshot: the backend "native" needs the app\'s `native`, to reach the tracker through');
    if (options.cpuWorkers !== undefined && !(Number.isInteger(options.cpuWorkers) && options.cpuWorkers >= 1 && options.cpuWorkers <= MOST_CPU_WORKERS)) {
        throw new RangeError(`headshot: ${options.cpuWorkers} CPU workers: it is a whole number from 1 to ${MOST_CPU_WORKERS}`);
    }
}
/**
 * Loads the tracker's workers and nets without a camera, so that `start` later has only the
 * camera to open. Rejects if they cannot be loaded.
 */
export async function prepareHeadTracker(options = {}) {
    checkPrepare(options);
    return (await native(options)) ?? prepare(options);
}
/**
 * The app's native tracker, prepared, where the options have one and allow it; null to go on
 * in the browser, which is also where a native tracker that does not come up leaves the page
 * unless "native" was asked for by name.
 */
async function native(options) {
    if (!options.native || options.backend === 'wasm' || options.backend === 'webgpu')
        return null;
    try {
        return await prepareNative(options.native, options);
    }
    catch (e) {
        // (Ended by another start on the same host: that one has the tracker, and this is not to open a second beside it.)
        if (options.backend === 'native' || e instanceof NativeTakenOver)
            throw e;
        console.warn(`${e instanceof Error ? e.message : String(e)}; the head is tracked in the browser instead`);
        return null;
    }
}
async function prepare(options) {
    // (import.meta.url through a variable: webpack treats new URL('<literal>', import.meta.url) as a
    // file to bundle, and './assets/' is a folder.)
    const here = import.meta.url;
    const assets = new URL(options.assetsUrl ?? new URL('./assets/', here), location.href);
    if (!assets.pathname.endsWith('/'))
        assets.pathname += '/';
    // (Workers asked for are the CPU's, so they keep "auto" there.)
    const backend = options.backend === 'wasm' || options.backend === 'webgpu' ? options.backend : options.cpuWorkers !== undefined ? 'wasm' : await autoBackend();
    const cpuWorkers = backend === 'webgpu' ? 0 : (options.cpuWorkers ?? Math.min(4, Math.max(1, (navigator.hardwareConcurrency || 4) - 2)));
    /** The tracker worker first, then the lane worker and the pose workers. */
    const workers = [];
    /** A worker given one end of a channel; the other end is for the tracker worker. */
    const connect = (w) => {
        workers.push(w);
        const channel = new MessageChannel();
        w.postMessage({ port: channel.port1 }, [channel.port1]);
        return channel.port2;
    };
    const ports = [];
    let lane;
    try {
        workers.push(new Worker(new URL('tracker-worker.js', assets), { type: 'module', name: 'headshot-tracker' }));
        lane = connect(new Worker(new URL('lane-worker.js', assets), { type: 'module', name: 'headshot-lane' }));
        for (let i = 0; i < cpuWorkers; i++)
            ports.push(connect(new Worker(new URL('pose-worker.js', assets), { type: 'module', name: `headshot-pose-${i}` })));
    }
    catch (e) {
        workers.forEach((w) => w.terminate());
        throw e;
    }
    const trackerWorker = workers[0];
    const ready = await new Promise((resolve, reject) => {
        const fail = (e) => {
            workers.forEach((w) => w.terminate());
            reject(e);
        };
        trackerWorker.onmessage = (e) => {
            const m = e.data;
            if (m.type === 'ready')
                resolve(m);
            else
                fail(new Error(m.type === 'error' ? `headshot: ${m.message}` : `headshot: the tracker worker sent ${m.type} before it was ready`));
        };
        for (const w of workers)
            w.onerror = (e) => fail(workerFailed(workers, w, e));
        const init = { type: 'init', lane, pose: ports, backend, tiltOnCpu: options.backend === 'wasm', fovDeg: options.fovDeg, smoothing: options.smoothing, poseReads: options.poseReads };
        trackerWorker.postMessage(init, [lane, ...ports]);
    });
    if (ready.gpuRefused)
        console.warn(`headshot: the GPU could not run the pose net, so the head is tracked on the CPU: ${ready.gpuRefused}`);
    if (ready.timings) {
        const gpu = ready.timings.webgpu === null ? 'could not run them' : `${ready.timings.webgpu.toFixed(0)} ms`;
        console.info(`headshot: a frame's pose reads took ${ready.timings.wasm.toFixed(0)} ms on the CPU and on the GPU ${gpu}, so the tracker runs on ${ready.backend === 'webgpu' ? 'the GPU' : 'the CPU'}`);
    }
    if (ready.backend === 'webgpu' && cpuWorkers > 0) {
        // (The GPU was the faster: the CPU's pose workers it was timed against are let go.)
        workers.splice(2).forEach((w) => w.terminate());
        return new Prepared(ready.backend, ready.simd, 0, options.poseReads ?? DEFAULT_POSE_READS, workers);
    }
    if (ready.simd === 'plain')
        console.warn('headshot: this browser has no WebAssembly relaxed SIMD, so the CPU path reads on plain SIMD, at about a fifth of the speed');
    return new Prepared(ready.backend, ready.simd, cpuWorkers, options.poseReads ?? DEFAULT_POSE_READS, workers);
}
/**
 * The browser backend "auto" picks: "timed" on a device whose browser says it is a phone or
 * tablet (an Android, iPhone or iPad user agent, or userAgentData.mobile) and has WebGPU, so the
 * tracker worker times both paths and keeps the faster, and otherwise the CPU. A phone's GPU is
 * no sure win: an Android phone took over 200 ms for a frame's pose reads on WebGPU against 53
 * on its CPU, where an iPhone's CPU (no relaxed SIMD in Safari) read slowly and its GPU tracked well.
 */
async function autoBackend() {
    const gpu = navigator.gpu;
    if (!handheld() || !gpu)
        return 'wasm';
    return (await gpu.requestAdapter()) ? 'timed' : 'wasm';
}
/** Which of the tracker's workers `w` is, for a message. */
const workerName = (workers, w) => (w === workers[0] ? 'tracker worker' : w === workers[1] ? 'lane worker' : 'pose worker');
/** The error a worker's failure ends the tracker with. */
const workerFailed = (workers, w, e) => 
// (A module worker whose script did not load is given a plain Event, with no message.)
new Error(`headshot: the ${workerName(workers, w)} failed: ${e instanceof ErrorEvent ? e.message : 'its script did not load; check that dist/assets is served beside index.js, or that assetsUrl points to it'}`);
/** Opens the camera (unless given a video) and starts tracking the head in it, loading the nets while the camera opens. */
export async function startHeadTracker(options) {
    // (Before the camera is asked for, so that a bad option never turns it on.)
    checkPrepare(options);
    if (options.video && options.backend === 'native')
        throw new RangeError('headshot: the native tracker opens the camera itself and cannot follow a video');
    const natively = options.video ? null : await native(options);
    if (natively) {
        try {
            return await natively.start(options);
        }
        catch (e) {
            natively.dispose();
            throw e;
        }
    }
    const preparing = prepare(options);
    const opening = options.video ? undefined : openCamera(options.cameraId);
    let prepared, opened;
    try {
        [prepared, opened] = await Promise.all([preparing, opening]);
    }
    catch (e) {
        // (Whichever of the two came up is let go once it has.)
        preparing.then((p) => p.dispose(), () => { });
        opening?.then((o) => stopStream(o.stream), () => { });
        throw e;
    }
    try {
        prepared.claim();
    }
    catch (e) {
        if (opened)
            stopStream(opened.stream);
        throw e;
    }
    return prepared.run(options, options.video ?? opened.video, opened?.stream);
}
class Prepared {
    backend;
    simd;
    cpuWorkers;
    poseReads;
    workers;
    poseNet = 'pose-c4';
    state = 'ready';
    /** Why it can no longer start, if a worker failed while it waited. */
    broken = null;
    /** While a start waits for its kept centre to be taken up: fails that start, for a dispose meanwhile. */
    abandon = null;
    trackerWorker;
    /** `workers`: the tracker worker first, then the lane worker and the pose workers. */
    constructor(backend, simd, cpuWorkers, poseReads, workers) {
        this.backend = backend;
        this.simd = simd;
        this.cpuWorkers = cpuWorkers;
        this.poseReads = poseReads;
        this.workers = workers;
        const trackerWorker = (this.trackerWorker = workers[0]);
        const broke = (e) => {
            this.broken ??= e;
            this.end();
        };
        trackerWorker.onmessage = (e) => broke(new Error(e.data.type === 'error' ? `headshot: ${e.data.message}` : `headshot: the tracker worker sent ${e.data.type} before it was started`));
        for (const w of workers)
            w.onerror = (e) => broke(workerFailed(workers, w, e));
    }
    end() {
        this.workers.forEach((w) => w.terminate());
    }
    get startable() {
        return this.state === 'ready' && !this.broken;
    }
    claim() {
        if (this.broken)
            throw this.broken;
        if (this.state !== 'ready')
            throw new Error(`headshot: a prepared tracker can start once, and this one is ${this.state === 'disposed' ? 'disposed' : 'started'}`);
        this.state = 'opening';
    }
    dispose() {
        this.state = 'disposed';
        this.abandon?.(new Error('headshot: the prepared tracker was disposed while its kept centre was taken up'));
        this.end();
    }
    async start(options) {
        this.claim();
        if (options.video)
            return this.run(options, options.video, undefined);
        let opened;
        try {
            opened = await openCamera(options.cameraId);
        }
        catch (e) {
            if (this.state === 'opening')
                this.state = 'ready';
            throw e;
        }
        return this.run(options, opened.video, opened.stream);
    }
    /** Runs on `video`; `stream` is the camera opened for it, closed by stop(). */
    async run(options, video, stream) {
        // (Its workers may have failed, or it been disposed, while the camera opened.)
        if (this.broken || this.state === 'disposed') {
            if (stream)
                stopStream(stream);
            throw this.broken ?? new Error('headshot: the prepared tracker was disposed while its camera opened');
        }
        this.state = 'running';
        const { trackerWorker, workers } = this;
        const send = (m, transfer = []) => trackerWorker.postMessage(m, transfer);
        const feed = new PoseFeed(options);
        let poseReads = this.poseReads;
        const frames = new CameraFrames(video, send, (e) => fail(e), () => feed.stopped);
        const camera = video.srcObject instanceof MediaStream ? video.srcObject.getVideoTracks()[0] : undefined;
        const gravity = new GravityReader(camera, (byGravity) => send({ type: 'camera-tilt', measure: true, byGravity }), (x, y, z, screenAngle) => send({ type: 'gravity', x, y, z, screenAngle }));
        const stop = () => feed.stop(() => {
            gravity.stop();
            frames.halt();
            this.end();
            frames.release();
            if (stream)
                stopStream(stream);
        });
        const failRunning = (e) => {
            stop();
            if (options.onError)
                options.onError(e);
            else
                reportError(e);
        };
        let fail = failRunning;
        for (const w of workers)
            w.onerror = (e) => fail(workerFailed(workers, w, e));
        // Until a kept centre is taken up, a failure rejects the start rather than going to onError.
        const begun = new Promise((resolve, reject) => {
            fail = (e) => {
                stop();
                reject(e);
            };
            trackerWorker.onmessage = (e) => {
                const m = e.data;
                if (m.type === 'centre-set') {
                    fail = failRunning;
                    resolve();
                }
                else if (m.type === 'centre-refused') {
                    fail(new CentreRefusedError(`headshot: ${m.message}`));
                }
                else if (m.type === 'frame') {
                    frames.read();
                    feed.frame(m, (pose) => {
                        pose.captureMs -= performance.timeOrigin;
                        return performance.now() - pose.captureMs;
                    });
                }
                else if (m.type === 'ended') {
                    fail(new Error('headshot: the camera stopped giving frames'));
                }
                else if (m.type === 'source-refused') {
                    frames.refused();
                }
                else if (m.type === 'camera-tilt') {
                    if ('source' in m.measured)
                        gravity.settled();
                    else if ('measuring' in m.measured)
                        gravity.readAgain();
                    feed.cameraTilt(m.measured);
                }
                else {
                    fail(new Error(m.type === 'error' ? `headshot: ${m.message}` : `headshot: the tracker worker sent ${m.type} once started`));
                }
            };
            if (options.centre === undefined) {
                fail = failRunning;
                resolve();
            }
            else {
                send({ type: 'centre', centre: options.centre });
            }
        });
        this.abandon = (e) => fail(e);
        try {
            await begun;
        }
        finally {
            this.abandon = null;
        }
        try {
            frames.start();
            if (options.cameraTilt === false)
                send({ type: 'camera-tilt', measure: false, byGravity: false });
            else
                gravity.start();
        }
        catch (e) {
            stop();
            throw e;
        }
        return {
            backend: this.backend,
            simd: this.simd,
            cpuWorkers: this.cpuWorkers,
            poseNet: this.poseNet,
            get poseReads() {
                return poseReads;
            },
            get frames() {
                return frames.where;
            },
            get tracking() {
                return feed.tracking;
            },
            freshness: feed.freshness,
            get status() {
                return feed.status;
            },
            recenter: () => feed.recenter(() => send({ type: 'recenter' })),
            setFov: (fovDeg) => {
                checkFov(fovDeg);
                send({ type: 'fov', fovDeg });
                feed.restart();
            },
            setSmoothing: (smoothing) => {
                checkSmoothing(smoothing);
                send({ type: 'smoothing', smoothing });
            },
            setPoseReads: (reads) => {
                checkPoseReads(reads);
                if (feed.stopped)
                    return;
                send({ type: 'pose-reads', reads });
                poseReads = reads;
            },
            poseAt: (nowMs = performance.now()) => feed.poseAt(nowMs),
            stop,
        };
    }
}
