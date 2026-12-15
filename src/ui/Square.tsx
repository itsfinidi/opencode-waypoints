import type { JSX } from "solid-js"
import type { MarkColor } from "../model/marks"

export interface SquareProps {
  number: number
  label: string
  /** Shown as a tooltip only while the app is looking for this message. */
  seekingLabel: string
  active: boolean
  seeking: boolean
  /** Whether this is the one square in the tab order. */
  tabbable: boolean
  mark: MarkColor | undefined
  ref(element: HTMLButtonElement): void
  onPress(): void
  onMenu(): void
  onMove(key: "ArrowUp" | "ArrowDown" | "Home" | "End"): void
  onPreview(show: boolean, now: boolean): void
}

/** One numbered square: a message the user sent. */
export function Square(props: SquareProps): JSX.Element {
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "ContextMenu" || (event.key === "F10" && event.shiftKey)) {
      event.preventDefault()
      props.onMenu()
    } else if (event.key === "ArrowUp" || event.key === "ArrowDown" || event.key === "Home" || event.key === "End") {
      event.preventDefault()
      props.onMove(event.key)
    }
  }
  return (
    <button
      ref={props.ref}
      type="button"
      class="wp-square wp-waypoint"
      classList={{ "wp-seeking": props.seeking }}
      aria-label={props.label}
      aria-current={props.active ? "true" : undefined}
      title={props.seeking ? props.seekingLabel : undefined}
      tabindex={props.tabbable ? 0 : -1}
      data-mark={props.mark}
      onClick={() => props.onPress()}
      onContextMenu={(event) => {
        event.preventDefault()
        props.onMenu()
      }}
      onKeyDown={onKeyDown}
      on:pointerenter={() => props.onPreview(true, false)}
      on:pointerleave={() => props.onPreview(false, false)}
      on:focus={() => props.onPreview(true, true)}
      on:blur={() => props.onPreview(false, true)}
    >
      {props.number}
    </button>
  )
}
