# Prompts ChatGPT pour les sprites

Le jeu fonctionne sans aucune image : chaque sprite a un dessin vectoriel de remplacement
(`src/art/svg.ts`). Pour le remplacer par une image générée :

1. Génère l'image avec ChatGPT (fond transparent si possible, sinon fond blanc uni).
2. Enregistre-la dans `raw/` sous le nom de la clé, par exemple `raw/goutte.png`.
3. Lance `npm run sprites` : l'image est détourée, recadrée, redimensionnée et déclarée au jeu.
4. Pour changer aussi les icônes de l’app et du navigateur, remplace le portrait carré `tools/meche.png` puis lance `npm run icons`.

`npm run sheet` produit `sheet.png`, une planche de tous les sprites actuels avec leur clé.

## Style commun (à coller au début de chaque prompt)

> Sprite de jeu vidéo 2D pour mobile, style cartoon épais et lisible, contour sombre prune
> (#1E1424) d'épaisseur régulière, aplats de couleur avec une seule ombre douce, ambiance
> lumière de bougie. Palette : crème de cire #F3E3C3, ambre #F2A93B, braise #D9573B,
> suie violette #A35BD1, nuit prune #2A2030. Vue de trois quarts légèrement plongeante,
> personnage entier et centré, fond transparent, pas de texte, pas d'ombre portée au sol,
> image carrée 1024 × 1024.

Garde la même conversation pour toute la série : le style reste cohérent d'une image à l'autre.

## Héros

| Clé | Prompt (après le style commun) |
| --- | --- |
| `hero` | Mèche, jeune allumeur·se de réverbères, tourné·e vers la droite. Grand manteau violet à boutons dorés, écharpe rouge braise, besace de cuir en bandoulière, mèche de cheveux orange. Tient à bout de bras, main droite, une lanterne de cuivre allumée au bout d'une perche courte. Expression déterminée et douce. |
| `hero-out` | Le même personnage, même pose, mais la lanterne est éteinte (verre sombre, un filet de fumée), yeux fermés, l'air épuisé. |

La lanterne doit rester en haut à droite du personnage : les étincelles partent de là
(environ 88 % de la largeur, 52 % de la hauteur). Le jeu retourne l'image quand Mèche regarde à gauche.

## Ennemis (créatures de suie)

| Clé | Prompt |
| --- | --- |
| `goutte` | Une goutte de cire noire vivante avec un seul grand œil ambre, deux petits pieds, l'air pressé. |
| `mouchard` | Une petite chauve-souris de suie aux yeux rouges, ailes déployées en vol. |
| `fumerolle` | Une petite cheminée de briques sombres qui crache une fumée violette, deux yeux violets lumineux dans les briques. |
| `belier` | Un bloc de suie trapu avec des cornes de bélier crème, yeux rouges colériques, prêt à charger. |
| `scindeur` | Deux boules de suie collées l'une à l'autre avec une fissure entre elles, chacune avec un œil ambre. |
| `portecloche` | Une créature de suie sous une cloche de verre bleutée, deux yeux ambre derrière le verre. |
| `fumerolle-xl` | La Fumerolle mère : une grande cheminée imposante, fissurée, fumée violette épaisse. |
| `belier-xl` | Le Bélier cuirassé : plus massif, plaques de fer rivetées, grandes cornes. |
| `mouchard-xl` | Le Grand Mouchard : une chauve-souris de suie géante aux ailes déchirées. |
| `fondue` | La Grande Fondue : une goutte de cire noire géante, coulante, un œil ambre immense. |
| `lustre` | Le Lustre : un lustre de cuivre suspendu à une chaîne, bougies aux flammes violettes, un visage de suie sous la couronne. |
| `eteignoir` | L'Éteignoir : un grand éteignoir de bougie en forme de cône de fer, deux yeux pâles dans l'ombre, une poignée en crochet. |

## Décor

| Clé | Prompt |
| --- | --- |
| `crate` | Une caisse en bois clouée, vue de trois quarts, légèrement usée. |
| `pillar` | Une colonne de pierre fine surmontée d'une bougie allumée. |
| `altar` | Un autel de pierre portant une grande flamme ambre et un cristal turquoise. |
| `merchant` | Une marchande ambulante souriante derrière une charrette en bois à auvent rayé rouge et crème, avec des pièces et des fioles. |

## Objets (icônes d'inventaire)

| Clé | Prompt |
| --- | --- |
| `it-lanterne-cuivre` | Icône : lanterne de cuivre allumée. |
| `it-lanterne-tempete` | Icône : lanterne-tempête en acier bleuté, verre givré. |
| `it-lanterne-eglise` | Icône : lanterne d'église dorée et ouvragée. |
| `it-manteau-laine` | Icône : manteau de laine violet à boutons dorés. |
| `it-manteau-cuir` | Icône : manteau de cuir brun. |
| `it-cape-suie` | Icône : cape noire légère aux reflets violets. |
| `it-anneau-rubis` | Icône : anneau d'or serti d'un rubis. |
| `it-anneau-ambre` | Icône : anneau d'or serti d'une pierre d'ambre. |
| `it-anneau-jade` | Icône : anneau d'or serti de jade. |
| `it-luciole` | Icône : une luciole ronde et lumineuse, ailes translucides. |
| `it-phalene` | Icône : un papillon de nuit beige aux ailes tachetées. |

Les icônes de dons (`sk-…`) et d'interface (`nav-…`, `coin`, `heart`…) sont volontairement
restées vectorielles : elles sont petites et doivent rester nettes.
