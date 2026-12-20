# Allure

App web (iPhone, Android, ordinateur) pour suivre ses séances de course, vélo et natation, avec carte, GPX et conseils de récupération.

## Mise en ligne

1. Dans le dépôt : **Settings → Pages → Source : GitHub Actions**.
2. Onglet **Actions → Allure → Run workflow**.
3. Ouvre l'adresse affichée dans Safari, puis **Partager → Sur l'écran d'accueil**.

## Synchronisation Garmin automatique (facultative)

1. Sur connect.garmin.com : **Paramètres → Compte → Personal API Token → Create Key** (durée maximale : un an).
2. Dans l'app : **Profil → Synchronisation Garmin → Générer**. Garde cette clé dans tes mots de passe.
3. Dans le dépôt : **Settings → Secrets and variables → Actions**, crée `GARMIN_API_KEY` et `ALLURE_CLE`.
4. Relance l'action, puis touche **Activer** dans l'app.

L'action passe toutes les deux heures et récupère jusqu'à 60 séances par passage, sur les 365 derniers jours.
Les fichiers de `data/` sont chiffrés (AES-256-GCM, clé dérivée par PBKDF2). Dans un dépôt public, leur nombre et leur date de dépôt restent visibles, pas leur contenu.

## Apple Watch

Une page web n'a pas accès à Santé. Importe l'export complet (Santé → photo de profil → Exporter toutes les données de santé) ou un fichier FIT/GPX d'une app d'export.

## Strava

**Profil → Importer de Strava** : lit l'archive officielle du compte (`activities.csv` et le dossier `activities/`). Pas de connexion par l'API : sa politique (juin 2026) limite la conservation des données à 7 jours et interdit de les combiner avec d'autres sources.

## Plan d'entraînement

Onglet **Plan** : date, type, distance, dénivelé et temps visé de la course. Au plus 3 entraînements et 2 récupérations actives par semaine.

## Parcours et relief

**Plan → Mon lieu d'entraînement** : adresse ou position. Relief et adresses par la Géoplateforme IGN, itinéraires par le serveur Valhalla public de FOSSGIS (1 requête par seconde, usage personnel), © OpenStreetMap.

## Données

Tout est enregistré sur l'appareil. **Profil → Sauvegarder** crée un fichier à réimporter sur un autre appareil.

Les temps de repos sont des repères d'entraînement, pas un avis médical.

## Reprise après blessure

**Plan → Reprendre la course en douceur** : questionnaire, signes d'alerte, puis étapes de marche et de course. La douleur pendant la séance et le lendemain matin décide si l'étape suivante est ouverte, répétée ou reculée. Minuteur guidé avec signaux sonores.

Les étapes sont calculées par `js/reprise.js` à partir de principes publiés. Les tableaux de La Clinique Du Coureur (tous droits réservés) ne sont pas dans ce dépôt : on peut coller son propre exemplaire dans l'app, il reste sur l'appareil. Projet non affilié.
