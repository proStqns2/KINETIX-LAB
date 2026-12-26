import type { MechanismDef, Params } from '@kinetix/domain-kinematics';
import { interpret } from '@kinetix/spark-core';
import { useMemo } from 'react';
import { PLACEHOLDER } from '@/shared/mechanism/prompt';
import { useMobility, useModel } from '@/shared/mechanism/use-model';
import { useLab } from '@/store/lab';

/** Première phrase que le moteur relit exactement comme le modèle affiché, dimensions comprises. */
function matchingPhrase(def: MechanismDef, params: Params, typed: string | null): string {
  const spelled = def.params.map((p) => `${p.label.toLowerCase()} ${params[p.id]} ${p.unit}`.trim());
  const phrases = [typed, PLACEHOLDER, [def.name, ...spelled].join(', ')];
  const same = (phrase: string | null): phrase is string => {
    const read = phrase ? interpret(phrase) : null;
    return (
      read?.kind === 'match' &&
      read.def.id === def.id &&
      def.params.every((p) => read.params[p.id] === params[p.id])
    );
  };
  return phrases.find(same) ?? def.name;
}

/** Les quatre étapes, illustrées par le mécanisme affiché dans la démonstration au-dessus. */
export function HowItWorks() {
  const { def, params } = useModel();
  const outcome = useLab((s) => s.outcome);
  const mobility = useMobility(def, params, def.space);
  const typed = outcome?.kind === 'local' && outcome.ok ? outcome.input : null;
  const input = useMemo(() => matchingPhrase(def, params, typed), [def, params, typed]);
  const values = def.params.map((p) => `${p.symbol} = ${params[p.id]}${p.unit ? ` ${p.unit}` : ''}`);

  const steps = [
    {
      title: 'Vous décrivez',
      text: 'Le mécanisme, avec ou sans dimensions, dans vos mots.',
      proof: `« ${input} »`,
    },
    {
      title: 'Le moteur lit la phrase',
      text: 'Il reconnaît le mécanisme et rattache chaque valeur à sa dimension.',
      proof: [def.name, ...values].join(', '),
    },
    {
      title: 'Le solveur calcule',
      text: 'Il écrit les fermetures cinématiques et mesure leur rang.',
      proof: mobility
        ? `rang ${mobility.rc}, m = ${mobility.Ic} − ${mobility.rc} = ${mobility.m}, h = ${mobility.Ec} − ${mobility.rc} = ${mobility.h}`
        : 'Dimensions incompatibles : aucun calcul.',
    },
    {
      title: 'Vous vérifiez et exportez',
      text: 'Chaque nombre montre son calcul. Le schéma sort en trois formats, plus un lien à partager.',
      proof: 'SVG, PNG, TikZ',
    },
  ];
  return (
    <section id="parcours" aria-labelledby="etapes" className="home-section bg-sunken/30">
      <div className="home-section-inner">
        <div className="home-section-heading">
          <div>
            <p className="home-kicker">02 · Le parcours</p>
            <h2 id="etapes" className="home-section-title">
              Comment ça marche
            </h2>
          </div>
          <p className="home-section-description">
            Un seul modèle traverse les quatre temps : de votre phrase au fichier que vous pouvez réutiliser.
          </p>
        </div>
        <ol className="home-steps">
          {steps.map((step, index) => (
            <li key={step.title} className="home-step">
              <span className="home-step-number" aria-hidden="true">
                {String(index + 1).padStart(2, '0')}
              </span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
              <p className="home-step-proof">{step.proof}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
