import { defaultParams, LIBRARY, type MechanismDef } from '@kinetix/domain-kinematics';
import { Badge, Button } from '@kinetix/ui';
import { Link } from '@tanstack/react-router';
import { ArrowRight, Box, MoveHorizontal } from 'lucide-react';
import { useMemo, useState } from 'react';
import { MechanismStage } from '@/shared/mechanism/stage';
import { useMobility } from '@/shared/mechanism/use-model';
import { useLab } from '@/store/lab';

/** Une bibliothèque interactive : le choix est un vrai modèle SI-Spark, pas une simple carte informative. */
export default function MechanismGallery() {
  const first = LIBRARY[0] as MechanismDef;
  const [selectedId, setSelectedId] = useState(first.id);
  const open = useLab((state) => state.open);
  const selected = LIBRARY.find((def) => def.id === selectedId) ?? first;
  const params = useMemo(() => defaultParams(selected), [selected]);
  const mobility = useMobility(selected, params, selected.space);

  return (
    <section id="mecanismes" aria-labelledby="galerie" className="home-section">
      <div className="home-section-inner">
        <div className="home-section-heading">
          <div>
            <p className="home-kicker">03 · La bibliothèque</p>
            <h2 id="galerie" className="home-section-title">
              Choisissez un mécanisme
            </h2>
            <p className="home-section-description">
              Douze scènes prêtes à animer. Ouvrez-en une dans SI-Spark pour modifier ses dimensions, ses
              liaisons et ses exports.
            </p>
          </div>
          <Badge tone="accent">{LIBRARY.length} modèles locaux</Badge>
        </div>

        <div className="home-gallery-layout">
          <ul className="home-gallery-list" aria-label="Mécanismes disponibles">
            {LIBRARY.map((def, index) => (
              <li key={def.id}>
                <button
                  type="button"
                  className="home-gallery-choice"
                  aria-pressed={selected.id === def.id}
                  onClick={() => setSelectedId(def.id)}
                >
                  <span className="home-gallery-choice-index">{String(index + 1).padStart(2, '0')}</span>
                  <span className="home-gallery-choice-name">{def.name}</span>
                </button>
              </li>
            ))}
          </ul>

          <div className="home-gallery-preview">
            <div className="home-gallery-preview-header">
              <div>
                <h3>{selected.name}</h3>
                <p>{selected.summary}</p>
              </div>
              <Badge tone="neutral">
                {selected.space === 'plan' ? (
                  <MoveHorizontal size={13} aria-hidden="true" />
                ) : (
                  <Box size={13} aria-hidden="true" />
                )}
                {selected.space === 'plan' ? 'Plan' : 'Espace'} · {selected.params.length} paramètres
              </Badge>
            </div>
            <div className="home-gallery-preview-body">
              <MechanismStage
                key={selected.id}
                def={selected}
                params={params}
                className="h-[20rem] sm:h-[26rem]"
              />
            </div>
            <div className="home-gallery-result">
              <p>
                {mobility ? (
                  <>
                    Calcul par défaut : <strong>m = {mobility.m}</strong> · <strong>h = {mobility.h}</strong>
                  </>
                ) : (
                  'Vérifiez les dimensions avant le calcul.'
                )}
              </p>
              <Button asChild variant="primary">
                <Link
                  to="/spark"
                  search={{ m: selected.id, ...params }}
                  onClick={() => open(selected.id, params)}
                >
                  Ouvrir dans SI-Spark
                  <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
