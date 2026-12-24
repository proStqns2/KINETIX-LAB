import { Button } from '@kinetix/ui';
import { REPOSITORY } from '@/app/footer';

export function Profile() {
  return (
    <section aria-labelledby="profil" className="border-line border-t">
      <div className="mx-auto flex max-w-[90rem] flex-wrap items-end justify-between gap-x-16 gap-y-8 px-4 py-16 sm:px-6 lg:px-10">
        <div>
          <h2 id="profil" className="font-bold font-wide text-3xl">
            Ryad Yazidi
          </h2>
          <p className="mt-2 text-ink-muted text-lg">Architecte logiciel & systèmes mécaniques</p>
          <p className="mt-4 max-w-[38rem]">
            Une question, une erreur de calcul, un mécanisme qui manque ? Écrivez-moi sur GitHub.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button asChild variant="primary">
            <a href={`${REPOSITORY}/issues/new`}>Me contacter sur GitHub</a>
          </Button>
          <Button asChild>
            <a href="https://github.com/proStqns2">Voir mon profil</a>
          </Button>
        </div>
      </div>
    </section>
  );
}
