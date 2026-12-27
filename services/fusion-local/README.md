# Prototype de connecteur local Fusion 360

**Statut : prototype non validé.** Ce dossier doit être testé dans Fusion 360 sur un poste local ;
il ne fait pas partie du build Next.js et ne doit pas être déployé sur Vercel.

Fusion360DevTools est une collection d'outils pour développer des add-ins Fusion 360. Ce n'est ni un
moteur 3D autonome ni un service HTTP prêt à l'emploi. Ce prototype original ne copie pas son code :
il utilise uniquement l'API publique de Fusion pour lire le nom du document actif au démarrage de
l'add-in. Il ne modifie pas la géométrie, n'exporte aucun fichier et n'exécute aucun Python ou JSCAD
depuis le navigateur.

## Périmètre de lecture seule

- `GET /health` : état du serveur local ;
- `GET /document` : instantané `{ "available", "documentName" }` capturé au démarrage ;
- toute méthode POST est refusée avec `405 read_only` ;
- le serveur écoute uniquement sur `127.0.0.1` et exige un jeton Bearer d'au moins 16 caractères.

L'instantané n'est pas actualisé en direct. Aucun appel à `adsk` n'est effectué depuis le thread HTTP.
Cette limitation est volontaire pour le prototype ; une future version devra définir une file de
traitement sur le thread principal de Fusion avant d'ajouter des opérations sur le document.

## Installation locale et validation humaine

1. Copier le dossier `KinetixFusionConnector` dans le dossier `AddIns` de Fusion 360 :
   - Windows : `%APPDATA%\\Autodesk\\Autodesk Fusion 360\\API\\AddIns\\` ;
   - macOS : `~/Library/Application Support/Autodesk/Autodesk Fusion 360/API/AddIns/`.
2. Définir dans l'environnement de Fusion un jeton local long et aléatoire, sans le commiter :
   `KINETIX_FUSION_TOKEN`. Le port par défaut est `8765` ; `KINETIX_FUSION_PORT` peut le remplacer.
3. Dans Fusion 360, ouvrir **Scripts and Add-Ins**, sélectionner `KinetixFusionConnector`, puis
   cliquer sur **Run**. Ne pas activer « Run on Startup » pendant les essais.
4. Vérifier manuellement les deux routes avec un client local et le jeton dans l'en-tête
   `Authorization: Bearer ...`. Ne jamais exposer ce port sur une interface publique.

Les tests du transport peuvent être exécutés sans Fusion 360 :

```sh
python3 -m unittest discover -s services/fusion-local/tests -v
```

Ces tests valident uniquement le serveur HTTP local. L'add-in doit encore être validé dans Fusion 360 ;
aucun badge de fonctionnement Fusion n'est revendiqué.

## Référence

- [Fusion360DevTools](https://github.com/AutodeskFusion360/Fusion360DevTools), licence MIT : référence
  d'add-in et de manifest, sans code repris.
- La documentation d'installation des add-ins Autodesk décrit les emplacements Windows et macOS.
