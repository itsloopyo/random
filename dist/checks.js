// SPDX-License-Identifier: MIT
// Copyright (c) 2026 itsloopyo
/** An error's message, for a message of the package's own. */
export const describe = (e) => (e instanceof Error ? e.message : String(e));
const FILTERS = ['off', 'accela', 'one-euro', 'steady', 'hold'];
const AFTER_HOLD_FILTERS = ['one-euro', 'accela'];
/** Whether the browser says it is a phone or tablet: an Android, iPhone or iPad user agent, or userAgentData.mobile. */
export function handheld() {
    const ua = navigator.userAgent;
    const uaData = navigator.userAgentData;
    // (iPadOS asks for desktop pages, so it says Macintosh: a Mac has no touch screen.)
    return uaData?.mobile === true || /Android|iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
}
export function checkFov(fovDeg) {
    if (!(Number.isFinite(fovDeg) && fovDeg > 0 && fovDeg < 180))
        throw new RangeError(`headshot: a field of view of ${fovDeg} degrees: it is between 0 and 180`);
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
