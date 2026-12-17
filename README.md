# Activité Pratique N°5 : Sécurité des systèmes distribués (OAuth2, OIDC, Keycloak)

**Module :** Systèmes Distribués et DevOps 2026 · Master SDIA, ENSET
**Encadrant :** Pr. Mohamed YOUSSFI
**Réalisé par :** Badr Eddine Toubani

[![CI](https://github.com/toubani12/Oauth2-oidc-keycloak/actions/workflows/ci.yml/badge.svg)](https://github.com/toubani12/Oauth2-oidc-keycloak/actions/workflows/ci.yml)

L'activité comporte deux parties. La première porte sur la mise en place de Keycloak et l'étude des flux OAuth 2.0 avec Postman. La seconde sécurise une architecture micro-services Spring Boot / Angular avec Keycloak comme fournisseur d'identité OIDC.

## Architecture

```mermaid
flowchart LR
    U[Navigateur] -->|Authorization Code + PKCE| KC[Keycloak<br/>enset-realm :8080]
    U --> NG[Angular ecom-app<br/>:4200]
    NG -->|Bearer JWT| INV[inventory-service<br/>:8087]
    NG -->|Bearer JWT| ORD[order-service<br/>:8088]
    ORD -->|OpenFeign + JWT propagé| INV
    INV -. JWKS .-> KC
    ORD -. JWKS .-> KC
```

| Composant | Technologie | Port |
|---|---|---|
| Keycloak (realm `enset-realm`) | Keycloak 26 en mode `start-dev` | 8080 |
| inventory-service | Spring Boot 3.5, Resource Server JWT, JPA/H2 | 8087 |
| order-service | Spring Boot 3.5, Resource Server JWT, OpenFeign, JPA/H2 | 8088 |
| ecom-app | Angular 19, keycloak-js 26 | 4200 |

## Structure du dépôt

```
part1-keycloak/
  config/          realm enset-realm (rôles USER, ADMIN), clients app-test et app-service
  postman/         collection Partie 1 : Password, Refresh Token, Client Credentials
  illustrations/   synthèses des réponses obtenues (tokens masqués)
part2-microservices/
  backend/         inventory-service, order-service
  frontend/        ecom-app (Angular)
  config/          clients Keycloak ecom-ui (PKCE) et ecom-postman
  postman/         collection Partie 2 : appels sécurisés par rôle
  tests/           tests d'intégration HTTP (JWT signés localement)
captures/          captures de l'application en local
scripts/local.mjs  démarrage / arrêt de toute la pile
.github/workflows  CI : tests Maven, tests HTTP, build Angular
```

## Partie 1 : Keycloak et flux OAuth 2.0

| Étape demandée | Réalisation |
|---|---|
| Télécharger et démarrer Keycloak | `bin/kc.sh start-dev --http-host=127.0.0.1` (Keycloak 26 utilisé à la place de la version 19, l'API OIDC est la même) |
| Créer un compte Admin | Compte administrateur créé au premier démarrage sur `http://127.0.0.1:8080` |
| Créer une Realm | `enset-realm` ([export](part1-keycloak/config/enset-realm-realm.json)) |
| Créer un client à sécuriser | `app-test` : client public, Direct Access Grants activé ([config](part1-keycloak/config/app-test.json)) ; `app-service` : client confidentiel avec compte de service ([config](part1-keycloak/config/app-service.json)) |
| Créer des utilisateurs | `user1` (et utilisateurs de démonstration) |
| Créer des rôles et les affecter | Rôles de realm `USER` et `ADMIN`, affectés aux utilisateurs |
| Tests Postman | [Collection Partie 1](part1-keycloak/postman/oauth2-keycloak.postman_collection.json) |

Les trois requêtes Postman visent l'endpoint `POST {{issuer}}/protocol/openid-connect/token` :

1. **Password Grant** : `grant_type=password`, `client_id=app-test`, identifiants de l'utilisateur. La réponse contient un `access_token` (300 s), un `refresh_token` (1800 s), `token_type=Bearer` et `scope=email profile`.
2. **Refresh Grant** : `grant_type=refresh_token` avec le refresh token reçu ; Keycloak renvoie une nouvelle paire de tokens sans redemander le mot de passe.
3. **Client Credentials** : `grant_type=client_credentials` avec `client_id=app-service` et son `client_secret` ; le token obtenu représente le compte de service du client et ne contient pas de refresh token.

**Analyse des JWT.** L'Access Token est signé en RS256 et porte notamment `iss`, `azp`, `preferred_username`, `scope` et les rôles dans `realm_access.roles`. Le Refresh Token est signé en HS512 (`typ: Refresh`), destiné à la realm elle-même (`aud` = issuer), avec une durée de vie de 1800 s.

**Paramètres des tokens.** Les durées se règlent dans *Realm settings → Sessions / Tokens* (*Access Token Lifespan*, *SSO Session Idle*, *SSO Session Max*). Après modification, on relance la requête Password Grant et on compare `expires_in` et `refresh_expires_in`.

Les secrets et mots de passe ne sont pas versionnés : la collection utilise le coffre Postman (`{{vault:...}}`).

<p>
  <img src="part1-keycloak/illustrations/12-token-response.svg" width="49%">
  <img src="part1-keycloak/illustrations/13-refresh-token-claims.svg" width="49%">
</p>

## Partie 2 : Micro-services Spring / Angular sécurisés

**Keycloak.** Le client `ecom-ui` est public et utilise le flux Authorization Code avec PKCE (S256). Un mapper d'audience ajoute `ecom-api` dans les tokens ; les services rejettent tout JWT qui n'a pas cette audience.

**Backend.** Les deux services sont des Resource Servers OAuth2. Ils valident la signature via le JWKS de Keycloak, l'issuer et l'audience, puis convertissent `realm_access.roles` en autorités Spring (`RealmRoleConverter`).

| Endpoint | Service | Rôle requis |
|---|---|---|
| `GET /api/products` | inventory | `ADMIN` |
| `GET /api/products/{id}` | inventory | `USER` ou `ADMIN` |
| `GET /api/orders`, `GET /api/orders/{id}` | order | `USER` |

`order-service` appelle `inventory-service` avec OpenFeign ; un intercepteur propage le JWT de l'utilisateur pour récupérer le nom des produits d'une commande.

**Frontend.** `keycloak-js` gère la connexion. Un guard vérifie les rôles par route (redirection vers `/access-denied` sinon) et un intercepteur HTTP rafraîchit le token (`updateToken(30)`) puis ajoute l'en-tête `Authorization: Bearer` aux seuls appels des API.

### Captures

| Connexion Keycloak | Accueil |
|---|---|
| ![Connexion](captures/connexion.png) | ![Accueil](captures/accueil.png) |
| **Produits (ADMIN)** | **Commandes (USER)** |
| ![Produits](captures/produits.png) | ![Commandes](captures/commandes.png) |
| **Détail d'une commande (Feign)** | |
| ![Détail](captures/detail.png) | |

## Lancement en local

Prérequis : Java 21, Maven, Node.js 22, Keycloak 26.

1. Démarrer Keycloak, puis importer `part1-keycloak/config/enset-realm-realm.json` et les clients de `part2-microservices/config/`.
2. Créer les utilisateurs et leur affecter les rôles `USER` / `ADMIN`.
3. Lancer toute la pile :

```bash
export KEYCLOAK_HOME=/chemin/vers/keycloak   # optionnel : démarre aussi Keycloak
node scripts/local.mjs start                 # services + Angular
node scripts/local.mjs stop
```

L'application est disponible sur http://localhost:4200.

## Tests et CI

```bash
mvn -f part2-microservices/backend/inventory-service/pom.xml verify
mvn -f part2-microservices/backend/order-service/pom.xml verify
node part2-microservices/tests/api-integration.mjs
```

Les tests d'intégration démarrent les services avec un JWKS local et vérifient les refus (sans token, mauvaise audience, token expiré, rôle insuffisant), les accès autorisés par rôle et la propagation du JWT via Feign. La CI GitHub Actions exécute ces tests et le build Angular à chaque push.

## Références

- Vidéos de l'activité : [Partie 1](https://www.youtube.com/watch?v=GkdfhMiok3c) · [Partie 2 (1)](https://www.youtube.com/watch?v=33B_nQgQaSs) · [Partie 2 (2)](https://www.youtube.com/watch?v=YQRYMKbfJTA)
- Projet de base : [ImaneMekkaoui1/distributed-security-oauth2-oidc-keycloak](https://github.com/ImaneMekkaoui1/distributed-security-oauth2-oidc-keycloak)
