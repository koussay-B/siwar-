import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import router from './router';

// Styles globaux de l'application: Tailwind, variables CSS, base UI, etc.
import './styles/main.css';

// Point d'entree du frontend Vue.
// createApp cree l'application a partir du composant racine App.vue.
const app = createApp(App);

// Pinia est le gestionnaire d'etat global utilise par les stores.
const pinia = createPinia();

// Les plugins doivent etre installes avant mount().
app.use(pinia);
app.use(router);

// Monte l'application dans <div id="app"></div> du fichier index.html.
app.mount('#app');
