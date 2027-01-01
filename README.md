# Carte trajet vlog

Crée une animation de trajet sur une carte cartoon et l'exporte en vidéo. Tout se passe dans le navigateur.

## Développer

```
npm install
npm run build                # index.html, assets/ et dist/carte-trajet-vX.Y.html
python3 -m http.server       # puis ouvrir http://localhost:8000
```

Le fichier de `dist/` contient tout et s'ouvre d'un double-clic.

- `src/trajet.js` : tracés, caméra et minutage
- `src/image.js` : dessin d'une image, commun à l'aperçu et à l'export
- `src/dessin.js` et `src/themes.js` : véhicules, décor, couleurs
- `src/son.js` : bande-son
- `src/reseau.worker.js` : calcul d'itinéraire
- `donnees/` : scripts qui ont préparé `assets/*.bin` (gardés pour référence, ils attendent les fichiers Natural Earth)

## Sources

Natural Earth (domaine public), GeoNames (CC BY 4.0), réseau maritime searoute-js (MIT), MapLibre GL, Mediabunny, police Fredoka (OFL). Vue satellite : EOxCloudless 2016 par EOX IT Services GmbH (CC BY 4.0), la seule année avec cette licence, ne pas passer à une année récente pour des vidéos monétisées. La recherche en ligne facultative passe par Nominatim (© OpenStreetMap).
