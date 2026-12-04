# Trame

Éditeur de design de bureau, **100 % hors-ligne**, inspiré de Canva. Compose des visuels (posts, stories, présentations, affiches) avec du texte, des formes et des images, sur une ou plusieurs pages, et exporte en PNG, JPG ou PDF.

> État : MVP fonctionnel (v0.1.0). Aucune donnée ne quitte la machine : pas de compte, pas de serveur, pas de requête réseau.

## Fonctionnalités

- Éléments : texte, rectangle, ellipse, 12 formes vectorielles, **1 400 icônes embarquées** et **32 illustrations en couleurs** (onglet Icônes ; les illustrations sont des groupes de formes que l'on recolore comme le reste), images locales
- Copier / couper / coller des éléments (entre pages et entre documents), coller une image ou du texte venant d'une autre application, **déposer des images** (Finder, explorateur) directement sur la page : elles se centrent là où vous les lâchez
- Import de ses propres polices (TTF, OTF, WOFF, WOFF2), licence d'intégration contrôlée, embarquées dans les documents
- Catalogue de polices en ligne (~1 900 polices libres, installées sur demande, embarquées dans les documents)
- **Ma bibliothèque** (onglet Photos) : choisissez un dossier d'images de votre ordinateur, Trame les affiche en vignettes (sous-dossiers compris) sans rien copier ni déplacer ; recherche par nom, **étiquettes** à vous (« logo », « équipe »…) avec filtre, un clic insère l'image
- Recherche de photos libres de droits (Wikimedia Commons, avec Openverse en secours, et au choix la **NASA** (espace, sciences) ou le **Cleveland Museum of Art** (œuvres d'art sous CC0) ; en ligne, sur demande ; la photo est copiée dans le document, crédit conservé)
- **Dessin** (onglet Éléments → « Dessiner ») : **crayon** à main libre (lissé en courbes), **surligneur** translucide, **ligne** et **flèche** (Maj = angle de 15°, pointe ou rond à chaque bout) et **plume** (un clic pose un point, glisser tire une courbe, un clic sur le premier point ferme la forme, qui peut être remplie ; double-clic sur un tracé pour le modifier point par point : points, poignées, angle ou courbe, ajout et suppression) ; chaque tracé est un élément que l'on déplace, redimensionne, recolore, met en tirets ou duplique, et qui part dans tous les exports. **Contour en forme** : le trait d'une forme, d'une ligne, d'une flèche ou d'un tracé (couleur, épaisseur, tirets, pointes) devient une surface pleine modifiable point par point. **Import SVG** : un SVG déposé sur la page (ou choisi par « Image… ») ouvre une fenêtre : en **tracés modifiables**, chaque forme du dessin (chemins, rectangles, cercles, polygones…) devient un tracé avec sa couleur, son contour, son opacité et son dégradé, réunis dans un groupe que l'on retouche à la plume et recolore ; ou en **image**, comme avant. Textes, images incorporées, filtres, motifs et découpes ne sont pas repris (la fenêtre le dit). **Combiner les formes** : en sélectionnant deux rectangles, ellipses ou tracés fermés ou plus, « Unir », « Soustraire » (le dessous moins le dessus), « Intersecter » et « Exclure » donnent un seul tracé modifiable (logos, icônes, découpes). **Modes de fusion** : seize modes (Produit, Superposition, Incrustation, Lumière crue…) pour que chaque élément se mélange avec ce qui est dessous, repris dans l'éditeur, les images, la vidéo, le PDF et le SVG. **Masques d'écrêtage** : « Créer un masque » (sélection de plusieurs éléments) : la forme la plus haute (rectangle, ellipse, tracé fermé, texte converti en tracé) découpe les autres, qui forment un groupe ; chacun reste déplaçable seul pour cadrer une image dans le masque. **Piles (auto-layout)** : « Pile verticale / horizontale » range les éléments sélectionnés l'un après l'autre avec un espacement et un alignement (début, centre, fin, étirer) ; quand un texte s'allonge, les suivants se décalent tout seuls, y compris dans le publipostage. Une forme qui contient les autres devient le fond de la pile, avec une marge. **Convertir un texte en tracé** : les lettres deviennent des contours (même mise en page que l'éditeur : lignes, colonnes, listes, soulignement), à combiner avec des formes ; le texte n'est alors plus modifiable.
- Import PowerPoint (.pptx) : textes, formes, images, groupes, thème et masque
- Rechercher et remplacer dans tous les textes (⌘F) : casse, mot entier, accents, un seul ⌘Z pour tout annuler
- **Texte alternatif des images** (saisi ou proposé par IA), repris dans les exports PowerPoint et SVG ; alerte « image sans description » (⚠ sur les pages, case « image décorative », « Décrire toutes » par IA)
- **Publipostage** : écrivez `{{prénom}}` dans un texte, choisissez un tableau CSV, et Trame produit une fiche par ligne (diplômes, badges, étiquettes…) en un PDF (une fiche par page ou **plusieurs par feuille**, étiquettes et badges, avec versos en miroir) ou un PDF par ligne ; choix des lignes par plage ou par filtre (« Classe = 6A ») ; tout reste sur le poste ; **planches du commerce** (Avery L7160…, 5160…, cartes de visite, A6, A7) avec réglage fin du décalage ; noms trop longs qui rétrécissent au lieu de passer à la ligne ; **photos par ligne** (une colonne donne le nom du fichier image, pris dans un dossier) ; les derniers choix d'export sont retrouvés à la réouverture du fichier
- **Présentation web** : « Exporter → Présentation web (.html) » produit **un seul fichier** à ouvrir dans n'importe quel navigateur, sans Trame ni connexion (cours déposé sur un ENT, envoyé par courriel ou lu sur une clé USB) : flèches, clic, balayage tactile, plein écran, lien direct vers une page (`#3`), transitions comme dans l'éditeur, texte réel et polices incorporées, **clips vidéo et voix off** embarqués dans le fichier (cases à l'export ; boutons « couper le son » et « réécouter », touche R), **lecture automatique** (bouton ▶/⏸ ou touche P : chaque page dure le temps réglé dans ses propriétés, prolongé jusqu'à la fin de sa voix off)
- **Vidéo** (« Exporter → Vidéo (MP4) ») : le document devient un film, une durée par défaut pour les pages (1 à 120 s) que chaque page peut remplacer (propriétés de la page → « Durée de la page dans la vidéo », ou « Selon le texte » qui propose un temps de lecture), avec **les transitions de la présentation et l'apparition pas à pas** des éléments, en 480p, 720p ou 1080p et 24, 30 ou 60 images par seconde. Fabriquée sur l'ordinateur (encodage H.264 du système, sinon VP9 en WebM), plus vite que le temps réel, avec barre de progression et bouton d'arrêt. **Musique de fond** facultative : un fichier audio de votre ordinateur (MP3, WAV, M4A/AAC, OGG, FLAC), avec volume et fondus d'entrée et de sortie ; elle recommence si elle est plus courte que la vidéo et est coupée si elle est plus longue. 20 minutes au plus.
- **Voix off par page** (propriétés de la page → « Voix off ») : enregistrée au micro (témoin de niveau, écoute, refaire, supprimer) ou **importée depuis un fichier audio** (MP3, WAV, M4A, OGG, FLAC… ; converti en mono Opus), **gardée dans le document** (Opus, environ 0,5 Mo par minute, 10 minutes au plus par page). Dans la **vidéo exportée** elle se joue avec sa page, qui est allongée si elle est plus courte que la voix ; **en présentation (F5)** elle se joue toute seule à l'arrivée sur la page et s'arrête avec elle ; la touche **R** (ou le bouton « Voix ») la réécoute depuis le début ; dans la **vidéo exportée** la musique de fond baisse pendant la voix (case à décocher) ; en **lecture automatique**, une page dont la voix dépasse le réglage reste affichée jusqu'à la fin de la voix.
- **Clips vidéo dans les pages** (Éléments → « Insérer un clip vidéo… ») : MP4, WebM ou MOV de 50 Mo au plus, **gardé dans le document**. Le clip apparaît sous la forme d'une image d'aperçu (avec un repère ▶ dans l'éditeur) qu'on déplace et redimensionne comme une image ; le panneau de droite le lit et règle la lecture automatique, la boucle, le son et le volume, et **monte** le clip : début et fin (poignées, ou « Début ici » / « Fin ici » sur l'image affichée) et vitesse de ¼× à 4×, sur une **frise de vignettes** dont les poignées se glissent à la souris ou se règlent aux flèches. Plusieurs morceaux peuvent être mis à la suite (coupe franche, **fondu au noir** ou **fondu enchaîné** à chaque raccord). Il se joue **en présentation** (F5), dans la **présentation web** (case « Inclure les clips vidéo » à l'export : ils sont embarqués dans le fichier HTML) et dans la **vidéo exportée** (image et son, page allongée pour le montrer en entier) ; le PDF, les images, le SVG et PowerPoint montrent son image d'aperçu.
- **Impression pratique** : « Exporter → Livret et impression groupée » produit un PDF prêt à imprimer, **livret** (feuilles A4 ou Lettre recto-verso à plier en deux et agrafer, pages complétées par des blanches jusqu'à un multiple de 4, trait de pli facultatif) ou **2, 4, 6 ou 9 pages par feuille** (polycopiés), textes toujours en vrai texte
- **Notes de l'orateur et polycopié** (« Exporter → PDF notes et polycopié… ») : un PDF **A4 ou Lettre portrait**, soit des **pages de notes** (une diapositive par feuille, ses notes de l'orateur dessous en vrai texte, suite sur une autre feuille si elles sont longues, des lignes à remplir si elle n'en a pas), soit un **polycopié avec lignes** (2, 3, 4 ou 6 diapositives par feuille, des lignes pour prendre des notes), avec cadre fin facultatif.
- **Impression directe** (⌘P ou Exporter → Imprimer…) : imprime sans passer par un PDF enregistré, par la boîte d'impression du système ; une page par feuille (ajustée au papier, jamais agrandie), livret recto-verso (retournement bord court proposé d'avance) ou plusieurs pages par feuille. « Exporter le PDF » reste proposé dans la même fenêtre
- **Mises à jour automatiques** (Fichier → Mises à jour…, ou le bouton ⚙ « Réglages » au bas de la colonne d'icônes) : l'application cherche au lancement si une nouvelle version est publiée sur GitHub (réglage désactivable), vous la **propose**, la télécharge **sur votre clic**, puis propose de redémarrer pour l'installer — en vous laissant d'abord enregistrer votre travail. Si vous répondez « Plus tard », la mise à jour **s'installe à la fermeture de Trame** : la prochaine ouverture est la nouvelle version. **Nouveautés** : après une mise à jour, une fenêtre montre une fois ce qui change depuis la dernière version lancée sur cet ordinateur (et tout l'historique à la demande : Fichier → Nouveautés…), dans la langue de l'interface. Voir `docs/RELEASING.md`
- **Historique des versions** : une version du fichier est gardée à chaque enregistrement (et l'état d'avant une écrasure), sur l'ordinateur ; bouton 🕘 de la barre d'outils ou Fichier → « Historique des versions… » : aperçu, **revenir à une version** (annulable), l'**ouvrir comme copie**, en **nommer** une (« Rendu au prof »)
- **Reprise après interruption** : tant qu'il y a des modifications non enregistrées, une copie de secours est écrite toutes les quelques secondes ; après un plantage, une coupure de courant ou un arrêt forcé, Trame propose au lancement suivant de **reprendre** le travail (rien n'est écrit sur le fichier d'origine avant votre enregistrement)
- **Relecture** (onglet « Relecture ») : épinglez des **commentaires** sur les pages, répondez-y, marquez-les « traités » ; ils sont enregistrés dans le fichier `.trame` (jamais dans les exports) : l'élève rend son fichier, l'enseignant le commente et le renvoie
- **Comparer deux fichiers** (🕘 → « Comparer avec un autre fichier… », ou une version de l'historique) : différences page par page (fond, notes, éléments ajoutés, retirés, modifiés), aperçu côte à côte, **vous cochez ce que vous reprenez** (rien n'est coché au départ), commentaires de relecture de l'autre copie repris à part ; tout s'annule en un cran
- **Graphiques et tableaux** : barres, barres horizontales, courbe, secteurs et tableau, à partir de vos données (CSV : colonne des étiquettes, une ou plusieurs colonnes de valeurs) ; palette adaptée au daltonisme, thème clair ou sombre ; dessinés avec des formes et des textes ordinaires, donc modifiables à la main et exportés partout (PDF en vrai texte, PowerPoint, SVG, page web)
- **Flouter ou pixelliser une zone d'une image** (panneau de l'image → « Flouter une zone… ») : on trace des rectangles ou des ellipses sur l'image entière, on choisit pixellisation ou flou et l'intensité ; l'image est alors **remplacée** par une version réellement masquée (pas un simple effet par-dessus : ce qui est caché ne peut plus être retrouvé, ni dans le fichier ni dans les exports). Un seul « Annuler » rétablit l'image.
- **Nuage de mots** (Éléments → « Créer un nuage de mots… ») : collez un texte (les mots courants français, anglais, allemand et espagnol sont ignorés), une liste d'un mot par ligne ou une liste avec poids (`mot ; 5`) ; réglez le nombre de mots, la police, les couleurs (lisibles sur le fond de la page), des mots à la verticale, les mots à exclure ; l'aperçu est immédiat et « Autre disposition » replace les mots. « Insérer » pose un **groupe de textes ordinaires** (un par mot), modifiables et exportés comme n'importe quel texte.
- **Signature** (Éléments → « Ma signature… ») : dessinée à la souris, au doigt ou au stylet (encre noire, bleue, rouge sombre ou autre couleur ; trois épaisseurs ; annuler le dernier trait), ou importée depuis une photo ou un scan (le papier devient transparent, l'encre peut être recolorée). Une signature dessinée devient une **forme vectorielle** nette à toute taille (PDF, SVG, PowerPoint) ; « Mes signatures » en garde dix sur l'ordinateur pour les réinsérer en un clic. C'est une signature **visuelle**, pas une signature numérique certifiée.
- **Correcteur orthographique** (onglet « Orthographe ») : celui de votre système, donc hors ligne et sans que les textes quittent l'ordinateur. Les fautes sont soulignées pendant la saisie d'un texte, un **clic droit** propose des corrections (et « Ajouter au dictionnaire »), et l'onglet liste les fautes possibles de **tout le document** : une suggestion corrige toutes les occurrences du mot en une fois (un seul « Annuler »), « Ignorer » ou « Ajouter au dictionnaire » les retirent de la liste. Réglages : activer ou non, langue (Windows et Linux ; macOS choisit seul), « Mon dictionnaire ».
- **Bandes dessinées** : six **bulles de BD** (parole et pensée avec la queue à gauche ou à droite, cri, récitatif ; Éléments → « Bulles de BD ») insérées avec leur texte, en vectoriel dans tous les exports ; trois **modèles de planches** (bande de 3 cases, planches de 4 et de 6 cases, A4). Et une **carte question / réponse** recto-verso pour le publipostage (un tableau « question ; réponse » = un paquet de cartes à imprimer).
- **Outils PDF** (Fichier → « Outils PDF… ») : ajoutez un ou plusieurs PDF, voyez toutes leurs pages en miniatures, réordonnez-les (glisser-déposer ou flèches), pivotez-les, retirez-en ou n'en gardez que certaines (« 1-3, 5 »), puis **enregistrez un seul PDF** (fusion, extraction) ou **scindez** en un fichier par page ou tous les N pages. Les pages sont copiées telles quelles : le texte et le dessin restent vectoriels. Le document ouvert n'est pas touché.
- **Import d'un document Word, LibreOffice, Markdown ou texte** (Importer → « Document Word, LibreOffice, Markdown ou texte… ») : un plan rédigé ailleurs devient des **diapositives 16:9**. Une fenêtre propose le niveau de titre qui démarre une page (1, 2 ou 3, avec le **nombre de pages et leurs titres en direct**), le style (clair ou sombre) et la reprise des images. Repris : titres (styles « Titre 1 » à « Titre 9 » de Word, `#` en Markdown), listes (puces, numérotées, sous-niveaux), paragraphes, images (Word : PNG, JPEG, GIF, WebP intégrées ; Markdown : images du dossier du fichier ou data URI), tableaux (une ligne de texte par rangée), sauts de page (`---` en Markdown). Un texte trop long continue sur des pages « (suite) ». Le texte est repris sans sa mise en forme (gras, couleurs) et tout reste modifiable ensuite.
- **Formules mathématiques** (Éléments → « Insérer une formule ») : on écrit le code **LaTeX** (ou on clique dans la palette : fractions, racines, puissances, indices, sommes, intégrales, limites, matrices, systèmes, symboles, lettres grecques, formules chimiques `\ce{H2O}`) et l'aperçu se met à jour à la frappe ; un code invalide est signalé avec son diagnostic sans perdre la formule précédente. La formule est un **dessin vectoriel** (un seul tracé, une couleur de remplissage), net à toute taille et dans tous les exports (PDF, SVG, PowerPoint en image, page web) ; la taille et le mode compact se règlent, le code reste modifiable à tout moment. Moteur MathJax, hors ligne.
- **QR codes** (Éléments → « Insérer un QR code ») : adresse web ou texte (accents et emoji compris), correction d'erreurs au choix, couleurs ; dessin vectoriel net à toute taille, hors-ligne, exporté partout (PDF vectoriel, SVG, page web ; PowerPoint en image). Le contenu reste modifiable à tout moment, et avec le **publipostage** un QR code différent par fiche (`{{lien}}` dans le contenu : un lien par élève, par exemple) ; le panneau signale un contraste trop faible ou un contenu trop long.
- **OCR, texte d'une image** : « Extraire le texte (OCR) » dans le panneau d'une image reconnaît son texte imprimé **sur votre ordinateur, sans connexion** (français, anglais, allemand, espagnol ; Tesseract en WebAssembly, langues incluses), le laisse corriger et l'insère comme bloc de texte modifiable à côté de l'image
- **Capture et enregistrement d'écran** : Éléments → « Capture d'écran… » (une image d'un écran ou d'une fenêtre, avec une zone à garder, insérée comme image modifiable) et « Enregistrer l'écran… » (une vidéo WebM, avec le micro et/ou le son de l'ordinateur en option (Windows, macOS 14.2+), gardée dans le document comme un clip). **Tutoriel automatique** : en cochant « Créer un tutoriel à partir de mes clics » (écran entier), chaque clic gauche prend une image de l'écran ; à l'arrêt, Trame en fait un document, une page par étape (numéro, titre à compléter, image, cercle sur l'endroit cliqué). Tout reste sur l'ordinateur ; un témoin dans la barre de menus et ⌘⌥R arrêtent l'enregistrement
- **Accessibilité et lisibilité** : onglet « Accès » qui contrôle le **contraste** des textes (WCAG 2 AA, avec correction en un clic), leur **taille**, leur **ordre de lecture** et les images sans description ; **lecture facilitée** (Atkinson Hyperlegible, Lexend ou OpenDyslexic, sans italique, interligne 1,5, lettres espacées) sur la sélection, la page ou tout le document ; **lecture à voix haute** de la sélection, de la page ou du document avec les voix de l'ordinateur (hors ligne ; pause, choix de la voix, vitesse) ; **simulation de la vision des couleurs** (protanopie, deutéranopie, tritanopie, niveaux de gris) à l'écran
- **Panneau IA en trois sous-onglets** (Images, Texte, Descriptions), pastille d'alerte sur l'onglet quand des images n'ont pas de description
- **Aide à la rédaction par IA** (reformuler, raccourcir, corriger, traduire…, aussi directement dans les propriétés d'un texte) et **images générées, retouchées ou déclinées en variantes par IA** (facultatif, service en ligne avec votre propre compte) : Cloudflare Workers AI (quota gratuit quotidien) ou OpenAI ; les identifiants sont chiffrés par le système et l'image est copiée dans le document
- **Aide intégrée et visite guidée** (bouton « Aide » au bas de la colonne d'icônes, touche `F1` ou `?`) : une fenêtre d'aide **hors ligne** de 15 rubriques (prise en main, éléments, texte, images, modèles, présentation, voix off et clips, exports, impression, publipostage, relecture, accessibilité, vie privée, raccourcis…) avec **recherche** (sans accents) ; et une **visite guidée** de l'écran en 7 étapes, proposée une seule fois au premier lancement puis à la demande (Aide → « Revoir la visite guidée »). Les textes de l'aide sont en français pour l'instant (le reste de l'interface en quatre langues).
- **Réglages** (⚙ au bas de la colonne d'icônes de gauche, ou `⌘,`) : une fenêtre qui réunit la langue, l'**apparence** (clair, sombre ou celle du système), **rouvrir au lancement le document de la session précédente** (activé par défaut ; si le fichier a disparu, l'application démarre sur un document vide), les règles, repères et l'aimantation, le correcteur orthographique, le récapitulatif des temps, la version / mises à jour et **Aide et retours** : « Signaler un problème ou donner un avis… » ouvre dans le navigateur un formulaire (sans compte) avec la version, le système et la langue déjà remplis, et « Copier les informations de diagnostic » met ces informations dans le presse-papiers pour les coller dans le formulaire (jamais le contenu d'un document ; Trame n'envoie rien d'elle-même).
- Interface en **français, anglais, allemand et espagnol**, au choix dans les « Réglages », changement immédiat ; autres langues faciles à ajouter ([docs/I18N.md](docs/I18N.md))
- Mode présentation plein écran (F5), avec pointeur laser (L) et annotation à l'écran au stylo ou au surligneur (D) : navigation clavier et souris, écran noir, lecture automatique en boucle (délai fixe de 3 à 15 s, ou « Selon les pages » : chaque page dure le temps réglé dans ses propriétés, d'après son texte à défaut), transitions par document ou par page (fondu, glissement, recouvrement, zoom), exportées vers PowerPoint, notes de l'orateur (touche N), pointeur laser (touche L), écran de l'orateur dans une seconde fenêtre (touche S : page suivante, notes, chronomètre), **éléments qui apparaissent pas à pas** (Propriétés → « Apparition en présentation » : chaque clic en montre de nouveaux), **vue d'ensemble** des pages (touche G) et saut direct par numéro (chiffres puis Entrée), **chronométrage** (écran de l'orateur : temps passé et temps prévu de la page, avance ou retard sur le plan ; récapitulatif des temps à la fin d'une présentation, à reprendre comme temps prévus), **liens cliquables** (Propriétés → « Lien » : une adresse web ou de courrier, ou une page du document ; cliquables en présentation, dans le PDF, la présentation web et PowerPoint)
- Interface adaptable : panneaux latéraux et liste des pages redimensionnables (poignées, double-clic = taille par défaut) et masquables (◧ ◨, ⌘⌥1 / ⌘⌥2 / ⌘⌥3), les panneaux masqués réapparaissent au survol du bord de la fenêtre ; en fenêtre étroite ils passent automatiquement en recouvrement, et la barre d'outils reste sur une seule ligne (repli dans des menus)
- Notes de l'orateur par page (panneau sous le canevas), exportées et importées avec PowerPoint
- Menus « Importer » (PDF, PowerPoint) et « Exporter » (PDF, PowerPoint, PNG, JPG, pages) dans la barre d'outils
- Menu « Exporter » unique : PDF, PowerPoint, PNG, JPG, images de plusieurs pages
- Export de toutes les pages (ou d'une sélection) en PNG / JPG (jusqu'à ×3) ou en SVG vectoriel, en archive ZIP ou dans un dossier
- Export SVG de la page courante (textes en vrai texte, polices incorporées) depuis le menu Exporter
- Export PowerPoint (.pptx) : textes, formes, **tracés et lignes** (crayon, flèches, plume : formes libres aux points modifiables) et images modifiables dans PowerPoint, Keynote ou Google Slides
- Import de PDF : texte reconstruit en blocs modifiables, ou pages à annoter (la page d'origine reste vectorielle à l'export) ; **PDF scanné** : reconnaissance du texte (OCR, hors ligne) des pages-images, texte rendu modifiable à sa place
- **Texte en colonnes** : 2 à 4 colonnes équilibrées dans une même zone de texte (le texte coule de colonne en colonne, la hauteur s'ajuste), espace réglable ; texte vectoriel dans le PDF et le SVG
- Kit de marque (ses polices passent en tête du sélecteur de police, où chaque nom est affiché dans sa propre police, avec une recherche) : couleurs, polices et logos enregistrés, couleurs récentes, pipette ; **plusieurs kits** (un par client, cours ou association : créer, renommer, dupliquer, supprimer, un kit actif à la fois) à **échanger par fichier `.tramekit`** ; les couleurs du kit actif sont proposées en pastilles sous les sélecteurs de couleur du panneau Propriétés ; **couleurs du document** (celles qu'il utilise, un clic pour les appliquer, « + » pour les garder dans le kit, « ⇄ » pour en remplacer une partout)
- **Style d'après une image** : extrait les couleurs dominantes d'une image (bouton sur une image sélectionnée, ou onglet Marque) et recolore la page ou tout le document avec elles — le clair reste clair, le sombre reste sombre, un texte lisible le reste ; les couleurs se gardent dans le kit de marque
- Listes à puces et numérotées (retrait des lignes suivantes, texte vectoriel dans le PDF)
- Modèles de marque verrouillés : éléments figés ou à remplir, remplacement d'image en gardant la place
- Magic Resize : changer le format de la page en adaptant le contenu (composition conservée et centrée, décors gardés sur leurs bords) ; contraintes par élément et par axe (collé, centré, étiré entre les marges, proportionnel) pour que les blocs se recomposent au lieu d'être centrés
- Nom du document modifiable (nom des exports et du fichier)
- **Retourner** (panneau des propriétés, « Retourner ↔︎ / ↕︎ ») : miroir d'une forme, d'une icône, d'une image ou de toute une sélection, autour du milieu de la sélection ; le texte change de place mais reste lisible
- **Impression professionnelle** (page, sans sélection) : **fond perdu** (0–10 mm), **marge de sécurité** (repère vert dans l'éditeur, avec alerte sur les textes qui en sortent) et **traits de coupe**. « Exporter en PDF » agrandit alors chaque page du fond perdu (le fond et ce qui déborde y sont dessinés), ajoute les traits et renseigne TrimBox / BleedBox ; l'impression directe et les exports image ne changent pas
- **Arrière-plan image** : « Utiliser comme arrière-plan » sur une image la fait couvrir la page (et le fond perdu), la place sous tout le reste et la verrouille
- Images : recadrage (champs en %, ou **poignées sur le canvas** : double-clic sur l'image), **redressement** (−45° à 45°), **cadres en forme** (ellipse ou cercle, coins arrondis, étoile, cœur…), miroirs, filtres (luminosité, contraste, saturation, noir et blanc, sépia, flou)
- Ombres portées et lueurs (l'ombre est une image sous un élément resté vectoriel dans le PDF)
- Dégradés linéaires et radiaux (formes, rectangles, ellipses) **et texte** (les lettres se remplissent du dégradé, même panneau), vectoriels dans le PDF et le SVG
- **Dégradé de fond de page** (linéaire ou radial, deux couleurs, angle ; « Appliquer à toutes les pages »), vectoriel dans le PDF et le SVG
- Contour (couleur, épaisseur, tirets) sur formes, images et lettres
- Typographie : interlettrage, interligne, souligné, barré, majuscules, avec export PDF fidèle
- Panneau Calques : ordre de superposition par glisser-déposer, masquer, verrouiller (⌘L), renommer
- Règles graduées, repères d'alignement (glissés depuis les règles), aimantation aux bords, centres et repères ; position et taille numériques
- Sélection multiple (lasso, Maj+clic, ⌘A), groupes, alignement et répartition, ordre des calques
- Pages multiples (ajout, duplication, suppression, réordonnancement par glisser-déposer)
- 32 modèles de départ (dont **CV, lettre de candidature, carte de visite recto-verso, flyer A5, invitation, bannière LinkedIn, miniature vidéo, carrousel Instagram, trois affiches, trois logos, menu de restaurant, planning hebdomadaire, couverture de rapport et lettre d'information**), dont 4 modèles de **publipostage** (diplôme, badge nominatif, étiquette, carte de vocabulaire recto-verso, livrés avec un tableau d'exemple) et **modèles personnels** (enregistrer n'importe quel design, toutes pages comprises ; **packs `.tramepack`** pour exporter des modèles choisis dans un seul fichier et importer ceux qu'on vous envoie) ; tous les modèles se renomment, se masquent ou se remplacent par une version retouchée, l'original restant rétablissable, 10 polices embarquées
- Zoom (10 % à 800 %) et déplacement du canvas : pincement, ⌘+molette, barre d'espace
- Annuler / rétablir (100 niveaux)
- Projets récents (liste persistée, onglet « Récents », menu « Ouvrir récent » du Dock) et ouverture par double-clic sur un `.trame` dans le Finder (app installée, macOS)
- Protection contre la perte de données : confirmation avant de remplacer ou fermer un document modifié, validation des fichiers à l'ouverture
- Projets enregistrés en fichiers `.trame` ; export PNG / JPG (page courante) et PDF vectoriel (toutes les pages, texte sélectionnable), avec avertissement en direct quand un texte ne pourra pas être sélectionnable dans le PDF

Raccourcis : `⌘Z` / `⇧⌘Z` annuler / rétablir · `⌘C` / `⌘X` / `⌘V` copier / couper / coller · `⌘D` dupliquer · `⌘A` tout sélectionner · `Tab` / `⇧Tab` élément suivant / précédent · `⌘-clic` sélectionner l'élément situé en dessous (clics répétés : on descend, puis on remonte) · double-clic sur un membre de groupe : entrer dans le groupe · « Sélectionner tout le même type » (propriétés) · `⌘G` / `⇧⌘G` grouper / dissocier · `⌘N` / `⌘O` / `⌘S` / `⇧⌘S` nouveau / ouvrir / enregistrer / enregistrer sous · `⌘,` réglages · `Suppr` supprimer · flèches déplacer (`Maj` = 10 px) · `Échap` désélectionner · `⌘+` / `⌘-` zoom · `⌘0` ajuster à la fenêtre · `⌘1` taille réelle · `Espace` + glisser (ou clic molette) déplacer la vue · `⇧R` / `⇧G` / `⇧A` règles / repères / aimantation · pendant un glisser : `⌘` suspend l'aimantation, `Maj` bloque l'axe, `Alt` duplique.
(Sous Windows/Linux, `Ctrl` remplace `⌘` et s'affiche comme tel ; ces plateformes se construisent mais n'ont pas été testées sur une vraie machine, voir [limitations](docs/LIMITATIONS.md).)

## Installer sous Linux (AppImage)

Rendre le fichier exécutable (`chmod +x Trame-*.AppImage`) puis le lancer. Sous **Ubuntu 22.04 et suivants**, l'AppImage demande la bibliothèque FUSE 2, absente par défaut (message « dlopen(): error loading libfuse.so.2 ») : `sudo apt install libfuse2t64` (`libfuse2` avant Ubuntu 24.04). Sans rien installer : `./Trame-*.AppImage --appimage-extract-and-run`. Le tutoriel automatique à partir des clics n'existe pas en session **Wayland** (le système interdit de suivre la souris) ; la capture d'écran, elle, y fonctionne.

## Démarrage rapide

Prérequis : Node.js récent (développé avec Node 25) et npm.

```bash
npm install
npm run dev        # lance l'appli en mode développement (rechargement à chaud)
```

| Commande            | Rôle                                                              |
| ------------------- | ----------------------------------------------------------------- |
| `npm run dev`       | Électron + serveur Vite, rechargement à chaud du renderer          |
| `npm run build`     | Compile main, preload et renderer dans `out/`                      |
| `npm run preview`   | Lance l'appli à partir du build `out/`                             |
| `npm run typecheck` | Vérification TypeScript (`tsc --noEmit`)                           |
| `npm run pack`      | Construit `dist/mac-arm64/Trame.app` (test rapide du packaging)    |
| `npm run dist`      | Construit le `.dmg` et le `.zip` macOS dans `dist/`                |
| `npm run dist:win`  | Installeur Windows (`.exe` NSIS) et `.zip` portable, x64           |
| `npm run dist:linux` | `.AppImage` et `.tar.gz` Linux, x64                               |
| `npm run fidelity`  | Compare le PDF vectoriel à l'image de l'éditeur, pixel à pixel (macOS) |
| `npm run release:check` | Vérifie les prérequis de signature et de notarisation (rien n'est construit) |
| `npm run release:mac` | Publie : signe (Developer ID), notarise, agrafe, vérifie (macOS) |
| `npm run smoke`     | Test de bout en bout : lance l'appli construite et vérifie IPC, récents, sortie (macOS) |
| `npm test`          | Tests unitaires (Vitest) ; `npm run test:watch` en continu         |

### Installer l'application

`npm run dist` produit `dist/Trame-<version>-arm64.dmg` (Apple Silicon) signé « ad hoc » : sur un autre Mac, il faudra clic droit → *Ouvrir*. Pour une version **signée et notarisée** (qui s'ouvre normalement partout), voir `npm run release:mac` ; mise en place et marche à suivre : [docs/PACKAGING.md](docs/PACKAGING.md).

### Dépannage

- **`Error: Electron uninstall`** au lancement : le binaire Electron n'a pas été téléchargé pendant `npm install`. Lancer `node node_modules/electron/install.js`, puis relancer.
- **L'appli quitte immédiatement sans rien afficher** : la variable `ELECTRON_RUN_AS_NODE` est définie dans votre shell. Lancer avec `env -u ELECTRON_RUN_AS_NODE npm run dev`.
- **`Port 5173 is in use, trying another one`** : sans gravité, Vite choisit un autre port tout seul.

## Stack

| Rôle                  | Technologie                                           |
| --------------------- | ----------------------------------------------------- |
| Application desktop   | Electron 45                                           |
| Outillage / build     | electron-vite 6, Vite 8                               |
| Interface             | React 19, TypeScript 7                                |
| Canvas                | Konva 10 + react-konva                                |
| État                  | Zustand 5                                             |
| Export PDF            | pdf-lib + fontkit (texte vectoriel, polices en sous-ensemble) |
| Tests                 | Vitest 4                                              |
| Packaging macOS       | electron-builder                                      |
| Polices embarquées    | @fontsource (sous-ensemble latin)                     |
| Identifiants          | nanoid                                                |

## Organisation du dépôt

```
src/
  main/index.ts          Processus principal Electron : fenêtre, dialogues, accès disque, presse-papiers (IPC)
  main/closeGuard.ts     Machine à états de la fermeture avec modifications non enregistrées
  main/recents.ts        Logique pure de la liste des projets récents
  main/fileInbox.ts      Fichiers ouverts par le système en attente d'un renderer prêt
  main/userTemplates.ts  Logique pure des modèles personnels (validation, index)
  shared/mediaLibrary.ts Logique pure de la bibliothèque de médias (chemins sûrs, étiquettes, recherche)
  preload/index.ts       Pont sécurisé exposé au renderer : window.trame
  renderer/
    index.html           Point d'entrée + Content-Security-Policy
    src/
      main.tsx           Charge les polices, puis monte React
      App.tsx            Mise en page et raccourcis clavier
      types.ts           Modèle de données (TrameDocument, TramePage, TrameElement)
      store/editor.ts    Store Zustand : document, sélection, historique, toutes les actions
      store/view.ts      Zoom et déplacement du canvas (état de vue, non enregistré)
      geometry.ts        Calculs purs : boîtes englobantes, alignement, répartition
      shapes.ts          Bibliothèque de formes vectorielles + dessin Konva
      templates.ts       Modèles de départ
      fonts.ts           Polices embarquées et préchargement
      exportPages.ts     Rendu hors écran d'une page (export PNG/JPG, miniatures)
      pdfExport.ts       Export PDF vectoriel (pdfMath.ts, pdfFonts.ts, fontkit.ts)
      i18n.ts            Langue courante, useT() et t() (voir docs/I18N.md)
      components/        Canvas, Toolbar, Sidebar, Properties, PageStrip, PageThumb
  shared/i18n/         Cœur de la traduction et catalogues (fr, en, de, es), partagés avec le processus principal
build/                   Icône de l'application (icon.icns, icon.png)
scripts/make-icon.py     Génère l'icône
scripts/smoke-test.mjs   Test de fumée de bout en bout
scripts/pdf-fidelity/    Fidélité de l'export PDF (comparaison pixel à pixel)
docs/                    Documentation détaillée (voir ci-dessous)
vitest.config.ts         Configuration des tests (tests à côté du code : `*.test.ts`)
FEATURES.md              Notes de référence sur les fonctionnalités de Canva (pas de la doc technique)
```

## Documentation

- [Feuille de route](docs/ROADMAP.md) : fonctionnalités de Canva (`FEATURES.md`) à implémenter, triées selon le prérequis hors-ligne
- [Architecture](docs/ARCHITECTURE.md) : processus, flux de données, store, historique, rendu
- [Format de fichier `.trame`](docs/FILE_FORMAT.md) : schéma, versions, migration
- [Langues de l'interface](docs/I18N.md) : traductions, ajouter une langue
- [Packaging et distribution](docs/PACKAGING.md) : macOS (`.dmg`, signature, notarisation), Windows, Linux, pièges
- [Étendre l'appli](docs/EXTENDING.md) : ajouter un type d'élément, un modèle, une police, une action
- [Limitations connues et dette technique](docs/LIMITATIONS.md) : à lire avant de modifier le code
