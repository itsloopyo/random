// SPDX-License-Identifier: MIT
// Copyright (c) 2026 itsloopyo
import { FrameFill } from './fill.js';
import { letGo, STALE_MS } from './fresh.js';
/**
 * A running tracker's end on the page, wherever the head is read: what it last said, the poses
 * passed on (or let go as too old), the recenters waiting on an answer, and the poses drawn
 * between frames.
 */
export class PoseFeed {
    options;
    tracking = false;
    status = null;
    freshness = { ageMs: null, stale: 0 };
    fill = new FrameFill();
    /** The first pose from a new centre was let go as too old: the next passed on is marked in its place. */
    recenteredLetGo = false;
    /** When the last pose fresher than STALE_MS came (performance.now()), -Infinity before any. */
    freshAt = -Infinity;
    ended = false;
    /** Recenters asked for and not yet answered. */
    centring = [];
    constructor(options) {
        this.options = options;
    }
    get stopped() {
        return this.ended;
    }
    /** A frame's report. `age` puts the pose's capture on the page's clock and gives its age, in milliseconds. */
    frame(m, age) {
        if (this.ended)
            return;
        this.tracking = m.tracking;
        this.status = m.status;
        if (m.centre) {
            for (const c of this.centring)
                c.resolve(m.centre === 'taken');
            this.centring = [];
        }
        if (m.kept)
            this.options.onCentre?.(m.kept);
        // (onCentre may have stopped the tracker, which then gives no pose.)
        if (this.ended || !m.read)
            return;
        if (m.pose)
            this.freshness.ageMs = age(m.pose);
        // (Too old while fresher are coming: the head it shows is gone, and the view holds the last fresh pose. When
        // none is fresh, it is used however late: see letGo.)
        const at = performance.now();
        if (m.pose && this.freshness.ageMs <= STALE_MS)
            this.freshAt = at;
        if (m.pose && letGo(this.freshness.ageMs, at, this.freshAt)) {
            this.freshness.stale++;
            this.recenteredLetGo ||= m.pose.recentered;
        }
        else {
            if (m.pose && this.recenteredLetGo) {
                m.pose.recentered = true;
                this.recenteredLetGo = false;
            }
            this.fill.take(m.pose);
            this.options.onPose(m.pose);
        }
    }
    /** What the tracker says of the camera's tilt, passed on until the tracker is stopped. */
    cameraTilt(report) {
        if (!this.ended)
            this.options.onCameraTilt?.(report);
    }
    /** A recenter, which `ask` sends to the tracker: resolves to whether a centre was taken. */
    recenter(ask) {
        return new Promise((resolve, reject) => {
            if (this.ended)
                return reject(new Error('headshot: recenter was asked of a stopped tracker'));
            this.centring.push({ resolve, reject });
            ask();
        });
    }
    /** Poses on a new scale, at a new field of view: the centre goes with it, so a pose from it let go leaves nothing to mark. */
    restart() {
        this.fill.restart();
        this.recenteredLetGo = false;
    }
    poseAt(nowMs) {
        return this.fill.at(nowMs);
    }
    /** Ends it, once: `release` lets the tracker's own resources go, then the recenters waiting are rejected. */
    stop(release) {
        if (this.ended)
            return;
        this.ended = true;
        release();
        this.fill.stop();
        for (const c of this.centring)
            c.reject(new Error('headshot: the tracker stopped before the recenter was answered'));
        this.centring = [];
    }
}
