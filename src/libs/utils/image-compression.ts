export type ImageCompressionOptions = {
  /** 图片最大尺寸（长或宽的上限），默认 1920 */
  maxDimension?: number;
  /** 触发压缩的阈值（字节），低于此值且尺寸未超限时直接返回原文件，默认 1MB (1024 * 1024) */
  thresholdBytes?: number;
  /** 压缩质量，0-1 之间，默认 0.82 */
  quality?: number;
};

/**
 * 纯前端图片压缩工具，基于 Canvas。
 * 如果图片体积或尺寸超过限制，则对其进行等比缩放与 JPEG 压缩。
 * 注意：由于使用了 Canvas，保留透明通道的 PNG 可能会被转为带白色背景的 JPEG。
 */
export async function autoCompressImage(
  file: File,
  options: ImageCompressionOptions = {},
): Promise<File> {
  const { maxDimension = 1920, thresholdBytes = 1024 * 1024, quality = 0.82 } = options;

  // 如果不支持 Canvas 或 Image，优雅降级直接返回原文件
  if (typeof window === 'undefined' || !window.HTMLCanvasElement || !window.Image) {
    return file;
  }

  // 粗略判断：如果文件类型本身不是图片，直接放行
  if (!file.type.startsWith('image/')) {
    return file;
  }

  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new window.Image();

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      // 图片加载失败时，退回到原文件
      resolve(file);
    };

    img.onload = () => {
      URL.revokeObjectURL(objectUrl);

      const nw = img.naturalWidth;
      const nh = img.naturalHeight;

      // 判断是否需要压缩：尺寸超限，或者体积超过阈值
      const needsResize = nw > maxDimension || nh > maxDimension;
      const needsCompression = file.size > thresholdBytes;

      if (!needsResize && !needsCompression) {
        resolve(file);
        return;
      }

      // 计算缩放后尺寸
      let targetW = nw;
      let targetH = nh;
      if (needsResize) {
        const ratio = Math.max(nw / maxDimension, nh / maxDimension);
        targetW = Math.round(nw / ratio);
        targetH = Math.round(nh / ratio);
      }

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');

      if (!ctx) {
        resolve(file);
        return;
      }

      // 填充白色背景（防止透明 PNG 转 JPEG 时变黑）
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, targetW, targetH);
      ctx.drawImage(img, 0, 0, targetW, targetH);

      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(file);
            return;
          }

          // 如果压缩后反而变大了，或者压缩出错了，退回原图
          if (blob.size >= file.size) {
            resolve(file);
            return;
          }

          // 构造新的 File 对象，保持原有文件名，后缀强制改为 .jpg
          const newName = file.name.replace(/\.[^/.]+$/, '') + '.jpg';
          const compressedFile = new File([blob], newName, {
            type: 'image/jpeg',
            lastModified: Date.now(),
          });
          resolve(compressedFile);
        },
        'image/jpeg',
        quality,
      );
    };

    img.src = objectUrl;
  });
}
