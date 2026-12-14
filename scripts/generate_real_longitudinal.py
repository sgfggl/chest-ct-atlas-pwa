#!/usr/bin/env python3
"""
从已下载的真实匿名胸部 CT (CT-chest.nrrd) 直接重建：
1. 真实冠状面 CT (Coronal MPR)
2. 真实冠状面气道最小密度投影 (Coronal MinIP - 清晰显示真实气管与主支气管)
3. 真实矢状面 CT (Sagittal MPR)
4. 16 角度真实 3D 胸廓体渲染旋转序列 (Real 3D DRR Turntable, 每 22.5° 一帧)
"""

import math
import sys
from pathlib import Path

from convert_nrrd_to_pwa import parse_nrrd, write_gray_png, window_lut


def clamp_u8(v: float) -> int:
    if v < 0:
        return 0
    if v > 255:
        return 255
    return int(v)


def main():
    in_path = Path(sys.argv[1])
    out_dir = Path(sys.argv[2])
    mpr_dir = out_dir / "mpr"
    turn_dir = out_dir / "turntable"
    mpr_dir.mkdir(parents=True, exist_ok=True)
    turn_dir.mkdir(parents=True, exist_ok=True)

    print(f"Loading {in_path} ...")
    _, nx, ny, nz, arr = parse_nrrd(in_path)
    plane = nx * ny
    lung_lut = window_lut(1500.0, -600.0)
    med_lut = window_lut(400.0, 40.0)

    # 1. 真实冠状面 MPR (256x256, 穿过气管/主支气管/肺门平面 y=230..275)
    print("Generating real Coronal MPR & Coronal MinIP ...")
    w, h = 256, 256
    cor_lung = bytearray(w * h)
    cor_minip = bytearray(w * h)
    cor_med = bytearray(w * h)

    for oz in range(h):
        # oz=0 头侧 (nz-1), oz=h-1 足侧 (0)
        z = int(round((nz - 1) - (oz / (h - 1)) * (nz - 1)))
        z_off = z * plane
        row_out = oz * w
        for ox in range(w):
            x = ox * 2  # 512 -> 256
            # 薄层平均 (y = 242..262, step 2) 用于标准冠状面肺窗/纵隔窗
            s_val = 0
            cnt = 0
            min_hu = 3000
            for y in range(236, 266, 3):
                hu = arr[z_off + y * nx + x]
                s_val += hu
                cnt += 1
            avg_hu = s_val // cnt

            # 较厚层面 MinIP (y = 215..295, step 4) 突出真实气管支气管树与肺实质
            for y in range(215, 295, 4):
                hu = arr[z_off + y * nx + x]
                if hu < min_hu:
                    min_hu = hu

            idx_avg = max(0, min(6143, avg_hu + 2048))
            idx_min = max(0, min(6143, min_hu + 2048))
            cor_lung[row_out + ox] = lung_lut[idx_avg]
            cor_med[row_out + ox] = med_lut[idx_avg]
            cor_minip[row_out + ox] = lung_lut[idx_min]

    write_gray_png(mpr_dir / "coronal_lung.png", w, h, bytes(cor_lung))
    write_gray_png(mpr_dir / "coronal_med.png", w, h, bytes(cor_med))
    write_gray_png(mpr_dir / "coronal_minip.png", w, h, bytes(cor_minip))

    # 2. 真实矢状面 MPR (穿过正中气管与脊柱 x=240..272)
    print("Generating real Sagittal MPR ...")
    sag_lung = bytearray(w * h)
    for oz in range(h):
        z = int(round((nz - 1) - (oz / (h - 1)) * (nz - 1)))
        z_off = z * plane
        row_out = oz * w
        for oy in range(w):
            y = oy * 2
            s_val = 0
            cnt = 0
            for x in range(242, 270, 3):
                s_val += arr[z_off + y * nx + x]
                cnt += 1
            avg_hu = s_val // cnt
            idx_avg = max(0, min(6143, avg_hu + 2048))
            sag_lung[row_out + ox if False else row_out + oy] = lung_lut[idx_avg]

    write_gray_png(mpr_dir / "sagittal_lung.png", w, h, bytes(sag_lung))

    # 3. 16 角度真实 3D 胸廓体渲染旋转序列 (Real 3D DRR Volumetric Projection)
    # 先降采样至 80x80x80 保证秒级生成，同时保留完整胸廓/肋骨/脊柱/肺野/心影/气管立体轮廓
    print("Downsampling volume to 80x80x80 for 16-angle 3D DRR turntable ...")
    vn = 80
    vol = [0.0] * (vn * vn * vn)
    for vz in range(vn):
        z = int(round((nz - 1) - (vz / (vn - 1)) * (nz - 1)))
        z_off = z * plane
        vz_off = vz * vn * vn
        for vy in range(vn):
            y = int((vy / vn) * ny)
            y_off = z_off + y * nx
            vy_off = vz_off + vy * vn
            for vx in range(vn):
                x = int((vx / vn) * nx)
                hu = arr[y_off + x]
                # 转换为 X 线衰减密度（空气=0，肺实质微弱，软组织中等，骨骼高亮）
                if hu < -900:
                    d = 0.0
                elif hu < -300:
                    d = (hu + 900.0) / 1800.0 * 0.25
                elif hu < 200:
                    d = 0.25 + (hu + 300.0) / 500.0 * 0.45
                else:
                    d = 0.70 + min(1.0, (hu - 200.0) / 800.0) * 1.15
                vol[vy_off + vx] = d

    n_angles = 16
    half = (vn - 1) * 0.5
    print(f"Rendering {n_angles} volumetric DRR angles ...")
    for ai in range(n_angles):
        ang = (ai / n_angles) * math.pi * 2.0
        cos_a = math.cos(ang)
        sin_a = math.sin(ang)
        img = bytearray(vn * vn)

        for vz in range(vn):
            vz_off = vz * vn * vn
            row_out = vz * vn
            for u in range(vn):
                uu = u - half
                acc = 0.0
                # 沿视线方向射线积分
                for step in range(0, vn, 2):
                    vv = step - half
                    rx = int(uu * cos_a - vv * sin_a + half)
                    ry = int(uu * sin_a + vv * cos_a + half)
                    if 0 <= rx < vn and 0 <= ry < vn:
                        acc += vol[vz_off + ry * vn + rx]
                # 归一化与对比度增强（呈现精致的放射学半透明 3D 胸廓质感）
                val = math.pow(min(1.0, acc / 18.5), 0.85) * 255.0
                img[row_out + u] = clamp_u8(val)

        write_gray_png(turn_dir / f"angle_{ai:02d}.png", vn, vn, bytes(img))

    print("All real longitudinal MPR & 16-angle 3D DRR volumetric projections generated!")


if __name__ == "__main__":
    main()
