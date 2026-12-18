// Pure camera math for zooming and panning over the island (v0.5.0).
//
// A view is { scale, x, y }: a world point (wx, wy) lands on screen at
// (wx * scale + x, wy * scale + y). Kept DOM-free so the promises —
// zoom keeps the point under the cursor still, panning never loses
// the island — are unit-testable.

export const MIN_SCALE = 1;
export const MAX_SCALE = 6;

export function identityView() {
  return { scale: 1, x: 0, y: 0 };
}

/** Clamp scale and translation so the scene always covers the frame. */
export function clampView(view, width, height) {
  const scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, view.scale));
  return {
    scale,
    x: Math.min(0, Math.max(width - width * scale, view.x)),
    y: Math.min(0, Math.max(height - height * scale, view.y)),
  };
}

/** Zoom by `factor` keeping the screen point (px, py) anchored. */
export function zoomAt(view, px, py, factor, width, height) {
  const scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, view.scale * factor));
  const ratio = scale / view.scale;
  return clampView(
    {
      scale,
      x: px - (px - view.x) * ratio,
      y: py - (py - view.y) * ratio,
    },
    width,
    height,
  );
}

/** Pan by a screen-space delta. */
export function panBy(view, dx, dy, width, height) {
  return clampView({ scale: view.scale, x: view.x + dx, y: view.y + dy }, width, height);
}
