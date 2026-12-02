import { type FrameReport } from './feed.js';
import type { HeadTracker, PreparedHeadTracker, PrepareOptions, StartOptions } from './index.js';
import type { Camera, CameraTiltReport, PoseNet, PoseReads } from './types.js';
/**
 * How a page reaches the native tracker: given to the page by the app that hosts it. In
 * Electron, `serveHeadTracker` (this package's `host/electron-main.js`) is the app's end of it,
 * and the app's preload script hands the page this (README, "In an Electron app").
 */
export interface NativeHost {
    /**
     * Starts the native tracker, and calls `listener` with each line it writes. Resolves false
     * where the app has no native tracker for this machine. One runs at a time: opening again
     * ends the one before.
     */
    open(listener: (line: string) => void): Promise<boolean>;
    /** A line for the tracker. */
    send(line: string): void;
    /** Ends the tracker, which lets its camera go. */
    close(): void;
    /** The cameras the native tracker can open, in the order it tries them when none is named (on Windows, real cameras ahead of virtual ones such as NDI's); null where the app has no native tracker for this machine. */
    cameras(): Promise<Camera[] | null>;
}
/** What the native tracker writes, a line of JSON each; `exited` is the host's, when the program ends by itself. */
type FromNative = 
/** `smooths`: the Vision tracker's, true (its poses come smoothed, as every tracker's here do).
 *  `poseNet`: what reads the pose net, e.g. "core-ml-neuralengine" or "cpu"; `localizer`, `landmarkNet` and `laneLandmarkNet` the
 *  same of the localizer, the frame's landmark net (Core ML's only beside Core ML's pose net) and the lane's. */
{
    type: 'ready';
    version: string;
    smooths?: boolean;
    poseNet?: string;
    localizer?: string;
    landmarkNet?: string;
    laneLandmarkNet?: string;
    cameraTilt?: boolean;
} | {
    type: 'started';
    camera: Camera;
    width: number;
    height: number;
    fps: number;
}
/** The camera did not open, and why. */
 | {
    type: 'start-failed';
    message: string;
} | {
    type: 'centre-set';
} | {
    type: 'centre-refused';
    message: string;
}
/** As the tracker worker's (assets/protocol.ts), with times on the program's own clock: `sentMs` is when it was written. */
 | ({
    type: 'frame';
    sentMs: number;
    sentWallMs?: number;
} & FrameReport)
/** The camera stopped giving frames. */
 | {
    type: 'ended';
    message: string;
}
/** The camera's tilt measured and the centre levelled by it, or why it could not be. */
 | ({
    type: 'camera-tilt';
} & CameraTiltReport)
/** The camera's tilt is being measured. */
 | {
    type: 'camera-tilt-measuring';
} | {
    type: 'error';
    message: string;
} | {
    type: 'exited';
    message: string;
};
/** Another tracker was started on the same host, which ended this one's program. */
export declare class NativeTakenOver extends Error {
}
/** Starts the native tracker and waits for its nets to load. Rejects where the host has none, or it does not come up. */
export declare function prepareNative(host: NativeHost, options: PrepareOptions): Promise<PreparedNative>;
export declare class PreparedNative implements PreparedHeadTracker {
    private readonly host;
    readonly backend: 'native';
    readonly simd: null;
    readonly cpuWorkers = 0;
    private state;
    /** Why it can no longer start, if the program failed while it waited. */
    private broken;
    /** Where the program's next message goes. */
    private on;
    /** The program has said its nets are loaded. */
    ready: boolean;
    /** The headshot-native program, which says what reads its pose net, reads with pose-c4; ARKit and Vision read with no
     *  pose net of the package's. Known once the program is ready. */
    poseNet: PoseNet | null;
    /** The program measures the camera's tilt (its ready line's `cameraTilt`), and takes a `camera-tilt` command saying
     *  whether to; a program from before it says nothing of it, and is sent no such command. */
    private measuresTilt;
    /** Where the program's camera-tilt lines go once started; until then they are kept, as they may come while a start
     *  waits on its kept centre. */
    private tiltTo;
    private tiltHeard;
    /** The pose reads the program was last sent, if any. */
    private readsSent;
    /** Ends a wait for a reply, when the tracker is disposed of meanwhile. */
    private giveUp;
    constructor(host: NativeHost);
    /** Between a reply and the start: nothing is expected, and a failure ends it. */
    private waiting;
    private isReady;
    /** The pose net's reads a frame: the program's own until it is sent others; null where it reads with no pose net. */
    get poseReads(): PoseReads | null;
    /** Sent to a program that reads with a pose net. One with none (ARKit, Vision) is sent nothing: it answers a
     *  command it does not know with an error, which would end the tracker. */
    setPoseReads(reads: PoseReads): void;
    /** Why it can no longer start, if it cannot. */
    get failure(): Error | null;
    private breaks;
    /** Ends the program, if it is still this tracker's. */
    private close;
    /** Another tracker was opened on the host, which ended this one's program. */
    takenOver(): void;
    take(line: string): void;
    send(m: object): void;
    /** The first message `accept` gives a value for. Rejects, and ends the tracker, if it fails first or says nothing in `ms`. */
    reply<T>(ms: number, doing: string, accept: (m: FromNative) => T | undefined): Promise<T>;
    get startable(): boolean;
    dispose(): void;
    start(options: StartOptions): Promise<HeadTracker>;
}
export {};
