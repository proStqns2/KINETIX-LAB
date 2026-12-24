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
    <section aria-labelledby="etapes" className="border-line border-t">
      <div className="mx-auto max-w-[90rem] px-4 py-16 sm:px-6 lg:px-10">
        <h2 id="etapes" className="font-bold font-wide text-3xl">
          Comment ça marche
        </h2>
        <p className="mt-2 text-ink-muted">Les exemples ci-dessous suivent le mécanisme affiché plus haut.</p>
        <ol className="mt-10 grid gap-x-10 gap-y-8 sm:grid-cols-2 xl:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s.title} className="flex flex-col">
              <h3 className="font-semibold text-lg">
                <span className="mr-2 text-accent-ink tnum">{i + 1}.</span>
                {s.title}
              </h3>
              <p className="mt-2 text-ink-muted">{s.text}</p>
              <p className="mt-3 break-words font-mono text-sm">{s.proof}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
