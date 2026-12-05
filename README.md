# Tempo

Application web responsive en français pour préparer des séances de sport, les lancer à la salle et suivre ses performances.

## Démarrer

```bash
npm install
npm run dev
```

Sans configuration Supabase, l’application affiche d’abord les options de connexion et d’inscription avec un avertissement de configuration. Le mode démo doit être choisi explicitement ; ses changements sont enregistrés dans le navigateur courant uniquement et ne sont pas synchronisés entre appareils.

## Faire tester l’application

### Avec des proches sur le même Wi-Fi

1. Démarrer Vite sur le réseau local :

   ```bash
   npm run dev -- --host 0.0.0.0
   ```

2. Repérer l’adresse IPv4 de l’ordinateur avec `ipconfig` (section Wi-Fi).
3. Depuis leur téléphone ou ordinateur connecté au même Wi-Fi, ouvrir `http://ADRESSE_IPV4:5173` (par exemple `http://192.168.1.25:5173`).
4. Si Windows le demande, autoriser Node.js sur le réseau privé.

Le mode démo convient pour une première découverte, mais ses données restent dans le navigateur et l’appareil de chaque testeur. Pour tester les comptes et la synchronisation, configure Supabase comme ci-dessous et ajoute aussi l’adresse locale utilisée aux URL de redirection autorisées dans **Authentication → URL Configuration**.

### À distance

Déployer l’application sur un hébergeur statique comme Vercel : commande de build `npm run build`, dossier de sortie `dist`, et variables `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` configurées dans le projet d’hébergement. Le fichier `.vercelignore` exclut les fichiers `.env`, les dépendances et le dossier de build lors de l’envoi du projet. Ajouter ensuite le domaine HTTPS fourni par l’hébergeur aux URL autorisées dans **Authentication → URL Configuration** de Supabase.

Pour une bêta, utilise de préférence un projet Supabase séparé de tes données personnelles. La clé `anon`/publishable peut être utilisée côté navigateur ; ne configure jamais la clé `service_role` dans l’application ou l’hébergeur.

## Activer les comptes et la synchronisation

1. Créer un projet Supabase.
2. Dans le SQL Editor Supabase, exécuter dans l’ordre [`supabase/migrations/20261125100000_create_user_training_data.sql`](./supabase/migrations/20261125100000_create_user_training_data.sql) puis [`supabase/migrations/20261126110000_add_delete_account.sql`](./supabase/migrations/20261126110000_add_delete_account.sql).
3. Activer la connexion par e-mail/mot de passe dans **Authentication → Providers → Email** et autoriser les inscriptions.
4. Ajouter `http://localhost:5173` à la Site URL et aux URL de redirection autorisées dans **Authentication → URL Configuration**.
5. Copier `.env.example` vers `.env.local` et y renseigner l’URL du projet et sa clé publique (publishable/anon). **Ne jamais utiliser une clé `service_role` dans l’application web.**
6. Redémarrer le serveur de développement.

Une fois configurée, l’app permet de créer un compte, de se connecter avec un mot de passe, de demander sa réinitialisation par e-mail et de supprimer définitivement le compte depuis les paramètres. Les séances et l’historique sont synchronisés dans une ligne privée par compte, protégée par Row Level Security. L’application requiert une connexion réseau : aucun mode hors ligne ni synchronisation en arrière-plan n’est prévu.

## Déploiement GitHub Pages et installation PWA

Le workflow [`.github/workflows/deploy-pages.yml`](./.github/workflows/deploy-pages.yml) construit et publie le site sur GitHub Pages à chaque push sur `main`. Sans configuration Supabase, l’application reste utilisable en mode démo ; l’authentification et la synchronisation seront configurées séparément.

1. Dans **Settings → Pages**, choisir **GitHub Actions** comme source de déploiement.
2. Pousser les changements sur `main` ; l’URL publiée apparaît dans l’exécution du workflow.

Une fois le site publié en HTTPS, ouvrir son URL sur le téléphone. Sur iOS, utiliser **Partager → Sur l’écran d’accueil** dans Safari ; sur Android, choisir **Installer l’application** dans le menu de Chrome. La PWA met en cache ses ressources statiques. Quand Supabase sera configuré, la connexion et les données de compte nécessiteront toujours une connexion Internet.

## Fonctions incluses

- Séances nommées librement, types prédéfinis et catégories personnalisées.
- Catalogue d’exercices éditable, favoris et filtres par groupe musculaire ou matériel.
- Séries, répétitions, charges, repos, supersets et propositions d’exercices alternatifs dans les modèles de séance.
- Réorganisation des exercices par glisser-déposer ou commandes accessibles au clavier.
- Planification des séances à une date choisie, affichée sur l’accueil et conservée avec les données du compte.
- Mode séance active avec enregistrement des séries, minuteur de repos et rappel des dernières performances.
- Historique filtrable par période et type, résumé hebdomadaire et progression par exercice.

Les données historiques enregistrées avant l’ajout du calendrier sont normalisées au chargement ; les séances planifiées commencent alors avec une liste vide.
