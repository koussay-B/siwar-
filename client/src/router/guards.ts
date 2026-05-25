import type { NavigationGuardNext, RouteLocationNormalized } from 'vue-router';
import { useAuthStore } from '@/store/authStore';

/**
 * Guard global d'authentification/autorisation.
 *
 * Il lit les meta des routes:
 * - requiresAuth
 * - requiresAdmin
 * - requiresAdminCompany
 */
export const authGuard = async (
    to: RouteLocationNormalized,
    _from: RouteLocationNormalized,
    next: NavigationGuardNext
) => {
    const authStore = useAuthStore();

    // Si le token existe mais que l'objet user n'est pas encore en memoire,
    // on tente de le recharger avant de prendre une decision.
    if (authStore.isAuthenticated && !authStore.state.user) {
        await authStore.getUser();
    }

    // matched inclut la route parente et les routes enfants.
    // Cela permet de mettre meta sur un layout parent.
    const requiresAuth = to.matched.some(record => record.meta.requiresAuth);
    const requiresAdmin = to.matched.some(record => record.meta.requiresAdmin);
    const requiresAdminCompany = to.matched.some(record => record.meta.requiresAdminCompany);

    if (requiresAuth && !authStore.isAuthenticated) {
        // On conserve la destination voulue pour pouvoir rediriger apres login.
        next({ name: 'Login', query: { redirect: to.fullPath } });
    } else if (requiresAdmin && !authStore.isAdmin) {
        next({ name: 'Forbidden' });
    } else if (requiresAdminCompany && !authStore.isCompanyAdmin) {
        next({ name: 'Forbidden' });
    } else if (authStore.isAuthenticated && to.name === 'Login') {
        // Un utilisateur deja connecte ne reste pas sur la page login.
        next({ name: 'Home' });
    } else {
        // Navigation autorisee.
        next();
    }
};
