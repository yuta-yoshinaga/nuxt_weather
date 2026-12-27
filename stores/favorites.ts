import { defineStore } from 'pinia'
import { findCity } from '@/utils/city'
import { loadFavorites, MAX_FAVORITES, saveFavorites } from '@/utils/favorites'

export const useFavoritesStore = defineStore('favorites', {
  state: () => ({ ids: loadFavorites() }),
  actions: {
    add (id: string) {
      if (!findCity(id) || this.ids.includes(id) || this.ids.length >= MAX_FAVORITES) { return }
      this.ids.push(id)
      saveFavorites(this.ids)
    },
    remove (id: string) {
      const index = this.ids.indexOf(id)
      if (index < 0) { return }
      this.ids.splice(index, 1)
      saveFavorites(this.ids)
    }
  }
})
