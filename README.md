# KTAV ICHOUM — Média judiciaire francophone

Média numérique consacré aux faits divers, à la justice pénale, à la police et au crime organisé en Israël. Les récits et synthèses en français s'appuient sur des sources identifiées.

## Architecture actuelle

- `index.html` : accueil et sélection éditoriale.
- `assets/styles.css`, `assets/home.css` : styles partagés.
- `assets/app.js` : thème, navigation mobile et interactions.
- `api/rss.js` : flux RSS sortant, reposant sur `/api/feed`.
- `vercel.json` : configuration de déploiement, cache et redirections.
- `robots.txt`, `sitemap.xml` : configuration d'indexation.

Le front utilise HTML, CSS et JavaScript sans framework. Aucun manifeste npm n'a été identifié à la racine lors de l'audit du 5 décembre 2026. Les API nécessitent un environnement compatible avec les fonctions Vercel.

## Développement et vérification

Pour consulter uniquement les pages statiques : `python3 -m http.server 8000`. Pour tester les fonctions API, utiliser l'environnement Vercel adapté. Un serveur statique ne permet pas de valider les API.

Avant publication, vérifier les liens, les métadonnées canonical, le sitemap, les crédits photographiques, les sources éditoriales et la navigation mobile. La présence d'un déploiement READY ne garantit pas la réussite de ces vérifications.

## Production

https://ktavichoum.vercel.app/

Branche principale : `main`.

## Charte éditoriale

Consulter la [charte éthique](https://ktavichoum.vercel.app/charte-ethique). Distinguer les faits établis des allégations et respecter la présomption d'innocence.
