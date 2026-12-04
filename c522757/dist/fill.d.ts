import type { HeadPose } from './types.js';
/** The poses drawn between camera frames: see HeadTracker.poseAt. */
export declare class FrameFill {
    private latest;
    /** Whether the last camera frame read gave a pose. */
    private following;
    /** Per millisecond, from the latest two poses; zero when they say nothing of it. */
    private speed;
    /** The speed from the two poses before the latest. */
    private speedBefore;
    /** Where the latest pose is carried on to, worked out in at() (kept, as at() runs every drawn frame). */
    private target;
    private shown;
    private shownAt;
    /** A new centre came, and is yet to be drawn. */
    private centredAfresh;
    /** Poses still to come that are drawn as they are, without a speed or easing (see restart). */
    private unsettled;
    take(pose: HeadPose | null): void;
    /** Poses on a new scale (a new field of view) from the next frame on. The frame being read
     *  when it is asked may still come on the old one, so two poses are drawn as they come. */
    restart(): void;
    at(nowMs: number): HeadPose | null;
    private draw;
    stop(): void;
}
