import type { CSSProperties } from "react";

/**
 * Hands measurements to a stylesheet: style={vars({ "--size": 0.12 })}. This is the only use of `style` in this app.
 * How something looks is written in CSS. What only the data knows, such as where a face is, comes in through here.
 */
export const vars = (values: Record<`--${string}`, string | number | undefined>) => values as CSSProperties;
