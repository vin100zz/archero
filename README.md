<a href="https://vin100zz.github.io/archero/"><img src="docs/affiche.jpg" alt="Mèche" width="100%"></a>

# Mèche

Roguelite de tir pour téléphone, en portrait. **Bouge pour esquiver, arrête-toi pour tirer.**

Mèche, allumeur·se de réverbères, descend dans la ville pour rallumer la lumière que la Suie
a étouffée. Sa lanterne lance des étincelles dès qu'il ou elle s'immobilise ; à chaque niveau,
on choisit un don parmi trois et l'on construit sa partie : tirs multiples, rebonds, braise,
lucioles, bouclier de verre…

- 5 chapitres de 15 salles (Cave, Chapelle, Clocher, Bosquet et Forge)
- 12 ennemis, 5 mini-boss et 5 boss avec attaques annoncées
- 26 dons, 10 synergies, 3 ensembles d’équipement, autel et marchand en cours de partie
- Progression entre les parties : équipement (4 emplacements, 4 raretés, amélioration, fusion),
  talents, niveau de compte, bestiaire
- Sons et musique générés en direct, aucun fichier audio
- Jouable hors ligne et installable (PWA), empaquetable pour Android (Capacitor)

## Lancer

Il faut Node 20 ou plus.

```bash
npm install
npm run dev
```

Le jeu s'ouvre sur <http://localhost:5180>. `--host` est activé : depuis un téléphone sur le
même réseau, ouvre l'adresse « Network » affichée par Vite.

Sous Windows, un double-clic sur `start.bat` fait tout : installation au premier lancement,
démarrage du serveur et ouverture du navigateur. Si le serveur tourne déjà, il ouvre juste le jeu.

```bash
npm run build     # vérifie les types puis construit dans dist/
npm run preview   # sert dist/ pour tester la version finale
```

## Commandes

| Action | Téléphone | Clavier |
| --- | --- | --- |
| Se déplacer | glisser n'importe où sous le bandeau | flèches, ZQSD ou WASD |
| Tirer | ne plus toucher l'écran | relâcher les touches |
| Pause | bouton en haut à droite | Échap ou P |

Avec **Options → Touches de test** (ou en mode dev) : `I` invincible, `K` tue tout,
`N` salle suivante, `L` gagne un niveau.

## Remplacer les dessins par des sprites ChatGPT

Chaque personnage, décor et objet a un dessin vectoriel provisoire. Pour en remplacer un :

1. génère l'image avec les prompts de [docs/prompts.md](docs/prompts.md) ;
2. dépose-la dans `raw/` sous le nom de sa clé (`raw/hero.png`, `raw/goutte.png`…) ;
3. lance `npm run sprites`.

Le script détoure le fond s'il est uni, recadre, redimensionne et écrit
`public/assets/sprites/<clé>.png` ainsi que la liste lue par le jeu au démarrage.
Supprime le PNG puis relance la commande pour revenir au dessin vectoriel.

- `npm run sheet` : planche `sheet.png` de tous les sprites avec leur clé
- `npm run icons` régénère les favicons et les icônes de l’app à partir de `tools/meche.png`.

## Installer sur téléphone

**PWA** — Après `npm run build`, héberge `dist/` en HTTPS ou teste avec `npm run preview`
sur `localhost`. À la première visite, reste connecté le temps de télécharger tous les fichiers
du jeu. Tu peux ensuite jouer hors ligne dans le navigateur ou choisir « Ajouter à l'écran
d'accueil ». Le jeu cherche une nouvelle version à l'ouverture et à chaque retour au premier plan ;
elle s'installe d'elle-même dès qu'aucune partie n'est en cours (accueil, carte, équipement…),
sans fermer le jeu. Une partie en cours n'est jamais interrompue.

**GitHub Pages** publie automatiquement le jeu après chaque compilation réussie sur `main`.
Les pull requests vérifient la compilation sans publier. Pour republier manuellement,
sélectionne *Actions → Build & Pages → Run workflow* sur `main`.

**Android** (Android Studio requis) :

```bash
npm run android:init   # une seule fois : installe Capacitor et crée android/
npm run android        # construit, synchronise et ouvre Android Studio
```

## Structure

```
src/
  main.ts            configuration Phaser et liste des scènes
  config.ts          dimensions, palette, profondeurs
  art/               sprites vectoriels, textures générées, chargement des PNG
  audio/             effets et musique synthétisés (WebAudio)
  data/              chapitres, ennemis, objets, dons, talents, salles
  game/              héros, ennemis, tirs, ramassables, joystick, effets, état de partie
  scenes/            Boot, Hub, Equipment, Talents, Bestiary, Options,
                     Run, Hud, LevelUp, Choice, Pause, Results
  state/             sauvegarde (localStorage) et inventaire
  ui/                boutons, jauges, cartes, barre de navigation
tools/               import des sprites, icônes, planche de sprites
public/              manifeste PWA, favicon, icônes, sprites importés
```

La résolution logique est 720 × 1280, mise à l'échelle pour remplir l'écran. L'arène fait
13 × 21 cases de 48 px ; les salles sont décrites en texte dans `src/data/rooms.ts`
(`X` caisse, `C` colonne, `O` fosse) et peuvent être modifiées ou complétées facilement.

La sauvegarde est stockée dans le navigateur (`localStorage`, clé `meche-save-v1`) et peut
être effacée depuis les options.
