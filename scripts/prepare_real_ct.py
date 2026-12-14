#!/usr/bin/env python3
"""
将公开匿名胸部 CT 数据集 (TCIA / LIDC-IDRI / TotalSegmentator NIfTI)
转换为本 PWA 可直接离线加载的轻量数据包 (WebP/PNG 肺窗 + 纵隔窗 + Labelmap + manifest.json)

依赖安装:
  pip install nibabel numpy pillow TotalSegmentator

使用示例:
  # 1) 仅转换匿名胸部 CT NIfTI（自动生成肺窗与纵隔窗切片）
  python3 scripts/prepare_real_ct.py --input chest_ct.nii.gz --out datasets/real-chest-ct

  # 2) 同时调用开源 TotalSegmentator 自动分割大血管/心腔/肺叶/气管并生成 Labelmap
  python3 scripts/prepare_real_ct.py --input chest_ct.nii.gz --out datasets/real-chest-ct --run-totalseg
"""

import argparse
import json
import os
import subprocess
from pathlib import Path

import nibabel as nib
import numpy as np
from PIL import Image

# 与 js/data/anatomy-data.js 中 ANATOMY_STRUCTURES 顺序严格对应的索引映射
TOTALSEG_TO_PWA_INDEX = {
    "aorta": 2,                   # asc_aorta / desc_aorta
    "superior_vena_cava": 4,      # svc
    "pulmonary_vein": 5,          # mpa
    "pulmonary_artery": 5,        # mpa
    "heart_atrium_right": 12,     # right_atrium
    "heart_ventricle_right": 13,  # right_ventricle
    "heart_atrium_left": 14,      # left_atrium
    "heart_ventricle_left": 15,   # left_ventricle
    "esophagus": 16,              # esophagus
    "sternum": 17,                # sternum
    "trachea": 19,                # trachea
    "lung_upper_lobe_right": 24,  # r_s1/RUL
    "lung_middle_lobe_right": 27, # r_s4/RML
    "lung_lower_lobe_right": 29,  # r_s6/RLL
    "lung_upper_lobe_left": 34,   # l_s1_2/LUL
    "lung_lower_lobe_left": 38,   # l_s6/LLL
}


def apply_window(slice_hu: np.ndarray, ww: float, wl: float) -> np.ndarray:
    low = wl - ww / 2.0
    high = wl + ww / 2.0
    norm = np.clip((slice_hu - low) / (high - low), 0.0, 1.0)
    return (norm * 255.0).astype(np.uint8)


def orient_axial(slice_2d: np.ndarray) -> np.ndarray:
    """将常见 NIfTI RAS 轴位切片旋转为标准放射学方向（上=前，左=患者右）"""
    return np.rot90(slice_2d, k=1)


def main():
    parser = argparse.ArgumentParser(description="Prepare anonymized chest CT pack for Chest CT Atlas PWA")
    parser.add_argument("--input", required=True, help="Path to chest CT .nii or .nii.gz")
    parser.add_argument("--out", default="datasets/real-chest-ct", help="Output pack directory")
    parser.add_argument("--slices", type=int, default=100, help="Target resampled slice count (default: 100)")
    parser.add_argument("--size", type=int, default=512, help="Output image width/height (default: 512)")
    parser.add_argument("--name", default="公开匿名标准胸部 CT", help="Dataset display name")
    parser.add_argument("--source", default="TCIA / LIDC-IDRI 匿名开源数据", help="Dataset source attribution")
    parser.add_argument("--run-totalseg", action="store_true", help="Run TotalSegmentator for automatic labelmap")
    args = parser.parse_args()

    out_dir = Path(args.out)
    lung_dir = out_dir / "lung"
    med_dir = out_dir / "med"
    label_dir = out_dir / "label"
    lung_dir.mkdir(parents=True, exist_ok=True)
    med_dir.mkdir(parents=True, exist_ok=True)

    print(f"[1/3] 读取 NIfTI: {args.input}")
    nii = nib.load(args.input)
    nii = nib.as_closest_canonical(nii)
    vol = nii.get_fdata(dtype=np.float32)
    zooms = nii.header.get_zooms()
    nz = vol.shape[2]

    # 可选：调用 TotalSegmentator 自动分割
    seg_volume = None
    if args.run_totalseg:
        seg_tmp = out_dir / "_totalseg_tmp"
        seg_tmp.mkdir(parents=True, exist_ok=True)
        print("[2/3] 运行 TotalSegmentator 自动分割器官/血管/肺叶...")
        subprocess.run(
            ["TotalSegmentator", "-i", args.input, "-o", str(seg_tmp), "--fast"],
            check=True,
        )
        label_dir.mkdir(parents=True, exist_ok=True)
        seg_volume = np.zeros(vol.shape, dtype=np.uint8)
        for seg_name, pwa_idx in TOTALSEG_TO_PWA_INDEX.items():
            seg_file = seg_tmp / f"{seg_name}.nii.gz"
            if seg_file.exists():
                m = nib.as_closest_canonical(nib.load(str(seg_file))).get_fdata() > 0.5
                seg_volume[m] = pwa_idx
    else:
        print("[2/3] 未启用 --run-totalseg，将保留 PWA 内置肺段/IASLC 坐标系叠加。")

    # 从头端 (z=nz-1) 到足端 (z=0) 均匀采样 args.slices 层
    indices = np.linspace(nz - 1, 0, args.slices).round().astype(int)
    slices_meta = []

    print(f"[3/3] 导出 {len(indices)} 层肺窗 & 纵隔窗图像至 {out_dir} ...")
    for i, z_idx in enumerate(indices):
        raw = orient_axial(vol[:, :, z_idx])

        lung_u8 = apply_window(raw, ww=1500, wl=-600)
        med_u8 = apply_window(raw, ww=350, wl=40)

        lung_rel = f"lung/slice_{i:03d}.webp"
        med_rel = f"med/slice_{i:03d}.webp"

        Image.fromarray(lung_u8).resize((args.size, args.size), Image.BILINEAR).save(
            out_dir / lung_rel, format="WEBP", quality=86
        )
        Image.fromarray(med_u8).resize((args.size, args.size), Image.BILINEAR).save(
            out_dir / med_rel, format="WEBP", quality=86
        )

        entry = {"index": i, "lung": lung_rel, "med": med_rel}

        if seg_volume is not None:
            lbl_raw = orient_axial(seg_volume[:, :, z_idx])
            lbl_rel = f"label/slice_{i:03d}.png"
            # 必须使用 NEAREST 缩放，避免插值破坏结构索引 ID
            Image.fromarray(lbl_raw, mode="L").resize((args.size, args.size), Image.NEAREST).save(
                out_dir / lbl_rel, format="PNG"
            )
            entry["label"] = lbl_rel

        slices_meta.append(entry)

    manifest = {
        "name": args.name,
        "source": args.source,
        "sliceCount": len(slices_meta),
        "spacingMm": round(float(zooms[2]) * (nz / max(1, len(slices_meta))), 2),
        "width": args.size,
        "height": args.size,
        "slices": slices_meta,
    }

    with open(out_dir / "manifest.json", "w", encoding="utf-8") as f:
        json.dump(manifest, f, ensure_ascii=False, indent=2)

    print(f"完成！已生成 {out_dir / 'manifest.json'}。")
    print("你可以直接在 PWA 顶部点击「真实 CT 数据」选择该文件夹离线加载，或将其放到 datasets/real-chest-ct/ 自动加载。")


if __name__ == "__main__":
    main()
