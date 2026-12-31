// The part of OpenCode 2.6's `@opencode/ui` the views draw with. The views take it as an
// argument, so a test hands them a fake that returns plain objects.

export type Ui = Pick<typeof import("@opencode/ui"), "box" | "col" | "row" | "text" | "hex" | "frame" | "switch" | "settingsRow" | "settingsList"> & {
  tooltip?: typeof import("@opencode/ui").tooltip | undefined
  virtualList?: typeof import("@opencode/ui").virtualList | undefined
}
