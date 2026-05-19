# 🤖 Robot Chase

Jeu de tir 3D dans le navigateur (Three.js). FPS arène : vagues de robots, 5 armes déblocables, boss, manette PS/Xbox supportée.

## ▶️ Jouer

**En ligne (rien à installer) :** https://saxopa.github.io/robot-chase/

## 🎮 Contrôles

**Clavier / souris**
- `ZQSD` se déplacer · `Souris` viser · `Clic gauche` tirer · `Clic droit` viser/zoom
- `R` recharger · `Shift` dash · `F` lampe · `G` roue d'armes · `1‑5` armes

**Manette (PS4 / PS5 / Xbox)**
- Stick gauche déplacer · stick droit viser · `R2` tirer · `L2` viser
- `L1` (maintenir) roue d'armes · `Rond` dash · `Carré` recharger · `Options` paramètres
- Dans le menu : `Croix` commencer · `Carré` paramètres

## 🛠️ Lancer en local (optionnel, pour développeurs)

Le jeu utilise des modules ES : il faut un petit serveur (le double‑clic sur `index.html` ne suffit pas).

```bash
cd robot-chase
python3 -m http.server 8000
# puis ouvrir http://localhost:8000
```

## 📁 Structure

```
index.html        page du jeu
js/main.js         point d'entrée
js/core/           moteur (orchestrateur)
js/modules/        monde, ennemis, combat, HUD, contrôles, viewmodel…
js/config/         configuration des armes
css/               interface
```
