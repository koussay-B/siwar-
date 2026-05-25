import axios from 'axios'

// Instance Axios unique pour tout le client.
// Toutes les fonctions dans utils/api utilisent cette instance, ce qui permet
// de centraliser baseURL, headers, token JWT, langue, et gestion du 401.
const http = axios.create({
    // VITE_API_URL vient du fichier .env du client.
    // Exemple: VITE_API_URL=http://localhost:5000/api
    baseURL: import.meta.env.VITE_API_URL,
    headers: {
        'Content-Type': 'application/json',
    },
})

// Intercepteur de requete:
// execute avant chaque appel HTTP.
// Il ajoute automatiquement le token JWT et la langue courante.
http.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token')
        if (token) {
            // Authorization: Bearer <token> est le format standard JWT.
            config.headers.Authorization = `Bearer ${token}`
        }

        // Le backend peut utiliser Accept-Language pour traduire ses messages.
        const lang = localStorage.getItem('app-lang') ?? 'fr'
        config.headers['Accept-Language'] = lang
        return config
    },
    (error) => Promise.reject(error)
)

// Intercepteur de reponse:
// execute apres chaque reponse HTTP. Ici, on detecte les sessions expirees.
http.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            // On redirige seulement si l'utilisateur avait deja un token.
            // Cela evite de rediriger brutalement pendant une tentative de login ratee.
            const hadToken = !!localStorage.getItem('token')
            if (hadToken) {
                const raw = error.response?.data
                const message = typeof raw === 'string' ? raw : (raw as { message?: string } | undefined)?.message

                // Nettoyage de la session locale.
                localStorage.removeItem('token')
                localStorage.removeItem('user')
                localStorage.removeItem('company')

                // sessionStorage garde le message uniquement pour l'onglet courant.
                if (message) sessionStorage.setItem('auth:error', message)
                window.location.href = '/login'
            }
        }
        return Promise.reject(error)
    }
)

export default http
