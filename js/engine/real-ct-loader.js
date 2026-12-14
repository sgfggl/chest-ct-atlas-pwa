// 真实匿名胸部 CT 数据包加载器（支持静态托管数据包 & 本地文件夹离线导入）
// 数据包标准格式由 scripts/prepare_real_ct.py 从公开匿名 CT (TCIA / LIDC-IDRI / TotalSegmentator) 生成

export class RealCtLoader {
  constructor() {
    this.active = false;
    this.manifest = null;
    this.imageCache = new Map(); // key: `${mode}_${idx}` -> HTMLImageElement
    this.labelCache = new Map(); // key: idx -> { data: Uint8Array, size: number }
    this.lungMasksAll = null; // Uint8Array(100 * 64 * 64) 真实肺实质逐层掩码
    this.objectUrls = [];
    this.localFiles = null; // Map<filename, File>
  }

  isLoaded() {
    return this.active && this.manifest && this.manifest.slices.length > 0;
  }

  getInfo() {
    if (!this.isLoaded()) return null;
    return {
      name: this.manifest.name || '真实标准胸部 CT 数据包',
      source: this.manifest.source || '公开匿名数据库',
      sliceCount: this.manifest.slices.length,
      spacingMm: this.manifest.spacingMm || 2.5
    };
  }

  clear() {
    this.objectUrls.forEach((u) => URL.revokeObjectURL(u));
    this.objectUrls = [];
    this.imageCache.clear();
    this.labelCache.clear();
    this.lungMasksAll = null;
    this.localFiles = null;
    this.manifest = null;
    this.active = false;
  }

  // 自动检测 ./datasets/real-chest-ct/manifest.json 是否存在
  async tryAutoLoadStatic(baseUrl = './datasets/real-chest-ct/') {
    try {
      const res = await fetch(`${baseUrl}manifest.json`, { cache: 'no-store' });
      if (!res.ok) return false;
      const manifest = await res.json();
      if (!manifest || !Array.isArray(manifest.slices) || manifest.slices.length === 0) return false;
      this.clear();
      this.manifest = {
        ...manifest,
        baseUrl
      };
      this.active = true;
      // 同步加载真实肺实质掩码 (lung_masks.bin)
      try {
        const mRes = await fetch(`${baseUrl}lung_masks.bin`);
        if (mRes.ok) {
          this.lungMasksAll = new Uint8Array(await mRes.arrayBuffer());
        }
      } catch {}
      return true;
    } catch {
      return false;
    }
  }

  // 从用户本地选择的文件夹加载（无需上传服务器，纯本地离线读取）
  async loadFromFileList(fileList) {
    const fileMap = new Map();
    let manifestFile = null;

    Array.from(fileList).forEach((f) => {
      const rel = (f.webkitRelativePath || f.name).replace(/\\/g, '/');
      const parts = rel.split('/');
      const shortName = parts.length > 1 ? parts.slice(1).join('/') : parts[0];
      fileMap.set(shortName, f);
      fileMap.set(f.name, f);
      if (f.name === 'manifest.json') manifestFile = f;
    });

    if (!manifestFile) {
      throw new Error('所选文件夹中未找到 manifest.json，请先使用 scripts/prepare_real_ct.py 导出数据包。');
    }

    const manifest = JSON.parse(await manifestFile.text());
    if (!manifest || !Array.isArray(manifest.slices) || manifest.slices.length === 0) {
      throw new Error('manifest.json 格式无效或切片列表为空。');
    }

    this.clear();
    this.localFiles = fileMap;
    this.manifest = manifest;
    this.active = true;
    return this.getInfo();
  }

  _resolveUrl(relPath) {
    if (!relPath) return null;
    if (this.localFiles) {
      const file = this.localFiles.get(relPath) || this.localFiles.get(relPath.split('/').pop());
      if (!file) return null;
      const url = URL.createObjectURL(file);
      this.objectUrls.push(url);
      return url;
    }
    return `${this.manifest.baseUrl || ''}${relPath}`;
  }

  // 将 0..99 归一化切片号映射到真实数据集切片索引
  mapSliceIndex(z0to99) {
    const n = this.manifest.slices.length;
    return Math.max(0, Math.min(n - 1, Math.round((z0to99 / 99) * (n - 1))));
  }

  async getSliceImage(z0to99, windowMode) {
    if (!this.isLoaded()) return null;
    const idx = this.mapSliceIndex(z0to99);
    const key = `${windowMode}_${idx}`;
    if (this.imageCache.has(key)) return this.imageCache.get(key);

    const entry = this.manifest.slices[idx];
    const rel = windowMode === 'lung' ? entry.lung || entry.med : entry.med || entry.lung;
    const url = this._resolveUrl(rel);
    if (!url) return null;

    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = url;
    });
    this.imageCache.set(key, img);
    return img;
  }

  // 返回第 z0to99 层对应的 64x64 真实肺实质掩码（1=右肺, 2=左肺, 0=非肺）
  getRealLungMask(z0to99) {
    if (!this.lungMasksAll) return null;
    const idx = Math.max(0, Math.min(99, Math.round(z0to99)));
    const start = idx * 4096;
    if (start + 4096 > this.lungMasksAll.length) return null;
    return this.lungMasksAll.subarray(start, start + 4096);
  }

  async getSliceLabelMap(z0to99) {
    if (!this.isLoaded()) return null;
    const idx = this.mapSliceIndex(z0to99);
    if (this.labelCache.has(idx)) return this.labelCache.get(idx);

    const entry = this.manifest.slices[idx];
    if (!entry.label) return null;
    const url = this._resolveUrl(entry.label);
    if (!url) return null;

    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = reject;
      el.src = url;
    });

    const c = document.createElement('canvas');
    c.width = img.width;
    c.height = img.height;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const rgba = ctx.getImageData(0, 0, img.width, img.height).data;
    const labelMap = new Uint8Array(img.width * img.height);
    for (let i = 0; i < labelMap.length; i++) {
      labelMap[i] = rgba[i * 4]; // R 通道即结构索引 ID
    }
    const result = { labelMap, width: img.width, height: img.height };
    this.labelCache.set(idx, result);
    return result;
  }
}
