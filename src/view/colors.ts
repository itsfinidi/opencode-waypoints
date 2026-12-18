import { MARK_COLORS, type MarkColor } from "../model/marks"

/**
 * The five mark colours and the number on each. Dark on red, orange and green and white on
 * blue and purple: whichever reads at 4.5 to 1 or better. The same in light and dark themes.
 */
export const MARK_HEX: Readonly<Record<MarkColor, { readonly fill: `#${string}`; readonly text: `#${string}` }>> = {
  red: { fill: "#e5484d", text: "#141414" },
  orange: { fill: "#f76b15", text: "#141414" },
  green: { fill: "#30a46c", text: "#141414" },
  blue: { fill: "#3e63dd", text: "#ffffff" },
  purple: { fill: "#8e4ec6", text: "#ffffff" },
}

/** Whether a stored value is one of the five colours. Anything else draws no mark. */
export const isColor = (value: unknown): value is MarkColor => (MARK_COLORS as readonly unknown[]).includes(value)
