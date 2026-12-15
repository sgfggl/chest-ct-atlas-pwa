#!/usr/bin/env python3
"""
通用零依赖多部位真实 CT (.nrrd) -> PWA 轻量数据包转换器
支持自定义双窗位（如脑窗/骨窗、软组织窗/骨窗、腹部窗/肝窗）并同时生成真实冠状面与矢状面 MPR
"""

import json
import sys
from pathlib import Path

from convert_nrrd_to_pwa import parse_nrrd, write_gray_png, window_lut


def sample_axial_256(arr, nx, ny, z_idx, lut, flip_x=False, flip_y=False):
    out_w = 256
    out_h = 256
    base = z_idx * nx * ny
    out = bytearray(out_w * out_h)
    sx_map = [min(nx - 1, int(((out_w - 1 - ox) if flip_x else ox) * nx / out_w)) for ox in range(out_w)]
    for oy in range(out_h):
        sy = min(ny - 1, int(((out_h - 1 - oy) if flip_y else oy) * ny / out_h))
        row = base + sy * nx
        o_row = oy * out_w
        for ox in range(out_w):
            hu = int(arr[row + sx_map[ox]])
            idx = hu + 2048
            if idx < 0:
                idx = 0
            elif idx >= 6144:
                idx = 6143
            out[o_row + ox] = lut[idx]
    return bytes(out)


def generate_mpr_256(arr, nx, ny, nz, lut, axis="coronal", flip_x=False, flip_y=False, flip_z=True):
    """生成真实冠状面 (axis='coronal') 或矢状面 (axis='sagittal') 薄层平均 MPR"""
    w, h = 256, 256
    plane = nx * ny
    out = bytearray(w * h)
    if axis == "coronal":
        y0, y1 = int(ny * 0.44), int(ny * 0.56)
        ys = list(range(y0, max(y0 + 1, y1), max(1, (y1 - y0) // 6)))
        for oz in range(h):
            z = int(round(((nz - 1) - (oz / (h - 1)) * (nz - 1)) if flip_z else (oz / (h - 1)) * (nz - 1)))
            z_off = z * plane
            o_row = oz * w
            for ox in range(w):
                x = min(nx - 1, int(((w - 1 - ox) if flip_x else ox) * nx / w))
                s = 0
                for y in ys:
                    s += int(arr[z_off + y * nx + x])
                hu = s // len(ys)
                idx = max(0, min(6143, hu + 2048))
                out[o_row + ox] = lut[idx]
    else:
        x0, x1 = int(nx * 0.45), int(nx * 0.55)
        xs = list(range(x0, max(x0 + 1, x1), max(1, (x1 - x0) // 6)))
        for oz in range(h):
            z = int(round(((nz - 1) - (oz / (h - 1)) * (nz - 1)) if flip_z else (oz / (h - 1)) * (nz - 1)))
            z_off = z * plane
            o_row = oz * w
            for oy in range(w):
                y = min(ny - 1, int(((w - 1 - oy) if flip_y else oy) * ny / w))
                row = z_off + y * nx
                s = 0
                for x in xs:
                    s += int(arr[row + x])
                hu = s // len(xs)
                idx = max(0, min(6143, hu + 2048))
                out[o_row + oy] = lut[idx]
    return bytes(out)


def main():
    if len(sys.argv) < 9:
        print("Usage: convert_region_ct.py <in.nrrd> <out_dir> <slices> <w1_ww> <w1_wl> <w2_ww> <w2_wl> <name> [z_start_frac] [z_end_frac]")
        sys.exit(1)

    in_path = Path(sys.argv[1])
    out_dir = Path(sys.argv[2])
    target_slices = int(sys.argv[3])
    w1_ww, w1_wl = float(sys.argv[4]), float(sys.argv[5])
    w2_ww, w2_wl = float(sys.argv[6]), float(sys.argv[7])
    name = sys.argv[8]
    z_start_frac = float(sys.argv[9]) if len(sys.argv) > 9 else 0.0
    z_end_frac = float(sys.argv[10]) if len(sys.argv) > 10 else 1.0

    w1_dir = out_dir / "win1"
    w2_dir = out_dir / "win2"
    mpr_dir = out_dir / "mpr"
    w1_dir.mkdir(parents=True, exist_ok=True)
    w2_dir.mkdir(parents=True, exist_ok=True)
    mpr_dir.mkdir(parents=True, exist_ok=True)

    header, nx, ny, nz, arr = parse_nrrd(in_path)
    dirs_str = header.get("space directions", "")
    print(f"[{name}] NRRD {nx}x{ny}x{nz}, space={header.get('space')}, dirs={dirs_str}")

    # 自动解析 LPS 方向符号，保证标准放射学朝向（前=上、后=下、患者右=屏幕左、患者左=屏幕右）
    import re
    vecs = re.findall(r"\(([^)]+)\)", dirs_str)
    flip_x = False
    flip_y = False
    if len(vecs) >= 2:
        dx = float(vecs[0].split(",")[0])
        dy = float(vecs[1].split(",")[1])
        flip_x = dx < 0
        flip_y = dy < 0
    print(f"[{name}] Auto-orient: flip_x={flip_x}, flip_y={flip_y}")

    lut1 = window_lut(w1_ww, w1_wl)
    lut2 = window_lut(w2_ww, w2_wl)

    z_top = int(round((nz - 1) * (1.0 - z_start_frac)))
    z_bot = int(round((nz - 1) * (1.0 - z_end_frac)))

    slices_meta = []
    for i in range(target_slices):
        t = i / max(1, target_slices - 1)
        z_idx = max(0, min(nz - 1, int(round(z_top + (z_bot - z_top) * t))))
        p1 = sample_axial_256(arr, nx, ny, z_idx, lut1, flip_x=flip_x, flip_y=flip_y)
        p2 = sample_axial_256(arr, nx, ny, z_idx, lut2, flip_x=flip_x, flip_y=flip_y)

        rel1 = f"win1/slice_{i:03d}.png"
        rel2 = f"win2/slice_{i:03d}.png"
        write_gray_png(out_dir / rel1, 256, 256, p1)
        write_gray_png(out_dir / rel2, 256, 256, p2)
        slices_meta.append({"index": i, "lung": rel1, "med": rel2})

    # 生成真实冠状面与矢状面 MPR（严格保持与横切面一致的左右/前后朝向）
    write_gray_png(mpr_dir / "coronal.png", 256, 256, generate_mpr_256(arr, nx, ny, nz, lut1, "coronal", flip_x=flip_x, flip_y=flip_y))
    write_gray_png(mpr_dir / "sagittal.png", 256, 256, generate_mpr_256(arr, nx, ny, nz, lut1, "sagittal", flip_x=flip_x, flip_y=flip_y))

    manifest = {
        "name": name,
        "source": "3D Slicer SampleData (Public Anonymized)",
        "sliceCount": len(slices_meta),
        "spacingMm": 2.5,
        "width": 256,
        "height": 256,
        "slices": slices_meta
    }
    (out_dir / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"[{name}] Done -> {out_dir}")


if __name__ == "__main__":
    main()
