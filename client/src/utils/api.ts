// This file exists so @utils/api resolves here before the api/ folder.
// It simply re-exports everything from the api/ subfolder.
//
// Pourquoi ce fichier existe?
// Certains outils de resolution d'imports preferent un fichier api.ts avant
// un dossier api/. Ce fichier garantit que '@utils/api' pointe quand meme vers
// le barrel client/src/utils/api/index.ts.
export * from './api/index'
