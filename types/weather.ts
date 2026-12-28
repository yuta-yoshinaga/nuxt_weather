/** 天気予報 API (livedoor 天気互換) https://weather.tsukumijima.net の `/api/forecast` 応答です。 */
export interface WeatherData {
  /** 予報の発表日時 (ISO 8601)。 */
  publicTime: string
  /** {@link publicTime} と同じ日時の `YYYY/MM/DD hh:mm:ss` 形式。 */
  publicTimeFormatted: string
  /** 予報を発表した気象台。 */
  publishingOffice: string
  /** 見出し (例: 福岡県 久留米 の天気)。 */
  title: string
  /** 気象庁の該当地域の予報ページ。 */
  link: string
  /** 発表時刻と天気概況文。 */
  description: {
    /** 概況の発表時刻。 */
    publicTime: string
    /** 発表時刻の `YYYY/MM/DD hh:mm:ss` 形式。 */
    publicTimeFormatted: string
    /** 概況の見出しだけ。 */
    headlineText: string
    /** 概況の本文だけ。 */
    bodyText: string
    /** 見出しと本文を合わせた概況文。 */
    text: string
  }
  /** 予報日ごとの天気。 */
  forecasts: Array<{
    /** 予報日。 */
    date: string
    /** 今日・明日・明後日のいずれか。 */
    dateLabel: string
    /** 晴れ、曇りなどの天気。気象庁に該当日のデータがない場合は null です。 */
    telop: string | null
    /** 詳しい天気。0 時から 5 時までの間に取得した応答では、明後日の分は各項目が null です (週間予報に無いため)。 */
    detail: {
      /** 詳しい天気。値がないときは null です。 */
      weather: string | null
      /** 風の強さ。値がないときは null です。 */
      wind: string | null
      /** 波の高さ。海に面していない地域では null です。 */
      wave: string | null
    }
    /** 最高気温と最低気温。 */
    temperature: {
      /** 最低気温。 */
      min: {
        /** 摂氏。値がないときは null です。 */
        celsius: string | null
        /** 華氏。値がないときは null です。 */
        fahrenheit: string | null
      }
      /** 最高気温。 */
      max: {
        /** 摂氏。値がないときは null です。 */
        celsius: string | null
        /** 華氏。値がないときは null です。 */
        fahrenheit: string | null
      }
    }
    /** 時間帯別の降水確率。週間予報から取得した日は全時間帯が同じ値です。 */
    chanceOfRain: {
      /** 0 時から 6 時まで。過ぎた時間帯は `--%` です。 */
      T00_06: string
      /** 6 時から 12 時まで。過ぎた時間帯は `--%` です。 */
      T06_12: string
      /** 12 時から 18 時まで。過ぎた時間帯は `--%` です。 */
      T12_18: string
      /** 18 時から 24 時まで。過ぎた時間帯は `--%` です。 */
      T18_24: string
    }
    /** 天気アイコン。 */
    image: {
      /** 天気。 */
      title: string
      /** SVG 画像の URL。気象庁に該当日のデータがない場合は null です。 */
      url: string | null
      /** 画像の幅。 */
      width: number
      /** 画像の高さ。 */
      height: number
    }
  }>
  /** 予報地域の名称。 */
  location: {
    /** 地方名。 */
    area: string
    /** 都道府県名。 */
    prefecture: string
    /** 一次細分区域名 (例: 北九州地方)。 */
    district: string
    /** 地域名 (観測所名)。 */
    city: string
  }
  /** 著作権とデータ配信元の情報。 */
  copyright: {
    /** 著作権の文言。 */
    title: string
    /** 天気予報 API の URL。 */
    link: string
    /** 天気予報 API のアイコン。 */
    image: {
      /** アイコンのタイトル。 */
      title: string
      /** アイコンのリンク先。 */
      link: string
      /** アイコン画像の URL。 */
      url: string
      /** 画像の幅。 */
      width: number
      /** 画像の高さ。 */
      height: number
    }
    /** 気象データの配信元。 */
    provider: Array<{
      /** 配信元のリンク。 */
      link: string
      /** 配信元名。 */
      name: string
      /** 配信元についての注記。 */
      note: string
    }>
  }
}
