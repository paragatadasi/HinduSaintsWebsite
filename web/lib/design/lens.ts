/**
 * A crowd of faces under a finger, as on the museum's entrance screen (kiosk/, gallery/Gallery.kt). The faces around it grow
 * and make room, and whoever is nearest to it rises above it as a cover. A pitch is the way from one face to the next.
 */
export type Point = { x: number; y: number };

/** How far the lens reaches, in pitches. How much room the faces make in it, and how much larger the middle one gets. */
const WIDE = 1.6;
const ROOM = 0.6;
const LARGER = 0.7;

/** How far from its place a face is drawn while the lens lies at a point, and how large. 1 is an open lens, 0 none. */
export function through(face: Point, at: Point, pitch: number, open: number) {
  const [x, y] = [face.x - at.x, face.y - at.y];
  const pull = open * Math.exp(-(x * x + y * y) / (2 * (WIDE * pitch) ** 2));
  return { x: x * pull * ROOM, y: y * pull * ROOM, scale: 1 + pull * LARGER };
}

/** Whom a point means: the nearest face, and nobody if all are farther away than that. The lens never moves one past another. */
export function nearest(faces: Point[], at: Point, within: number) {
  let who: number | undefined, closest = within;
  faces.forEach(({ x, y }, index) => {
    const far = Math.hypot(x - at.x, y - at.y);
    if (far >= closest) return;
    who = index;
    closest = far;
  });
  return who;
}

/** The face closest to this one in the next line below (1) or above (−1), also when that is another century. */
export function across(faces: Point[], from: number, way: 1 | -1) {
  const { x, y } = faces[from];
  const others = faces.map((face, index) => ({ index, down: (face.y - y) * way, aside: Math.abs(face.x - x) })).filter(({ down }) => down > 1);
  const line = Math.min(...others.map(({ down }) => down));
  return others.filter(({ down }) => down < line + 1).toSorted((one, other) => one.aside - other.aside)[0]?.index;
}

type Cover = { wide: number; high: number };
type Room = { left: number; top: number; right: number; bottom: number };

/**
 * Where the middle of a cover goes: above the finger and the face it means, because the hand hides what is below. Too close to
 * the upper edge there is no room for it. A finger then finds it beside itself, and a pointer, which hides nothing, below.
 */
export function risesAt(at: Point, face: Point, { wide, high }: Cover, gap: number, room: Room, hand: boolean): Point {
  const x = within(at.x, room.left + wide / 2, room.right - wide / 2);
  const [above, below] = [Math.min(at.y, face.y) - gap, Math.max(at.y, face.y) + gap];
  if (above - high >= room.top) return { x, y: above - high / 2 };
  if (!hand && below + high <= room.bottom) return { x, y: below + high / 2 };
  const aside = at.x > (room.left + room.right) / 2 ? -1 : 1;
  return {
    x: within(at.x + aside * (gap + wide / 2), room.left + wide / 2, room.right - wide / 2),
    y: within(at.y, room.top + high / 2, room.bottom - high / 2)
  };
}

const within = (value: number, least: number, most: number) => Math.max(least, Math.min(most, value));

/** Following softly: the part of the way that is gone after this time, however many pictures a second the screen shows. */
export const follow = (rate: number, seconds: number) => 1 - Math.exp(-rate * seconds);
