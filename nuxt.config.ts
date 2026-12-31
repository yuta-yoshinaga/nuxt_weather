export default defineNuxtConfig({
  // 公開中のサイトがどのコミットのものか、/_nuxt/builds/latest.json で確かめられるようにする
  buildId: process.env.WORKERS_CI_COMMIT_SHA || process.env.RENDER_GIT_COMMIT || undefined,

  // モジュールの設定
  modules: [
    '@pinia/nuxt'
  ],

  // SPAモードの設定
  ssr: false,

  // 開発ツールを有効化
  devtools: { enabled: true },

  // アプリケーションの head タグ設定
  app: {
    head: {
      htmlAttrs: { lang: 'ja' },
      title: '天気予報',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'description', content: '都道府県と地域を選んで天気予報を確認できます。' },
        { name: 'theme-color', content: '#ffffff', media: '(prefers-color-scheme: light)' },
        { name: 'theme-color', content: '#14161a', media: '(prefers-color-scheme: dark)' }
      ],
      link: [
        { rel: 'icon', type: 'image/x-icon', href: '/favicon.ico' },
        { rel: 'manifest', href: '/manifest.webmanifest' },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
        { rel: 'icon', type: 'image/svg+xml', href: '/icon.svg' }
      ],
      noscript: [{ textContent: '天気予報を見るには JavaScript を有効にしてください。', tagPosition: 'bodyClose' }]
    }
  },

  // CSS の設定
  css: ['@/assets/sass/bulma.scss', '@/assets/sass/style.scss'],
  spaLoadingTemplate: 'spa-loading-template.html',

  // APIプロキシや環境変数の設定 (必要に応じて)
  runtimeConfig: {
    public: {
      weatherApiBaseUrl: 'https://weather.tsukumijima.net',
      jmaBaseUrl: 'https://www.jma.go.jp'
    }
  },

  // Cloudflare のビルド環境では Nitro が専用の出力に切り替わり、_headers に規則を足して
  // latest.json まで長期 cache にするため、静的出力に固定する
  nitro: { preset: 'static' },

  // Bulma の中の非推奨警告だけを止める。自分の Sass の警告は残る。
  vite: { css: { preprocessorOptions: { scss: { quietDeps: true } } } }
})
