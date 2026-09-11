/**
 * lib/utils/flood-fill.ts
 *
 * Mathematical and algorithmic utilities for image coloring and canvas flood fill.
 * Separates core pixel manipulation, color parsing, BFS flood fill, and zone matching
 * from UI and React component rendering.
 */

import { HotspotZone } from '@/lib/types';

export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

/**
 * Extracts normalized (0..100) percentage seed coordinates from a HotspotZone.
 */
export function getZoneSeed(z: HotspotZone): { seedX: number; seedY: number } {
  const seedX =
    typeof z.seedX === 'number'
      ? z.seedX
      : typeof z.x === 'number'
      ? z.x + (z.width || 0) / 2
      : 50;
  const seedY =
    typeof z.seedY === 'number'
      ? z.seedY
      : typeof z.y === 'number'
      ? z.y + (z.height || 0) / 2
      : 50;
  return { seedX, seedY };
}

/**
 * Converts a hex color string (3 or 6 characters, with or without #) to RGB.
 */
export function hexToRgb(hex: string): RgbColor | null {
  if (!hex) return null;
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    return {
      r: parseInt(clean[0] + clean[0], 16),
      g: parseInt(clean[1] + clean[1], 16),
      b: parseInt(clean[2] + clean[2], 16)
    };
  }
  if (clean.length === 6) {
    return {
      r: parseInt(clean.substring(0, 2), 16),
      g: parseInt(clean.substring(2, 4), 16),
      b: parseInt(clean.substring(4, 6), 16)
    };
  }
  return null;
}

/**
 * Executes a Breadth-First-Search (BFS) flood fill starting from a specific pixel.
 * Dark outline boundaries (luminance < 90) stop the expansion.
 *
 * @param baseData - The Uint8ClampedArray pixel buffer of the base image.
 * @param width - Image width in pixels.
 * @param height - Image height in pixels.
 * @param startX - Starting X coordinate in pixels.
 * @param startY - Starting Y coordinate in pixels.
 * @param tolerance - Color delta tolerance (default: 45).
 * @returns Uint8Array mask of size (width * height) where 1 indicates filled pixels.
 */
export function floodFillFromPixel(
  baseData: Uint8ClampedArray,
  width: number,
  height: number,
  startX: number,
  startY: number,
  tolerance = 45
): Uint8Array {
  const visited = new Uint8Array(width * height);
  if (startX < 0 || startX >= width || startY < 0 || startY >= height) {
    return visited;
  }

  const startIdx = (startY * width + startX) * 4;
  const sR = baseData[startIdx];
  const sG = baseData[startIdx + 1];
  const sB = baseData[startIdx + 2];

  // Luminance check: if starting on a dark outline pixel, return empty
  const startLuma = 0.299 * sR + 0.587 * sG + 0.114 * sB;
  if (startLuma < 100) {
    return visited;
  }

  const queueX = new Int32Array(width * height);
  const queueY = new Int32Array(width * height);
  let head = 0;
  let tail = 0;

  queueX[tail] = startX;
  queueY[tail] = startY;
  tail++;
  visited[startY * width + startX] = 1;

  while (head < tail) {
    const cx = queueX[head];
    const cy = queueY[head];
    head++;

    const neighbors = [
      [cx + 1, cy],
      [cx - 1, cy],
      [cx, cy + 1],
      [cx, cy - 1]
    ];

    for (let i = 0; i < 4; i++) {
      const nx = neighbors[i][0];
      const ny = neighbors[i][1];

      if (nx >= 0 && nx < width && ny >= 0 && ny < height) {
        const nPos = ny * width + nx;
        if (visited[nPos] === 0) {
          const idx = nPos * 4;
          const r = baseData[idx];
          const g = baseData[idx + 1];
          const b = baseData[idx + 2];
          const luma = 0.299 * r + 0.587 * g + 0.114 * b;

          // Bounded by dark outline (luma < 90) and within tolerance of start color
          if (luma >= 90) {
            const diffR = Math.abs(r - sR);
            const diffG = Math.abs(g - sG);
            const diffB = Math.abs(b - sB);
            if (diffR + diffG + diffB <= tolerance * 3) {
              visited[nPos] = 1;
              queueX[tail] = nx;
              queueY[tail] = ny;
              tail++;
            }
          }
        }
      }
    }
  }

  return visited;
}

/**
 * Composite rendered ImageData by applying flood-fill color blending for all colored zones.
 */
export function renderColoredImageData(
  baseImgData: ImageData,
  effectiveZones: HotspotZone[],
  pathColors: Record<string, string>,
  width: number,
  height: number
): ImageData {
  const renderedData = new Uint8ClampedArray(baseImgData.data);

  effectiveZones.forEach((z) => {
    const rawColor = pathColors[z.id];
    if (
      !rawColor ||
      rawColor.toLowerCase() === '#ffffff' ||
      rawColor.toLowerCase() === 'white' ||
      rawColor === 'transparent'
    ) {
      return;
    }

    const colorRgb = hexToRgb(rawColor);
    if (!colorRgb) return;

    const { seedX, seedY } = getZoneSeed(z);
    const seedPx = Math.max(0, Math.min(width - 1, Math.round((seedX / 100) * width)));
    const seedPy = Math.max(0, Math.min(height - 1, Math.round((seedY / 100) * height)));

    const visited = floodFillFromPixel(baseImgData.data, width, height, seedPx, seedPy);

    // Blend flood-filled region so dark line art outlines remain visible (multiply blend)
    for (let i = 0; i < visited.length; i++) {
      if (visited[i] === 1) {
        const idx = i * 4;
        renderedData[idx] = Math.round((renderedData[idx] * colorRgb.r) / 255);
        renderedData[idx + 1] = Math.round((renderedData[idx + 1] * colorRgb.g) / 255);
        renderedData[idx + 2] = Math.round((renderedData[idx + 2] * colorRgb.b) / 255);
      }
    }
  });

  return new ImageData(renderedData, width, height);
}

/**
 * Given a canvas click coordinate and pixel data, runs flood fill and identifies
 * which HotspotZone matches the clicked area.
 */
export function identifyZoneAtPixel(
  baseData: Uint8ClampedArray,
  width: number,
  height: number,
  clickX: number,
  clickY: number,
  effectiveZones: HotspotZone[]
): HotspotZone | null {
  // Run flood-fill from click pixel
  const filledRegion = floodFillFromPixel(baseData, width, height, clickX, clickY);

  // Count filled pixels
  let filledCount = 0;
  for (let i = 0; i < filledRegion.length; i++) {
    if (filledRegion[i] === 1) filledCount++;
  }

  if (filledCount < 5) {
    // Clicked on a line art boundary or outside
    return null;
  }

  // 1. Check if any zone's seed point falls directly inside the filled region
  for (const z of effectiveZones) {
    const { seedX, seedY } = getZoneSeed(z);
    const seedPx = Math.max(0, Math.min(width - 1, Math.round((seedX / 100) * width)));
    const seedPy = Math.max(0, Math.min(height - 1, Math.round((seedY / 100) * height)));

    if (filledRegion[seedPy * width + seedPx] === 1) {
      return z;
    }

    // Check small surrounding radius (dx, dy in [-15..15])
    let foundInRadius = false;
    for (let dy = -15; dy <= 15; dy += 5) {
      for (let dx = -15; dx <= 15; dx += 5) {
        const px = Math.max(0, Math.min(width - 1, seedPx + dx));
        const py = Math.max(0, Math.min(height - 1, seedPy + dy));
        if (filledRegion[py * width + px] === 1) {
          foundInRadius = true;
          break;
        }
      }
      if (foundInRadius) break;
    }
    if (foundInRadius) return z;
  }

  // 2. If no zone seed fell inside filled region, find closest zone seed point to click
  let matchedZone: HotspotZone | null = null;
  let minDist = Infinity;
  for (const z of effectiveZones) {
    const { seedX, seedY } = getZoneSeed(z);
    const seedPx = (seedX / 100) * width;
    const seedPy = (seedY / 100) * height;

    const dist = Math.hypot(clickX - seedPx, clickY - seedPy);
    if (dist < minDist) {
      minDist = dist;
      matchedZone = z;
    }
  }

  return matchedZone;
}
