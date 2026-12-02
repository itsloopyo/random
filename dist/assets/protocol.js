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
/** The start of each pose net's file names in dist/assets/models: `<start>-batch.onnx` for the GPU (tools/batch_models.py)
 *  and `<start>-u7.bin` for the CPU (tools/pose_weights.py). */
export const POSE_NET_FILES = { 'pose-c4': 'pose-c4', tch_m: 'pose-tch_m' };
