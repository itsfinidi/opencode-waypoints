<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/logo-dark.svg">
    <img alt="OpenCode Waypoints" width="560" src=".github/assets/logo-light.svg">
  </picture>
</h1>

<p align="center"><strong>送信したメッセージごとに番号付きのマスを 1 つ。クリックすればそのメッセージに戻れます。</strong></p>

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
> **Waypoints 0.2.1 以前のバージョンは OpenCode Desktop 2.6 では動作しません。** このバージョンのアプリは Waypoints のような作り方のプラグインを読み込まなくなったため、バーが表示されません。OpenCode Desktop 2.5.1 では引き続き動作します。2.6 向けのバージョンを準備中です。

セッションが長くなり、1 時間前に頼んだ内容がはるか上に流れてしまった。そんなときに使える、OpenCode Desktop の非公式プラグインです。会話の横に番号付きのマスが並ぶバーを表示し、送信したメッセージ 1 件につきマスが 1 つ付きます。マスをクリックすると、会話がそのメッセージにジャンプします。同じ番号がメッセージ自体の横にも表示されるので、「7 番」はどちらでも同じメッセージを指します。Waypoints はセッションを読み取るだけで、送信、巻き戻し、削除は一切行いません。

![左側に番号付きのマスのバーがあるセッション。バーは省略記号で省略され、マスの 2 つにマークが付き、メッセージのプレビューが表示されている](docs/screenshots/en.png)

*サンプルのセッション。強調表示されたマスが読んでいるメッセージで、色の付いたマスがマークです。*

## インストール · v0.2.1

### デスクトップ

次のコマンドの**どちらか一方**を実行します。`opencode.json(c)` のグローバル設定 1 件で、すべてのウィンドウにプラグインが追加されます。ローカル版から切り替える場合は、先に `opencode.json(c)` からそのパスを削除してください。

**[npm](https://www.npmjs.com/package/opencode-waypoints)**
```sh
opencode plugin add opencode-waypoints
```

**GitHub** (このリリースに固定)
```sh
opencode plugin add github:itsfinidi/opencode-waypoints#v0.2.1
```

アンインストールするには、使用したコマンドの `add` を `remove` に置き換えます。npm の設定項目は、更新するまでインストールしたバージョンのままです：

```sh
opencode plugin update opencode-waypoints
```

GitHub の設定項目を新しいリリースに切り替えるには、削除してから新しいタグを追加します。

### ローカルインストール

1. [ZIP](https://github.com/itsfinidi/opencode-waypoints/archive/refs/tags/v0.2.1.zip) を常設のフォルダーに展開するか、リポジトリをクローンします。ビルド済みのプラグインが含まれているため、npm でのインストールは不要です。

   ```sh
   git clone --branch v0.2.1 https://github.com/itsfinidi/opencode-waypoints.git
   ```

2. そのフォルダーでインストーラーを実行します（Node.js 24 以降）。プレビューを確認して確定します。

   ```sh
   node scripts/install.mjs
   ```

   他のプラグインとコメントは残り、二重に追加されることはありません。既存の Waypoints の項目は置き換えられ、変更したファイルの横に `.waypoints-backup-<date>` のバックアップが保存されます。

   **手動で行う場合、または Node.js がない場合：** `package.json` があるフォルダーの絶対パスを、`~/.config/opencode/opencode.json` または `~/.config/opencode/opencode.jsonc` の `plugins` に追加します（`~` はホームディレクトリです）。既存の項目は残し、例のパスを実際のパスに置き換えてください。

   ```json
   {
     "plugins": ["/home/alex/tools/opencode-waypoints"]
   }
   ```

   | Linux | macOS | Windows |
   | --- | --- | --- |
   | `/home/alex/tools/opencode-waypoints` | `/Users/alex/tools/opencode-waypoints` | `C:/tools/opencode-waypoints` |

3. バーが表示されない場合は OpenCode Desktop を再起動します。更新時は二重に読み込まないよう、以前のパスを置き換えます。プラグイン ID は `opencode-waypoints` です。

## 使い方

### バー

自分のメッセージを 2 件以上送信したセッションを開きます。バーは会話の左側、上下中央に表示され、最も古いメッセージが一番上です。読んでいるメッセージのマスが強調表示されます。長いセッションは、表のページ番号のように省略されます。バーには最初のメッセージ、最後のメッセージ、読んでいるメッセージの前後が表示され、残りは **…** になります。**…** をクリックするか、バーの上でホイールを回すと、隠れているメッセージが表示されます。会話をスクロールすると、バーは再び読んでいる位置に追従します。**…** は隠している内容を示します。点はマークの色になり、実線は圧縮を、点線は日付の変わり目を表します。ポインターを置くと、中にあるマーク付きのメッセージと圧縮の数が表示され、複数の日にまたがるセッションでは含まれる日付も表示されます。

- **ジャンプ：** マスをクリックします。まだ読み込まれていないずっと前の履歴にあるメッセージでも、会話の一番上に移動します。メッセージを探している途中のジャンプは、そのマスをもう一度クリックするか **Esc** を押すとキャンセルできます。ホイールを回してもキャンセルされます。
- **戻る：** ジャンプすると、バーの一番上に **↩** のマスが表示されます。読んでいた場所に、同じ高さで戻れます。セッションごとに直近 20 回のジャンプを、ウィンドウを閉じるまで記憶します。
- **プレビュー：** マスにポインターを置くと、メッセージ番号、時刻、自分のテキストが表示され、セッションのその部分が読み込まれていれば応答の冒頭も表示されます。
- **キーボード：** バーはタブ順序の中で 1 つの停止位置です。矢印キー、**Home**、**End** でマス間を移動し、**Enter** でジャンプします。

### 番号

番号は、そのセッションで自分が送ったメッセージの中での順番で、1 から始まります。古い履歴が読み込まれても、コンテキストが圧縮されても変わりません。巻き戻して別の内容を送信すると、巻き戻したメッセージは削除され、その番号は再び使われます。

添付ファイルだけのメッセージと、`/` コマンドから送られたメッセージは数に入ります。シェルコマンド（`!`）、まだキューで待機中のメッセージ、アプリ自身が書き込んだものは数に入りません。待機中のメッセージは、届くまで番号のない破線のマスで表示されます。

### マーク

マスを右クリックするか、フォーカスしてコンテキストメニューキーまたは **Shift+F10** を押し、5 色から 1 つを選びます。マスとメッセージの番号がその色になります。解除するには、同じメニューで **マークを外す** を選びます。セッションにマークがあると、バーの一番下に **★** のマスが表示され、クリックするとマーク付きのメッセージだけが表示されます。もう一度クリックするとすべて表示されます。

マークはセッションごとに保持され、番号ではなくメッセージに付いていきます。このコンピューター上の OpenCode Desktop 自体の設定と一緒に保存され、フォークしたセッションにはコピーされません。

### 圧縮

2 つのマスの間の短い線は、コンテキストが圧縮された位置を示します。ポインターを置くと、自動か手動か、いつ行われたかが表示されます。圧縮で番号が変わることはありません。

### 日付

2 つのマスの間の点線は、新しい日が始まる位置を示します。日付はこのコンピューターの時計に基づきます。ポインターを置くと、その日付が表示されます。1 日に収まるセッションには表示されません。

## 設定とコマンド

**設定 → 環境設定** の **Waypoints** にあります：

- **メッセージバーを表示**
- **各メッセージに番号を表示**

コマンドパレットにあります：

- **Waypoints: バーの表示/非表示**
- **Waypoints: 戻る**
- **Waypoints: 診断** は、プラグインがアプリのどの部分を見つけたかを表示します。バグ報告にはそのテキストを含めてください。

どのコマンドにもショートカットはありません。**設定 → ショートカット** で割り当ててください。

## Waypoints がしないこと

- セッションを変更することはありません。送信、巻き戻し、フォーク、削除は一切行いません。
- 独自のネットワーク通信は行いません。セッションが属する OpenCode サーバーからメッセージを読み取るだけで、ほかには何も読み取りません。
- サブエージェントのセッション、幅が 768 px 未満のウィンドウ、自分のメッセージが 2 件未満のセッションでは、バーを表示しません。
- ターミナルでは動作しません。

## 互換性と制限

Linux の OpenCode Desktop 2.5.1 で、使い捨てのプロファイルを使って確認しました。補助プラグインが実際のアプリ内で一連のチェックを実行し、サンプルのセッションには偽のモデルが応答しました。対象は、読み込み済みと未読み込みのメッセージへのジャンプ、同じメッセージへの 2 回のジャンプ、戻る操作、再読み込み後もマークが残ること、圧縮、巻き戻して再送信、待機中のメッセージ、サブエージェントのセッション、サイドパネル、幅の狭いウィンドウ、両方の設定、実験的機能の **新しいタイムライン**、プラグインをオフにする操作です。操作は模擬イベントで、人の手によるものではありません。それ以外はすべて、アプリを模擬する自動テストで確認しています。

未確認：日付の区切り線と **…** が示す内容（自動テストでのみ確認）、実際のプロファイルでの日常的な使用、実際のモデルが応答するセッション、Windows、macOS、ライトテーマ、右から左に書く言語、リモートサーバー、フォークしたセッション、2.5.1 以外の OpenCode バージョン。Windows と macOS では自動テストだけを実行しています。

OpenCode には、メッセージまでスクロールしたり会話の横に描画したりする公開の手段がありません。Waypoints のバー、番号、ジャンプはアプリの内部構造に依存しています。OpenCode の更新後に一部が動かなくなることがあります。その部分は非表示になり、残りは動き続け、どの部分かは **Waypoints: 診断** でわかります。プラグインの画面は英語、スペイン語、フランス語、ドイツ語、イタリア語、ポルトガル語（ブラジル）、簡体字中国語、日本語、韓国語に対応し、アプリの言語に従います。

[Desktop API](https://opencode.ai/docs/build/plugins/gui/)

## プロジェクトの動向

[変更履歴](CHANGELOG.md) · [Releases](https://github.com/itsfinidi/opencode-waypoints/releases) · [Commits](https://github.com/itsfinidi/opencode-waypoints/commits/main/) · [Pulse](https://github.com/itsfinidi/opencode-waypoints/pulse) · [★](https://github.com/itsfinidi/opencode-waypoints/stargazers)

[![Star History](https://api.star-history.com/svg?repos=itsfinidi/opencode-waypoints&type=Date)](https://star-history.com/#itsfinidi/opencode-waypoints&Date)

## 貢献者

[![貢献者](https://contrib.rocks/image?repo=itsfinidi/opencode-waypoints)](https://github.com/itsfinidi/opencode-waypoints/graphs/contributors)

[CONTRIBUTING](CONTRIBUTING.md) · [Issues](https://github.com/itsfinidi/opencode-waypoints/issues/new/choose) · [Discussions](https://github.com/itsfinidi/opencode-waypoints/discussions) · [Security](SECURITY.md) · [MIT](LICENSE)
