<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/logo-dark.svg">
    <img alt="OpenCode Waypoints" width="560" src=".github/assets/logo-light.svg">
  </picture>
</h1>

<p align="center"><strong>送信したメッセージごとに番号付きのマスを 1 つ。クリックすればそのメッセージに戻れます。</strong></p>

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
> **Waypoints 0.7 には OpenCode Desktop 2.6.1 以降、ターミナルでは OpenCode 2.6.6 以降が必要です。** OpenCode Desktop 2.5.1 を使う場合は、[Waypoints 0.2.1 のままにしてください](#desktop-2-5-1)。

OpenCode Desktop の非公式プラグインで、ターミナルの OpenCode でも使えます。送信したメッセージ 1 件につき番号付きのマスが 1 つ並ぶので、1 時間前の質問にもワンクリックで戻れます。セッションを読み取るだけで、送信、巻き戻し、削除は一切行いません。

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/ja/hero-dark.png">
  <img width="100%" alt="OpenCode Desktop のサンプルセッション。ウィンドウの右端に番号付きのマスが並ぶバーがある。一番上に ↩、緑と紫でマークされた 5 と 7、5 のあとにコンテキストが圧縮された位置を示す線、8 と 9 の代わりの省略記号、続いて 10 と ★。各応答の下の ↑ #4 · 10:42 は、その応答が答えるメッセージと、それを送信した時刻を示す" src="docs/screenshots/ja/hero-light.png">
</picture>

<table>
<tr>
<td width="50%">

<img width="400" alt="ジャンプしたあとのバー。一番上に ↩ のマスがある" src="docs/screenshots/ja/jump.png">

**ジャンプして戻る**<br>
マスをクリックするとそのメッセージへ移動し、↩ で元の位置に戻ります。

</td>
<td width="50%">

<img width="400" alt="メッセージ 7 のプレビューカード。マークの名前、質問、アシスタントの応答の冒頭が表示されている" src="docs/screenshots/ja/preview.png">

**プレビュー**<br>
自分のメッセージと応答の冒頭を、今の位置のまま確認できます。

</td>
</tr>
<tr>
<td width="50%">

<img width="400" alt="★ の絞り込みがオン。バーにはマーク付きの 5、7、8 のマスだけが残っている" src="docs/screenshots/ja/marks.png">

**マークと ★**<br>
5 色でメッセージにマークを付けられ、名前も付けられます。★ でマーク付きだけを表示します。

</td>
<td width="50%">

<img width="400" alt="2 つの応答の下に ↑ #1 · 10:42 と ↑ #2 · 10:42" src="docs/screenshots/ja/time.png">

**番号と時刻**<br>
各応答の下に、どのメッセージへの応答か、いつ送信したかを表示します。

</td>
</tr>
<tr>
<td width="50%">

<img width="400" alt="マス 7 のメニュー。メッセージ #7、マーク、名前を付ける…、マークを外す、もう一度使う" src="docs/screenshots/ja/reuse.png">

**もう一度使う**<br>
自分のメッセージを入力欄に戻します。送信はしません。

</td>
<td width="50%">

<img width="400" alt="マス 2 のあとに圧縮を示す実線、マス 3 のあとに今日の始まりを示す点線" src="docs/screenshots/ja/days.png">

**日付と圧縮**<br>
日付の変わり目は点線、圧縮は実線で示します。

</td>
</tr>
</table>

## インストール · v0.7.0

**すでに Waypoints を入れている場合：** npm で入れた場合は、代わりに `opencode plugin update opencode-waypoints` を実行します。GitHub のタグやローカル版の場合は、先に削除してください。使用したコマンドの `add` を `remove` に置き換えて実行するか、`opencode.json(c)` からそのパスを削除します。

```sh
opencode plugin add opencode-waypoints
```

OpenCode Desktop に確認されたら有効にしてください。特別な権限は要求しません。このリリースに固定する場合は、代わりに次を実行します。

```sh
opencode plugin add github:itsfinidi/opencode-waypoints#v0.7.0
```

<details>
<summary><strong>ローカルフォルダー、ZIP、手動でのインストール</strong></summary>

1. [ZIP](https://github.com/itsfinidi/opencode-waypoints/archive/refs/tags/v0.7.0.zip) を置いたままにするフォルダーに展開するか、リポジトリをクローンします。ビルド済みのプラグインが含まれているため、npm でのインストールは不要です。

   ```sh
   git clone --branch v0.7.0 https://github.com/itsfinidi/opencode-waypoints.git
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

</details>

<details>
<summary><a name="desktop-2-5-1"></a><strong>OpenCode Desktop 2.5.1</strong></summary>

OpenCode Desktop 2.6 は Waypoints 0.2.1 以前のバージョンを読み込まなくなり、Waypoints 0.7 は OpenCode Desktop 2.5.1 では読み込まれません。2.5.1 では、ほかの Waypoints の項目を削除し、次のコマンドの **どちらか 1 つ** でバージョン 0.2.1 に固定して、その項目は更新しないでください。

```sh
opencode plugin add opencode-waypoints@0.2.1
opencode plugin add github:itsfinidi/opencode-waypoints#v0.2.1
```

</details>

<details>
<summary><strong>更新とアンインストール</strong></summary>

グローバルな項目 1 つで、すべてのウィンドウにプラグインが追加されます。アンインストールするには、使用したコマンドの `add` を `remove` に置き換えます。ローカル版の場合は、`opencode.json(c)` からそのパスを削除します。

GitHub の項目は、そのタグのまま変わりません。新しいリリースに切り替えるには、削除してから新しいタグを追加します。

npm の項目は、更新するまでインストールしたバージョンのままです。更新するには次を実行します。

```sh
opencode plugin update opencode-waypoints
```

ローカル版から切り替える場合は、先に `opencode.json(c)` からそのパスを削除してください。更新後、OpenCode Desktop がプラグインを有効にするかどうかを再び確認することがあります。ダイアログに表示されるのは、どのプラグインにもあるインターフェースと読み取り専用のアクセスだけです。

</details>

## 使い方

- マスを **クリック** すると、そのメッセージにジャンプします。
- **↩** で元の位置に戻ります。
- マスに **ポインターを置く** と、プレビューが表示されます。
- マスや自分のメッセージを **右クリック** すると、マークを付けたり、もう一度使ったりできます。応答を右クリックすると、その応答が答えるメッセージにマークを付けられます。
- **コマンドパレット** には Waypoints のコマンドが 4 つあります。

<details>
<summary><strong>詳しい使い方：バー、番号、マーク、もう一度使う、圧縮、日付</strong></summary>

#### バー

自分のメッセージを 2 件以上送信したセッションを開きます。バーはウィンドウの右端にある細い列で、最も古いメッセージが一番上です。専用の列があるので、会話、サイドパネル、設定を覆うことはありません。読んでいるメッセージのマスが強調表示され、色の付いたマスはマークです。長いセッションは、ページ送りの番号（ページネーション）のように省略されます。バーには最初のメッセージ、最後のメッセージ、読んでいるメッセージの前後が表示され、残りは **…** になります。**…** をクリックすると、隠れているメッセージが表示されます。マウスホイールではバーは動きません。会話をスクロールすると、バーは再び読んでいる位置に追従します。**…** は隠している内容を示します。点はマークの色になり、実線は圧縮を、点線は日付の変わり目を表します。ポインターを置くと、中にあるマーク付きのメッセージと圧縮の数が表示され、複数の日にまたがるセッションでは含まれる日付も表示されます。

- **ジャンプ：** マスをクリックします。まだ読み込まれていないずっと前の履歴にあるメッセージでも、会話がそのメッセージに移動します。Waypoints がメッセージを探している間はマスが点滅し、数秒以内にたどり着けなければ短い通知が表示されます。
- **戻る：** ジャンプすると、バーの一番上に **↩** のマスが表示されます。読んでいたメッセージの先頭に戻ります。画面上の正確な位置には戻りません。セッションごとに直近 20 回のジャンプを、ウィンドウを閉じるまで記憶します。
- **プレビュー：** マスにポインターを置くと、番号、時刻、自分のメッセージの冒頭、添付ファイル数が表示されます。OpenCode が応答を読み込んでいる場合や、Waypoints のメモリに抜粋が残っている場合は、カードに応答の冒頭も表示されます。古いメッセージでは、先にそのメッセージに移動する必要がある場合があります。マークに名前があれば、最初に表示されます。
- **キーボード：** コマンドパレットから **Waypoints: バーへ移動** を実行します。そのあと矢印キー、**Home**、**End** でマス間を移動し、**Enter** でジャンプします。キーボードで選択中のマスには、Waypoints が独自の枠を描きます。

#### 番号と時刻

番号は、そのセッションで自分が送ったメッセージの中での位置で、1 から始まります。古い履歴が読み込まれても、コンテキストが圧縮されても変わりません。巻き戻して別の内容を送ると、巻き戻したメッセージは削除され、その番号は再び使われます。

各応答の下の **↑ #7 · 16:37** は、その応答が自分のどのメッセージに答えているかと、そのメッセージを送信した時刻を、このコンピューターの時計で示します。別の日なら日付も、別の年なら年も表示されます。自分のメッセージを右クリックすると、メニューにその番号 **メッセージ #7** が表示されます。添付ファイルだけのメッセージも数えます。キューで待っているメッセージは数えません。届くまでは番号のない淡いマスとして表示されます。

#### マーク

マスを右クリックし、**マーク** から 5 色のうち 1 つを選びます。会話の中では、自分のメッセージを右クリックし、**赤でマーク** のような行を選びます。マスがその色になります。解除するには、どちらかのメニューで **マークを外す** を選びます。セッションにマークがあると、バーの一番下に **★** のマスが表示され、クリックするとマーク付きのメッセージだけが表示されます。もう一度クリックするとすべて表示されます。スクリーンリーダーには色も伝えられます：**メッセージ 7、赤でマーク済み**。

応答を右クリックすると、その応答が答えるメッセージにマークを付けられます。同じマスに付く、同じマークです。メニューの行は、OpenCode が両方を読み込んでいるときに表示されます。何のためのマークかを書いておくには、そのマスを右クリックして **名前を付ける…** を選びます。「決定：キャッシュを使う」のように最大 60 文字です。名前はプレビューカードの最初に表示され、スクリーンリーダーには色の後に伝えられます。**名前を変更…** で変更でき、空のまま保存すると名前が消えます。色を変えても名前は残り、**マークを外す** で両方が消えます。名前はマークと一緒にこのコンピューターに保存されます。

マークはセッションごとに保持され、番号ではなくメッセージに付いていきます。OpenCode Desktop がこのコンピューターにすべてのウィンドウ共通で保存し、フォークしたセッションにはコピーされません。Waypoints 0.2 で付けたマークは、それ以降のバージョンには引き継がれません。

#### もう一度使う

マスのメニューと、会話の中の自分のメッセージのメニューには **もう一度使う** もあります。そのメッセージのテキストを入力欄のカーソル位置に入れ、キーボードの操作先を入力欄に移すので、送信する前に書き換えられます。書きかけの内容がスペースや改行で終わっていなければ、テキストの前に改行が入ります。Waypoints が何かを送信することはなく、書きかけの内容を置き換えたり消したりすることもありません。添付ファイルはコピーされません。添付ファイルがあったメッセージでは、行の表示が **もう一度使う（添付ファイルなし）** になります。コマンドだったメッセージでは、入力したとおりの内容が入ります。メッセージを読み込めなかったときは、短い通知が表示されます。

使えるのは表示中のセッションだけです。マスのメニューでは、使えないときは行が無効になります。添付ファイルだけのメッセージには、もう一度使えるテキストがありません。会話の中のメニューにはこの行がなく、マスのメニューでは行が無効になります。設定を開いている間は、マスのメニューの行を選んでも何も起こりません。先に設定を閉じてください。

#### 圧縮

2 つのマスの間の短い線は、コンテキストが圧縮された場所を示します。ポインターを置くと、自動か手動か、いつ圧縮されたかが表示されます。圧縮の実行中は線が淡く表示されます。圧縮で番号が変わることはありません。

#### 日付

2 つのマスの間の点線は、このコンピューターの時計で新しい日が始まる場所を示します。ポインターを置くと日付が表示されます。1 日に収まるセッションには点線はありません。

</details>

<details>
<summary><strong>設定とコマンド</strong></summary>

**設定 › Waypoints** を開きます。Linux では **Ctrl+,** で設定が開き（OpenCode Desktop 2.6.1 ではウィンドウ上部のバーにある歯車でも開きます）、**Waypoints** はその左の列にあるページです。スイッチが 2 つあります。

- **メッセージバーを表示**
- **各メッセージに番号を表示** で、応答の下の **↑ #7 · 16:37** をオン・オフします。

コマンドパレット（Linux では **Ctrl+K**）：

- **Waypoints: バーの表示/非表示**
- **Waypoints: 戻る**
- **Waypoints: バーへ移動** は、キーボードの操作先をバーに移します。
- **Waypoints: 診断** は、プラグインがアプリのどの部分を見つけられたかを表示します。不具合を報告するときは、その内容を添えてください。

どのコマンドにもショートカットはありません。**設定 › ショートカット** で割り当ててください。

</details>

<details>
<summary><strong>Waypoints がしないこと</strong></summary>

- セッションを変更することはありません。送信、巻き戻し、フォーク、削除は一切行いません。**もう一度使う** は入力欄にテキストを入れるだけで、送信するかどうかはあなたが決めます。
- 独自のネットワーク通信は行いません。セッションが属する OpenCode サーバーからメッセージを読み取るだけで、ほかには何も読み取りません。
- サブエージェントのセッションではバーも番号も表示せず、自分のメッセージが 2 件未満のセッションではバーを表示しません。
- ターミナルでは、プレビュー、マークの名前、**もう一度使う**、応答の下の番号と時刻はありません。

</details>

<details>
<summary><strong>互換性、制限、確認した内容</strong></summary>

Linux 上で使い捨てのプロファイルを使い、偽のモデルが応答するサンプルセッションで確認しました。補助プラグインとアプリ自体の検査インターフェースが、実際のアプリ内で一連のチェックを実行しました。最初は OpenCode Desktop 2.6.1 で、その後 2.6.4、2.6.6、2.6.7 でも実行し、このバージョンのチェックは 2.6.7 で実行しています。対象は、サイドパネルや設定と並ぶバー、読み込み済みと未読み込みのメッセージへのジャンプ、同じメッセージへの 2 回のジャンプ、戻る、キーボード、両方のメニューからのマークと再起動後のマーク、応答からのマーク、マークの名前（入力、貼り付け、変更、削除、再起動後）、**★** の絞り込み、応答の下の **↑ #7** と、その応答が答えるメッセージの時刻（当日の時刻と、別の日の日付。英語とスペイン語で確認）、両方のメニューからの **もう一度使う**（書きかけの内容が残ること、テキストが別の行に入ること、何も送信されないこと、添付ファイルのあるメッセージの行）、設定を開いた状態での **もう一度使う**、圧縮、巻き戻してからの再送信、キュー内のメッセージ、添付ファイル 1 つだけのメッセージ、サブエージェントのセッション、2 日にまたがるセッション、セッションのすばやい切り替え、両方のスイッチ、4 つのコマンド（すべてコマンドパレットに表示され、そのうち 1 つはパレットから選んで実行）、ライトテーマとダークテーマ、230 件と 3000 件のメッセージがあるセッションでのなめらかなスクロール、使い捨てのローカル npm レジストリからのパッケージのインストールとその同意ダイアログ、`opencode.json` に書いたローカルフォルダーの読み込み（手作業とインストーラーの両方）です。さらに、コマンドラインで `opencode plugin update` と `opencode plugin remove` をそのレジストリに対して試しました。バージョン 0.6.0 は、使い捨てのプロファイルに npm と GitHub のタグの両方からもインストールし、同意ダイアログとバーを確認しました。操作はシミュレーションで、人の手によるものではありません。それ以外はすべて、アプリをシミュレートする自動テストで確認しています。

未確認：実際のプロファイルでの日常的な使用、実際のモデルが応答するセッション、Windows、macOS、複数のサーバー、右から左に書く言語、スクリーンリーダー、フォークしたセッション、更新したコピーをアプリで実行すること、アプリ標準のライトとダーク以外のテーマ。Windows と macOS では自動テストのみ実行しています。

OpenCode Desktop のプラグインインターフェースはまだ実験的なもので、Waypoints はサーバー自体の API でメッセージを読み取りますが、その API はプラグインインターフェースには含まれていません。OpenCode の更新後に一部が動かなくなることがあります。その部分は非表示になり、残りは動き続け、**Waypoints: 診断** がどの部分かを示します。プラグインのインターフェースは英語、スペイン語、フランス語、ドイツ語、イタリア語、ポルトガル語（ブラジル）、簡体字中国語、日本語、韓国語に対応し、アプリの言語に従います。英語以外のガイドは、ネイティブスピーカーの確認を経ずに翻訳したものです。訂正を歓迎します。

[Desktop API](https://opencode.ai/docs/build/plugins/gui/)

</details>

## ターミナルでの使用

OpenCode のターミナル（OpenCode 2.6.6 以降）では、Waypoints は同じ番号をサイドバーにマスのグリッドとして表示します。上のインストールだけで使えます。

<img width="100%" alt="OpenCode のターミナルで開いたサンプルセッション。右側のサイドバーの Context の下に Waypoints のグリッドがある。マス 1〜3、「今日」と書かれた点線、4 と 5（5 は緑）、コンテキストが圧縮された場所を示す実線、そのあとに 6〜10（7 は紫）" src="docs/screenshots/ja/terminal.png">

- マスを **クリック** するか `/wp 7` と入力すると、メッセージ 7 にジャンプします。
- マスを **右クリック** するか `/wp-mark 7` と入力すると、マークを付けられます。
- **★** でマーク付きのマスだけを表示し、**↩** で元の位置に戻ります。

<details>
<summary><strong>ターミナル：インストール、使い方、制限</strong></summary>

#### インストール

上のどの方法でも Waypoints は `opencode.json` に入り、OpenCode Desktop と、その OpenCode サーバーに接続しているすべてのターミナルがそこから読み込みます。ターミナルだけで使うには、代わりにローカルコピーのパス（**ローカルフォルダー、ZIP、手動でのインストール** を参照）を `~/.config/opencode/cli.json` の `plugins` に書きます。

```json
{
  "plugins": ["/home/alex/tools/opencode-waypoints"]
}
```

#### 使い方

グリッドはサイドバーの **Context** の下にあり、古いメッセージから順に、OpenCode Desktop と同じ番号で並びます。セッションのメッセージの完全な一覧がわかると、見出しに **Waypoints · 230** と表示されます。マークを付けたマスはそのマークの色になります。日付の入った点線は新しい日が始まる場所を、実線はコンテキストが圧縮された場所を示します。添付ファイルだけのメッセージは灰色です。キューで待っているメッセージは淡く表示され、番号はありません。長いセッションでは、最初のメッセージと最近のメッセージを表示し、残りは **[ … ]** で示します。**[ … ]** をクリックすると、隠れているメッセージが表示されます。サブエージェントのセッションにはグリッドはありません。

- **ジャンプ：** マスをクリックするか、入力欄に `/wp 7` と入力します。
- **マーク：** マスを右クリックするか、`/wp-mark 7` と入力します。ダイアログにメッセージの時刻と冒頭、5 色、**マークを外す** が表示されます。
- 見出しの **★** はマーク付きのマスだけを表示します。もう一度クリックするとすべて表示されます。
- 見出しの **↩** は、1 つ前にジャンプしたマスに戻ります。最初のジャンプのあとは会話の末尾に戻ります。
- **Ctrl+P** でターミナルのコマンドが一覧表示されます。**Waypoints: メッセージへ移動…** と **Waypoints: メッセージをマーク…** は番号の入力を求めます。**Waypoints: 戻る**、**Waypoints: グリッドの表示/非表示**、**Waypoints: 診断** は入力不要です。

表示される文言は、システムで設定された言語（`LC_ALL`、`LC_MESSAGES`、`LANG`）に従います。**Jump to message** など、ターミナル自体の文言は英語です。

#### 制限

- 120 列以下では、ターミナルはサイドバーを隠し、グリッドも一緒に隠れます。**Ctrl+X** に続けて **B** を押すと表示されます。ターミナルはこの選択を `cli.json` に保存し、ウィンドウを広げても、すべてのセッションでその状態を保ちます。変えるには同じキーを押します。サイドバーが隠れていても `/wp 7` と `/wp-mark 7` は使えます。
- 添付ファイルだけのメッセージには移動できません。そのマスをクリックすると、代わりにターミナルの **Jump to message** が開き、短い通知が表示されます。正しいメッセージにたどり着けると確信できないときも、Waypoints は同じようにします。
- **↩** が知っているのは Waypoints でのジャンプだけで、手動でスクロールした位置は知りません。
- ターミナルで付けたマークは、ターミナルが動いているコンピューターに保存され、OpenCode Desktop のマークとは別です。片方でマークを付けたマスは、もう片方ではマーク付きになりません。
- プレビュー、マークの名前、**もう一度使う**、応答の下の番号と時刻、読んでいるメッセージの強調表示はありません。
- ターミナルでは OpenCode 2.6.6 以降が必要です。
- Waypoints が `opencode.json` にあれば、ターミナルもそれを読み込みます。更新でターミナル用の部分が加わったときも同じで、事前の確認はありません。ターミナルにはプラグインの同意ダイアログがないためです。**Waypoints: グリッドの表示/非表示** でグリッドを隠せます。

Linux 上の OpenCode 2.6.7 のターミナルで確認しました。ターミナルは使い捨てのプロファイルで画面なしで動かし、サンプルセッションには偽のモデルが応答しました。対象は、2 件、30 件、230 件のメッセージがあるセッションのグリッド、先頭付近・中ほど・末尾でのクリックと `/wp`、開いたばかりのターミナルでの最初のジャンプ（markdown の応答と圧縮の要約があるセッション）、ジャンプ直後に開いたコマンドパレット（開いたまま）、コマンドパレットから選んだジャンプ、添付ファイル 1 つだけのメッセージ、右クリックと `/wp-mark` で付けて再起動後も残るマーク、**★**、**↩**、圧縮と日付の線、幅の狭いターミナルと高さの低いターミナル、サブエージェントのセッション、キュー内のメッセージ、`opencode.json` と `cli.json` に書いた Waypoints、使い捨てのローカル npm レジストリからのインストール、どちらかのファイルに書いたローカルコピー（ZIP またはクローンしたリポジトリ）、スペイン語の文言、どのセッションも変わらないことです。バージョン 0.6.0 は npm と GitHub のタグの両方からもインストールし、グリッド、クリックでのジャンプ、**Waypoints: 診断** を確認しました。npm からのものは `opencode plugin remove` も試しています。クリックとキー操作はシミュレーションです。未確認：Windows、macOS、実際のモデル、別のコンピューター上のサーバー、既定以外のテーマ。

</details>

## プロジェクト

[変更履歴](CHANGELOG.md) · [リリース](https://github.com/itsfinidi/opencode-waypoints/releases) · [Issues](https://github.com/itsfinidi/opencode-waypoints/issues/new/choose) · [Discussions](https://github.com/itsfinidi/opencode-waypoints/discussions) · [コントリビュート](CONTRIBUTING.md) · [セキュリティ](SECURITY.md) · [MIT ライセンス](LICENSE)

[![貢献者](https://contrib.rocks/image?repo=itsfinidi/opencode-waypoints)](https://github.com/itsfinidi/opencode-waypoints/graphs/contributors)

<details>
<summary><strong>アクティビティ</strong></summary>

[コミット](https://github.com/itsfinidi/opencode-waypoints/commits/main/) · [Pulse](https://github.com/itsfinidi/opencode-waypoints/pulse) · [★](https://github.com/itsfinidi/opencode-waypoints/stargazers)

[![Star History](https://api.star-history.com/svg?repos=itsfinidi/opencode-waypoints&type=Date)](https://star-history.com/#itsfinidi/opencode-waypoints&Date)

</details>
