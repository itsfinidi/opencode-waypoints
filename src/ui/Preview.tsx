import { Show, type JSX } from "solid-js"

export interface PreviewProps {
  /** "#7 · 09:22" */
  head: string
  /** The user's text, or the attachment count when there is no text. */
  text: string
  /** The start of the reply, when that part of the session is loaded. */
  reply: string | undefined
  replyLabel: string
  /** Distance from the top of the strip, or from its bottom when the card opens upwards, in px. */
  anchor: number
  up: boolean
}

/** The card beside a square. Everything in it is a text node: a message is never parsed as markup. */
export function Preview(props: PreviewProps): JSX.Element {
  return (
    <div class="wp-preview" role="tooltip" data-up={props.up ? "" : undefined} style={{ "--wp-anchor": `${props.anchor}px` }}>
      <div class="wp-preview-head">{props.head}</div>
      <div class="wp-preview-text" dir="auto">
        {props.text}
      </div>
      <Show when={props.reply}>
        <div class="wp-preview-reply" dir="auto">
          <span class="wp-preview-label">{props.replyLabel}</span>
          {props.reply}
        </div>
      </Show>
    </div>
  )
}
