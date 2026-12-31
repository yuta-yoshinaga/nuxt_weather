# nuxt_weather
Nuxt.jsで作成した天気予報取得アプリ

## Description

- 天気予報情報を外部APIから取得して画面に表示させる。
- 4 日目以降の天気、気温、降水確率を、気象庁の週間予報から表示する。
- 天気予報を取得する都道府県、地域を選択して取得ボタンを押すと外部APIを呼び出して取得する。
- 天気予報を取得する都道府県をプルダウンメニューから選択したら地域プルダウンメニューの内容を都道府県配下の地域に置き換え、未選択状態にする。
- 取得ボタンは都道府県、地域が未選択中には押せないようにする。
- 取得ボタンは外部API呼び出し中はローディング表示を行い、取得が終わるまではボタンを押せないようにする。
- 外部API呼び出しに失敗した場合はエラーメッセージを画面に表示させる。
- ホーム画面に置いて起動できる。オフラインでは使えない。
- 取得ボタンで取得に成功した地域をブラウザに保存し、次回の初期表示に利用する。
- 地域と日付を URL で共有できる。
- 詳細画面から前日・翌日の予報へ移動できる。
- 表示中の地域と日付を共有できる。
- よく見る地域を 10 件まで登録し、押すだけで切り替えられる。登録はブラウザに保存する。
- 現在地から近い地域を選べる。位置情報はブラウザの中だけで使い、保存も送信もしない。

## Notes

[tsukumijima](https://github.com/tsukumijima)さんの[天気予報 API（livedoor 天気互換）](https://weather.tsukumijima.net/)を利用させていただきました。
2020年夏に突然サービスが終了してしまった「livedoor 天気」というサービスの互換APIを提供してくださっています。
この API を使うアプリを作る方は、事前に上記ページの注意事項を確認してください。

※[tsukumijima](https://github.com/tsukumijima)さん 便利なAPIを無料で公開していただき誠にありがとうございます。

地域の位置は、気象庁ホームページの[地域気象観測所の表](https://www.jma.go.jp/bosai/amedas/const/amedastable.json)と[予報区域の表](https://www.jma.go.jp/bosai/forecast/const/forecast_area.json)を加工して作成しました。
週間予報は、気象庁ホームページの[週間天気予報](https://www.jma.go.jp/bosai/forecast/)を加工して作成しました。

## Usage
### Install
Node.js は `.node-version` の版、npm は 11 が必要です。

```sh
git clone https://github.com/yuta-yoshinaga/nuxt_weather.git
cd nuxt_weather
npm ci
npm run dev
```

ブラウザで `http://localhost:3000` を開きます。

### Build
`npm run build` で `.output/public` に静的ファイルが生成されます。`npm run e2e` でブラウザ試験を実行できます。

### Deploy
- 静的配信の本番: https://nuxt-weather-static.onrender.com/ (`master`)
- 移行先として並行稼働中 (Cloudflare Workers): https://nuxt-weather.yuta-yoshinaga.workers.dev/ (`master`)
- API ドキュメント: https://yuta-yoshinaga.github.io/nuxt_weather/ (`develop`)

## Contribution
1. Fork it
2. Create your feature branch
3. Commit your changes
4. Push to the branch
5. Create new Pull Request

## License
[MIT](LICENSE)
