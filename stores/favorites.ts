import { defineStore } from 'pinia'
import { findCity } from '@/utils/city'
import { loadFavorites, MAX_FAVORITES, saveFavorites } from '@/utils/favorites'

/** 保存した地域の一覧と追加・削除操作を管理します。 */
export const useFavoritesStore = defineStore('favorites', {
  state: () => ({
    /** 登録した地域の ID。登録した順に並びます。起動時はストレージから読み込みます。 */
    ids: loadFavorites()
  }),
  actions: {
    /**
     * 地域を登録して保存します。未対応の ID、登録済み、上限のときは何もしません。
     * @param id - お気に入りにする地域 ID。
     */
    add (id: string) {
      if (!findCity(id) || this.ids.includes(id) || this.ids.length >= MAX_FAVORITES) { return }
      this.ids.push(id)
      saveFavorites(this.ids)
    },
    /**
     * 登録を外して保存します。登録されていなければ何もしません。
     * @param id - 削除する地域 ID。
     */
    remove (id: string) {
      const index = this.ids.indexOf(id)
      if (index < 0) { return }
      this.ids.splice(index, 1)
      saveFavorites(this.ids)
    }
  }
})
