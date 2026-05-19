# Guide d'inventaire & armes — Robot Chase V7

Bienvenue pilote. Ce guide explique comment gérer ton arsenal : choisir une arme,
débloquer les armes verrouillées, gérer tes munitions et lire ton HUD pendant
l'action. Garde-le sous la main lors de tes premières parties.

---

## 1. Vue d'ensemble : 5 armes

Tu disposes de 5 armes, chacune avec un rôle bien distinct. Au démarrage, seul le
**Pistol** est disponible : les 4 autres doivent être débloquées avec de l'énergie
(voir section 3).

| Icône | Arme | Rôle / usage conseillé |
|-------|------|------------------------|
| 🔫 | **Pistol** | Arme de départ, fiable et gratuite. Précise, dégâts moyens, gros chargeur. Ton outil par défaut quand les autres armes sont à sec ou non débloquées. |
| 🔧 | **SMG** | Automatique, cadence très élevée, grand chargeur mais faibles dégâts par balle et une légère dispersion. Idéale contre les groupes rapprochés et les ennemis rapides. |
| 💥 | **Shotgun** | Tire une gerbe de plombs (forte dispersion). Dévastatrice à courte portée, inutile à distance. Parfaite pour nettoyer un ennemi qui te colle. |
| 🎯 | **Sniper** | Dégâts énormes, grande vitesse de projectile, mais cadence lente et petit chargeur. Pour éliminer les cibles prioritaires à distance, idéale en visée (clic droit / L2). |
| 🚀 | **Rocket** | Roquette explosive : dégâts massifs **de zone** (touche aussi les ennemis autour de l'impact). Cadence très lente, chargeur minuscule. L'arme anti-foule ultime, à réserver aux moments critiques. |

---

## 2. Sélectionner une arme

### Au clavier — touches 1 à 5

| Touche | Arme |
|--------|------|
| `1` | Pistol |
| `2` | SMG |
| `3` | Shotgun |
| `4` | Sniper |
| `5` | Rocket |

Une simple pression change d'arme instantanément. Le nom de l'arme s'affiche
brièvement à l'écran pour confirmer le changement.

### À la manette — D-pad (croix directionnelle)

Le changement d'arme se fait avec les flèches du D-pad. Manettes
**PS4 (DualShock)**, **PS5 (DualSense)** et **Xbox** sont reconnues
automatiquement (le type détecté s'affiche dans le HUD à la connexion).

| Bouton D-pad | Code manette | Arme |
|--------------|--------------|------|
| Gauche | 14 | Pistol |
| Droite | 15 | SMG |
| Haut | 12 | Shotgun |
| Bas | 13 | Sniper |

> Remarque : la Rocket (5) n'a pas de raccourci D-pad dédié — sélectionne-la
> au clavier si tu joues à la manette, ou bascule dessus via les autres slots.

Rappels manette utiles : **R2** = tirer, **L2** = viser (zoom), **Croix / A** =
recharger, **L1 / LB** = dash.

---

## 3. Système de déblocage par énergie

Au lancement, **seul le Pistol est débloqué**. SMG, Shotgun, Sniper et Rocket
sont verrouillées.

### Comment gagner de l'énergie
Tu accumules de l'énergie en jouant : en ramassant les **orbes d'énergie** sur
la carte et en **éliminant des ennemis**. Ta réserve d'énergie est affichée
dans la barre `ÉNERGIE` du HUD.

### Comment débloquer une arme
Il suffit de **sélectionner l'arme verrouillée** (touche clavier ou D-pad) :

- Si tu as **assez d'énergie**, le coût est automatiquement déduit, l'arme est
  débloquée définitivement, et un message **« DÉBLOQUÉ ! »** s'affiche. Elle
  devient alors ton arme active.
- Si tu **n'as pas assez d'énergie**, rien ne se passe : aucune énergie n'est
  perdue, tu restes sur ton arme actuelle. Continue à accumuler de l'énergie
  et réessaie plus tard.

Une fois débloquée, l'arme le reste : tu n'as pas à repayer pour y revenir.

### Coûts de déblocage

| Arme | Coût en énergie |
|------|-----------------|
| Pistol | Gratuit (débloqué dès le départ) |
| SMG | 50 |
| Shotgun | 100 |
| Sniper | 200 |
| Rocket | 400 |

---

## 4. Munitions & recharge

- **Chaque arme a son propre chargeur** dont la taille varie : grand pour le
  Pistol et la SMG, très réduit pour le Sniper et la Rocket.
- **Recharge automatique** : quand ton chargeur tombe à 0, l'arme se recharge
  toute seule. Tu ne peux pas tirer pendant la recharge — anticipe.
- **Recharge manuelle** : appuie sur la touche `R` (ou **Croix / A** à la
  manette) pour recharger avant d'être à sec, par exemple avant un combat.
- **Chaque arme conserve ses propres munitions.** Changer d'arme ne remplit
  pas magiquement ton chargeur : si tu reviens sur une arme à moitié vide,
  elle est toujours à moitié vide. Plus de recharge gratuite en switchant —
  gère ton stock arme par arme.
- La durée de recharge dépend de l'arme : rapide pour le Pistol/SMG, longue
  pour le Sniper et surtout la Rocket. Recharge à couvert pour les armes lentes.

---

## 5. Lire le HUD

**En haut à gauche :**

- **Barre de vie** (`100 / 100`) et **bouclier** (`BOUCLIER`).
- **Barre d'énergie** (`ÉNERGIE: X / 100`) : ta réserve pour débloquer les
  armes. Surveille-la pour savoir quand tu peux te payer l'arme suivante.
- **Bloc arme** : l'**icône** et le **nom** de l'arme active, plus le
  **compteur de munitions** (`balles restantes / taille du chargeur`).

**Panneau latéral des slots d'armes :** la liste des 5 armes avec leur touche,
leur icône et leur état :

- **active** : l'arme que tu tiens actuellement.
- **unlocked / débloquée** : disponible, prête à être sélectionnée.
- **locked / verrouillée** : encore à débloquer ; le coût en énergie est
  affiché sous le nom (ex. « 100 énergie »).

**Au changement d'arme**, le nom et l'icône de la nouvelle arme apparaissent
brièvement au centre de l'écran. Le viseur (crosshair) change aussi de forme
selon l'arme équipée.

---

## 6. Tableau récapitulatif

| Arme | Touche | D-pad | Coût énergie | Usage conseillé |
|------|--------|-------|--------------|-----------------|
| 🔫 Pistol | `1` | Gauche | Gratuit | Polyvalent, secours quand tout est à sec |
| 🔧 SMG | `2` | Droite | 50 | Groupes proches, ennemis rapides, arrosage |
| 💥 Shotgun | `3` | Haut | 100 | Combat rapproché, dégâts brutaux de près |
| 🎯 Sniper | `4` | Bas | 200 | Cibles prioritaires à distance, tir en visée |
| 🚀 Rocket | `5` | — | 400 | Dégâts de zone, anti-foule, situations critiques |

---

## 7. Conseils tactiques

- **Ordre de déblocage malin :** la SMG (50) est rentable très tôt et améliore
  nettement ta survie face aux vagues. Garde du Pistol gratuit comme filet de
  sécurité tant que tu n'as rien d'autre.
- **Énergie = survie vs puissance.** Chaque arme débloquée vide ta réserve.
  Ne claque pas tout sur la Rocket (400) trop tôt : sans coussin d'énergie,
  une mauvaise vague peut te coûter la partie. Débloque progressivement.
- **La bonne arme au bon moment :**
  - Ennemi seul au loin → **Sniper** (un tir, une élimination).
  - Plusieurs ennemis qui foncent sur toi → **SMG** pour les ralentir.
  - Ennemi collé à toi → **Shotgun**, dégâts maximaux à bout portant.
  - Paquet d'ennemis groupés ou situation désespérée → **Rocket** (zone).
  - Tout est en recharge / à sec → repasse au **Pistol**.
- **Recharge proactive :** recharge les armes lentes (Sniper, Rocket) avec `R`
  pendant un temps mort. Te retrouver chargeur vide en plein rush est fatal.
- **Gère chaque chargeur :** comme chaque arme garde ses munitions, alterne
  intelligemment plutôt que de vider une seule arme. Une Rocket à sec ne se
  recharge pas en changeant d'arme — surveille ses 3 coups.
- **Vise pour le Sniper :** clic droit (clavier) ou L2 (manette) zoome et
  stabilise la visée — indispensable pour rentabiliser les tirs lents et chers.

Bonne chasse, pilote.
