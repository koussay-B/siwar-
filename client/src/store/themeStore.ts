import { defineStore } from 'pinia';
import { ref, watchEffect } from 'vue';
import { usePreferredDark } from '@vueuse/core';

// Theme d'interface:
// - light: force le mode clair
// - dark: force le mode sombre
// - system: suit la preference du systeme d'exploitation
export type Theme = 'light' | 'dark' | 'system';

// Store dedie au theme visuel, different du "topicStore" qui gere les themes
// metier des questions.
export const useThemeStore = defineStore('theme', () => {
    // usePreferredDark vient de VueUse et suit la preference OS en temps reel.
    const isPreferredDark = usePreferredDark();

    // Lit localStorage en securisant la valeur.
    // Si la valeur n'est pas supportee, on revient a "system".
    const getInitialTheme = (): Theme => {
        const stored = localStorage.getItem('theme');
        if (stored === 'light' || stored === 'dark' || stored === 'system') {
            return stored as Theme;
        }
        return 'system';
    };

    // Etat du store: theme courant + derniere action recue.
    const state = ref({
        theme: getInitialTheme(),
        lastAction: '',
    });

    // watchEffect se relance automatiquement quand state.value.theme ou
    // isPreferredDark.value change.
    watchEffect(() => {
        const root = window.document.documentElement;

        // Sauvegarde de la preference utilisateur.
        localStorage.setItem('theme', state.value.theme);

        let effectiveTheme = state.value.theme;
        if (state.value.theme === 'system') {
            // En mode system, le theme effectif depend de l'OS.
            effectiveTheme = isPreferredDark.value ? 'dark' : 'light';
        }

        // La classe "dark" sur <html> active les styles dark Tailwind.
        if (effectiveTheme === 'dark') {
            root.classList.add('dark');
        } else {
            root.classList.remove('dark');
        }
    });

    // Fonction de type "dispatch": elle applique des actions nommees.
    // C'est un style inspire de Redux, utile pour centraliser les changements.
    function dispatch(action: { type: string; payload?: any }) {
        state.value.lastAction = action.type;

        switch (action.type) {
            case 'SET_THEME':
                if (['light', 'dark', 'system'].includes(action.payload)) {
                    state.value.theme = action.payload;
                } else {
                    console.warn(`Invalid theme payload: ${action.payload}`);
                }
                break;
            case 'CYCLE_THEME':
                if (state.value.theme === 'light') {
                    state.value.theme = 'dark';
                } else if (state.value.theme === 'dark') {
                    state.value.theme = 'system';
                } else {
                    state.value.theme = 'light';
                }
                break;
            default:
                console.warn(`Unknown action type: ${action.type}`);
        }
    }

    return {
        state,
        dispatch,
    };
});
