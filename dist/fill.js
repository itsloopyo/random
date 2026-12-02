// SPDX-License-Identifier: MIT
// Copyright (c) 2026 itsloopyo
const ANGLES = ['yaw', 'pitch', 'roll'];
const AXES = ['x', 'y', 'z', ...ANGLES];
/** How far past its capture a pose is carried on at the head's speed. An axis slowing down is
 *  not carried on, or a quick stop is drawn past and swung back. */
const PREDICT_MS = 66;
/** Two poses further apart than this say nothing of the head's speed (a dropped run of frames). */
const SPEED_GAP_MS = 250;
/** How quickly the view eases toward the pose carried on (per second). On a bench against an
 *  eye tracker, 15 took 21 to 25% off a moving head's shake against 25, for about 25 ms more lag. */
const EASE_PER_S = 15;
/** A frame drawn this long after the last is drawn where the head is, not eased toward it. */
const EASE_GAP_MS = 250;
const wrap = (deg) => deg - 360 * Math.round(deg / 360);
/** The core's from_euler_yxz (crates/headshot/src/quat.rs), so a drawn pose's quaternion agrees with its angles. */
function quaternion(p) {
    const hy = (p.yaw * Math.PI) / 360, hx = (p.pitch * Math.PI) / 360, hz = (-p.roll * Math.PI) / 360;
    const [cy, sy, cx, sx, cz, sz] = [Math.cos(hy), Math.sin(hy), Math.cos(hx), Math.sin(hx), Math.cos(hz), Math.sin(hz)];
    const q = [cy * cx * cz + sy * sx * sz, cy * sx * cz + sy * cx * sz, sy * cx * cz - cy * sx * sz, cy * cx * sz - sy * sx * cz];
    const n = Math.hypot(...q);
    return { qw: q[0] / n, qx: q[1] / n, qy: q[2] / n, qz: q[3] / n };
}
/** The poses drawn between camera frames: see HeadTracker.poseAt. */
export class FrameFill {
    latest = null;
    /** Whether the last camera frame read gave a pose. */
    following = false;
    /** Per millisecond, from the latest two poses; zero when they say nothing of it. */
    speed = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0 };
    /** The speed from the two poses before the latest. */
    speedBefore = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0 };
    shown = null;
    shownAt = -Infinity;
    /** A new centre came, and is yet to be drawn. */
    centredAfresh = false;
    /** Poses still to come that are drawn as they are, without a speed or easing (see restart). */
    unsettled = 0;
    take(pose) {
        const before = this.latest;
        const dt = pose && before ? pose.captureMs - before.captureMs : 0;
        const settled = this.unsettled === 0;
        if (pose && !settled) {
            this.unsettled--;
            this.shown = null;
        }
        for (const a of AXES) {
            if (pose)
                this.speedBefore[a] = this.speed[a];
            const known = settled && pose && before && this.following && !pose.recentered && dt > 0 && dt <= SPEED_GAP_MS;
            this.speed[a] = known ? (ANGLES.includes(a) ? wrap(pose[a] - before[a]) : pose[a] - before[a]) / dt : 0;
        }
        this.following = pose !== null;
        if (!pose)
            return;
        // A new centre is a jump in every pose to come: drawn at once, not eased across.
        if (pose.recentered) {
            this.shown = null;
            this.centredAfresh = true;
        }
        this.latest = pose;
    }
    /** Poses on a new scale (a new field of view) from the next frame on. The frame being read
     *  when it is asked may still come on the old one, so two poses are drawn as they come. */
    restart() {
        this.unsettled = 2;
    }
    at(nowMs) {
        const p = this.latest;
        if (!p || !this.following) {
            // (Kept, so a head found again is eased to from where the view was, not jumped to.)
            if (this.shown && nowMs > this.shownAt)
                this.shownAt = nowMs;
            return null;
        }
        const gap = nowMs - this.shownAt;
        if (this.shown && gap <= 0)
            return this.draw(false);
        const ahead = Math.min(Math.max(nowMs - p.captureMs, 0), PREDICT_MS);
        const target = { ...p };
        for (const a of AXES) {
            const v = this.speed[a];
            if (Math.abs(v) >= Math.abs(this.speedBefore[a]))
                target[a] = p[a] + v * ahead;
        }
        const k = this.shown && gap <= EASE_GAP_MS ? 1 - Math.exp((-EASE_PER_S * gap) / 1000) : 1;
        const s = { ...(this.shown ?? target), captureMs: p.captureMs };
        for (const a of AXES)
            s[a] = ANGLES.includes(a) ? wrap(s[a] + wrap(target[a] - s[a]) * k) : s[a] + (target[a] - s[a]) * k;
        this.shown = s;
        this.shownAt = nowMs;
        return this.draw(true);
    }
    draw(fresh) {
        const recentered = fresh && this.centredAfresh;
        if (fresh)
            this.centredAfresh = false;
        return { ...this.shown, recentered, ...quaternion(this.shown) };
    }
    stop() {
        this.latest = null;
        this.following = false;
    }
}
