import { type Freshness } from './fresh.js';
import type { StartOptions } from './index.js';
import type { CameraTiltReport, HeadPose, TrackerStatus } from './types.js';
/** What a tracker, in a worker or a native program, says after each frame. */
export interface FrameReport {
    read: boolean;
    pose: HeadPose | null;
    centre: 'taken' | 'missed' | null;
    kept: string | null;
    tracking: boolean;
    status: TrackerStatus | null;
}
/**
 * A running tracker's end on the page, wherever the head is read: what it last said, the poses
 * passed on (or let go as too old), the recenters waiting on an answer, and the poses drawn
 * between frames.
 */
export declare class PoseFeed {
    private readonly options;
    tracking: boolean;
    status: TrackerStatus | null;
    readonly freshness: Freshness;
    private readonly fill;
    /** The first pose from a new centre was let go as too old: the next passed on is marked in its place. */
    private recenteredLetGo;
    /** When the last pose fresher than STALE_MS came (performance.now()), -Infinity before any. */
    private freshAt;
    private ended;
    /** Recenters asked for and not yet answered. */
    private centring;
    constructor(options: Pick<StartOptions, 'onPose' | 'onCentre' | 'onCameraTilt'>);
    get stopped(): boolean;
    /** A frame's report. `age` puts the pose's capture on the page's clock and gives its age, in milliseconds. */
    frame(m: FrameReport, age: (pose: HeadPose) => number): void;
    /** What the tracker says of the camera's tilt, passed on until the tracker is stopped. */
    cameraTilt(report: CameraTiltReport): void;
    /** A recenter, which `ask` sends to the tracker: resolves to whether a centre was taken. */
    recenter(ask: () => void): Promise<boolean>;
    /** Poses on a new scale, at a new field of view: the centre goes with it, so a pose from it let go leaves nothing to mark. */
    restart(): void;
    poseAt(nowMs: number): HeadPose | null;
    /** Ends it, once: `release` lets the tracker's own resources go, then the recenters waiting are rejected. */
    stop(release: () => void): void;
}
