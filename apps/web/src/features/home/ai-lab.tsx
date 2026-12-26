import { findTemplate } from '@kinetix/agents-core';
import { Badge, Button } from '@kinetix/ui';
import { Link } from '@tanstack/react-router';
import { ArrowRight, CheckCircle2, Cpu, ShieldCheck } from 'lucide-react';
import { Chat } from '@/shared/ai/chat';

/** Une console réelle du laboratoire : les mêmes agents que la page Agents, sans maquette. */
export default function AiLab() {
  const agent = findTemplate('generateur-ia');
  if (!agent) return null;

  return (
    <section id="ia" aria-labelledby="ai-lab-title" className="home-section home-ai">
      <div className="home-section-inner">
        <div className="home-section-heading">
          <div>
            <p className="home-kicker">01 · Laboratoire IA</p>
            <h2 id="ai-lab-title" className="home-section-title">
              L’ingénierie sciences, augmentée par l’IA.
            </h2>
            <p className="home-section-description">
              Explorez une idée avec un agent, puis vérifiez chaque résultat avec les solveurs du laboratoire.
              L’IA propose ; les calculs décident.
            </p>
          </div>
          <Badge tone="accent">Agents & solveurs</Badge>
        </div>

        <div className="home-ai-layout">
          <div className="home-ai-copy">
            <Badge tone="ok">Générateur IA · workflow réel</Badge>
            <h3>De votre énoncé à un modèle relu.</h3>
            <p>
              Décrivez un mécanisme ou une difficulté d’ingénierie. L’agent reconnaît la bibliothèque, calcule
              localement et ne sollicite le serveur que pour une demande nouvelle.
            </p>
            <ul className="home-ai-principles">
              <li>
                <Cpu size={18} aria-hidden="true" />
                <span>
                  <strong>Calcul local d’abord</strong>
                  <small>Les mécanismes connus restent hors réseau.</small>
                </span>
              </li>
              <li>
                <ShieldCheck size={18} aria-hidden="true" />
                <span>
                  <strong>Vérification humaine</strong>
                  <small>Chaque proposition est relue avant export.</small>
                </span>
              </li>
              <li>
                <CheckCircle2 size={18} aria-hidden="true" />
                <span>
                  <strong>Résultat traçable</strong>
                  <small>Le schéma, les paramètres et le raisonnement restent accessibles.</small>
                </span>
              </li>
            </ul>
            <Button asChild variant="primary">
              <Link to="/agents" search={{ id: 'generateur-ia' }}>
                Ouvrir l’atelier Agents
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </Button>
          </div>

          <section className="home-ai-console" aria-label="Console de l’agent Générateur IA">
            <div className="home-ai-console-header">
              <span className="font-mono text-ink-muted text-xs uppercase tracking-[0.12em]">
                Console de démonstration
              </span>
              <Badge tone="ok">Prêt à calculer</Badge>
            </div>
            <Chat agent={agent} />
          </section>
        </div>
      </div>
    </section>
  );
}
