export interface SvgPathInfo {
  id: string;
  name: string;
  fill?: string;
  stroke?: string;
}

/**
 * Extracts distinct interactive path or group IDs from an SVG string
 */
export function parseSvgPaths(svgContent: string): SvgPathInfo[] {
  if (!svgContent) return [];
  const paths: SvgPathInfo[] = [];

  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(svgContent, 'image/svg+xml');
    const elements = doc.querySelectorAll('path[id], g[id], polygon[id], circle[id], rect[id]');

    elements.forEach((el, index) => {
      const id = el.getAttribute('id') || `path_${index + 1}`;
      const name = el.getAttribute('data-name') || el.getAttribute('name') || id;
      const fill = el.getAttribute('fill') || undefined;
      const stroke = el.getAttribute('stroke') || undefined;
      paths.push({ id, name, fill, stroke });
    });
  } catch (e) {
    console.error('Failed to parse SVG paths:', e);
  }

  return paths;
}
