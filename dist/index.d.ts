import type { Freshness } from './fresh.js';
import type { Backend, CameraTiltReport, CpuSimd, HeadPose, PoseNet, PoseReads, Smoothing, TrackerStatus } from './types.js';
import { type NativeHost } from './native.js';
export { STALE_MS } from './fresh.js';
export type { Freshness } from './fresh.js';
export type { Backend, Box, Camera, CameraTilt, CameraTiltFailed, CameraTiltMeasuring, CameraTiltReport, DeviceTilt, CpuSimd, HeadPose, PoseNet, PoseReads, Smoothing, TrackerStatus } from './types.js';
export type { NativeHost } from './native.js';
export { arkitHost } from './arkit.js';
export { CentreRefusedError, DEFAULT_POSE_READS } from './checks.js';
export { listCameras } from './camera.js';
export interface PrepareOptions {
    /**
     * Where this package's `dist/assets` folder is served from. Unset, the `assets` folder beside
     * this file, which is where it is when `dist` is served as built. Set it when a bundler has
     * moved this file away from `dist/assets`. It must be the page's own origin: the tracker runs
     * in module workers loaded from it.
     */
    assetsUrl?: string | URL;
    /**
     * Where the tracker runs. Unset (or "auto"): the native tracker where the app gives the page
     * one (`native`) and it comes up; otherwise, on a phone or tablet whose browser has WebGPU
     * (unless `cpuWorkers` is given), whichever of "webgpu" and "wasm" read a frame's pose reads
     * faster when both were timed at the start; and "wasm", the browser's CPU, on threads of its own,
     * everywhere else, so a page drawing on a desktop's GPU cannot hold the tracker up. "webgpu" reads on the GPU,
     * where its reads wait behind the page's own GPU work. "native" is the native tracker or a
     * rejection, with no falling back to the browser.
     */
    backend?: Backend | 'auto';
    /**
     * The app's native tracker, in a desktop app that has one (README, "In an Electron app"): a
     * program beside the app that opens the camera and reads the head off the page's threads
     * altogether. It is used unless `backend` says "wasm" or "webgpu", or a `video` is given to
     * follow.
     */
    native?: NativeHost;
    /**
     * For the CPU path: how many workers the pose net's reads are shared among, each a thread.
     * Unset, the cores less two, from 1 to 4. Each worker is idle between frames.
     */
    cpuWorkers?: number;
    /** The camera's diagonal field of view in degrees. Unset, opentrack's default of 56. */
    fovDeg?: number;
    /** Unset, DEFAULT_SMOOTHING. */
    smoothing?: Smoothing;
    /**
     * How many times a tracked frame reads the head with the pose net: "four" (unset), "spread" (six), "all" (19) or
     * "one". `setPoseReads` changes it on a running tracker. A tracker that reads with no pose net of this package's
     * (ARKit, Apple's Vision) has no such reads and takes no notice of it.
     */
    poseReads?: PoseReads;
}
/** The smoothing a tracker runs unless it is given one: "hold" at an amount of 0.5, holdMoves 0.2, with "one-euro"
 *  after it at an afterHold of 0.25. */
export declare const DEFAULT_SMOOTHING: Readonly<Required<Smoothing>>;
/** The camera's diagonal field of view in degrees a tracker takes unless it is given one: opentrack's default. */
export declare const DEFAULT_FOV_DEG = 56;
export interface StartOptions {
    /** Called after each frame the tracker reads, with the pose, or null when it published none (no head tracked). Frames it lets go to keep its pace are not reported. */
    onPose: (pose: HeadPose | null) => void;
    /** Called once if the tracker fails, after it has stopped. Unset, the error is reported as uncaught. */
    onError?: (error: Error) => void;
    /**
     * Called with each centre taken, when the head first holds still or at a `recenter()`, as a
     * string to keep with the camera and give back as `centre` to a later session on it.
     */
    onCentre?: (centre: string) => void;
    /**
     * A centre `onCentre` gave in an earlier session at the same field of view: this session
     * goes on from it rather than waiting for the head to hold still, and the first pose drawn
     * from it is `recentered`. The start rejects with a CentreRefusedError a centre the tracker
     * cannot read. A later `setFov` drops it, as it drops any centre.
     */
    centre?: string;
    /** A playing video of the camera. Unset, a camera is opened (see `cameraId`), and closed by stop(). */
    video?: HTMLVideoElement;
    /** Which camera to open, as `listCameras()` gives it. Unset, the system's default camera. */
    cameraId?: string;
    /**
     * Whether the camera's tilt is found and the centre levelled by it (unset: it is). In a phone's or tablet's browser
     * that gives the page the device's gravity, from that; otherwise measured from the camera's first frames by a net
     * that loads in a worker of its own once the first pose is out. The native tracker measures it unless the app's
     * environment has HEADSHOT_CAMERA_TILT=off, and so does the Vision tracker. ARKit does not.
     */
    cameraTilt?: boolean;
    /**
     * Called with `{ measuring: true }` when the tilt starts being worked out, then with what was found (`CameraTilt`
     * from the net, `DeviceTilt` from gravity) or `{ error }`. Again when it is worked out anew: the frames turned a way
     * not known, or the screen turned with gravity. The levelled centre goes to `onCentre` with the next pose.
     */
    onCameraTilt?: (tilt: CameraTiltReport) => void;
}
export interface HeadTrackerOptions extends PrepareOptions, StartOptions {
}
/** A tracker with its nets loaded and no camera yet: see `prepareHeadTracker`. */
export interface PreparedHeadTracker {
    /** Where the tracker runs. */
    readonly backend: Backend;
    /** On the browser's CPU path, the SIMD it reads with ("plain" is about a fifth of the speed); null on WebGPU and natively. */
    readonly simd: CpuSimd | null;
    /** On the browser's CPU path, the workers the pose net's reads are shared among; 0 on WebGPU and natively. */
    readonly cpuWorkers: number;
    /** The pose net the head is read with; null for a tracker that reads with no pose net of this package's (ARKit, Apple's Vision). */
    readonly poseNet: PoseNet | null;
    /** Whether `start` may be called: it has not been started or disposed, and its workers have not failed. */
    readonly startable: boolean;
    /**
     * Opens the camera (unless given a video) and starts tracking the head in it. A prepared
     * tracker starts once, and the HeadTracker's stop() then lets it go. A camera that fails to
     * open leaves it startable, to start again; any other failure ends it, and it rejects with
     * a CentreRefusedError when the tracker cannot read `centre`.
     */
    start(options: StartOptions): Promise<HeadTracker>;
    /** Lets an unstarted tracker go: its workers end, and it cannot be started. */
    dispose(): void;
}
export interface HeadTracker {
    /** Where the tracker runs. */
    readonly backend: Backend;
    /** As PreparedHeadTracker's. */
    readonly simd: CpuSimd | null;
    readonly cpuWorkers: number;
    readonly poseNet: PoseNet | null;
    /** The pose net's reads a frame, as started with or last set; null for a tracker whose `poseNet` is null. */
    readonly poseReads: PoseReads | null;
    /**
     * Where the camera's frames are taken: "worker", straight into the tracker's worker (a
     * camera stream in a browser with MediaStreamTrackProcessor), so a busy page thread does not
     * hold them up; "page", taken from the video on the page's thread as it shows each; or
     * "native", read from the camera by the native tracker, with no page in between.
     */
    readonly frames: 'worker' | 'page' | 'native';
    /** Whether the tracker is following a head, as of the last frame it took. */
    readonly tracking: boolean;
    /** How old the poses are as they come, and how many were let go as too old (older than STALE_MS: not drawn). */
    readonly freshness: Freshness;
    /** The tracker's state after the last frame read; null before the first. */
    readonly status: TrackerStatus | null;
    /**
     * Makes the next tracked frame the centre, if one comes within a quarter of a second.
     * Resolves true when a centre is taken, false when none came in time; rejects if the
     * tracker stops first.
     */
    recenter(): Promise<boolean>;
    /** The camera's diagonal field of view in degrees, from the next frame on. The pose is on a new scale, so the centre goes. */
    setFov(fovDeg: number): void;
    setSmoothing(smoothing: Smoothing): void;
    /**
     * How many times a tracked frame reads the head with the pose net, from the next frame read. The centre stays. The
     * tracker forgets how far apart the old reads were, and can give no pose for a few frames while it measures the new
     * ones. A tracker whose `poseNet` is null has no such reads: there it checks the name and does nothing more.
     */
    setPoseReads(reads: PoseReads): void;
    /**
     * The pose to draw on a frame shown at `nowMs` (performance.now()'s clock, by default now),
     * or null while no head is followed: before the first pose, after a camera frame that gave
     * none, and once stopped. The tracker reads a pose a few to 60 times a second; this carries
     * the latest on at the head's speed to the moment drawn, up to 66 ms past its capture, except
     * on an axis moving slower than between the two poses before, and eases the view toward that
     * at 15 per second, so a screen drawn faster than the camera does not show each camera frame
     * as a step. Call it once for each frame drawn; a second call for
     * the same moment gives the same pose. `recentered` is true on the first pose drawn from a
     * new centre only.
     */
    poseAt(nowMs?: number): HeadPose | null;
    stop(): void;
}
/**
 * Loads the tracker's workers and nets without a camera, so that `start` later has only the
 * camera to open. Rejects if they cannot be loaded.
 */
export declare function prepareHeadTracker(options?: PrepareOptions): Promise<PreparedHeadTracker>;
/** Opens the camera (unless given a video) and starts tracking the head in it, loading the nets while the camera opens. */
export declare function startHeadTracker(options: HeadTrackerOptions): Promise<HeadTracker>;
