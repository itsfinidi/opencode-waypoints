import { For, onCleanup, onMount, Show, type JSX } from "solid-js"
import { MARK_COLORS, type MarkColor } from "../model/marks"

export interface MarkMenuProps {
  label: string
  current: MarkColor | undefined
  colorLabel(color: MarkColor): string
  removeLabel: string
  /** Distance from the top of the strip, or from its bottom when the menu opens upwards, in px. */
  anchor: number
  up: boolean
  onPick(color: MarkColor | undefined): void
  onClose(): void
}

/** The small menu that marks a message with one of five colours, or removes its mark. */
export function MarkMenu(props: MarkMenuProps): JSX.Element {
  let menu!: HTMLDivElement
  const items = () => [...menu.querySelectorAll<HTMLButtonElement>("button")]

  onMount(() => {
    ;(menu.querySelector<HTMLButtonElement>('[aria-checked="true"]') ?? items()[0])?.focus()
    const outside = (event: Event) => {
      if (!menu.contains(event.target as Node)) props.onClose()
    }
    document.addEventListener("pointerdown", outside, true)
    onCleanup(() => document.removeEventListener("pointerdown", outside, true))
  })

  const onKeyDown = (event: KeyboardEvent) => {
    // Keys pressed in the menu are the menu's: Escape must not also cancel a jump.
    event.stopPropagation()
    if (event.key === "Escape") {
      event.preventDefault()
      props.onClose()
      return
    }
    const step = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 0
    if (!step) return
    event.preventDefault()
    const all = items()
    all[(all.indexOf(document.activeElement as HTMLButtonElement) + step + all.length) % all.length]?.focus()
  }

  return (
    <div ref={menu} class="wp-menu" role="menu" aria-label={props.label} data-up={props.up ? "" : undefined} style={{ "--wp-anchor": `${props.anchor}px` }} onKeyDown={onKeyDown}>
      <For each={MARK_COLORS}>
        {(color) => (
          <button
            type="button"
            class="wp-dot"
            role="menuitemradio"
            aria-checked={props.current === color ? "true" : "false"}
            aria-label={props.colorLabel(color)}
            title={props.colorLabel(color)}
            style={{ "--wp-dot": `var(--wp-${color})` }}
            onClick={() => props.onPick(color)}
          />
        )}
      </For>
      <Show when={props.current}>
        <button type="button" class="wp-remove" role="menuitem" onClick={() => props.onPick(undefined)}>
          {props.removeLabel}
        </button>
      </Show>
    </div>
  )
}
