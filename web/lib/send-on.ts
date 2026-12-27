/**
 * How a page is handed on (components/actions/share.tsx): to the sheet of a phone, or as an address to paste somewhere. Both can be
 * refused, and each says so. Nobody hears that something was copied when it was not.
 */
import { plain } from "@/lib/design/titles";
import { SITE } from "@/lib/site";

/** Its plain address: not what somebody came with, and not where on the page they are. */
export const toSend = (title: string, { origin, pathname }: Pick<Location, "origin" | "pathname">) => ({ title: `${plain(title)} · ${SITE.name}`, url: origin + pathname });

type Device = Pick<Navigator, "userAgent"> & { share?: Navigator["share"]; canShare?: Navigator["canShare"]; clipboard?: Pick<Clipboard, "writeText"> };

/**
 * Opens the sheet with everybody and everything a phone can send to. False where there is none. It has to be called right from
 * the press. Windows has such a sheet, too, but there the browser of somebody who tested it closed.
 */
export async function handOver(page: ShareData, device: Device = navigator) {
  try {
    if (/Windows/.test(device.userAgent) || !device.share || device.canShare?.(page) === false) return false;
    await device.share(page);
    return true;
  } catch (error) {
    // Somebody closed the sheet, or pressed a second time while it was still coming. Both are fine.
    return ["AbortError", "InvalidStateError"].includes((error as Error).name);
  }
}

/** False where a page may not write into the clipboard. */
export async function copyText(text: string, device: Device = navigator) {
  try {
    await device.clipboard!.writeText(text);
    return true;
  } catch {
    return false;
  }
}
