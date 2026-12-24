# 0001. Moteur local d'abord, IA en renfort

**Décision.** Une phrase est lue par un moteur déterministe dans le navigateur. L'IA n'est appelée que si ce
moteur ne reconnaît rien, si une clé est configurée et si le disjoncteur est fermé.

**Raison.** Le site marche sans clé, sans réseau et sans coût. Un résultat est reproductible.

**Détails.** Un budget de 5 s couvre tous les essais et tous les fournisseurs. Le navigateur attend 6 s pour
recevoir la réponse du serveur. Trois échecs ouvrent le disjoncteur pendant 60 s.

**Limite.** Disjoncteur, quotas et télémétrie vivent en mémoire, donc par instance serverless. Le plafond
quotidien n'est pas global. Un stockage partagé lèvera cette limite.
