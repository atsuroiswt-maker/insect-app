# 昆虫採集管理アプリ（第1段階：ほしい虫リスト）

HTML / CSS / JavaScript だけで動くPWAです。ビルドや追加のインストールは不要です。

## スマートフォンで使う

HTTPSのサーバーに、このフォルダの中身をそのまま置きます。GitHub Pages の場合：

1. GitHubで新しいリポジトリを作り、このフォルダの中身をすべてアップロードする（`index.html` が一番上の階層に来るようにする）
2. リポジトリの Settings → Pages で、公開元に「Deploy from a branch」、ブランチに `main` / `(root)` を選ぶ
3. 表示されたURLをスマートフォンで開く
4. ホーム画面に追加する
   - iPhone：Safariの共有ボタン →「ホーム画面に追加」
   - Android：Chromeのメニュー →「ホーム画面に追加」

- リポジトリを公開にすると、コードと初期の15件の和名は誰でも見られます。アプリで入力した内容は端末内にだけ保存され、サーバーには送られません。
- 保存データはURLごとに分かれます。置き場所を変えるときは、先に「データ管理」で書き出し、移転先で読み込んでください。
- iPhoneではSafariとホーム画面のアプリで保存場所が別になります。ホーム画面に追加してから入力を始めてください。

## パソコンで試す

このフォルダで `python3 -m http.server 8000` を実行し、`http://localhost:8000/` を開きます。
`index.html` を直接ダブルクリックしても動きません。

## ファイル構成

```
index.html / manifest.json / sw.js
css/style.css
icons/                     仮のアイコン（同じ名前・サイズで差し替え可）
js/
  app.js                   起動、画面の一覧、下部メニュー
  pwa.js                   オフライン対応の登録、更新の案内、ホーム画面への追加
  core/                    機能をまたいで使う処理
    db.js                  IndexedDBと版の移行
    router.js              画面の切り替え
    ui.js / dom.js         共通部品
  features/
    insects/               昆虫（ほかの機能は index.js から読み込む）
      constants.js         分類・状況・優先度・月の定義
      model.js             データの形
      seed.js              初期の15件
      repository.js        読み書き
      query.js             検索・絞り込み・並び替え
      *-view.js            一覧・詳細・登録編集の画面
    home/ calendar/ data/  ホーム・月別カレンダー・データ管理
```

## 機能を追加するとき

1. `js/core/db.js` の `MIGRATIONS` の末尾に、新しい保存場所を作る関数を足す（既存の関数は変更しない）
2. `js/features/` に機能のフォルダを作る
3. `js/app.js` の `routes`（必要なら `TABS`）に画面を足す
4. `js/features/data/backup.js` の `SECTIONS` に足し、書き出しの対象に含める
5. `sw.js` の `SHELL` に新しいファイルを足し、`VERSION` を上げる

昆虫は変わらない `id` を持ちます。採集記録や標本には `insectId` を持たせて参照します。
昆虫と樹木は多対多なので、`insectId` と `treeId` を組にした保存場所を別に作る想定です。
自由入力の「寄主植物」は、そのまま残して併用できます。

## 更新するとき

ファイルを変えたら、必ず `sw.js` の `VERSION` を上げてください。上げないと、スマートフォンに古い画面が残ります。
