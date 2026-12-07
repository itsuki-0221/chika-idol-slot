# 地下アイドルスロット

0歳から回すだけで、地下アイドルの一生が数分で終わるスマホ向けブラウザゲームです。
HTML・CSS・JavaScript だけで動きます（組み立ての作業は要りません）。

## 公開のしかた（GitHub Pages）

1. このフォルダの中身を、そのままリポジトリの一番上に置く
2. 公開 URL が変わる時は、`index.html` の `<head>` の中の URL（`og:url`・`og:image` など）を置き換える
3. Settings → Pages → Deploy from a branch → `main`・`/ (root)` を選ぶ
4. 開いた URL をスマホで1回遊び、最後の結果まで出るか確かめる

## 手元で見る

```
python3 -m http.server 8000
```

ブラウザで `http://localhost:8000/` を開く。

## 直したい時に触る場所

| 直したい物 | ファイル |
|---|---|
| 広告（出す・止める・リンク・文） | `js/ads.js` の一番上の `ADS`（`enabled: false` で全部止まる） |
| 企業様募集の看板の文・連絡先 | `js/ads.js` の `BIZ` |
| 結果のチェキの大きさ・位置 | `js/result.js` の「寸法の表」 |
| 結末の絵 | `assets/ending/`（同じ名前で差し替える） |
| X に出る画像 | `assets/ogp.png`（1200×630） |

広告には「PR」の表示が自動で付きます。消さないでください。

制作：[@fukusosu_world](https://x.com/fukusosu_world)
