import { Button } from '@kinetix/ui';
import { REPOSITORY } from '@/app/footer';

export function Profile() {
  return (
    <section aria-labelledby="profil" className="home-profile">
      <div className="home-profile-inner">
        <div>
          <p className="home-kicker">Un laboratoire ouvert</p>
          <h2 id="profil">Ryad Yazidi</h2>
          <p>Architecte logiciel & systèmes mécaniques</p>
          <p>Une question, une erreur de calcul, un mécanisme qui manque ? Écrivez-moi sur GitHub.</p>
        </div>
        <div className="home-profile-actions">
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
