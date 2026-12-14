# 接入公开匿名真实胸部 CT 数据指南

本 PWA 内置了参数化标准胸部 CT 引擎（零体积、开箱即用），同时也完整支持**无损接入真实公开匿名胸部 CT 数据**。

## 推荐公开匿名胸部 CT 数据库（完全开源合规）
1. **TotalSegmentator 官方数据集 (Zenodo)**：自带 1,200+ 例高分辨率匿名全身/胸部 CT 及 104 个器官/大血管/肺叶精确金标准分割标注。
2. **LIDC-IDRI (TCIA)**：美国国家癌症研究所公开胸部低剂量/标准剂量 CT 数据库。
3. **Medical Segmentation Decathlon — Task06_Lung**：标准 NIfTI 格式胸部 CT，下载后可直接转换。

## 三步生成 PWA 离线数据包
```bash
# 1. 安装依赖
pip install nibabel numpy pillow TotalSegmentator

# 2. 将下载的匿名胸部 CT (.nii.gz) 转换为 PWA 轻量数据包
python3 scripts/prepare_real_ct.py \
  --input /path/to/anonymous_chest_ct.nii.gz \
  --out datasets/real-chest-ct \
  --run-totalseg
```

## 两种加载方式
- **方式 A（自动加载）**：将生成的文件夹直接放在项目根目录 `datasets/real-chest-ct/`，刷新 PWA 即可自动识别并切换。
- **方式 B（纯本地离线导入）**：点击 PWA 顶部 **「真实 CT」** 按钮，选择生成的文件夹，浏览器在本地直接读取，**无需上传任何影像至服务器**。
