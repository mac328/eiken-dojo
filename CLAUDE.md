# 英検準2級「反復道場」

英検準2級の合格を目指す学習アプリ。単一HTMLのWebアプリと、
それを Capacitor でラップした Android アプリの2本立て。どちらも公開ずみ。

## 現在の状態（Web版・アプリ版とも公開中）

- Web版: GitHub Pages `https://mac328.github.io/eiken-dojo/`（リポジトリ `mac328/eiken-dojo`）
- アプリ版: Google Play `https://play.google.com/store/apps/details?id=com.mac328.eikendojo`
  （2026-08-30 に審査通過・製品版100%配信・日本のみ）
- 収録: 732問（単語300・熟語90・文法75・会話文60・会話リスニング80・英作文50・長文45・面接カード32枚）
- 音声: `audio/` に mp3 2078本（約27.6MB）
- 進捗保存: ブラウザの localStorage（キー `eikenP2v1`）

## ファイル構成

```
eiken-dojo/
├── index.html                    アプリ本体（React・全問題データ・アイコンを内包）
├── audio/                        mp3 2078本
├── privacy.html                  プライバシーポリシー（Web版と共通）
├── data/audio_manifest.json      音声生成の中間ファイル
├── docs/store_listing.md         ストア掲載文の原本
├── native/                       アプリ版だけに入るコード（Web版には入らない）
│   ├── ads.js                    AdMob（インタースティシャル・リワード）
│   └── remind.js                 学習リマインドの通知
├── scripts/copy-www.js           ルート → www/ のコピーと native/ の差しこみ
├── android/                      Capacitor が生成した Android プロジェクト
├── www/                          生成物（.gitignore 済み。コミットしない）
└── tools/
    ├── build_audio_manifest.py   index.html から英文を抽出しマニフェスト生成
    ├── make_audio.py             マニフェストから mp3 を生成（edge-tts）
    ├── check_pronunciation.py    発音の自動点検（faster-whisper）
    ├── try_pron.py / try_voices.py / export_word_audio.py   発音調査用
    └── purge_for_voice.py        声を変えたとき用の削除
```

## index.html の扱い（重要）

esbuild で圧縮済みの巨大な1行を含む。**手で編集しない。**
変更するときは Python か Node のスクリプトで文字列置換・配列再生成を行う。

データ配列の変数名（すべて `<script>` 内）:

| 変数 | 内容 | id接頭辞 | 件数 |
|---|---|---|---|
| `Ot` | 単語・熟語 | w | 390 |
| `xd` | 覚え方ヒント（語→解説のマップ） | — | 390 |
| `_d` | 文法・空所 | c | 75 |
| `Td` | 会話文 | d | 60 |
| `Nd` | 会話リスニング | l | 80 |
| `zd` | 英作文の型 | t | 50 |
| `Yp` / `Vr` | 長文の本文 / 設問 | r | 15本 / 45問 |
| `Lr` | 面接カード | i | 32 |

- 日本語は `\uXXXX` 形式でエスケープされている。追加時も同形式にすること。
  **16進の A〜F は大文字**。ファイル内 37,465 個すべてが大文字で、
  小文字は 1 つもない。小文字のエスケープを組み立てて検索すると
  1 件も見つからないので注意（「面接」「習得」などで実際にはまった）
- オブジェクトのキーは**引用符なし**（`{lines:[...],sp:[...]}`）。
  `JSON.stringify` で書き戻すと `build_audio_manifest.py` が英文を拾えなくなる
- 編集後は必ず `<script>` を抽出して `node --check` で構文検証する
- 動作確認は jsdom（`npm install jsdom`）でヘッドレス実行できる

## 音声システム

- ファイル名 = 英文のハッシュ値（`Au()` 関数。JS と Python に同一実装）
- 会話リスニングのみ「話者記号|本文」をハッシュ対象にする（例 `K|I'm home, Mom.`）
- 声: 文は `en-US-JennyNeural`、会話は M=Guy / F=Jenny / K=Ana（-20Hz）
- 単語は Jenny。ただし Jenny が語頭の v を弱く読むため、
  v で始まる6語と `cause` のみ `en-US-MichelleNeural`（`make_audio.py` の `VOICE_FOR`）
- **手順を守ること**: `build_audio_manifest.py` → `make_audio.py` の順。
  マニフェストに無い mp3 は `make_audio.py` が自動削除する。
  マニフェスト生成時の合計が 2078 前後でなければ、そこで止める

## これからやること（Androidアプリ化）

1. ~~Capacitor でラップして Android アプリにする~~（済: Capacitor 8.5.0）
2. ~~AdMob で広告を表示する~~（済: インタースティシャル＋リワード）
3. ~~プライバシーポリシー~~（済: https://mac328.github.io/eiken-dojo/privacy.html ）
4. ~~署名鍵とリリース用AAB~~（済）
5. ~~ストア掲載文・スクリーンショット・フィーチャーグラフィック~~（済）
6. ~~Play Console への入力~~（済: データセーフティ・レーティング・配信国＝日本のみ）
7. ~~内部テスト → 公開~~（済: 2026-08-30 審査通過）
8. ~~ユーザーが時刻を設定できる学習リマインド通知~~（済: `native/remind.js`）

当初やることリストは全部おわった。以降は運用と改善。

- AdMob の承認状況が「準備完了」になるのを待つ（ストアにリンク済み。自動で進む）
- app-ads.txt は未対応。任意なので急がない。やるなら
  Play の掲載情報に「ウェブサイト」を登録し、`https://mac328.github.io/app-ads.txt`
  で読めるようにする（`mac328.github.io` という名前の別リポジトリが要る）

### 公開のしかた

```
npm run build:aab
```

`android/app/build/outputs/bundle/release/app-release.aab` ができる。

**アップロードのたびに `android/app/build.gradle` の `versionCode` を
1つ上げること。** 同じ番号は Play Console が受けつけない。
（1 = 内部テスト初回 / 2 = 文字を大きくした版・初回公開 / 3 = 学習リマインド通知）

初回のあとは、Play Console で「製品版」→「新しいリリースを作成」→
AAB をアップロード → リリースノートを書く → 審査に送信。
2回目以降の審査は初回より早い（数時間〜1日ほど）。

**このコマンドのときだけ、広告が本番用に切りかわる**
（`scripts/copy-www.js` が `www/ads.js` の `DEV` を false にする。
元の `native/ads.js` は true のまま）。
`npm run cap:sync` はテスト広告のまま。手で書きかえる必要はない。

署名は `keystore.properties`（.gitignore 済み）から読む。
鍵は `upload-key.jks`。Play App Signing なので、失っても
Play Console から再発行を申請できる。

**注意**: Gradle の `rootProject` は `android/` を指す。鍵と設定は
リポジトリ直下にあるので、参照するときは 1つ上をたどること。
ここを間違えると、エラーも出ないまま署名なしのAABができる（実際にやった）。

### ストア掲載文

`docs/store_listing.md` が原本。Play Console に貼る文言はここを直してから。
禁止表現の一覧と、数字（732問・音声2078本・覚え方390語）の根拠も
そこに書いてある。

**「全英文に音声つき」とは書けない。** 長文読解の本文には音声が無い
（音声があるのは単語・熟語・会話・選択肢・設問文・模範解答・面接カード）。

### Android プロジェクトの構成（導入済み）

- appId: `com.mac328.eikendojo` / アプリ表示名: `反復トレ`
- webDir は `www/`。`npm run sync:www`（`scripts/copy-www.js`）で
  ルートの `index.html` と `audio/` を `www/` へコピーして生成する
- `www/` は生成物なので `.gitignore` 済み。コミットしない
- ビルド: `npm run cap:sync` → `android/gradlew assembleDebug`
- JDK は Android Studio 同梱の JBR 21 を `JAVA_HOME` に設定して使う
  （PATH 上の JDK 26 は AGP と非互換の可能性があるため使わない）

### 実機で確認済み（Android 12 / A201OP）

- 音声: `audio/` の相対パスはそのまま動く。WebView は `https://localhost/` から
  読み込み、APK 内の `assets/public/audio/` に解決される。mp3 2078本を同梱（APK 33MB）
- 進捗: `localStorage` はアプリを完全終了しても保持される
- Capacitor が WebView 側を自動設定するため、追加の対応は不要
  （`setDomStorageEnabled(true)` と `setMediaPlaybackRequiresUserGesture(false)`）

### やってはいけないこと

**`capacitor.config.json` の `androidScheme` を変更しない。**
localStorage は `https://localhost` というオリジンに紐づいて保存される。
スキームを変えるとオリジンが変わり、**利用者の進捗がすべて消える。**
公開後の変更は特に厳禁。

### 方針

- **Web版を壊さない。** GitHub Pages は今のまま動き続ける必要がある。
  `index.html` と `audio/` はルートに置いたまま、Capacitor の webDir は `www/` とし、
  ビルド前にルートから `www/` へコピーするスクリプトを用意する
- アプリ固有の処理（広告・通知）は、Web版では動かないので
  `Capacitor.isNativePlatform()` で分岐させ、Web版の動作に影響を与えない
- 音声はアプリに同梱する（オフラインで使えるようにする）

### 対象年齢と広告の方針（決定済み）

- **対象年齢は「13歳以上」として申告する。** Families ポリシーの対象外とし、
  13歳未満向けの配信はしない
- 主な利用者は中高生なので、AdMob の広告内容フィルタは厳しめに設定する
- **バナー広告は使わない。** 常時表示は学習の視界を邪魔するため

#### インタースティシャル（全画面）

- **1セット終了などの区切りでのみ出す。** Google もアプリの自然な移行点を
  推奨しており（ゲームのステージ間など）、この置き方は方針に沿う
- 禁止（違反すると配信停止）:
  - アプリの起動時・終了時に出す
  - タップやスワイプのたびに出す
  - 「次へ」ボタンの直前など、誤タップを誘う位置に出す

#### リワード（報酬型）— 面接機能の解放に使う

- **面接は「本来無いもの」と位置づけ、広告を見ると使えるボーナスにする。**
  受験日の設定は1次試験のものであり、面接は1次に受かってからの世界なので、
  他の機能とは性格が異なる
- **1日1回見れば、その日は何度でも面接をやれる。** 1プレイごとの解除はしない
- **通信できないとき・広告の在庫がないときは、解放する。**
  オフラインでも使えることがこのアプリの利点であり、
  広告を出せない側の都合で学習者を締め出さない
- **広告の前に必ず同意画面を出す。** AdMob の規定で、リワード広告は
  利用者がはっきり「はい」を選んだあとでしか配信できない。
  面接ボタンは「面接を始める」ボタンであって「広告に同意する」ボタンでは
  ないので、タップした瞬間に広告を出すのは違反になる

#### 実装のありか（native/ads.js）

広告のコードは `native/ads.js` にまとめてある。
`scripts/copy-www.js` が `www/` にだけコピーして読みこませるので、
**GitHub Pages の Web版には一切入らない**。
`index.html` 側のフックは `window.EikenAds` が無ければ素どおりする。

出しかたの決まり:

- **通算1セット目は広告を出さない**（`eikenP2_sets_done` で判定）。
  入れたばかりの人が最初の体験で「毎回広告が出るのか」と思って
  やめてしまうのを避けるため。2セット目からは通常どおり
- インタースティシャルは**最短3分の間隔**をあける（`MIN_GAP_MS`）。
  1セットは10問なので、続けて解くと出ないことがある。これは仕様
- 面接の解放は**1日1回**（`eikenP2_iv_unlock` に日付を保存）

### リスニング前のお知らせ（index.html 側）

リスニング問題は画面がひらいた直後に音声が自動再生される。
音量がゼロだと何が起きているか分からないまま1問目が終わるので、
モードに入る前に一度だけ確認をはさむ（`window.EikenNotice`）。

- **「音量を上げてください」ではなく「音量を確認してください」**。
  公共の場で音量を上げすぎて迷惑になるのを避けるため
- 広告とは無関係の機能なので `ads.js` ではなく `index.html` に置いた。
  そのため **Web版でも同じお知らせが出る**
- 端末の音量そのものを読む手段は Capacitor の既存プラグインには無い
  （見つかるのは音量ボタンの押下検知のみ）。読みたければ
  自前でネイティブコードを書くことになる

#### 進捗ゲージと面接の関係（対応済み）

面接カード32枚は「合格への道」の分母に**入れない**。
`index.html` の `TT = Rs.length` = 700
（`Rs` は単語・熟語・文法・会話文・会話リスニング・英作文・長文の合計）。

リワード広告で面接を隠すため、分母に入れたままだと
広告を見ない人はゲージが 95.6%（700/732）で頭打ちになり、
「ゲージは身についたかの目安」という設計思想と衝突する。
外したことで受験日・ゲージ・面接の位置づけが1次試験でそろい、
広告を見なくても100%に到達できる。

**ストア掲載文の「732問」はそのままでよい。** 収録数（732）と
ゲージの分母（700）は別のもの。

### 学習リマインド通知（native/remind.js）

利用者が決めた時刻に、毎日1回お知らせを出す。
`@capacitor/local-notifications` を使う。ads.js と同じく
`scripts/copy-www.js` が `www/` にだけコピーするので、
**GitHub Pages の Web版には一切入らない。**

- 既定は**オフ**。利用者が自分でオンにしたときだけ通知する
- 時刻の初期値は 20:00。`<input type="time">` で変えられる
- 保存キーは `eikenP2_remind`（`{on, time}`）。本体の進捗とは分ける
- 通知は1件だけ（id 1001）。`schedule: {on:{hour,minute}}` を使うと
  鳴ったあとプラグインが翌日ぶんを入れなおす
- アプリを開くたびに入れなおす（再起動や権限の取り消しに備えて）

置き場所のしくみ:

- `index.html` はホーム画面に**空の div を1つ出すだけ**
  （`<div id="eiken-remind-slot">`。「学習データを初期化」の手前）
- カードの中身は `remind.js` が素の DOM で作る。React は使わない
- ホーム画面を出入りすると React がその div を作りなおすので、
  `MutationObserver` で空になったら入れなおしている

Android 側:

- 権限（POST_NOTIFICATIONS ほか3つ）はプラグインの
  AndroidManifest.xml が持っており、マージで自動的に入る。
  `android/app/src/main/AndroidManifest.xml` は触っていない
- 通知バーのアイコンは `android/app/src/main/res/drawable/ic_stat_remind.xml`。
  **白1色のシルエットにすること。** 色を付けると白い四角になる
- `SCHEDULE_EXACT_ALARM` もプラグインが宣言する。許可が下りない端末
  （Android 14 以降）では自動的に不正確なアラームに落ちるので動作は変わらない。
  もし Play Console が「正確なアラーム」の申告を求めてきたら、
  アプリ側の manifest に
  `<uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" tools:node="remove" />`
  を足せば外せる（`xmlns:tools` の宣言も要る）

### AdMob のテストデバイス

作者の端末は **AdMob の管理画面**（設定 → テストデバイス）に登録ずみ。
これが効いていると広告に「テスト広告」のバッジが出て、収益に計上されない。

**バッジが出ていなければ本物の広告。** 公開直後、登録した広告IDが
1文字ちがっていたために自分のテストプレイが収益として計上された。
広告IDは端末の 設定 → Google → 広告 で確認でき、コピーできないので
**スクリーンショットを撮って照合する**こと。手打ちは間違える。

コード側の `native/ads.js` の `TEST_DEVICES` は空のまま。
使う場合は logcat に出るハッシュ値を入れる（管理画面に入れる広告IDとは別物）。

## 設計思想

トップの進捗ゲージは「ゴール」ではなく**「今どのくらい身についたかの目安」**。
100%到達を目指して問題数を絞るのは本末転倒で、収録問題数は多いほど指標として正確になる。

## SRS（間隔反復）の仕様

- 間隔: `[1分, 10分, 1日, 3日, 7日, 14日, 30日]`（box 0〜6）
- 保存形式: `srs[問題id] = [box, 次回出題時刻(ms), 到達した最高box]`
- 正解で box+1、不正解で box0。習得判定は box5 以上
- 長文のみセッション内リトライを行わず、3問1組を分割しない

## コミュニケーション

- 日本語で回答する
- 技術的な説明が分かりにくいときは、平易な言葉で言い直す
- 音声の発音の正しさは AI では判定できない。必ず作者の耳で確認してもらう
