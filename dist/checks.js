// SPDX-License-Identifier: MIT
// Copyright (c) 2026 itsloopyo
const FILTERS = ['off', 'accela', 'one-euro', 'steady', 'hold'];
const AFTER_HOLD_FILTERS = ['one-euro', 'accela'];
export function checkFov(fovDeg) {
    if (!(Number.isFinite(fovDeg) && fovDeg > 0 && fovDeg < 180))
        throw new RangeError(`headshot: a field of view of ${fovDeg} degrees: it is between 0 and 180`);
}
const POSE_NETS = ['pose-c4', 'tch_m'];
/** `native`: the start may be the app's native tracker's, which reads with pose-c4 and no other (ARKit and Vision, with no pose net of the package's). */
export function checkPoseNet(o, native) {
    if (o.poseNet !== undefined && !POSE_NETS.includes(o.poseNet))
        throw new RangeError(`headshot: no pose net called ${JSON.stringify(o.poseNet)}: it is one of ${POSE_NETS.join(', ')}`);
    if (o.poseNetUrl !== undefined && (typeof o.poseNetUrl !== 'string' || o.poseNetUrl === ''))
        throw new RangeError(`headshot: a poseNetUrl of ${JSON.stringify(o.poseNetUrl)}: it is the address of an ONNX file`);
    if (o.poseNet !== undefined && o.poseNetUrl !== undefined)
        throw new RangeError('headshot: poseNet and poseNetUrl both given: give one');
    if (native && ((o.poseNet ?? 'pose-c4') !== 'pose-c4' || o.poseNetUrl !== undefined)) {
        throw new RangeError(`headshot: ${o.poseNetUrl !== undefined ? 'a poseNetUrl' : `the pose net ${o.poseNet}`} is read in the browser only, and an app's native tracker reads with its own pose net: with \`native\` given, set backend "wasm" or "webgpu"`);
    }
}
const POSE_READS = ['one', 'four', 'spread', 'all'];
/** The reads a tracker takes unless told (the core's PoseReads::default()). */
export const DEFAULT_POSE_READS = 'four';
export function checkPoseReads(reads) {
    if (!POSE_READS.includes(reads))
        throw new RangeError(`headshot: no pose reads called ${JSON.stringify(reads)}: it is one of ${POSE_READS.map((r) => JSON.stringify(r)).join(', ')}`);
}
export function checkSmoothing(s) {
    if (!FILTERS.includes(s.filter))
        throw new RangeError(`headshot: no smoothing filter called ${JSON.stringify(s.filter)}: it is one of ${FILTERS.join(', ')}`);
    if (s.afterHoldFilter !== undefined && !AFTER_HOLD_FILTERS.includes(s.afterHoldFilter))
        throw new RangeError(`headshot: no filter after hold called ${JSON.stringify(s.afterHoldFilter)}: it is one of ${AFTER_HOLD_FILTERS.join(', ')}`);
    for (const [name, v] of [['amount', s.amount], ['holdMoves', s.holdMoves], ['afterHold', s.afterHold]]) {
        if (!(Number.isFinite(v) && v >= 0 && v <= 1))
            throw new RangeError(`headshot: smoothing ${name} of ${v}: it is from 0 to 1`);
    }
}
/** The start was given a centre the tracker cannot read: one of another version, or taken at another field of view. */
export class CentreRefusedError extends Error {
    name = 'CentreRefusedError';
}
