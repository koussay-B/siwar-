import { defineStore } from 'pinia'
import { ref } from 'vue'

// Store UI minimal pour les etats purement visuels partages.
// Ici, il garde l'ouverture/fermeture de la sidebar.
export const useUiStore = defineStore('ui', () => {
  // true = sidebar ouverte par defaut.
  const sidebarOpen = ref(true)

  // Tout ce qui est retourne est accessible via useUiStore().
  return { sidebarOpen }
})
