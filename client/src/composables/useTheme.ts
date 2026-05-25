import { computed } from 'vue';
import { useThemeStore, type Theme } from '@/store/themeStore';

/**
 * Composable de confort pour le theme visuel.
 *
 * Il cache le detail du dispatch du store et expose trois choses simples:
 * theme courant, toggleTheme, setTheme.
 */
export function useTheme() {
    const themeStore = useThemeStore();

    // Computed pour garder la reactivite quand le store change.
    const theme = computed(() => themeStore.state.theme as Theme);

    // Passe light -> dark -> system -> light.
    const toggleTheme = () => {
        themeStore.dispatch({ type: 'CYCLE_THEME' });
    };

    // Force explicitement un theme donne.
    const setTheme = (newTheme: Theme) => {
        themeStore.dispatch({ type: 'SET_THEME', payload: newTheme });
    };

    return {
        theme,
        toggleTheme,
        setTheme,
    };
}
