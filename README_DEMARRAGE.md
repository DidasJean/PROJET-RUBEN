# Ruben's SARL - Demarrage

## Prerequis

- Installer Node.js 22 ou plus.
- Dezipper le projet dans un dossier simple, par exemple `C:\Users\Nom\Desktop\ruben-s-service-hub-main`.

## Demarrage rapide sur Windows

Double-cliquer sur :

```bat
DEMARRER_WINDOWS.bat
```

Le script installe les dependances si besoin, cree `.env` depuis `.env.example`, puis lance le projet.

Adresse locale :

```txt
http://127.0.0.1:8080
```

## Demarrage manuel

```powershell
npm install
npm run dev
```

## Compte admin initial

```txt
Email : admin@rubens.com
Mot de passe : Admin@12345
```

La base de donnees SQLite est creee automatiquement au premier lancement dans le dossier `.data`.

## Important

- Ne pas supprimer `src/router.tsx`.
- Ne pas supprimer `src/routeTree.gen.ts`.
- Si le port 8080 est deja utilise, fermer l'ancien serveur puis relancer.
- Pour Google Maps, verifier la cle dans `.env`.
