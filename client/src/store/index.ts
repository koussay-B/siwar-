import { createPinia } from 'pinia';

// Ancien point central de creation Pinia.
// main.ts cree aussi son instance Pinia directement; ce fichier reste utile
// si d'autres modules veulent importer une instance partagee.
const pinia = createPinia();

export default pinia;
