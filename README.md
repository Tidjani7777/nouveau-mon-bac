# Nouvelle base de projet PWA

Cette archive contient une base complète prête à être envoyée sur GitHub, incluant l'installation en tant que **Progressive Web App (PWA)** dès l'arrivée sur le site.

## Structure des fichiers
- `index.html` : structure de la page et liens vers le manifeste et le script d'installation
- `styles.css` : mise en page responsive et style du bouton / fenêtre d'aide iOS
- `app.js` : enregistrement du Service Worker et gestion du bouton **Installer l'application**
- `public/manifest.json` : configuration PWA (`display: standalone`, nom, couleurs, icônes)
- `public/sw.js` : mise en cache des ressources principales
- `public/icon-192.png` et `public/icon-512.png` : icônes d'application (à remplacer par votre propre logo carré si souhaité)

## Remplacer l'ancienne base sur GitHub
Extrayez l'archive sur votre ordinateur puis utilisez `git push -f origin main` ou téléversez les fichiers dans un nouveau dépôt propre.
