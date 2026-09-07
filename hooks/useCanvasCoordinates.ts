import { RefObject } from 'react';

export interface RelativeCoordinate {
  x: number;
  y: number;
}

/**
 * Calculates clamped 0-100% relative coordinates from a mouse/touch event on a container element.
 */
export function getRelativeContainerCoordinates(
  e: React.MouseEvent<HTMLElement> | MouseEvent,
  containerRef: RefObject<HTMLElement | null>
): RelativeCoordinate {
  if (!containerRef.current) return { x: 0, y: 0 };
  const rect = containerRef.current.getBoundingClientRect();
  const clientX = e.clientX;
  const clientY = e.clientY;
  const rawX = ((clientX - rect.left) / rect.width) * 100;
  const rawY = ((clientY - rect.top) / rect.height) * 100;
  const x = Math.max(0, Math.min(100, rawX));
  const y = Math.max(0, Math.min(100, rawY));
  return {
    x: Math.round(x * 10) / 10,
    y: Math.round(y * 10) / 10
  };
}

/**
 * Calculates canvas pixel coordinates considering device pixel ratio or canvas intrinsic scale.
 */
export function getCanvasPixelCoordinates(
  e: React.MouseEvent<HTMLCanvasElement>,
  canvasRef: RefObject<HTMLCanvasElement | null>
): { pixelX: number; pixelY: number; width: number; height: number } | null {
  const canvas = canvasRef.current;
  if (!canvas) return null;
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;

  const pixelX = Math.floor((e.clientX - rect.left) * scaleX);
  const pixelY = Math.floor((e.clientY - rect.top) * scaleY);

  return {
    pixelX,
    pixelY,
    width: canvas.width,
    height: canvas.height
  };
}
