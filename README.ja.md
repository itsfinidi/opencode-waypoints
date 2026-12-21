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
> **Waypoints 0.4 には OpenCode Desktop 2.6.1 以降が必要です。** OpenCode Desktop 2.6 は Waypoints 0.2.1 以前のバージョンを読み込まなくなりました。OpenCode Desktop 2.5.1 を使い続ける場合は、Waypoints 0.2.1 のままにしてください。方法は下のインストールの最後の部分にあります。

セッションが長くなり、1 時間前に頼んだ内容がはるか上に流れてしまった。そんなときに使える、OpenCode Desktop の非公式プラグインです。ウィンドウの右端に番号付きのマスが並ぶ列を追加し、送信したメッセージ 1 件につきマスが 1 つ付きます。マスをクリックすると、会話がそのメッセージにジャンプします。各応答の下の **↑ #7 · 16:37** は、その応答が答えているメッセージの番号と、そのメッセージを送信した時刻です。番号はマスと同じなので、「7 番」はどちらでも同じメッセージを指します。Waypoints はセッションを読み取るだけで、送信、巻き戻し、削除は一切行いません。頼んだときには、自分のメッセージを入力欄に戻すこともできます。

![ダークテーマのサンプルセッション。ウィンドウの右端に番号付きのマスが並ぶバーがあり、一番上に ↩ のマス、マーク付きのマスが 3 つ、2 件のメッセージの代わりの省略記号、★ のマス、応答の下に ↑ #4 が表示されている](docs/screenshots/en.png)

*サンプルセッションです。強調表示されたマスは読んでいるメッセージ、色の付いたマスはマークです。*

## インストール · v0.4.0

### デスクトップ

次のコマンドの**どちらか一方**を実行します。`opencode.json(c)` のグローバル設定 1 件で、すべてのウィンドウにプラグインが追加されます。ローカル版から切り替える場合は、先に `opencode.json(c)` からそのパスを削除してください。

**[npm](https://www.npmjs.com/package/opencode-waypoints)**
```sh
opencode plugin add opencode-waypoints
```

**GitHub** (このリリースに固定)
```sh
opencode plugin add github:itsfinidi/opencode-waypoints#v0.4.0
```

OpenCode Desktop は、プラグインを初めて読み込むときに有効にするかどうかを確認し、更新後にも再び確認することがあります。Waypoints は特別な権限を要求しません。ダイアログに表示されるのは、どのプラグインにもあるインターフェースと読み取り専用のアクセスだけです。

アンインストールするには、使用したコマンドの `add` を `remove` に置き換えます。npm の設定項目は、更新するまでインストールしたバージョンのままです：

```sh
opencode plugin update opencode-waypoints
```

GitHub の設定項目を新しいリリースに切り替えるには、削除してから新しいタグを追加します。

### ローカルインストール

1. [ZIP](https://github.com/itsfinidi/opencode-waypoints/archive/refs/tags/v0.4.0.zip) を常設のフォルダーに展開するか、リポジトリをクローンします。ビルド済みのプラグインが含まれているため、npm でのインストールは不要です。

   ```sh
   git clone --branch v0.4.0 https://github.com/itsfinidi/opencode-waypoints.git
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

3. バーが表示されない場合は OpenCode Desktop を再起動し、確認されたらプラグインを有効にします。同じファイルを入れた別のフォルダーは、再確認なしで読み込まれました。ファイルが変わると、OpenCode Desktop が再び確認することがあります。アップグレードするときは、2 つのコピーを読み込まないよう古いパスを置き換えてください。プラグイン ID は `opencode-waypoints` です。

### OpenCode Desktop 2.5.1

Waypoints 0.4 は OpenCode Desktop 2.5.1 では読み込まれません。2.5.1 では、ほかの Waypoints のエントリーを削除し、次のコマンドの **どちらか 1 つ** でバージョン 0.2.1 に固定して、そのエントリーは更新しないでください。

```sh
opencode plugin add opencode-waypoints@0.2.1
opencode plugin add github:itsfinidi/opencode-waypoints#v0.2.1
```

## 使い方

### バー

自分のメッセージを 2 件以上送信したセッションを開きます。バーはウィンドウの右端にある細い列で、最も古いメッセージが一番上です。専用の列があるので、会話、サイドパネル、設定を覆うことはありません。読んでいるメッセージのマスが強調表示されます。長いセッションは、表のページ番号のように省略されます。バーには最初のメッセージ、最後のメッセージ、読んでいるメッセージの前後が表示され、残りは **…** になります。**…** をクリックすると、隠れているメッセージが表示されます。マウスホイールではバーは動きません。会話をスクロールすると、バーは再び読んでいる位置に追従します。**…** は隠している内容を示します。点はマークの色になり、実線は圧縮を、点線は日付の変わり目を表します。ポインターを置くと、中にあるマーク付きのメッセージと圧縮の数が表示され、複数の日にまたがるセッションでは含まれる日付も表示されます。

- **ジャンプ：** マスをクリックします。まだ読み込まれていないずっと前の履歴にあるメッセージでも、会話がそのメッセージに移動します。Waypoints がメッセージを探している間はマスが点滅し、数秒以内にたどり着けなければ短い通知が表示されます。
- **戻る：** ジャンプすると、バーの一番上に **↩** のマスが表示されます。読んでいたメッセージの先頭に戻ります。画面上の正確な位置には戻りません。セッションごとに直近 20 回のジャンプを、ウィンドウを閉じるまで記憶します。
- **プレビュー：** マスにポインターを置くと、番号、時刻、自分のメッセージの冒頭、添付ファイル数が表示されます。OpenCode が返信を読み込んでいる場合や、Waypoints のメモリに抜粋が残っている場合は、カードに返信の冒頭も表示されます。古いメッセージでは、先にそのメッセージに移動する必要がある場合があります。
- **キーボード：** コマンドパレットから **Waypoints: バーへ移動** を実行します。そのあと矢印キー、**Home**、**End** でマス間を移動し、**Enter** でジャンプします。キーボードのあるマスには、Waypoints が独自の枠を描きます。

### 番号

番号は、そのセッションで自分が送ったメッセージの中での位置で、1 から始まります。古い履歴が読み込まれても、コンテキストが圧縮されても変わりません。巻き戻して別の内容を送ると、巻き戻したメッセージは削除され、その番号は再び使われます。

各応答の下の **↑ #7 · 16:37** は、その応答が自分のどのメッセージに答えているかと、そのメッセージを送信した時刻を示します。別の日なら日付も、別の年なら年も表示されます。自分のメッセージを右クリックすると、メニューにその番号 **メッセージ #7** が表示されます。添付ファイルだけのメッセージも数えます。キューで待っているメッセージは数えません。届くまでは番号のない淡いマスとして表示されます。

### マーク

マスを右クリックし、**マーク** から 5 色のうち 1 つを選びます。会話の中では、自分のメッセージを右クリックし、**赤でマーク** のような行を選びます。マスがその色になります。解除するには、どちらかのメニューで **マークを外す** を選びます。セッションにマークがあると、バーの一番下に **★** のマスが表示され、クリックするとマーク付きのメッセージだけが表示されます。もう一度クリックするとすべて表示されます。

マークはセッションごとに保持され、番号ではなくメッセージに付いていきます。OpenCode Desktop がこのコンピューターにすべてのウィンドウ共通で保存し、フォークしたセッションにはコピーされません。Waypoints 0.2 で付けたマークは 0.4 には引き継がれません。

マスのメニューと、会話の中の自分のメッセージのメニューには **もう一度使う** もあります。そのメッセージのテキストを入力欄のカーソル位置に入れ、キーボードの操作先を入力欄に移すので、送信する前に書き換えられます。何かを送信することも、書きかけの内容を消すこともありません。添付ファイルはコピーされません。添付ファイルがあったメッセージでは、行の表示が **もう一度使う（添付ファイルなし）** になります。コマンドだったメッセージでは、入力したとおりの内容が入ります。使えるのは表示中のセッションだけです。マスのメニューでは、設定を開いているときなど、使えないときは行が無効になります。添付ファイルだけのメッセージには、もう一度使えるテキストがありません。メッセージを読み込めなかったときは、短い通知が表示されます。

### 圧縮

2 つのマスの間の短い線は、コンテキストが圧縮された場所を示します。ポインターを置くと、自動か手動か、いつ圧縮されたかが表示されます。圧縮の実行中は線が淡く表示されます。圧縮で番号が変わることはありません。

### 日付

2 つのマスの間の点線は、このコンピューターの時計で新しい日が始まる場所を示します。ポインターを置くと日付が表示されます。1 日に収まるセッションには点線はありません。

## 設定とコマンド

**設定 › Waypoints** を開きます。Linux では **Ctrl+,** で設定が開き（OpenCode Desktop 2.6.1 ではウィンドウ上部のバーにある歯車でも開きます）、**Waypoints** はその左の列にあるページです。スイッチが 2 つあります。

- **メッセージバーを表示**
- **各メッセージに番号を表示** で、応答の下の **↑ #7 · 16:37** をオン・オフします。

コマンドパレット（Linux では **Ctrl+K**）:

- **Waypoints: バーの表示/非表示**
- **Waypoints: 戻る**
- **Waypoints: バーへ移動** は、キーボードをバーに移します。
- **Waypoints: 診断** は、プラグインが見つけたアプリの部分を表示します。不具合を報告するときは、その内容を添えてください。

どのコマンドにもショートカットはありません。**設定 › ショートカット** で割り当ててください。

## Waypoints がしないこと

- セッションを変更することはありません。送信、巻き戻し、フォーク、削除は一切行いません。
- 独自のネットワーク通信は行いません。セッションが属する OpenCode サーバーからメッセージを読み取るだけで、ほかには何も読み取りません。
- サブエージェントのセッションではバーも番号も表示せず、自分のメッセージが 2 件未満のセッションではバーを表示しません。
- ターミナルでは動作しません。

## 互換性と制限

Linux 上の OpenCode Desktop 2.6.1 と使い捨てのプロファイルで、偽のモデルが応答するサンプルセッションを使って確認しました。補助プラグインとアプリ自体の検査インターフェースが、実際のアプリ内で一連のチェックを実行しました。対象は、サイドパネルや設定と並ぶバー、読み込み済みと未読み込みのメッセージへのジャンプ、同じメッセージへの 2 回のジャンプ、戻る、キーボード、両方のメニューからのマークと再起動後のマーク、**★** の絞り込み、応答の下の **↑ #7**、圧縮、巻き戻してからの再送信、キュー内のメッセージ、添付ファイル 1 つだけのメッセージ、サブエージェントのセッション、2 日にまたがるセッション、セッションのすばやい切り替え、両方のスイッチ、4 つのコマンド（すべてコマンドパレットに表示され、そのうち 1 つはパレットから選んで実行）、ライトテーマとダークテーマ、230 件と 3000 件のメッセージがあるセッションでのなめらかなスクロール、使い捨てのローカル npm レジストリからのパッケージのインストールとその同意ダイアログ、`opencode.json` に書いたローカルフォルダーの読み込み（手作業とインストーラーの両方）です。さらに、コマンドラインで `opencode plugin update` と `opencode plugin remove` をそのレジストリに対して試しました。操作はシミュレーションで、人の手によるものではありません。それ以外はすべて、アプリをシミュレートする自動テストで確認しています。アプリ内のチェックは OpenCode Desktop 2.6.4 と 2.6.6 でも再度実行しました。

未確認：実際のプロファイルでの日常的な使用、実際のモデルが応答するセッション、Windows、macOS、複数のサーバー、右から左に書く言語、フォークしたセッション、GitHub からのインストール、更新したコピーをアプリで実行すること、アプリ標準のライトとダーク以外のテーマ。Windows と macOS では自動テストのみ実行しています。

OpenCode Desktop のプラグインインターフェースはまだ実験的なもので、Waypoints はサーバー自体の API でメッセージを読み取りますが、その API はプラグインインターフェースには含まれていません。OpenCode の更新後に一部が動かなくなることがあります。その部分は非表示になり、残りは動き続け、**Waypoints: 診断** がどの部分かを示します。プラグインのインターフェースは英語、スペイン語、フランス語、ドイツ語、イタリア語、ポルトガル語（ブラジル）、簡体字中国語、日本語、韓国語に対応し、アプリの言語に従います。

[Desktop API](https://opencode.ai/docs/build/plugins/gui/)

## プロジェクトの動向

[変更履歴](CHANGELOG.md) · [Releases](https://github.com/itsfinidi/opencode-waypoints/releases) · [Commits](https://github.com/itsfinidi/opencode-waypoints/commits/main/) · [Pulse](https://github.com/itsfinidi/opencode-waypoints/pulse) · [★](https://github.com/itsfinidi/opencode-waypoints/stargazers)

[![Star History](https://api.star-history.com/svg?repos=itsfinidi/opencode-waypoints&type=Date)](https://star-history.com/#itsfinidi/opencode-waypoints&Date)

## 貢献者

[![貢献者](https://contrib.rocks/image?repo=itsfinidi/opencode-waypoints)](https://github.com/itsfinidi/opencode-waypoints/graphs/contributors)

[CONTRIBUTING](CONTRIBUTING.md) · [Issues](https://github.com/itsfinidi/opencode-waypoints/issues/new/choose) · [Discussions](https://github.com/itsfinidi/opencode-waypoints/discussions) · [Security](SECURITY.md) · [MIT](LICENSE)
