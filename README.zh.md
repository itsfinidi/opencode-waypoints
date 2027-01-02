<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/logo-dark.svg">
    <img alt="OpenCode Waypoints" width="560" src=".github/assets/logo-light.svg">
  </picture>
</h1>

<p align="center"><strong>你发送的每条消息都有一个带编号的方块。点一下就能跳回那条消息。</strong></p>

<p align="center">
  <a href="https://github.com/itsfinidi/opencode-waypoints/releases/latest"><img alt="Release" src="https://img.shields.io/github/v/release/itsfinidi/opencode-waypoints?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-waypoints/actions/workflows/ci.yml"><img alt="CI" src="https://img.shields.io/github/actions/workflow/status/itsfinidi/opencode-waypoints/ci.yml?style=flat-square"></a>
  <a href="LICENSE"><img alt="MIT" src="https://img.shields.io/badge/license-MIT-2f5bd3?style=flat-square"></a>
  <a href="https://opencode.ai"><img alt="OpenCode Desktop ≥ 2.6.1" src="https://img.shields.io/badge/OpenCode_Desktop-%E2%89%A5_2.6.1-46576b?style=flat-square"></a>
  <a href="https://github.com/itsfinidi/opencode-waypoints/stargazers"><img alt="Stars" src="https://img.shields.io/github/stars/itsfinidi/opencode-waypoints?style=flat-square"></a>
</p>

<p align="center">
  <a href="README.md">English</a> · <a href="README.es.md">Español</a> · <a href="README.fr.md">Français</a> · <a href="README.de.md">Deutsch</a> · <a href="README.it.md">Italiano</a> · <a href="README.pt.md">Português (PT)</a> · <a href="README.br.md">Português (BR)</a> · <a href="README.zh.md">简体中文</a> · <a href="README.ja.md">日本語</a> · <a href="README.ko.md">한국어</a>
</p>

---

> [!IMPORTANT]
> **Waypoints 0.10 需要 OpenCode Desktop 2.6.1 或更高版本；在终端中需要 OpenCode 2.6.6 或更高版本。** 如果你使用的是 OpenCode Desktop 2.5.1，[请继续使用 Waypoints 0.2.1](#desktop-2-5-1)。

一款面向 OpenCode Desktop 的非官方插件，在终端里的 OpenCode 中也能使用：你发送的每条消息都对应一个编号方块，一小时前问过的问题，点一下就能回到那里。它只读取你的会话，从不发送、撤销或删除任何内容。

<img width="100%" src=".github/assets/waypoints.gif" alt="跳转到第 4 条消息，返回原来的阅读位置，预览第 7 条消息，然后筛选出已标记的消息。">

<details>
<summary>查看中文界面截图</summary>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/zh/hero-dark.png">
  <img width="100%" alt="OpenCode Desktop 中的一个示例会话，会话标题栏的中间是一排编号方块：最前面是 ↩，方块 5 和 7 分别标成绿色和紫色，5 后面的一条短线表示上下文在此处被压缩过，省略号代替了 8 和 9，随后是 10，最后是 ★。每条回复下方的 ↑ #4 · 10:42 表示它回答的是哪条消息，以及那条消息的发送时间" src="docs/screenshots/zh/hero-light.png">
</picture>

</details>

<table>
<tr>
<td width="50%">

<img width="400" alt="跳转之后的消息条，第一个方块前面出现了 ↩" src="docs/screenshots/zh/jump.png">

**跳转与返回**<br>
点击方块即可转到那条消息；↩ 带你回到原处。

</td>
<td width="50%">

<img width="400" alt="消息 7 的预览卡片：标记的名称、你的问题和助手回复的开头" src="docs/screenshots/zh/preview.png">

**预览**<br>
不离开当前位置，就能看到你的消息和回复的开头。

</td>
</tr>
<tr>
<td width="50%">

<img width="400" alt="★ 筛选已打开：消息条中只剩下已标记的方块 5、7 和 8" src="docs/screenshots/zh/marks.png">

**标记与 ★**<br>
用五种颜色标记消息，还可以加上名称。★ 只显示已标记的消息。

</td>
<td width="50%">

<img width="400" alt="一条回复下方显示 ↑ #2 · 10:42" src="docs/screenshots/zh/time.png">

**编号与时间**<br>
每条回复下方：它回答的是哪条消息，以及你是几点发送的。

</td>
</tr>
<tr>
<td width="50%">

<img width="400" alt="方块 7 的菜单：消息 #7、标记、添加名称…、移除标记和再次使用" src="docs/screenshots/zh/reuse.png">

**再次使用**<br>
把你的消息放回输入框，不会发送任何内容。

</td>
<td width="50%">

<img width="400" alt="方块 2 后面的短线表示一次压缩，3 后面的两个点表示今天从这里开始，旁边的提示写着“今天”" src="docs/screenshots/zh/days.png">

**日期与压缩**<br>
两个点表示新的一天，短线表示一次压缩。

</td>
</tr>
<tr>
<td colspan="2">

<img width="400" alt="方块 5 之后那条短线（上下文在此压缩）的菜单：提醒智能体已标记的内容（1）" src="docs/screenshots/zh/remember.png">

**提醒智能体**<br>
压缩之后，把你标记过的消息放回输入框。不会发送任何内容。

</td>
</tr>
</table>

## 安装 · v0.10.1

**已经装过 Waypoints？** 通过 npm 安装的，改为运行 `opencode plugin update opencode-waypoints`。从 GitHub 标签安装的或本地副本，请先移除：把之前所用命令中的 `add` 换成 `remove` 再运行，或从 `opencode.json(c)` 中删除其路径。

```sh
opencode plugin add opencode-waypoints
```

OpenCode Desktop 询问时启用它即可；它不请求任何特殊权限。如要固定到此版本，可改用：

```sh
opencode plugin add github:itsfinidi/opencode-waypoints#v0.10.1
```

<details>
<summary><strong>本地文件夹、ZIP 或手动安装</strong></summary>

1. 将 [ZIP](https://github.com/itsfinidi/opencode-waypoints/archive/refs/tags/v0.10.1.zip) 解压到长期保留的文件夹，或克隆此仓库。已包含编译好的插件，无需运行 npm install。

   ```sh
   git clone --branch v0.10.1 https://github.com/itsfinidi/opencode-waypoints.git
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

</details>

<details>
<summary><a name="desktop-2-5-1"></a><strong>OpenCode Desktop 2.5.1</strong></summary>

OpenCode Desktop 2.6 不再加载 Waypoints 0.2.1 及更早的版本，而 Waypoints 0.10 也无法在 OpenCode Desktop 2.5.1 中加载。在 2.5.1 中，请删除其他所有 Waypoints 条目，用下面 **其中一条** 命令固定到 0.2.1 版本，并且不要更新这个条目：

```sh
opencode plugin add opencode-waypoints@0.2.1
opencode plugin add github:itsfinidi/opencode-waypoints#v0.2.1
```

</details>

<details>
<summary><strong>更新或卸载</strong></summary>

一个全局条目就能为每个窗口添加此插件。卸载时，将之前所用命令中的 `add` 换成 `remove`；如果是本地副本，则从 `opencode.json(c)` 中删除其路径。

GitHub 条目会固定在它的标签上。要切换到较新的版本，请先移除它，再添加新标签。

npm 条目会保持安装时的版本，直到你更新它：

```sh
opencode plugin update opencode-waypoints
```

如果你之前用的是本地副本，请先从 `opencode.json(c)` 中删除其路径。更新之后，OpenCode Desktop 可能会再次询问是否启用插件；对话框中只列出每个插件都有的界面和只读访问。

</details>

## 使用

- **点击** 方块，即可跳转到对应的消息。
- **↩** 带你回到原处。
- **将指针悬停在** 方块上，即可预览。
- **右键点击** 方块或你的一条消息，可以标记它或再次使用。右键点击一条回复，可以标记它所回答的消息。
- **命令面板** 中列有 Waypoints 的六个命令。

<details>
<summary><strong>完整指南：消息条、编号、标记、再次使用、提醒智能体、查找、压缩、日期</strong></summary>

#### 消息条

打开一个你至少发送过两条消息的会话。消息条是会话标题栏中间的一排方块，最早的消息排在最前。如果中间放不下（标题很长、在较小的窗口中打开了侧边面板，或标签页位于左侧），它会移到标题栏的按钮旁边，必要时减少方块数量。在较窄的窗口中，它则是窗口右边缘的一列。正在阅读的消息对应的方块会高亮；带颜色的方块是标记。较长的会话会像表格的分页页码那样省略中间部分：消息条显示第一条消息、最后一条消息以及正在阅读的消息前后的几条，其余用 **…** 代替。点击 **…** 可以查看被隐藏的消息；鼠标滚轮不会移动消息条；指针停在方块上时，滚轮也不会滚动对话。滚动对话后，消息条会重新跟随你的阅读位置。**…** 的圆点会呈现它所隐藏的标记的颜色。将指针悬停在上面，可以看到其中有多少条已标记的消息和多少次压缩；如果会话跨越多天，还能看到它涵盖的日期。

- **跳转：** 点击一个方块。对话会转到那条消息，即使它位于很早以前、尚未加载的历史记录中也一样。Waypoints 查找消息时，该方块会闪烁；如果几秒内仍无法跳转到该消息，会有一条简短的提示说明。
- **返回：** 跳转之后，消息条的开头会出现 **↩**。它会带你回到之前正在阅读的那条消息的开头，而不是屏幕上的确切位置。它会记住每个会话最近的 20 次跳转，直到你关闭窗口。
- **预览：** 将指针悬停在方块上，即可查看消息编号、时间、你的消息开头和附件数量。如果 OpenCode 已加载回复，或 Waypoints 的内存中仍有回复摘录，卡片还会显示回复的开头。对于较早的消息，可能需要先跳转到该消息。如果它的标记有名称，名称会显示在最前面。
- **键盘：** 在命令面板中运行 **Waypoints: 转到消息条**。然后用方向键、**Home** 和 **End** 在方块之间移动，按 **Enter** 跳转。Waypoints 会自己在键盘所在的方块周围画一个圈。

#### 编号和时间

编号是这条消息在你于此会话中发送的所有消息里的序号，从 1 开始。加载更早的历史记录或压缩上下文时，编号不会变。如果你撤销后发送了别的内容，被撤销的消息会被删除，它们的编号会被重新使用。

每条回复下方的 **↑ #7 · 16:37** 表示它回答的是你的哪条消息，以及你是几点发送的（以这台计算机的时钟为准）；如果是在别的日子发送的，还会显示日期；如果是在别的年份，还会显示年份。右键点击你的一条消息，它的菜单会显示其编号 **消息 #7**。只包含附件的消息也计入编号。仍在队列中等待的消息不计入：在送达之前，它显示为一个没有编号的淡色方块。

#### 标记

右键点击一个方块，在 **标记** 下从五种颜色中选一种。在对话中，右键点击你的一条消息，选择 **标记为红色** 之类的菜单项。方块会变成这种颜色。在任一菜单中选择 **移除标记** 即可清除。会话中有标记时，消息条的末尾会出现 **★**，点击后只显示已标记的消息；再点一次即可显示全部。屏幕阅读器也会得到颜色信息：**消息 7，已标记为红色**。

右键点击一条回复，可以标记它所回答的消息：这是同一个标记，在同一个方块上。OpenCode 把两者都加载后，菜单项才会出现。想记下为什么做这个标记，可以右键点击它的方块并选择 **添加名称…**：最多 60 个字符，例如“决定：使用缓存”。名称显示在预览卡片的最前面，屏幕阅读器会在颜色之后读到它。**更改名称…** 用来修改名称，留空保存则会移除名称。换颜色会保留名称；**移除标记** 会把两者都清除。名称与标记一起保存在这台计算机上。

标记按会话保存，并跟随消息本身，而不是它的编号。OpenCode Desktop 把它们保存在这台计算机上，所有窗口共用，不会复制到分叉出的会话中。用 Waypoints 0.2 做的标记不会带到之后的版本。

#### 再次使用

方块的菜单和对话中你的消息的菜单里还有 **再次使用**。它会把这条消息的文本插入输入框中光标所在的位置，并把键盘焦点移到输入框，方便你在发送前修改。如果你已写的内容不是以空格或换行结尾，会先插入一个换行，再放入文本。Waypoints 从不发送任何内容，也从不替换或删除你已经写下的内容。附件不会被复制；如果消息带有附件，这一项会显示为 **再次使用（不含附件）**。如果消息是一条命令，你得到的是当时输入的内容。如果无法读取该消息，会有一条简短的提示说明。

它只在你正在查看的会话中有效：在方块的菜单中，这一项在无法使用时会显示为不可用。只包含附件的消息没有可以再次使用的文本：它在对话中的菜单里没有这一项，在其方块的菜单里这一项显示为不可用。设置打开时，标题栏中的消息条不会显示；如果消息条位于窗口边缘，方块菜单里的这一项在关闭设置之前不起作用。

#### 提醒智能体

压缩之后，智能体只保留一份摘要，你做过的决定可能不在其中。右键单击上下文被压缩处的短线，选择 **提醒智能体已标记的内容（2）**：你在它之前标记的消息会放进输入框，前面有一行“请记住我之前的这些消息：”，每条都带有编号、标记的名称（如果有）和文本。括号中的数字表示共有多少条。发送之前你可以修改文本：Waypoints 从不发送任何内容，也从不替换或删除你已写的内容。只有在那条短线之前有标记时才会有这一项。命令面板中的 **Waypoints: 提醒智能体已标记的内容** 会使用会话中所有已标记的消息。

附件不会被复制，只有附件的消息会以其标记的名称放入。最多放入最近 20 条已标记的消息，每条最多 2000 个字符；如果有内容被省略，会有简短提示。只要有一条消息无法读取，就一条也不放入。

#### 查找消息

在命令面板中运行 **Waypoints: 查找消息…**，然后输入文字或编号：列表只保留包含它的消息。选择一条即可跳转。Waypoints 查找标记的名称和每条消息的前 280 个字符，不查找回复。

#### 压缩

两个方块之间的一条短线表示上下文在此处被压缩过。将指针悬停在上面，可以看到是自动还是手动压缩，以及压缩的时间。压缩进行中时，这条线会变淡。压缩永远不会改变编号。

#### 日期

两个方块之间的两个点（在较窄的窗口中是一条点线）表示新的一天从这里开始，以这台计算机的时钟为准。将指针悬停在上面，可以看到是哪一天。在一天之内的会话没有这种标志。

</details>

<details>
<summary><strong>设置和命令</strong></summary>

打开 **设置 › Waypoints**：在 Linux 上按 **Ctrl+,** 打开设置（在 OpenCode Desktop 2.6.1 中，窗口顶栏中的齿轮也可以），**Waypoints** 是左侧栏中的一页。它有两个开关：

- **显示消息条**
- **在每条消息上显示编号** 用于打开或关闭回复下方的 **↑ #7 · 16:37**。

在命令面板中（在 Linux 上按 **Ctrl+K** 打开）：

- **Waypoints: 显示或隐藏消息条**
- **Waypoints: 返回**
- **Waypoints: 转到消息条** 会把键盘焦点放到消息条上。
- **Waypoints: 查找消息…** 会打开你的消息列表，供你查找和跳转。
- **Waypoints: 提醒智能体已标记的内容** 会把你已标记的消息放进输入框。
- **Waypoints: 诊断** 会显示插件找到了应用的哪些部分。提交 bug 报告时请附上它的文字。

所有命令都没有快捷键。可以在 **设置 › 快捷键** 中指定。

</details>

<details>
<summary><strong>Waypoints 不做的事</strong></summary>

- 它从不更改会话。它不会发送、撤销、分叉或删除任何内容。**再次使用** 和 **Waypoints: 提醒智能体已标记的内容** 只是把文本放进输入框，发不发送由你决定。
- 它自己不发出任何网络请求。它只从会话所属的 OpenCode 服务器读取消息，除此之外什么都不读。
- 在子智能体会话中，它既不显示消息条也不显示编号；在你的消息少于两条的会话中，它不显示消息条。
- 在终端中，它没有预览、标记没有名称、没有 **再次使用**，也不能提醒智能体已标记的内容，回复下方也没有编号和时间。

</details>

<details>
<summary><strong>兼容性、限制和验证范围</strong></summary>

已在 Linux 上用一次性配置文件验证，示例会话由一个模拟模型回答：一个辅助插件和应用自带的检查接口在真实应用内运行了一组检查，先在 OpenCode Desktop 2.6.1 上运行，之后又在 2.6.4、2.6.6、2.6.7 和 2.7.0 上重新运行；本版本的检查是在 2.7.0 上运行的，其中关于消息条位置的检查也在 2.6.1 和 2.6.7 上运行过。检查涵盖：消息条位于会话标题栏中（标题很长时、打开侧边面板时、标签页位于左侧时、草稿很长时、智能体提问时，以及窗口变窄再变宽时）、设置上方没有任何遮挡、跳转到已加载和未加载的消息、两次跳转到同一条消息、返回、键盘、通过两个菜单添加标记以及重启后标记仍在、从回复添加标记、标记的名称（输入、粘贴、更改、移除以及重启后仍在）、**★** 筛选、回复下方的 **↑ #7** 及其所回答消息的时间（当天显示时间，其他日子还显示日期；在英语和西班牙语界面下均已检查）、通过两个菜单 **再次使用**（已写的内容保留、文本单独成行、不发送任何内容，以及带附件的消息对应的那一项）、设置打开时的 **再次使用**、从压缩短线和命令面板提醒智能体已标记的内容（已写的内容保留，不发送任何内容）、在 230 条消息的会话中查找消息、压缩、撤销后再次发送、排队中的消息、只有一个附件的消息、子智能体会话、一个会话跨两天、快速切换会话、两个开关、六个命令（都出现在命令面板中，其中一个从面板中选择运行）、浅色和深色主题、230 条和 3000 条消息的会话中滚动是否流畅、从一次性的本地 npm 仓库安装软件包和它的授权对话框，以及加载 `opencode.json` 中列出的本地文件夹（手动添加和用安装程序添加）。另外还用命令行对该仓库试过 `opencode plugin update` 和 `opencode plugin remove`。0.6.0 版本还在一次性配置文件中分别从 npm 和其 GitHub 标签安装过，检查了授权对话框和消息条。这些操作是模拟的，不是真人动手完成的。其余部分全部由模拟应用的自动化测试覆盖。

未验证：在真实配置文件中的日常使用、由真实模型回答的会话、Windows、macOS、多个服务器、从右到左书写的语言、屏幕阅读器、分叉出的会话、应用运行更新后的副本，以及应用自带的浅色和深色以外的主题。在 Windows 和 macOS 上只运行自动化测试。

OpenCode Desktop 的插件接口仍处于实验阶段，而 Waypoints 通过服务器自己的 API 读取消息，这个 API 并不属于插件接口。OpenCode 更新后，某个部分可能会停止工作：该部分会隐藏，其余部分继续工作，**Waypoints: 诊断** 会指出是哪一个。插件界面提供英语、西班牙语、法语、德语、意大利语、葡萄牙语（巴西）、简体中文、日语和韩语，并跟随应用的语言。英文以外的指南均为翻译，未经母语者审校；欢迎指正。

[Desktop API](https://opencode.ai/docs/build/plugins/gui/)

</details>

## 在终端中

在 OpenCode 的终端中（OpenCode 2.6.6 或更高版本），Waypoints 会在侧边栏中以网格显示同样的编号。上面的安装步骤同样适用于终端。

<img width="100%" alt="OpenCode 终端中的一个示例会话。右侧侧边栏中 Context 下方是 Waypoints 的网格：“昨天”下方是 1 到 3，“今天”下方是 4 到 10，其中 5 为绿色底、7 为紫色底，5 后面的一条细竖线表示上下文在此处被压缩过" src="docs/screenshots/zh/terminal.png">

- **点击** 编号，或输入 `/wp 7`，即可跳转到第 7 条消息。
- **右键点击** 编号，或输入 `/wp-mark 7`，即可标记它。
- **★** 只显示已标记的编号；**↩** 带你回到原处。

<details>
<summary><strong>终端：安装、使用和限制</strong></summary>

#### 安装

上面任何一种方式都会把 Waypoints 写入 `opencode.json`，OpenCode Desktop 和连接到该 OpenCode 服务器的所有终端都会从那里加载它。如果只想在终端中使用，请改为把一份本地副本的路径（见 **本地文件夹、ZIP 或手动安装**）写入 `~/.config/opencode/cli.json` 的 `plugins` 中：

```json
{
  "plugins": ["/home/alex/tools/opencode-waypoints"]
}
```

#### 使用

网格位于侧边栏中 **Context** 的下方，最早的消息排在最前，编号与 OpenCode Desktop 显示的相同。获取到会话的完整消息列表后，网格顶部会显示 **Waypoints · 230**。已标记的编号以其标记的颜色为底色。在跨越多天的会话中，每一天的名称显示在当天编号的上方。两个编号之间的细竖线表示上下文在此处被压缩过：将指针悬停在上面，可以看到是自动还是手动压缩，以及压缩的时间。只包含附件的消息显示为灰色；在队列中等待的消息显示为一个灰点，没有编号。编号放不下时，网格会分页显示，并始终保留第一条和最后一条消息：点击 **‹** 查看前面的消息，点击 **›** 查看后面的消息。将指针悬停在箭头上，可以看到它会显示哪些消息。子智能体会话中没有网格。

- **跳转：** 点击编号，或在输入框中输入 `/wp 7`。也可以输入文字，例如 `/wp 缓存`：Waypoints 会转到开头包含这些文字的消息；如果有多条，则列出来供你选择。
- **标记：** 右键点击编号，或输入 `/wp-mark 7`。对话框会显示消息的时间和开头、五种颜色以及 **移除标记**。
- 网格顶部的 **★** 只显示已标记的编号；再点一次即可显示全部。
- 网格顶部的 **↩** 会回到你上一次跳转到的编号；如果之前没有其他跳转，则回到对话末尾。
- **Ctrl+P** 会列出终端的命令：**Waypoints: 转到消息…** 和 **Waypoints: 标记消息…** 会询问编号，前者也接受文字；**Waypoints: 返回**、**Waypoints: 显示或隐藏网格** 和 **Waypoints: 诊断** 不需要输入。

Waypoints 的文字跟随系统设置的语言（`LC_ALL`、`LC_MESSAGES` 或 `LANG`）。终端自身的文字（例如 **Jump to message**）是英文的。

#### 限制

- 宽度不超过 120 列时，终端会隐藏侧边栏，网格也随之隐藏。按 **Ctrl+X**，再按 **B** 即可显示。终端会把这个选择保存在它的 `cli.json` 中，并用于所有会话，在更宽的窗口中也一样：再按同样的键即可更改。侧边栏隐藏时，`/wp 7` 和 `/wp-mark 7` 仍然可用。
- 无法跳转到只包含附件的消息：点击它的编号会改为打开终端的 **Jump to message**，并显示一条简短提示。只要 Waypoints 无法确定能跳到正确的消息，它都会这样做。
- **↩** 只记录通过 Waypoints 进行的跳转，不记录你手动滚动到的位置。
- 在终端中做的标记保存在终端所在的计算机上，与 OpenCode Desktop 的标记分开：在一边标记的编号，在另一边不会显示为已标记。
- 没有预览、标记没有名称、没有 **再次使用**、不能提醒智能体已标记的内容、回复下方没有编号和时间，正在阅读的消息对应的编号也不会高亮。
- 终端中需要 OpenCode 2.6.6 或更高版本。
- 只要 Waypoints 写在 `opencode.json` 中，终端也会加载它（即使终端部分是随某次更新才加入的），而且不会事先询问：终端没有插件授权对话框。**Waypoints: 显示或隐藏网格** 可以隐藏网格。

已在 Linux 上的 OpenCode 2.7.0 终端中验证，终端在一次性配置文件中无界面运行，示例会话由一个模拟模型回答。验证内容包括：2 条、30 条和 230 条消息的会话中的网格；在开头附近、中间和末尾点击及使用 `/wp`；在刚打开的终端中的第一次跳转（会话包含 markdown 格式的回复和一段压缩摘要）；跳转后立即打开的命令面板（保持打开）；从命令面板中选择的跳转；只有一个附件的消息；通过右键点击和 `/wp-mark` 添加、重启后仍在的标记；**★**；**↩**；压缩竖线及其文字、日期名称、箭头及其文字；较窄和较矮的终端；子智能体会话；排队中的消息；Waypoints 写在 `opencode.json` 中、写在 `cli.json` 中以及从一次性的本地 npm 仓库安装；写在任一文件中的本地副本（ZIP 或克隆的仓库）；西班牙语文字；带文字的 `/wp`（一条、多条和没有匹配）；以及没有任何会话被更改。0.6.0 版本还分别从 npm 和其 GitHub 标签安装过，检查了网格、点击跳转和 **Waypoints: 诊断**，npm 安装的还试了 `opencode plugin remove`。点击和按键都是模拟的。未验证：Windows、macOS、真实模型、另一台计算机上的服务器，以及默认主题以外的主题。

</details>

## 项目

[更新日志](CHANGELOG.md) · [发布版本](https://github.com/itsfinidi/opencode-waypoints/releases) · [问题反馈](https://github.com/itsfinidi/opencode-waypoints/issues/new/choose) · [讨论](https://github.com/itsfinidi/opencode-waypoints/discussions) · [贡献指南](CONTRIBUTING.md) · [安全](SECURITY.md) · [MIT 许可证](LICENSE)

[![贡献者](https://contrib.rocks/image?repo=itsfinidi/opencode-waypoints)](https://github.com/itsfinidi/opencode-waypoints/graphs/contributors)

<details>
<summary><strong>项目动态</strong></summary>

[提交记录](https://github.com/itsfinidi/opencode-waypoints/commits/main/) · [Pulse](https://github.com/itsfinidi/opencode-waypoints/pulse) · [★](https://github.com/itsfinidi/opencode-waypoints/stargazers)

[![Star History](https://api.star-history.com/svg?repos=itsfinidi/opencode-waypoints&type=Date)](https://star-history.com/#itsfinidi/opencode-waypoints&Date)

</details>
