/* 学習リマインドの お知らせを あつかいます（アプリ版だけ）。
 *
 * このファイルは www/ にだけ コピーされ、GitHub Pages の Web版には
 * 入りません（scripts/copy-www.js が コピーと 読みこみを 行います）。
 * ads.js と 同じ しくみです。
 *
 * index.html 側は 置き場所の 空の div を 1つ 出すだけです。
 *   <div id="eiken-remind-slot"></div>
 * このファイルが 無ければ その div は 空のまま なので、
 * Web版の 見た目は 何も 変わりません。
 */
(function () {
  "use strict";

  // ===== 設定 =====================================================

  // 置き場所。index.html の ホーム画面（初期化ボタンの 手前）にある
  var SLOT_ID = "eiken-remind-slot";

  // 保存キー。本体の 進捗(eikenP2v1)とは 分けます。壊さないためです。
  var KEY = "eikenP2_remind";

  // お知らせの 番号。1つしか 使わないので 固定です。
  var NOTIF_ID = 1001;

  // 通知チャンネル。端末の 設定画面に この名前で 出ます。
  var CHANNEL_ID = "study-reminder";

  // はじめて オンに した ときの 時刻
  var DEFAULT_TIME = "20:00";

  // 見た目。index.html の 配色に そろえます
  var CARD = "#FFFFFF",
    LINE = "#EAE2CE",
    INK = "#33302A",
    SUB = "#8B8577",
    GOLD = "#F59E0B",
    CARD2 = "#FFF3DB";

  // ===== ここから 実装 =============================================
  var C = window.Capacitor;
  if (!C || !C.isNativePlatform || !C.isNativePlatform()) return; // Web版は 何も しない
  var LN = C.Plugins && C.Plugins.LocalNotifications;
  if (!LN) return;

  function log() {
    var a = ["[remind]"].concat([].slice.call(arguments));
    console.log.apply(console, a);
  }

  // ---- 保存 ------------------------------------------------------
  function load() {
    try {
      var v = JSON.parse(localStorage.getItem(KEY) || "{}");
      return {
        on: v.on === true,
        time:
          typeof v.time === "string" && /^\d\d:\d\d$/.test(v.time)
            ? v.time
            : DEFAULT_TIME,
      };
    } catch (e) {
      return { on: false, time: DEFAULT_TIME };
    }
  }

  function save(s) {
    try {
      localStorage.setItem(KEY, JSON.stringify(s));
    } catch (e) {
      /* 保存できなくても その場では 動きます */
    }
  }

  var state = load();

  // ---- 通知そのもの ----------------------------------------------
  LN.createChannel({
    id: CHANNEL_ID,
    name: "学習リマインド",
    description: "毎日の学習のお知らせ",
    importance: 3, // 音は 鳴るが 画面には 割りこまない
    visibility: 1,
  }).catch(function (e) {
    log("チャンネルを作れませんでした:", e && e.message ? e.message : e);
  });

  /* 通知の 許可を たずねます。すでに 許可ずみなら たずねません。
   * Android 13 以降は 許可が 要ります。 */
  function ensurePermission() {
    return LN.checkPermissions()
      .then(function (r) {
        if (r && r.display === "granted") return true;
        if (r && r.display === "denied") return false; // もう 拒否ずみ
        return LN.requestPermissions().then(function (r2) {
          return !!(r2 && r2.display === "granted");
        });
      })
      .catch(function (e) {
        log("許可の確認に失敗:", e && e.message ? e.message : e);
        return false;
      });
  }

  function cancelAll() {
    return LN.cancel({ notifications: [{ id: NOTIF_ID }] }).catch(function () {
      /* もともと 無ければ それでよい */
    });
  }

  /* 毎日 同じ 時刻に くり返します。
   * on:{hour,minute} を 使うと、鳴った あと プラグインが
   * 次の 日の ぶんを 入れなおして くれます。 */
  function schedule(time) {
    var p = time.split(":");
    var hour = parseInt(p[0], 10);
    var minute = parseInt(p[1], 10);
    return cancelAll().then(function () {
      return LN.schedule({
        notifications: [
          {
            id: NOTIF_ID,
            title: "反復トレ",
            body: "今日のぶんをやりましょう。5分でも積み上がります。",
            channelId: CHANNEL_ID,
            smallIcon: "ic_stat_remind",
            schedule: {
              on: { hour: hour, minute: minute },
              allowWhileIdle: true,
            },
          },
        ],
      });
    });
  }

  // ---- 見た目 ----------------------------------------------------
  var els = null; // {btn, timeRow, input, note}

  /* 見た目は トグルスイッチ。
   *
   * 「オン」「オフ」と 書いた ボタンは、いまの 状態なのか
   * 押した あとの 結果なのかが 読み手に よって 分かれます。
   * スイッチなら 色と つまみの 位置で 状態が 決まるので、
   * 文字で 言いなおす 必要が ありません。
   * 見出しも「毎日のお知らせ」という 名前だけに して、
   * ON / OFF の 語は どこにも 入れません。
   *
   * オンのときは 説明文を 隠します。時刻は 入力欄が 示しているので、
   * 「毎日 20:59 に お知らせします」と 重ねて 書くと くどくなります。 */
  function paint() {
    if (!els) return;
    els.sw.style.background = state.on ? GOLD : LINE;
    els.sw.setAttribute("aria-checked", state.on ? "true" : "false");
    els.knob.style.left = state.on ? "23px" : "3px";
    els.timeRow.style.display = state.on ? "flex" : "none";
    els.input.value = state.time;
    els.note.style.display = state.on ? "none" : "block";
    els.note.textContent = "決めた時刻に、学習のお知らせを出します。";
  }

  /* うまくいかなかった ときの 案内。オンのときは 隠している 場所なので、
   * 出すときは 表示に 戻します。 */
  function say(msg) {
    if (!els) return;
    els.note.style.display = "block";
    els.note.textContent = msg;
  }

  function turnOn() {
    ensurePermission().then(function (ok) {
      if (!ok) {
        state.on = false;
        save(state);
        paint();
        say("端末の設定で「反復トレ」の通知を許可すると使えます。");
        return;
      }
      schedule(state.time)
        .then(function () {
          state.on = true;
          save(state);
          paint();
          log("お知らせを入れました", state.time);
        })
        .catch(function (e) {
          state.on = false;
          save(state);
          paint();
          say("お知らせを設定できませんでした。時間をおいて試してください。");
          log("設定に失敗:", e && e.message ? e.message : e);
        });
    });
  }

  function turnOff() {
    state.on = false;
    save(state);
    paint();
    cancelAll().then(function () {
      log("お知らせを消しました");
    });
  }

  function build(slot) {
    var card = document.createElement("div");
    card.setAttribute(
      "style",
      [
        "background:" + CARD,
        "border:1px solid " + LINE,
        "border-radius:16px",
        "padding:18px",
        "box-shadow:0 2px 10px rgba(80,60,20,.06)",
        "margin-top:18px",
        "color:" + INK,
        "box-sizing:border-box",
      ].join(";")
    );

    var head = document.createElement("div");
    head.setAttribute(
      "style",
      "display:flex;align-items:center;justify-content:space-between;gap:10px;"
    );

    var title = document.createElement("div");
    title.textContent = "\u23F0 毎日のお知らせ";
    title.setAttribute("style", "font-size:17px;font-weight:700;");

    // トグルスイッチ。index.html の 効果音の スイッチと 同じ 寸法。
    var sw = document.createElement("button");
    sw.setAttribute("role", "switch");
    sw.setAttribute("aria-label", "毎日のお知らせ");
    sw.setAttribute(
      "style",
      [
        "position:relative",
        "width:44px",
        "height:24px",
        "border:none",
        "border-radius:12px",
        "padding:0",
        "cursor:pointer",
        "flex:0 0 auto",
        "transition:background .2s",
      ].join(";")
    );
    var knob = document.createElement("span");
    knob.setAttribute(
      "style",
      [
        "position:absolute",
        "top:3px",
        "width:18px",
        "height:18px",
        "border-radius:9px",
        "background:#fff",
        "box-shadow:0 1px 3px rgba(0,0,0,.25)",
        "transition:left .2s",
      ].join(";")
    );
    sw.appendChild(knob);
    sw.onclick = function () {
      if (state.on) turnOff();
      else turnOn();
    };

    var note = document.createElement("div");
    note.setAttribute(
      "style",
      "font-size:14px;line-height:1.7;color:" + SUB + ";margin-top:8px;"
    );

    var timeRow = document.createElement("div");
    timeRow.setAttribute(
      "style",
      "display:flex;align-items:center;gap:10px;margin-top:12px;"
    );

    var timeLabel = document.createElement("span");
    timeLabel.textContent = "時刻";
    timeLabel.setAttribute("style", "font-size:15px;color:" + SUB + ";");

    var input = document.createElement("input");
    input.type = "time";
    input.setAttribute(
      "style",
      [
        "border:1px solid " + LINE,
        "border-radius:10px",
        "padding:7px 10px",
        "font-size:16px",
        "font-family:inherit",
        "background:" + CARD2,
        "color:" + INK,
      ].join(";")
    );
    input.onchange = function () {
      if (!/^\d\d:\d\d$/.test(input.value)) return;
      state.time = input.value;
      save(state);
      if (state.on) {
        schedule(state.time).then(function () {
          paint();
        });
      } else {
        paint();
      }
    };

    head.appendChild(title);
    head.appendChild(sw);
    timeRow.appendChild(timeLabel);
    timeRow.appendChild(input);
    card.appendChild(head);
    card.appendChild(note);
    card.appendChild(timeRow);
    slot.appendChild(card);

    els = { sw: sw, knob: knob, timeRow: timeRow, input: input, note: note };
    paint();
  }

  /* ホーム画面を 出たり 入ったり すると React が この div を
   * 作りなおすので、空に なっていたら 入れなおします。 */
  function attach() {
    var slot = document.getElementById(SLOT_ID);
    if (!slot || slot.firstChild) return;
    els = null;
    build(slot);
  }

  new MutationObserver(attach).observe(document.documentElement, {
    childList: true,
    subtree: true,
  });
  attach();

  /* アプリを 開いた ときに 入れなおします。
   * 通知を あとから 拒否された ばあいや、
   * 端末の 再起動で 予約が 消えた ばあいの ためです。 */
  if (state.on) {
    ensurePermission().then(function (ok) {
      if (!ok) {
        state.on = false;
        save(state);
        paint();
        return;
      }
      schedule(state.time).catch(function (e) {
        log("入れなおしに失敗:", e && e.message ? e.message : e);
      });
    });
  }
})();
