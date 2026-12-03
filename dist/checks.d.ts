import type { PoseReads, Smoothing } from './types.js';
/** An error's message, for a message of the package's own. */
export declare const describe: (e: unknown) => string;
/** Whether the browser says it is a phone or tablet: an Android, iPhone or iPad user agent, or userAgentData.mobile. */
export declare function handheld(): boolean;
export declare function checkFov(fovDeg: number): void;
/** The reads a tracker takes unless told (the core's PoseReads::default()). */
export declare const DEFAULT_POSE_READS: PoseReads;
export declare function checkPoseReads(reads: PoseReads): void;
export declare function checkSmoothing(s: Smoothing): void;
/** The start was given a centre the tracker cannot read: one of another version, or taken at another field of view. */
export declare class CentreRefusedError extends Error {
    name: string;
}
