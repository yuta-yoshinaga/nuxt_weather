/**
 * リンクに使える HTTP(S) URL かを確認し、`javascript:` などは拒否します。
 * @param value - 確認する URL 文字列。null は URL ではありません。
 */
export const isHttpUrl = (value: string | null): boolean => {
  if (value === null) { return false }
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}
