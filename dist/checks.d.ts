import type { PoseReads, Smoothing } from './types.js';
export declare function checkFov(fovDeg: number): void;
/** The reads a tracker takes unless told (the core's PoseReads::default()). */
export declare const DEFAULT_POSE_READS: PoseReads;
export declare function checkPoseReads(reads: PoseReads): void;
export declare function checkSmoothing(s: Smoothing): void;
/** The start was given a centre the tracker cannot read: one of another version, or taken at another field of view. */
export declare class CentreRefusedError extends Error {
    name: string;
}
