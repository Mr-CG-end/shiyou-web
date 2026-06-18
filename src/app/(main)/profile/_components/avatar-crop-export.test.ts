import { describe, expect, it, vi } from 'vitest';
import { exportAvatarFile } from './avatar-crop-export';

function createCanvas(blob: Blob | null) {
  // Canvas toBlob is a browser callback API; the fake mirrors that contract.
  // eslint-disable-next-line promise/prefer-await-to-callbacks
  const toBlob = vi.fn((callback: BlobCallback) => {
    // eslint-disable-next-line promise/prefer-await-to-callbacks
    callback(blob);
  });
  return { canvas: { toBlob }, toBlob };
}

describe('exportAvatarFile', () => {
  it('exports the canvas directly as a jpeg file with a matching extension', async () => {
    const blob = new Blob(['avatar'], { type: 'image/jpeg' });
    const { canvas, toBlob } = createCanvas(blob);

    const result = await exportAvatarFile(canvas, 'profile.png');

    expect(toBlob).toHaveBeenCalledWith(expect.any(Function), 'image/jpeg', 0.9);
    expect(result.name).toBe('profile.jpg');
    expect(result.type).toBe('image/jpeg');
    expect(result.size).toBe(blob.size);
  });

  it('uses an avatar filename when the original name has no usable basename', async () => {
    const { canvas } = createCanvas(new Blob(['avatar'], { type: 'image/jpeg' }));

    const result = await exportAvatarFile(canvas, '.png');

    expect(result.name).toBe('avatar.jpg');
  });

  it('rejects when the browser fails to export a jpeg blob', async () => {
    const { canvas } = createCanvas(null);

    await expect(exportAvatarFile(canvas, 'profile.png')).rejects.toThrow('Avatar export failed');
  });
});
