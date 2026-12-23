# Mise en ligne : Vercel + base MySQL Hostinger
1. vercel.com > Add New > Project > importez le dépôt `enquete` (préréglage « Other »).
2. Ajoutez les variables d’environnement listées dans `.env.exemple` (avec vos mots de passe), puis Deploy.
3. Envoyez une réponse d’essai et vérifiez-la sur `/admin`.

La table `stockage` est créée automatiquement au premier accès. Ne mettez jamais de mot de passe dans le dépôt.

# Essai local
`npm install` puis `npm run dev` → http://localhost:3000 (mot de passe : `admin`, réponses dans `donnees/`).
Pour essayer avec la base Hostinger : copiez `.env.exemple` en `.env`, remplissez-le, puis `node --env-file=.env dev.js --local`.
