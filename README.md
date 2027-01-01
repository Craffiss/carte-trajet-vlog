# Carte trajet vlog

Générateur d'animations de trajet sur carte, à intégrer dans un montage vidéo.

## Utilisation

Ouvrir `index.html` dans un navigateur (connexion internet requise), choisir un départ et une arrivée, puis lancer l'aperçu ou l'export.

- Étapes intermédiaires, avec un moyen de transport par segment
- Itinéraires routiers réels en voiture et à pied
- Globe 3D ou carte plate, couleurs personnalisables
- Export vidéo ou séquence PNG, jusqu'en 4K, en 16:9 ou 9:16

Assembler une séquence PNG :

```
ffmpeg -framerate 30 -i frame_%05d.png -c:v libx264 -pix_fmt yuv420p sortie.mp4
```

## Versions

Chaque version a son commit depuis la v1.0. Le détail est dans l'en-tête de `index.html`.

## Services utilisés

MapLibre GL, fonds de carte CARTO, géocodage Nominatim (OpenStreetMap), routage OSRM (serveur de démo, usage non commercial).
