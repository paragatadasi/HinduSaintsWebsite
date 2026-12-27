/** The lighter format first, then the one that every browser can read. */
const FORMATS = ["image/avif", "image/webp"];

/**
 * The cloth of a flag, ready to be drawn. It is unpacked beside the page. A canvas that is given an <img> unpacks it itself in
 * the moment it draws, and somebody who scrolls just then feels it.
 */
export async function clothOf(src: string) {
  const [first, second] = FORMATS.map((accept) => async () => createImageBitmap(await (await fetch(src, { headers: { accept } })).blob()));
  return first().catch(second);
}

/** Milliseconds between two drawings of a flag. More of them nobody sees, and for each of them the browser goes through the whole page. */
export const BEAT = 24;

/**
 * Draws the cloth of a flag as it is at one moment. The printed cloth is cut into narrow strips that follow a wave which
 * travels from the pole to the tip.
 */
export function flutter(canvas: HTMLCanvasElement, cloth: ImageBitmap | undefined, time: number) {
  const context = canvas.getContext("2d");
  if (!context || !cloth) return;
  const { width, height } = canvas, strips = Math.min(105, Math.ceil(width / 5)), wide = width / strips, part = cloth.width / strips;
  context.clearRect(0, 0, width, height);
  for (let index = 0; index < strips; index += 1) {
    const along = index / strips, wave = along * 7.2 - time * 0.0034;
    const lift = Math.sin(wave) * height * 0.085 * along ** 0.7 + Math.sin(wave * 0.53 + 1) * height * 0.035 * along;
    context.drawImage(cloth, index * part, 0, part + 0.6, cloth.height, index * wide, height * 0.12 + lift, wide + 0.7, height * 0.76);
  }
}
