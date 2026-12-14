#!/usr/bin/env python3
"""
零依赖纯 Python 脚本：将 3D Slicer 公开匿名 CT-chest.nrrd 转换为 PWA 离线数据包
(肺窗 W:1500 L:-600 + 纵隔窗 W:350 L:40 + manifest.json)
"""

import array
import gzip
import json
import struct
import sys
import zlib
from pathlib import Path


def write_gray_png(path: Path, width: int, height: int, pixels: bytes):
    """使用纯 Python stdlib (zlib + struct) 写出标准 8-bit 灰度 PNG"""
    def chunk(tag: bytes, data: bytes) -> bytes:
        return (
            struct.pack("!I", len(data))
            + tag
            + data
            + struct.pack("!I", zlib.crc32(tag + data) & 0xFFFFFFFF)
        )

    raw = bytearray()
    row_bytes = width
    for y in range(height):
        raw.append(0)  # filter type 0 (None)
        start = y * row_bytes
        raw.extend(pixels[start : start + row_bytes])

    ihdr = struct.pack("!IIBBBBB", width, height, 8, 0, 0, 0, 0)
    idat = zlib.compress(bytes(raw), level=6)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", idat) + chunk(b"IEND", b"")
    path.write_bytes(png)


def parse_nrrd(path: Path):
    with open(path, "rb") as f:
        header = {}
        while True:
            line = f.readline()
            if not line:
                break
            if line in (b"\n", b"\r\n"):
                break
            text = line.decode("ascii", errors="ignore").strip()
            if not text or text.startswith("#") or text.startswith("NRRD"):
                continue
            if ":" in text:
                k, v = text.split(":", 1)
                header[k.strip().lower()] = v.strip()
        raw_body = f.read()

    enc = header.get("encoding", "raw").lower()
    if enc in ("gzip", "gz"):
        data_bytes = gzip.decompress(raw_body)
    elif enc == "raw":
        data_bytes = raw_body
    else:
        raise ValueError(f"Unsupported NRRD encoding: {enc}")

    sizes = [int(x) for x in header["sizes"].split()]
    nx, ny, nz = sizes[0], sizes[1], sizes[2]
    dtype = header.get("type", "short").lower()
    endian = header.get("endian", "little").lower()

    if dtype in ("short", "int16", "int16_t", "signed short"):
        arr = array.array("h")
    elif dtype in ("unsigned short", "uint16", "uint16_t"):
        arr = array.array("H")
    elif dtype in ("int", "int32", "int32_t", "signed int"):
        arr = array.array("i")
    elif dtype in ("float", "float32"):
        arr = array.array("f")
    else:
        raise ValueError(f"Unsupported NRRD type: {dtype}")

    arr.frombytes(data_bytes)
    if (endian == "big" and sys.byteorder == "little") or (endian == "little" and sys.byteorder == "big"):
        arr.byteswap()

    return header, nx, ny, nz, arr


def window_lut(ww: float, wl: float):
    """预计算 -2048..4095 HU -> 0..255 查找表，提速 20x"""
    low = wl - ww / 2.0
    inv = 255.0 / ww
    lut = bytearray(6144)
    for idx in range(6144):
        hu = idx - 2048
        v = int((hu - low) * inv)
        if v < 0:
            v = 0
        elif v > 255:
            v = 255
        lut[idx] = v
    return lut


def render_slice_256(arr, nx, ny, z_idx, lut, flip_y=False):
    """从 nx x ny 切片 2x2 平均下采样至 256x256（若本身为 512x512），并应用窗宽窗位"""
    out_w = 256
    out_h = 256
    step_x = nx // out_w
    step_y = ny // out_h
    base = z_idx * nx * ny
    out = bytearray(out_w * out_h)

    for oy in range(out_h):
        sy = (out_h - 1 - oy) * step_y if flip_y else oy * step_y
        row0 = base + sy * nx
        row1 = row0 + nx if step_y >= 2 else row0
        o_row = oy * out_w
        for ox in range(out_w):
            sx = ox * step_x
            if step_x >= 2 and step_y >= 2:
                hu = (arr[row0 + sx] + arr[row0 + sx + 1] + arr[row1 + sx] + arr[row1 + sx + 1]) >> 2
            else:
                hu = arr[row0 + sx]
            idx = hu + 2048
            if idx < 0:
                idx = 0
            elif idx >= 6144:
                idx = 6143
            out[o_row + ox] = lut[idx]
    return bytes(out)


def main():
    if len(sys.argv) < 3:
        print("Usage: python3 convert_nrrd_to_pwa.py <input.nrrd> <out_dir> [target_slices]")
        sys.exit(1)

    in_path = Path(sys.argv[1])
    out_dir = Path(sys.argv[2])
    target_slices = int(sys.argv[3]) if len(sys.argv) > 3 else 100

    lung_dir = out_dir / "lung"
    med_dir = out_dir / "med"
    lung_dir.mkdir(parents=True, exist_ok=True)
    med_dir.mkdir(parents=True, exist_ok=True)

    print(f"Parsing {in_path} ...")
    header, nx, ny, nz, arr = parse_nrrd(in_path)
    print(f"NRRD sizes: {nx}x{ny}x{nz}, space: {header.get('space', 'unknown')}, dirs: {header.get('space directions', '')}")

    lung_lut = window_lut(1500.0, -600.0)
    med_lut = window_lut(350.0, 40.0)

    # 判断 Z 轴方向：在 LPS/RAS 坐标中，若 Z 方向为正，则 nz-1 为头侧（胸廓入口），0 为足侧（膈顶）
    # 采样从头侧到足侧共 target_slices 层
    slices_meta = []
    for i in range(target_slices):
        z_idx = round((nz - 1) - (i / max(1, target_slices - 1)) * (nz - 1))
        z_idx = max(0, min(nz - 1, z_idx))

        lung_px = render_slice_256(arr, nx, ny, z_idx, lung_lut, flip_y=False)
        med_px = render_slice_256(arr, nx, ny, z_idx, med_lut, flip_y=False)

        lung_rel = f"lung/slice_{i:03d}.png"
        med_rel = f"med/slice_{i:03d}.png"
        write_gray_png(out_dir / lung_rel, 256, 256, lung_px)
        write_gray_png(out_dir / med_rel, 256, 256, med_px)

        slices_meta.append({"index": i, "lung": lung_rel, "med": med_rel})
        if (i + 1) % 25 == 0 or i == target_slices - 1:
            print(f"Exported {i + 1}/{target_slices} slices...")

    manifest = {
        "name": "3D Slicer 公开匿名标准成人胸部 CT (CTChest)",
        "source": "3D Slicer SampleData (Public Anonymized)",
        "sliceCount": len(slices_meta),
        "spacingMm": 2.5,
        "width": 256,
        "height": 256,
        "slices": slices_meta,
    }
    (out_dir / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Done! Manifest written to {out_dir / 'manifest.json'}")


if __name__ == "__main__":
    main()
