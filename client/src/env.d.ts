/// <reference types="vite/client" />

// Declaration pour que TypeScript comprenne les imports de fichiers .vue.
// Sans ce bloc, "import App from './App.vue'" serait inconnu cote TS.
declare module '*.vue' {
    import type { DefineComponent } from 'vue'
    const component: DefineComponent<{}, {}, any>
    export default component
}

// Declaration minimale pour une librairie qui n'a pas de types complets ici.
declare module 'html2pdf.js' {
    function html2pdf(): any
    export = html2pdf
}

// Declaration minimale de cobe, utilisee pour afficher un globe canvas.
declare module 'cobe' {
    function createGlobe(canvas: HTMLCanvasElement, options: object): { destroy(): void }
    export = createGlobe
}
