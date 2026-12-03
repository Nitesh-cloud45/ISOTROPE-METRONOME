export function circlesIntersect(a, b) {
  if (!a || !b) return false;
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  const radius = (a.radius ?? 0) + (b.radius ?? 0);
  return dx * dx + dy * dy <= radius * radius;
}

export function pointInRect(point, rect) {
  return Boolean(
    point &&
    rect &&
    point.x >= rect.x &&
    point.x <= rect.x + rect.width &&
    point.y >= rect.y &&
    point.y <= rect.y + rect.height,
  );
}

export class HazardCollisionSystem {
  constructor(hazardSystem) {
    this.hazardSystem = hazardSystem;
  }

  pointCollides(point) {
    return this.hazardSystem?.collidesWith(point) ?? false;
  }
}