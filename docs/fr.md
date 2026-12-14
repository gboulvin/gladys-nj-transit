# NJ Transit

Prochains trains et retards des gares du New Jersey (trains NJ Transit), lus via l'API cloud de NJ Transit. États-Unis uniquement.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **NJ Transit** et cliquez sur **Installer**.
3. Attendez que le conteneur démarre : l'intégration apparaît dans la liste.

## Configuration

1. Créez un compte gratuit sur le [portail développeur NJ Transit](https://developer.njtransit.com) et demandez l'accès à l'API des données ferroviaires.
2. Ouvrez l'onglet **Configuration** et saisissez l'**identifiant** et le **mot de passe** de ce compte.
3. Saisissez les **codes des gares** à suivre, séparés par des virgules (par exemple `NY` pour New York Penn, `NP` pour Newark Penn, `TR` pour Trenton).
4. Choisissez l'**intervalle de rafraîchissement** (60 s minimum, 300 s par défaut : l'API NJ Transit limite le nombre de requêtes).
5. Enregistrez, puis appuyez sur **Tester la connexion NJ Transit**.

## Appareils

Chaque gare devient un appareil avec quatre valeurs en lecture seule : minutes avant le prochain départ, son retard en minutes, sa destination et sa voie. Les trains supprimés sont ignorés.

## Scènes et tableaux de bord

- **Déclencheurs** : _Train en retard_ et _Train supprimé_, avec un filtre de gare et les variables `station_code`, `train`, `destination` (et `delay_minutes`). Un retard est annoncé une fois par train, puis de nouveau s'il augmente de 5 minutes ou plus. La première lecture après un démarrage sert de référence et n'envoie aucun événement.
- **Actions** : _Actualiser les départs_ (sortie `stations`) et _Obtenir le prochain départ_ (sorties `found`, `minutes`, `delay_minutes`, `destination`, `track`).
- **Widget** _Prochains trains_ : prochain départ, destination et voie de chaque gare, avec un bouton d'actualisation.

## Aide

Une question ou un problème ? Posez-la sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez une issue sur le [dépôt GitHub](https://github.com/gboulvin/gladys-nj-transit/issues).
