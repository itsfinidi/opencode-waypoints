<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/logo-dark.svg">
    <img alt="OpenCode Waypoints" width="560" src=".github/assets/logo-light.svg">
  </picture>
</h1>

<p align="center"><strong>你发送的每条消息都有一个带编号的方块。点一下就能跳回那条消息。</strong></p>

<p align="center">
  <a href="https://github.com/itsfinidi/opencode-waypoints/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/itsfinidi/opencode-waypoints/ci.yml?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-waypoints/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/itsfinidi/opencode-waypoints?style=flat-square"></a>
  <a href="LICENSE"><img alt="MIT" src="https://img.shields.io/badge/license-MIT-2f5bd3?style=flat-square"></a>
  <a href="https://opencode.ai"><img alt="OpenCode" src="https://img.shields.io/badge/OpenCode_Desktop-2.6.1-46576b?style=flat-square"></a>
  <a href="CONTRIBUTING.md"><img alt="Node.js" src="https://img.shields.io/badge/dev-Node.js_24-46576b?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-waypoints/actions"><img alt="CI platforms" src="https://img.shields.io/badge/CI-Linux_·_macOS_·_Windows-46576b?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-waypoints/commits/main/"><img alt="Last commit" src="https://img.shields.io/github/last-commit/itsfinidi/opencode-waypoints?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-waypoints/stargazers"><img alt="Stars" src="https://img.shields.io/github/stars/itsfinidi/opencode-waypoints?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-waypoints/issues"><img alt="Issues" src="https://img.shields.io/github/issues/itsfinidi/opencode-waypoints?style=flat-square"></a>
</p>

[English](README.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Italiano](README.it.md) · [Português (PT)](README.pt.md) · [Português (BR)](README.br.md) · [简体中文](README.zh.md) · [日本語](README.ja.md) · [한국어](README.ko.md)

---

> [!WARNING]
> **Waypoints 0.4 需要 OpenCode Desktop 2.6.1 或更高版本。** OpenCode Desktop 2.6 不再加载 Waypoints 0.2.1 及更早的版本。如果你继续使用 OpenCode Desktop 2.5.1，请继续使用 Waypoints 0.2.1：下文安装部分的最后一节说明了做法。

会话很长，一小时前问的内容早已被顶到很上面？这款面向 OpenCode Desktop 的非官方插件会在窗口右边缘加一列编号方块，你发送的每条消息对应一个方块。点击方块，对话就会跳转到那条消息。每条回复下方的 **↑ #7 · 16:37** 表示它回答的是哪条消息，以及你发送那条消息的时间，所以“7 号”在两处指的是同一条消息。Waypoints 只读取你的会话：它从不发送、撤销或删除任何内容。在你要求时，它还可以把你的一条消息放回输入框。

![一个深色主题的示例会话，窗口右边缘是带编号方块的消息条：顶部是 ↩ 方块，有三个带标记的方块，省略号代替了两条消息，还有 ★ 方块，一条回复下方显示 ↑ #4](docs/screenshots/en.png)

*示例会话。高亮的方块是正在阅读的消息；带颜色的方块是标记。*

## 安装 · v0.4.0

### 桌面端

**任选一条命令**。只需在 `opencode.json(c)` 中添加一个全局配置项，即可为每个窗口添加此插件。如果之前使用的是本地副本，请先从 `opencode.json(c)` 中移除其路径。

**[npm](https://www.npmjs.com/package/opencode-waypoints)**
```sh
opencode plugin add opencode-waypoints
```

**GitHub** (固定为此版本)
```sh
opencode plugin add github:itsfinidi/opencode-waypoints#v0.4.0
```

OpenCode Desktop 第一次加载插件时会询问是否启用它，更新之后可能会再问一次。Waypoints 不请求任何特殊权限：对话框中只列出每个插件都有的界面和只读访问。

卸载时，将之前命令中的 `add` 换成 `remove`。npm 配置项会保持安装时的版本，直到你更新它：

```sh
opencode plugin update opencode-waypoints
```

要将 GitHub 配置项切换到更新的版本，请先移除它，再添加新标签。

### 本地安装

1. 将 [ZIP](https://github.com/itsfinidi/opencode-waypoints/archive/refs/tags/v0.4.0.zip) 解压到长期保留的文件夹，或克隆此仓库。已包含编译好的插件，无需用 npm 安装。

   ```sh
   git clone --branch v0.4.0 https://github.com/itsfinidi/opencode-waypoints.git
   ```

2. 在该文件夹中运行安装程序（需要 Node.js 24 或更高版本）。检查预览后确认。

   ```sh
   node scripts/install.mjs
   ```

   它会保留其他插件和注释，不会重复添加，会替换已有的 Waypoints 条目，并在被修改的文件旁保存 `.waypoints-backup-<date>` 备份。

   **手动安装或没有 Node.js 时：** 将包含 `package.json` 的文件夹的绝对路径添加到 `~/.config/opencode/opencode.json` 或 `~/.config/opencode/opencode.jsonc` 的 `plugins` 中（`~` 表示用户主目录）。保留已有条目，并把示例路径换成自己的路径。

   ```json
   {
     "plugins": ["/home/alex/tools/opencode-waypoints"]
   }
   ```

   | Linux | macOS | Windows |
   | --- | --- | --- |
   | `/home/alex/tools/opencode-waypoints` | `/Users/alex/tools/opencode-waypoints` | `C:/tools/opencode-waypoints` |

3. 如果消息条没有出现，请重启 OpenCode Desktop，并在询问时启用插件。另一个包含相同文件的文件夹加载时没有再次询问；文件发生变化后，OpenCode Desktop 可能会再次询问。升级时请替换旧路径，不要同时加载两份副本。插件 ID 是 `opencode-waypoints`。

### OpenCode Desktop 2.5.1

Waypoints 0.4 无法在 OpenCode Desktop 2.5.1 中加载。在该版本中，请删除其他所有 Waypoints 条目，用下面 **其中一条** 命令固定到 0.2.1 版本，并且不要更新这个条目：

```sh
opencode plugin add opencode-waypoints@0.2.1
opencode plugin add github:itsfinidi/opencode-waypoints#v0.2.1
```

## 使用

### 消息条

打开一个你至少发送过两条消息的会话。消息条是窗口右边缘的一列窄条，最早的消息在最上面。它有自己单独的一列，所以从不遮挡对话、侧边面板或设置。正在阅读的消息对应的方块会高亮。较长的会话会像表格的页码那样被截断：消息条显示第一条消息、最后一条消息以及正在阅读的消息前后的几条，其余用 **…** 代替。点击 **…** 可以查看被隐藏的消息；鼠标滚轮不会移动消息条。滚动对话后，消息条会重新跟随你的阅读位置。**…** 会显示它隐藏了什么：它的圆点呈现标记的颜色，实线表示其中有压缩，点线表示其中换了一天。将指针停在上面，可以看到其中有多少条已标记的消息和多少次压缩；如果会话跨越多天，还能看到它涵盖的日期。

- **跳转：** 点击一个方块。对话会转到那条消息，即使它位于很早以前、尚未加载的历史记录中也一样。Waypoints 查找消息时，该方块会闪烁；如果几秒内无法到达，会有一条简短的提示说明。
- **返回：** 跳转之后，消息条顶部会出现一个 **↩** 方块。它会带你回到之前正在阅读的那条消息的开头，而不是屏幕上的确切位置。它会记住每个会话最近的 20 次跳转，直到你关闭窗口。
- **预览：** 将指针停在方块上，即可查看消息编号、时间、你的消息开头和附件数量。如果 OpenCode 已加载回复，或 Waypoints 的内存中仍有回复摘录，卡片还会显示回复的开头。对于较早的消息，可能需要先跳转到该消息。
- **键盘：** 在命令面板中运行 **Waypoints: 转到消息条**。然后用方向键、**Home** 和 **End** 在方块之间移动，按 **Enter** 跳转。Waypoints 会自己在键盘所在的方块周围画一个圈。

### 编号

编号是该消息在此会话中你发送的消息里的位置，从 1 开始。加载更早的历史记录或压缩上下文时，编号不会变。如果你撤销后发送了别的内容，被撤销的消息会被删除，它们的编号会被重新使用。

每条回复下方的 **↑ #7 · 16:37** 表示它回答的是你的哪条消息，以及你是几点发送的；如果是在别的日子发送的，还会显示日期；如果是在别的年份，还会显示年份。右键点击你的一条消息，它的菜单会显示其编号 **消息 #7**。只包含附件的消息也计入编号。仍在队列中等待的消息不计入：在送达之前，它显示为一个没有编号的淡色方块。

### 标记

右键点击一个方块，在 **标记** 下从五种颜色中选一种。在对话中，右键点击你的一条消息，选择 **标记为红色** 这样的一行。方块会变成这种颜色。在任一菜单中选择 **移除标记** 即可清除。会话中有标记时，消息条底部会出现一个 **★** 方块，点击后只显示已标记的消息；再点一次即可显示全部。

标记按会话保存，并跟随消息本身，而不是它的编号。OpenCode Desktop 把它们保存在这台计算机上，所有窗口共用，不会复制到分叉出的会话中。用 Waypoints 0.2 做的标记不会带到 0.4。

方块的菜单和对话中你的消息的菜单里还有 **再次使用**：它会把这条消息的文本插入输入框中光标所在的位置，并把键盘焦点移到输入框，方便你在发送前修改。它从不发送任何内容，也从不删除你已经写下的内容。附件不会被复制；如果消息带有附件，这一行会显示为 **再次使用（不含附件）**。如果消息是一条命令，你得到的是当时输入的内容。它只在你正在查看的会话中有效：在方块的菜单中，这一行在无法使用时会显示为不可用，例如设置处于打开状态时。只包含附件的消息没有可以再次使用的文本。如果无法读取该消息，会有一条简短的提示说明。

### 压缩

两个方块之间的一条短线表示上下文在此处被压缩过。将指针停在上面，可以看到是自动还是手动压缩，以及压缩的时间。压缩进行中时，这条线会变淡。压缩永远不会改变编号。

### 日期

两个方块之间的一条点线表示新的一天从这里开始，以这台计算机的时钟为准。将指针停在上面，可以看到是哪一天。在一天之内的会话没有这种线。

## 设置和命令

打开 **设置 › Waypoints**：在 Linux 上按 **Ctrl+,** 打开设置（在 OpenCode Desktop 2.6.1 中，窗口顶栏中的齿轮也可以），**Waypoints** 是左侧栏中的一页。它有两个开关：

- **显示消息条**
- **在每条消息上显示编号** 用于打开或关闭回复下方的 **↑ #7 · 16:37**。

在命令面板中（在 Linux 上按 **Ctrl+K** 打开）：

- **Waypoints: 显示或隐藏消息条**
- **Waypoints: 返回**
- **Waypoints: 转到消息条** 会把键盘焦点放到消息条上。
- **Waypoints: 诊断** 会显示插件找到了应用的哪些部分。提交 bug 报告时请附上它的文字。

所有命令都没有快捷键。可以在 **设置 › 快捷键** 中指定。

## Waypoints 不做的事

- 它从不更改会话。它不会发送、撤销、分叉或删除任何内容。
- 它自己不发出任何网络请求。它只从会话所属的 OpenCode 服务器读取消息，除此之外什么都不读。
- 在子智能体会话中，它既不显示消息条也不显示编号；在你的消息少于两条的会话中，它不显示消息条。
- 它不能在终端中使用。

## 兼容性与限制

已在 Linux 上用 OpenCode Desktop 2.6.1 和一次性配置文件验证，示例会话由一个假模型回答：一个辅助插件和应用自带的检查接口在真实应用内运行了一组检查。检查涵盖：消息条与侧边面板和设置并排、跳转到已加载和未加载的消息、两次跳转到同一条消息、返回、键盘、通过两个菜单添加标记以及重启后标记仍在、**★** 筛选、回复下方的 **↑ #7**、压缩、撤销后再次发送、排队中的消息、只有一个附件的消息、子智能体会话、一个会话跨两天、快速切换会话、两个开关、四个命令（都出现在命令面板中，其中一个从面板中选择运行）、浅色和深色主题、230 条和 3000 条消息的会话中滚动是否流畅，从一次性的本地 npm 仓库安装软件包和它的授权对话框，以及加载 `opencode.json` 中列出的本地文件夹（手动添加和用安装程序添加）。另外还用命令行对该仓库试过 `opencode plugin update` 和 `opencode plugin remove`。这些操作是模拟的，不是真人动手完成的。其余部分全部由模拟应用的自动化测试覆盖。应用内的检查也在 OpenCode Desktop 2.6.4 和 2.6.6 上重新运行过。

未验证：在真实配置文件中的日常使用、由真实模型回答的会话、Windows、macOS、多个服务器、从右到左书写的语言、分叉出的会话、从 GitHub 安装、应用运行更新后的副本，以及应用自带的浅色和深色以外的主题。在 Windows 和 macOS 上只运行自动化测试。

OpenCode Desktop 的插件接口仍处于实验阶段，而 Waypoints 通过服务器自己的 API 读取消息，这个 API 并不属于插件接口。OpenCode 更新后，某个部分可能会停止工作：该部分会隐藏，其余部分继续工作，**Waypoints: 诊断** 会指出是哪一个。插件界面提供英语、西班牙语、法语、德语、意大利语、葡萄牙语（巴西）、简体中文、日语和韩语，并跟随应用的语言。

[Desktop API](https://opencode.ai/docs/build/plugins/gui/)

## 项目动态

[更新日志](CHANGELOG.md) · [Releases](https://github.com/itsfinidi/opencode-waypoints/releases) · [Commits](https://github.com/itsfinidi/opencode-waypoints/commits/main/) · [Pulse](https://github.com/itsfinidi/opencode-waypoints/pulse) · [★](https://github.com/itsfinidi/opencode-waypoints/stargazers)

[![Star History](https://api.star-history.com/svg?repos=itsfinidi/opencode-waypoints&type=Date)](https://star-history.com/#itsfinidi/opencode-waypoints&Date)

## 贡献者

[![贡献者](https://contrib.rocks/image?repo=itsfinidi/opencode-waypoints)](https://github.com/itsfinidi/opencode-waypoints/graphs/contributors)

[CONTRIBUTING](CONTRIBUTING.md) · [Issues](https://github.com/itsfinidi/opencode-waypoints/issues/new/choose) · [Discussions](https://github.com/itsfinidi/opencode-waypoints/discussions) · [Security](SECURITY.md) · [MIT](LICENSE)
