function resolveAvatarFileName(originalName: string): string {
  const basename = originalName.replace(/\.[^/.]+$/, '').trim();
  return `${basename || 'avatar'}.jpg`;
}

type AvatarExportCanvas = {
  toBlob: (callback: BlobCallback, type?: string, quality?: number) => void;
};

export async function exportAvatarFile(
  canvas: AvatarExportCanvas,
  originalName: string,
): Promise<File> {
  // Canvas exposes a callback API; wrap it once so callers can await the export.
  // eslint-disable-next-line promise/avoid-new
  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (!result || result.size === 0) {
          reject(new Error('Avatar export failed'));
          return;
        }
        resolve(result);
      },
      'image/jpeg',
      0.9,
    );
  });

  return new File([blob], resolveAvatarFileName(originalName), {
    type: 'image/jpeg',
    lastModified: Date.now(),
  });
}
