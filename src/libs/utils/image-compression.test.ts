import { afterEach, describe, expect, it, vi } from 'vitest';
import { autoCompressImage } from './image-compression';

function FakeHTMLCanvasElement() {}

class FakeImage {
  naturalHeight = 800;
  naturalWidth = 1200;
  private currentSrc = '';
  private readonly listeners = new Map<string, EventListener>();

  addEventListener(type: string, listener: EventListenerOrEventListenerObject) {
    if (typeof listener === 'function') {
      this.listeners.set(type, listener);
    }
  }

  get src() {
    return this.currentSrc;
  }

  set src(value: string) {
    this.currentSrc = value;
    queueMicrotask(() => {
      this.listeners.get('load')?.(new Event('load'));
    });
  }
}

function installCanvasEnvironment(blob: Blob | null, image = FakeImage, drawImage = vi.fn()) {
  const canvas = {
    height: 0,
    width: 0,
    getContext: vi.fn(() => ({
      drawImage,
      fillRect: vi.fn(),
      fillStyle: '',
    })),
    // Canvas toBlob is a browser callback API; the fake mirrors that contract.
    // eslint-disable-next-line promise/prefer-await-to-callbacks
    toBlob: vi.fn((callback: (value: Blob | null) => void) => {
      // eslint-disable-next-line promise/prefer-await-to-callbacks
      callback(blob);
    }),
  };

  vi.stubGlobal('window', {
    HTMLCanvasElement: FakeHTMLCanvasElement,
    Image: image,
  });
  vi.stubGlobal('document', {
    createElement: vi.fn(() => canvas),
  });
  vi.stubGlobal('URL', {
    createObjectURL: vi.fn(() => 'blob:image'),
    revokeObjectURL: vi.fn(),
  });

  return canvas;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('autoCompressImage', () => {
  it('returns non-image files without using canvas', async () => {
    const file = new File(['hello'], 'note.txt', { type: 'text/plain' });

    await expect(autoCompressImage(file)).resolves.toBe(file);
  });

  it('returns the original file when canvas is unavailable', async () => {
    const file = new File(['image'], 'food.jpg', { type: 'image/jpeg' });
    vi.stubGlobal('window', { HTMLCanvasElement: undefined, Image: FakeImage });

    await expect(autoCompressImage(file)).resolves.toBe(file);
  });

  it('returns the original file when compression would make it larger', async () => {
    const file = new File(['image'], 'food.jpg', { type: 'image/jpeg' });
    installCanvasEnvironment(new Blob(['larger-image']));

    await expect(autoCompressImage(file, { thresholdBytes: 1 })).resolves.toBe(file);
  });

  it('returns the original file and releases canvas memory when drawing fails', async () => {
    const file = new File(['large-image-content'], 'food.png', { type: 'image/png' });
    const canvas = installCanvasEnvironment(
      new Blob(['small'], { type: 'image/jpeg' }),
      FakeImage,
      vi.fn(() => {
        throw new Error('draw failed');
      }),
    );

    await expect(autoCompressImage(file, { thresholdBytes: 1 })).resolves.toBe(file);
    expect(canvas.width).toBe(0);
    expect(canvas.height).toBe(0);
  });

  it('compresses to jpeg and releases canvas memory', async () => {
    const file = new File(['large-image-content'], 'food.png', { type: 'image/png' });
    const canvas = installCanvasEnvironment(new Blob(['small'], { type: 'image/jpeg' }));

    const result = await autoCompressImage(file, {
      maxDimension: 0,
      quality: 2,
      thresholdBytes: 1,
    });

    expect(result).not.toBe(file);
    expect(result.name).toBe('food.jpg');
    expect(result.type).toBe('image/jpeg');
    expect(canvas.toBlob).toHaveBeenCalledWith(expect.any(Function), 'image/jpeg', 1);
    expect(canvas.width).toBe(0);
    expect(canvas.height).toBe(0);
  });
});
