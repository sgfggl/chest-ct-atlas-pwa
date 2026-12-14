#!/usr/bin/env python3
"""
从真实 CT-chest.nrrd 直接提取 100 层精确的左右肺实质掩码 (64x64x100 -> lung_masks.bin)
使用角点 BFS 洪泛填充彻底剔除体外空气，仅保留真实胸腔内左右肺实质像素 (1=右肺, 2=左肺, 0=非肺)
"""

import collections
import sys
from pathlib import Path

from convert_nrrd_to_pwa import parse_nrrd


def extract_lung_mask_64(arr, nx, ny, z_idx):
    m = 64
    step_x = nx // m  # 8
    step_y = ny // m  # 8
    base = z_idx * nx * ny

    # 1. 降采样至 64x64 判断空气/肺实质像素 (HU < -380)
    is_air = bytearray(m * m)
    for oy in range(m):
        sy = oy * step_y + step_y // 2
        row = base + sy * nx
        o_row = oy * m
        for ox in range(m):
            sx = ox * step_x + step_x // 2
            hu = arr[row + sx]
            if hu < -380:
                is_air[o_row + ox] = 1

    # 2. 从图像四边所有空气像素做 BFS，标记为体外空气 (2)
    visited = bytearray(m * m)
    q = collections.deque()
    for x in range(m):
        for y in (0, m - 1):
            idx = y * m + x
            if is_air[idx] and not visited[idx]:
                visited[idx] = 1
                q.append((x, y))
    for y in range(m):
        for x in (0, m - 1):
            idx = y * m + x
            if is_air[idx] and not visited[idx]:
                visited[idx] = 1
                q.append((x, y))

    while q:
        cx, cy = q.popleft()
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nx2, ny2 = cx + dx, cy + dy
            if 0 <= nx2 < m and 0 <= ny2 < m:
                nidx = ny2 * m + nx2
                if is_air[nidx] and not visited[nidx]:
                    visited[nidx] = 1
                    q.append((nx2, ny2))

    # 3. 未被外部 BFS 触及的内部含气像素 = 真实胸腔内肺实质（剔除正中气管与极小噪点）
    out = bytearray(m * m)
    for oy in range(10, 56):
        o_row = oy * m
        for ox in range(6, 58):
            idx = o_row + ox
            if is_air[idx] and not visited[idx]:
                # 排除正中纵隔气管小孔 (ox 30..34, oy 26..36)
                if 30 <= ox <= 34 and 26 <= oy <= 36:
                    continue
                out[idx] = 1 if ox < 32 else 2

    return bytes(out)


def main():
    in_path = Path(sys.argv[1])
    out_path = Path(sys.argv[2])
    target_slices = 100

    _, nx, ny, nz, arr = parse_nrrd(in_path)
    buf = bytearray()
    for i in range(target_slices):
        z_idx = max(0, min(nz - 1, round((nz - 1) - (i / (target_slices - 1)) * (nz - 1))))
        buf.extend(extract_lung_mask_64(arr, nx, ny, z_idx))

    out_path.write_bytes(bytes(buf))
    print(f"Wrote real lung masks: {out_path} ({len(buf)} bytes = 100 x 64 x 64)")


if __name__ == "__main__":
    main()
