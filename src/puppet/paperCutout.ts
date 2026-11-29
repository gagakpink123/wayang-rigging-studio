import * as THREE from 'three';

export interface PaperCutoutAssets {
  colorTexture: THREE.Texture;
  dropShadowTexture: THREE.CanvasTexture;
  sideWallGeometry: THREE.BufferGeometry;
  shadowWidth: number;
  shadowHeight: number;
  dispose: () => void;
}

let sharedContactShadowTexture: THREE.CanvasTexture | null = null;

/**
 * Tekstur radial lembut untuk bayangan kontak di lantai panggung.
 */
export function getContactShadowTexture(): THREE.CanvasTexture {
  if (sharedContactShadowTexture) return sharedContactShadowTexture;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.08,
    size / 2,
    size / 2,
    size * 0.48
  );
  grad.addColorStop(0, 'rgba(28, 22, 16, 0.48)');
  grad.addColorStop(0.55, 'rgba(28, 22, 16, 0.22)');
  grad.addColorStop(1, 'rgba(28, 22, 16, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  sharedContactShadowTexture = tex;
  return tex;
}

/**
 * Membangun geometri tepi potongan kertas tipis dan tekstur drop shadow lembut antar lapisan.
 */
export function buildPaperCutoutFromImage(
  image: HTMLImageElement,
  colorTexture: THREE.Texture,
  worldWidth: number,
  worldHeight: number,
  thickness: number
): PaperCutoutAssets {
  const maxDim = 220;
  const scale = Math.min(1, maxDim / Math.max(image.width, image.height));
  const sw = Math.max(8, Math.round(image.width * scale));
  const sh = Math.max(8, Math.round(image.height * scale));

  const workCanvas = document.createElement('canvas');
  workCanvas.width = sw;
  workCanvas.height = sh;
  const workCtx = workCanvas.getContext('2d')!;
  workCtx.clearRect(0, 0, sw, sh);
  workCtx.drawImage(image, 0, 0, sw, sh);
  const { data } = workCtx.getImageData(0, 0, sw, sh);

  const isSolid = (x: number, y: number): boolean => {
    if (x < 0 || y < 0 || x >= sw || y >= sh) return false;
    return data[(y * sw + x) * 4 + 3] >= 115;
  };

  const positions: number[] = [];
  const normals: number[] = [];
  const cellW = worldWidth / sw;
  const cellH = worldHeight / sh;

  const pushQuad = (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    nx: number,
    ny: number
  ) => {
    const zF = 0.0002;
    const zB = -thickness - 0.0002;
    positions.push(x0, y0, zF, x1, y1, zF, x1, y1, zB);
    positions.push(x0, y0, zF, x1, y1, zB, x0, y0, zB);
    for (let k = 0; k < 6; k++) {
      normals.push(nx, ny, 0);
    }
  };

  for (let y = 0; y < sh; y++) {
    for (let x = 0; x < sw; x++) {
      if (!isSolid(x, y)) continue;
      const left = -worldWidth / 2 + (x + 0.08) * cellW;
      const right = -worldWidth / 2 + (x + 0.92) * cellW;
      const top = worldHeight / 2 - (y + 0.08) * cellH;
      const bottom = worldHeight / 2 - (y + 0.92) * cellH;

      if (!isSolid(x - 1, y)) pushQuad(left, bottom, left, top, -1, 0);
      if (!isSolid(x + 1, y)) pushQuad(right, top, right, bottom, 1, 0);
      if (!isSolid(x, y - 1)) pushQuad(left, top, right, top, 0, 1);
      if (!isSolid(x, y + 1)) pushQuad(right, bottom, left, bottom, 0, -1);
    }
  }

  const sideWallGeometry = new THREE.BufferGeometry();
  sideWallGeometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  sideWallGeometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  sideWallGeometry.computeBoundingSphere();

  const pad = 28;
  const shW = sw + pad * 2;
  const shH = sh + pad * 2;
  const silCanvas = document.createElement('canvas');
  silCanvas.width = sw;
  silCanvas.height = sh;
  const silCtx = silCanvas.getContext('2d')!;
  const silImg = silCtx.createImageData(sw, sh);
  for (let i = 0; i < sw * sh; i++) {
    const idx = i * 4;
    silImg.data[idx] = 24;
    silImg.data[idx + 1] = 19;
    silImg.data[idx + 2] = 14;
    silImg.data[idx + 3] = data[idx + 3];
  }
  silCtx.putImageData(silImg, 0, 0);

  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = shW;
  shadowCanvas.height = shH;
  const shadowCtx = shadowCanvas.getContext('2d')!;
  shadowCtx.filter = 'blur(7px)';
  shadowCtx.drawImage(silCanvas, pad, pad);
  shadowCtx.filter = 'none';

  const dropShadowTexture = new THREE.CanvasTexture(shadowCanvas);
  const shadowWidth = worldWidth * (shW / sw);
  const shadowHeight = worldHeight * (shH / sh);

  return {
    colorTexture,
    dropShadowTexture,
    sideWallGeometry,
    shadowWidth,
    shadowHeight,
    dispose: () => {
      dropShadowTexture.dispose();
      sideWallGeometry.dispose();
    },
  };
}
