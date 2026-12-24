# 0003. Produire `.vercel/output` nous-mêmes

**Décision.** `pnpm build:vercel` écrit la Build Output API v3 : fichiers statiques, une fonction `/api`, en-têtes
et routage. Le projet Vercel a pour racine `.` et n'a pas besoin de préréglage.

**Raison.** Site et API sortent du même build, donc du même commit. `pnpm serve` applique les mêmes en-têtes et
les mêmes routes en local, et les tests de navigateur portent sur ce résultat.

**À vérifier.** La fonction n'a encore tourné que sous Node 22 en local, pas sur Vercel.
