/** 週間予報の 1 日分を画面で表示する値です。 */
export type WeeklyDay = {
  /** 予報日。 */
  date: string
  /** 天気の表示文言。気象庁コードに対応する表示がないときは null です。 */
  telop: string | null
  /** 気象庁アイコンの URL。対応する天気コードがないときは null です。 */
  iconUrl: string | null
  /** 降水確率。元データの値が欠けているか空文字のときは null です。 */
  pop: string | null
  /** 代表観測所の最低気温。日付に対応する値がないか空文字のときは null です。 */
  min: string | null
  /** 代表観測所の最高気温。日付に対応する値がないか空文字のときは null です。 */
  max: string | null
  /** 予報の信頼度。元データの値が欠けているか空文字のときは null です。 */
  reliability: string | null
}

/** 地域名、発表日時、日ごとの週間予報です。 */
export type WeeklyForecast = {
  /** 予報区域名。 */
  areaName: string
  /** 気温の予報に使う代表観測所名。該当する観測所がないときは null です。 */
  stationName: string | null
  /** 発表日時。元データに値がないか文字列でないときは空文字です。 */
  reportDatetime: string
  /** 日別予報。 */
  days: WeeklyDay[]
}
