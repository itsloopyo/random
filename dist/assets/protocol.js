// SPDX-License-Identifier: MIT
// Copyright (c) 2026 itsloopyo
/** The side of the crop the pose and landmark nets read (crates/headshot's preprocess::INPUT). */
export const CROP = 129;
export const CROP_FLOATS = CROP * CROP;
/** The localizer's letterboxed frame (crates/headshot's nets::LOC_W and LOC_H). */
export const LOC_W = 288;
export const LOC_H = 224;
/** One pose read: position and size, then the rotation as (x, y, z, w). */
export const POSE_READ_FLOATS = 7;
/** An error's message, for a reply or a status line. */
export const describe = (e) => (e instanceof Error ? e.message : String(e));
