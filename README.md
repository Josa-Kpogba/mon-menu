# 🍽️ Mon Menu Hebdomadaire

Application web pour générer et personnaliser ton menu de la semaine automatiquement.

## Fonctionnalités
- 📅 Génération intelligente du menu (logique anti-répétition)
- 🔒 Verrouillage de repas avant régénération
- ✏️ Personnalisation des listes de repas
- 🛒 Liste de courses automatique
- 💾 Sauvegarde locale dans le navigateur

---

## Déploiement sur Vercel (gratuit)

### Étape 1 — Mettre sur GitHub
1. Va sur [github.com](https://github.com) et connecte-toi (ou crée un compte)
2. Clique sur **"New repository"** (bouton vert en haut à droite)
3. Nomme-le `mon-menu` — laisse tout par défaut — clique **"Create repository"**
4. Sur la page suivante, clique **"uploading an existing file"**
5. Glisse-dépose **tous les fichiers de ce dossier** (pas le dossier lui-même, les fichiers dedans)
6. Clique **"Commit changes"**

### Étape 2 — Déployer sur Vercel
1. Va sur [vercel.com](https://vercel.com) et connecte-toi avec ton compte GitHub
2. Clique **"Add New Project"**
3. Sélectionne ton dépôt `mon-menu`
4. Vercel détecte automatiquement que c'est un projet Vite/React
5. Clique **"Deploy"** — attends 1-2 minutes
6. 🎉 Ton app est en ligne ! Tu reçois un lien du style `mon-menu.vercel.app`

### Étape 3 — Personnaliser ton lien (optionnel)
Dans Vercel > Settings > Domains, tu peux changer le nom de ton lien.

---

## Développement local (optionnel)
Si tu veux modifier l'app sur ton ordinateur :
```bash
npm install
npm run dev
```
