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
  <a href="https://opencode.ai"><img alt="OpenCode" src="https://img.shields.io/badge/OpenCode_Desktop-2.5.1-46576b?style=flat-square"></a>
  <a href="CONTRIBUTING.md"><img alt="Node.js" src="https://img.shields.io/badge/dev-Node.js_24-46576b?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-waypoints/actions"><img alt="CI platforms" src="https://img.shields.io/badge/CI-Linux_·_macOS_·_Windows-46576b?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-waypoints/commits/main/"><img alt="Last commit" src="https://img.shields.io/github/last-commit/itsfinidi/opencode-waypoints?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-waypoints/stargazers"><img alt="Stars" src="https://img.shields.io/github/stars/itsfinidi/opencode-waypoints?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-waypoints/issues"><img alt="Issues" src="https://img.shields.io/github/issues/itsfinidi/opencode-waypoints?style=flat-square"></a>
</p>

[English](README.md) · [Español](README.es.md) · [Français](README.fr.md) · [Deutsch](README.de.md) · [Italiano](README.it.md) · [Português (PT)](README.pt.md) · [Português (BR)](README.br.md) · [简体中文](README.zh.md) · [日本語](README.ja.md) · [한국어](README.ko.md)

---

> [!WARNING]
> **Waypoints 0.2.1 及更早的版本无法在 OpenCode Desktop 2.6 中使用。** 该版本的应用不再加载以 Waypoints 这种方式构建的插件，所以消息条不会出现。它们在 OpenCode Desktop 2.5.1 中仍可正常使用。适用于 2.6 的版本正在开发中。

会话很长，一小时前问的内容早已被顶到很上面？这款面向 OpenCode Desktop 的非官方插件会在对话旁放一条由编号方块组成的消息条，你发送的每条消息对应一个方块。点击方块，对话就会跳转到那条消息。消息旁边也显示同一个编号，所以“7 号”在两处指的是同一条消息。Waypoints 只读取你的会话：它从不发送、撤销或删除任何内容。

![一个会话，左侧是带编号方块的消息条，中间用省略号截断，其中两个方块带有标记，并显示着一条消息的预览](docs/screenshots/en.png)

*示例会话。高亮的方块是正在阅读的消息；带颜色的方块是标记。*

## 安装 · v0.2.1

### 桌面端

**任选一条命令**。只需在 `opencode.json(c)` 中添加一个全局配置项，即可为每个窗口添加此插件。如果之前使用的是本地副本，请先从 `opencode.json(c)` 中移除其路径。

**[npm](https://www.npmjs.com/package/opencode-waypoints)**
```sh
opencode plugin add opencode-waypoints
```

**GitHub** (固定为此版本)
```sh
opencode plugin add github:itsfinidi/opencode-waypoints#v0.2.1
```

卸载时，将之前命令中的 `add` 换成 `remove`。npm 配置项会保持安装时的版本，直到你更新它：

```sh
opencode plugin update opencode-waypoints
```

要将 GitHub 配置项切换到更新的版本，请先移除它，再添加新标签。

### 本地安装

1. 将 [ZIP](https://github.com/itsfinidi/opencode-waypoints/archive/refs/tags/v0.2.1.zip) 解压到长期保留的文件夹，或克隆此仓库。已包含编译好的插件，无需用 npm 安装。

   ```sh
   git clone --branch v0.2.1 https://github.com/itsfinidi/opencode-waypoints.git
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

3. 如果消息条没有出现，请重启 OpenCode Desktop。升级时替换旧路径，避免加载两份插件。插件 ID 为 `opencode-waypoints`。

## 使用

### 消息条

打开一个你至少发送过两条消息的会话。消息条出现在对话的左侧，垂直居中，最早的消息在最上面。正在阅读的消息对应的方块会高亮。较长的会话会像表格的页码那样被截断：消息条显示第一条消息、最后一条消息以及正在阅读的消息前后的几条，其余用 **…** 代替。点击 **…**，或在消息条上滚动滚轮，可以查看被隐藏的消息；滚动对话后，消息条会重新跟随你的阅读位置。**…** 会显示它隐藏了什么：它的圆点呈现标记的颜色，实线表示其中有压缩，点线表示其中换了一天。将指针停在上面，可以看到其中有多少条已标记的消息和多少次压缩；如果会话跨越多天，还能看到它涵盖的日期。

- **跳转：** 点击一个方块。该消息会移到对话顶部，即使它位于很早以前、尚未加载的历史记录中也一样。如果跳转还在查找消息，再次点击该方块或按 **Esc** 即可取消。转动滚轮也会取消。
- **返回：** 跳转之后，消息条顶部会出现一个 **↩** 方块。它会带你回到之前阅读的位置，高度也保持不变。它会记住每个会话最近的 20 次跳转，直到你关闭窗口。
- **预览：** 将指针停在方块上，可以看到消息编号、时间和你的文字；如果会话的这一部分已加载，还能看到回复的开头。
- **键盘：** 消息条在 Tab 键顺序中只占一个停靠点。用方向键、**Home** 和 **End** 在方块之间移动，按 **Enter** 跳转。

### 编号

编号是该消息在此会话中你发送的消息里的位置，从 1 开始。加载更早的历史记录或压缩上下文时，编号不会变。如果你撤销后发送了别的内容，被撤销的消息会被删除，它们的编号会被重新使用。

只包含附件的消息和由 `/` 命令产生的消息会计入编号。shell 命令（`!`）、仍在队列中等待的消息以及应用自己写入的内容不计入。排队中的消息在送达之前显示为没有编号的虚线方块。

### 标记

右键点击一个方块，或让它获得焦点后按上下文菜单键或 **Shift+F10**，然后从五种颜色中选一种。方块和消息上的编号都会变成这种颜色。在同一菜单中选择 **移除标记** 即可清除。会话中有标记时，消息条底部会出现一个 **★** 方块，点击后只显示已标记的消息；再点一次即可显示全部。

标记按会话保存，并跟随消息本身，而不是它的编号。它们与 OpenCode Desktop 自己的设置一起保存在这台计算机上，不会复制到分叉出的会话中。

### 压缩

两个方块之间的一条短线表示上下文在此处被压缩过。将指针停在上面，可以看到是自动还是手动压缩，以及压缩的时间。压缩永远不会改变编号。

### 日期

两个方块之间的一条点线表示新的一天从这里开始，以这台计算机的时钟为准。将指针停在上面，可以看到日期。在一天之内的会话没有这种线。

## 设置和命令

在 **设置 → 偏好设置** 的 **Waypoints** 下：

- **显示消息条**
- **在每条消息上显示编号**

在命令面板中：

- **Waypoints: 显示或隐藏消息条**
- **Waypoints: 返回**
- **Waypoints: 诊断** 会显示插件找到了应用的哪些部分。提交 bug 报告时请附上它的文字。

所有命令都没有快捷键。可以在 **设置 → 快捷键** 中指定。

## Waypoints 不做的事

- 它从不更改会话。它不会发送、撤销、分叉或删除任何内容。
- 它自己不发出任何网络请求。它只从会话所属的 OpenCode 服务器读取消息，除此之外什么都不读。
- 在子智能体会话、宽度小于 768 px 的窗口以及你的消息少于两条的会话中，它不显示消息条。
- 它不能在终端中使用。

## 兼容性与限制

已在 Linux 上用 OpenCode Desktop 2.5.1 和一次性配置文件验证：一个辅助插件在真实应用内运行了一组检查，示例会话由一个假模型回答。检查涵盖：跳转到已加载和未加载的消息、两次跳转到同一条消息、返回、重新加载后标记仍然保留、压缩、撤销后再次发送、排队中的消息、子智能体会话、侧边面板、窄窗口、两项设置、**新版时间线** 实验功能以及停用插件。这些操作是模拟事件，不是真人动手完成的。其余部分全部由模拟应用的自动化测试覆盖。

未验证：日期分隔线以及 **…** 显示的内容（仅由自动化测试覆盖）、在真实配置文件中的日常使用、由真实模型回答的会话、Windows、macOS、浅色主题、从右到左书写的语言、远程服务器、分叉出的会话，以及 2.5.1 以外的任何 OpenCode 版本。在 Windows 和 macOS 上只运行自动化测试。

OpenCode 没有公开的方式来滚动到某条消息或在对话旁边绘制内容。Waypoints 的消息条、编号和跳转都依赖应用的内部结构。OpenCode 更新后，某个部分可能会停止工作：该部分会隐藏，其余部分继续工作，**Waypoints: 诊断** 会指出是哪一个。插件界面提供英语、西班牙语、法语、德语、意大利语、葡萄牙语（巴西）、简体中文、日语和韩语，并跟随应用的语言。

[Desktop API](https://opencode.ai/docs/build/plugins/gui/)

## 项目动态

[更新日志](CHANGELOG.md) · [Releases](https://github.com/itsfinidi/opencode-waypoints/releases) · [Commits](https://github.com/itsfinidi/opencode-waypoints/commits/main/) · [Pulse](https://github.com/itsfinidi/opencode-waypoints/pulse) · [★](https://github.com/itsfinidi/opencode-waypoints/stargazers)

[![Star History](https://api.star-history.com/svg?repos=itsfinidi/opencode-waypoints&type=Date)](https://star-history.com/#itsfinidi/opencode-waypoints&Date)

## 贡献者

[![贡献者](https://contrib.rocks/image?repo=itsfinidi/opencode-waypoints)](https://github.com/itsfinidi/opencode-waypoints/graphs/contributors)

[CONTRIBUTING](CONTRIBUTING.md) · [Issues](https://github.com/itsfinidi/opencode-waypoints/issues/new/choose) · [Discussions](https://github.com/itsfinidi/opencode-waypoints/discussions) · [Security](SECURITY.md) · [MIT](LICENSE)
