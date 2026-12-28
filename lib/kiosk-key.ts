import { bringsKey } from "./bearer-key";

/** Whether a request comes from the entrance screen. Without a key on the server, nobody does. */
export const isKiosk = bringsKey;
