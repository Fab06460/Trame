# Étude : Trame sur tablette

État au 2026-11-29 (version 0.17.1). Étude de faisabilité seulement : **rien n'est décidé ni commencé**. Les étapes ci-dessous sont un plan, à valider une par une.

## Ce que le code permet déjà

- **Le cœur est du web pur.** Le renderer fait environ 75 000 lignes (React, Konva, Zustand, pdf-lib, pdfjs, paper.js, fontkit, MathJax, Tesseract en WASM, WebCodecs). Rien de cela n'est propre à Electron.
- **La dépendance à Electron est étroite.** Elle passe par un seul pont (`src/preload/index.ts`) : environ 130 appels IPC, utilisés par 62 fichiers du renderer. Le process principal fait environ 5 700 lignes.
- **Le format `.trame` est du JSON** ([FILE_FORMAT.md](FILE_FORMAT.md)) : aucune dépendance de plateforme.
- **Une moitié du logiciel existe déjà hors d'Electron** : la présentation web (HTML autonome, balayage tactile, voix off, clips).

## Ce qui ne passe pas sur tablette

| Domaine | Problème |
|---|---|
| Fichiers | Ouvrir et enregistrer sur disque, historique des versions, copie de secours, projets récents, association `.trame` |
| Fonctions du bureau | Capture d'écran, suivi des clics (uiohook), enregistrement d'écran avec son système, écran de l'orateur (seconde fenêtre), impression directe, mises à jour automatiques |
| Polices et correcteur | Liste des polices installées, correcteur orthographique du système |
| Sécurité IA | Clés chiffrées par le trousseau du système (`safeStorage`) |
| Interface | 57 fichiers gèrent le clavier, 30 règles `:hover`, presque aucun code tactile : pas de pincement pour zoomer, pas d'appui long pour le menu contextuel, poignées trop petites pour un doigt |
| Mémoire | Safari sur iPad plante un onglet vers 1 à 2 Go ; les documents à images en base64 et les clips vidéo y sont fragiles |

## Trois voies

| Voie | Principe | Effort | Distribution |
|---|---|---|---|
| **A. PWA** | Le renderer en application web installable, service worker pour le hors-ligne, adaptateur à la place du preload | Moyen | Aucun magasin ; un site statique à héberger |
| **B. Capacitor** | La même base web dans une coque native iOS/Android, plugins pour fichiers et partage | Moyen à fort | App Store / Play Store (99 $/an côté Apple, revue des applications) |
| **C. Réécriture native** | Swift / Kotlin | Irréaliste (75 000 lignes) | — |

Electron ne tourne ni sur iPadOS ni sur Android. Les tablettes **Windows** (Surface) sont déjà couvertes par la version actuelle et profiteraient du travail tactile.

**Recommandation : A, puis B seulement si l'installation sans magasin ne suffit pas.** La PWA oblige à faire le travail commun (adaptateur de plateforme, interface tactile) ; Capacitor n'ajoute ensuite que de la distribution.

## Contraintes propres à la PWA

- **iPad** : pas d'accès direct aux fichiers (File System Access absent de Safari). L'enregistrement passe par le partage ou le téléchargement, l'ouverture par le sélecteur de fichiers ; le document vit dans le stockage de l'application (OPFS ou IndexedDB), avec export vers Fichiers.
- **Stockage** : une PWA installée sur l'écran d'accueil n'est pas purgée par Safari, une simple page web peut l'être. Il faut recommander l'installation et prévoir l'export de sauvegarde.
- **Apple Pencil** : les Pointer Events donnent pression et inclinaison ; les outils de dessin (crayon, plume) s'y brancheraient presque tels quels.
- **WebCodecs** : présents dans Safari récent. L'export vidéo est faisable, mais lent et gourmand en mémoire.
- **Android (Chrome)** : plus permissif (accès aux fichiers, stockage plus large).

## Conséquences sur la version desktop

1. **Une couche « plateforme » à créer** : une interface unique (fichiers, dialogues, presse-papiers, polices, impression) avec deux implémentations, Electron (l'actuelle) et web. C'est le seul gros chantier structurel ; il rend aussi les composants testables sans Electron.
2. **Le tactile profite au bureau** : Surface, écrans tactiles, stylets, et la vérification « toucher/stylet » toujours en attente depuis la 0.12.
3. **Risque de dérive** : chaque nouvelle fonction du bureau devra dire si elle est « partout » ou « bureau seulement » (table de capacités, `platform.can('capture')`).
4. **Poids du renderer** (29 Mo dans `out/renderer`, aucun découpage de code) : à alléger pour un chargement sur tablette.

## Verdict

**Faisable, avec un périmètre réduit.** Une tablette ferait de la création et de la retouche (pages, textes, formes, images, tracés, export PDF/PNG/PPTX/HTML), pas la capture d'écran, le tutoriel par clics, l'écran de l'orateur ni l'impression directe. Le point le plus risqué est la mémoire sur iPad ; le plus coûteux, l'interface tactile.

## Plan en étapes

Chaque étape est livrable seule et ne casse pas le bureau.

0. **Mesures.** Essayer le renderer actuel dans Safari, sans rien changer, pour voir où ça casse (mémoire, rendu, polices). Cette étape conditionne la suite.
1. **Couche plateforme.** Interface unique derrière laquelle vit l'implémentation Electron. Aucun changement visible ; tests et smoke-test restent verts.
2. **Capacités.** `platform.can(...)` et masquage des fonctions réservées au bureau.
3. **Tactile, d'abord sur le bureau.** Pincement/zoom, deux doigts pour déplacer la vue, appui long = menu contextuel, poignées agrandies au toucher, interface qui ne dépend pas du survol, barres adaptées. Vérifiable sur Surface ou en émulation.
4. **Dessin au stylet.** Pression, inclinaison, rejet de la paume.
5. **Adaptateur web.** Stockage OPFS, ouverture/enregistrement par sélecteur et partage, copie de secours, clés IA protégées par un mot de passe, polices embarquées uniquement.
6. **PWA.** Manifeste, service worker hors ligne, découpage du code, hébergement statique.
7. **Mémoire.** Images réduites à l'import, miniatures, clips refusés ou désactivés sur iPad.
8. **Capacitor (optionnel).** Seulement si l'installation sans magasin ne suffit pas.

Les étapes 1 à 4 améliorent déjà le bureau : elles sont rentables même si on s'arrête avant la tablette.

## Moyens d'essai (à l'étape 0)

L'iPad d'origine n'étant plus disponible, trois moyens, du plus fidèle au plus accessible :

- **Simulateur iPad d'Xcode** (sur le Mac) : vrai Safari/WebKit, vraie taille d'écran et événements tactiles simulés ; **mais** la mémoire n'est pas limitée comme sur un appareil réel, donc il ne dit rien des plantages d'onglet.
- **iPhone 15** : même moteur WebKit et limite mémoire du même ordre (voire plus serrée), donc utile pour savoir si le renderer charge, dessine et exporte correctement sous Safari et si un gros document fait planter l'onglet. Inutile pour juger de la mise en page tablette, du Pencil ou du multitâche.
- **Tablette Android d'occasion bon marché** : seul moyen d'essayer Chrome Android et un vrai écran de tablette à peu de frais ; pertinent seulement si la voie Android est visée.

Suite possible : servir le renderer en local (mode `electron-vite dev` ou build statique) pour l'ouvrir depuis l'iPhone sur le même réseau.
