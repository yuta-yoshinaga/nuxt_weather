/**
 * リンクに使える HTTP(S) URL かを確認し、`javascript:` などは拒否します。
 * @param value - 確認する URL 文字列。
 */
export const isHttpUrl = (value: string): boolean => {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}
