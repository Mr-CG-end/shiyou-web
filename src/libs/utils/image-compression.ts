export type ImageCompressionOptions = {
  /** 图片最大尺寸（长或宽的上限），默认 1920 */
  maxDimension?: number;
  /** 触发压缩的阈值（字节），低于此值且尺寸未超限时直接返回原文件，默认 1MB (1024 * 1024) */
  thresholdBytes?: number;
  /** 压缩质量，0-1 之间，默认 0.82 */
  quality?: number;
};

function releaseCanvas(canvas: HTMLCanvasElement): void {
  canvas.width = 0;
  canvas.height = 0;
}

/**
 * 纯前端图片压缩工具，基于 Canvas。
 * 如果图片体积或尺寸超过限制，则对其进行等比缩放与 JPEG 压缩。
 * 注意：由于使用了 Canvas，保留透明通道的 PNG 可能会被转为带白色背景的 JPEG。
 * @param file 待处理的用户图片文件。
 * @param options 压缩尺寸、阈值与质量配置。
 * @returns 原图或压缩后的 JPEG 文件。
 */
export async function autoCompressImage(
  file: File,
  options: ImageCompressionOptions = {},
): Promise<File> {
  const { maxDimension = 1920, thresholdBytes = 1024 * 1024, quality = 0.82 } = options;
  const safeMaxDimension =
    Number.isFinite(maxDimension) && maxDimension >= 1 ? Math.round(maxDimension) : 1920;
  const safeThresholdBytes =
    Number.isFinite(thresholdBytes) && thresholdBytes >= 0 ? thresholdBytes : 1024 * 1024;
  const safeQuality = Math.min(Math.max(Number.isFinite(quality) ? quality : 0.82, 0), 1);

  // 如果不支持 Canvas 或 Image，优雅降级直接返回原文件
  if (typeof window === 'undefined' || !window.HTMLCanvasElement || !window.Image) {
    return file;
  }

  // 粗略判断：如果文件类型本身不是图片，直接放行
  if (!file.type.startsWith('image/')) {
    return file;
  }

  // Image/canvas APIs are callback-based; wrap once to expose a Promise API.
  // eslint-disable-next-line promise/avoid-new
  const compressedFile = await new Promise<File>((resolve) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new window.Image();

    img.addEventListener('error', () => {
      URL.revokeObjectURL(objectUrl);
      // 图片加载失败时，退回到原文件
      resolve(file);
    });

    img.addEventListener('load', () => {
      URL.revokeObjectURL(objectUrl);
      let canvas: HTMLCanvasElement | undefined;
      try {
        const nw = img.naturalWidth;
        const nh = img.naturalHeight;

        if (nw <= 0 || nh <= 0) {
          resolve(file);
          return;
        }

        // 判断是否需要压缩：尺寸超限，或者体积超过阈值
        const needsResize = nw > safeMaxDimension || nh > safeMaxDimension;
        const needsCompression = file.size > safeThresholdBytes;

        if (!needsResize && !needsCompression) {
          resolve(file);
          return;
        }

        // 计算缩放后尺寸
        let targetW = nw;
        let targetH = nh;
        if (needsResize) {
          const ratio = Math.max(nw / safeMaxDimension, nh / safeMaxDimension);
          targetW = Math.round(nw / ratio);
          targetH = Math.round(nh / ratio);
        }

        canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');

        if (!ctx || typeof canvas.toBlob !== 'function') {
          releaseCanvas(canvas);
          resolve(file);
          return;
        }

        // 填充白色背景（防止透明 PNG 转 JPEG 时变黑）
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, targetW, targetH);
        ctx.drawImage(img, 0, 0, targetW, targetH);

        canvas.toBlob(
          (blob) => {
            try {
              if (!blob || blob.size >= file.size) {
                resolve(file);
                return;
              }

              // 构造新的 File 对象，保持原有文件名，后缀强制改为 .jpg
              const newName = `${file.name.replace(/\.[^/.]+$/, '')}.jpg`;
              const nextFile = new File([blob], newName, {
                type: 'image/jpeg',
                lastModified: Date.now(),
              });
              resolve(nextFile);
            } catch {
              resolve(file);
            } finally {
              if (canvas) {
                releaseCanvas(canvas);
              }
            }
          },
          'image/jpeg',
          safeQuality,
        );
      } catch {
        if (canvas) {
          releaseCanvas(canvas);
        }
        resolve(file);
      }
    });

    img.src = objectUrl;
  });
  return compressedFile;
}
