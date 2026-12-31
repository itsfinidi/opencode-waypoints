// Characters that show nothing, or make a text look like another one. A question can carry them
// from a paste: they are left out of what Waypoints shows, names and puts together.

const TAG_END = 0xe007f
const isTag = (code: number) => code >= 0xe0020 && code <= TAG_END
const BLACK_FLAG = 0x1f3f4

/**
 * Whether `point` is left out after `before`, the character kept before it: controls other than white
 * space, changes of the direction of the text, zero-width spaces and tags. Joiners and the marks of
 * right-to-left scripts stay: words and emoji need them. So do the tags of a flag, such as Scotland's.
 */
export function hidden(point: string, before: string | undefined): boolean {
  const code = point.codePointAt(0) ?? 0
  if (code < 0x20) return code < 0x09 || code > 0x0d
  if (code < 0x7f) return false
  if (code <= 0x9f) return code !== 0x85
  if (code >= 0xe0000 && code <= TAG_END) {
    const last = before?.codePointAt(0) ?? 0
    return !(isTag(code) && (last === BLACK_FLAG || (isTag(last) && last !== TAG_END)))
  }
  return (code >= 0x202a && code <= 0x202e) || (code >= 0x2060 && code <= 0x2069) || code === 0x200b || code === 0xfeff
}

/** The text without what `hidden` leaves out. Its lines stay as they are; the other line breaks (vertical tab, form feed, next line) become plain ones. */
export function visible(text: string): string {
  let kept = ""
  let before: string | undefined
  for (const point of text) {
    if (hidden(point, before)) continue
    kept += /[\v\f\x85]/.test(point) ? "\n" : point
    before = point
  }
  return kept
}
