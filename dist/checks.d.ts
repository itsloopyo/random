import type { PoseNet, PoseReads, Smoothing } from './types.js';
export declare function checkFov(fovDeg: number): void;
/** `native`: the start may be the app's native tracker's, which reads with pose-c4 and no other (ARKit and Vision, with no pose net of the package's). */
export declare function checkPoseNet(o: {
    poseNet?: PoseNet;
    poseNetUrl?: string;
}, native: boolean): void;
/** The reads a tracker takes unless told (the core's PoseReads::default()). */
export declare const DEFAULT_POSE_READS: PoseReads;
export declare function checkPoseReads(reads: PoseReads): void;
export declare function checkSmoothing(s: Smoothing): void;
/** The start was given a centre the tracker cannot read: one of another version, or taken at another field of view. */
export declare class CentreRefusedError extends Error {
    name: string;
}
