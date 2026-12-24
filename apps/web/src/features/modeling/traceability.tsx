import type { LabProject, ValidationResult } from '@kinetix/modeling-core';

export function TraceabilityMatrix({ project, result }: { project: LabProject; result: ValidationResult }) {
  const requirements = project.nodes.filter((node) => node.kind === 'requirement');
  const blocks = project.nodes.filter((node) => node.kind === 'block' || node.kind === 'interfaceBlock');
  return (
    <div>
      <h2 className="font-semibold text-lg">Matrice de traçabilité</h2>
      <p className="mt-1 text-ink-muted text-sm">
        Index dérivé des arêtes satisfy, verify, deriveReqt, refine, trace et allocate.
      </p>
      {requirements.length === 0 || blocks.length === 0 ? (
        <p className="mt-4 text-ink-muted text-sm">
          Ajoutez une exigence et un bloc pour construire la matrice.
        </p>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <caption className="sr-only">Exigences et blocs reliés</caption>
            <thead>
              <tr>
                <th className="border-line border-b p-2">Exigence</th>
                {blocks.map((block) => (
                  <th key={block.id} className="border-line border-b p-2">
                    {block.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {requirements.map((requirement) => (
                <tr key={requirement.id}>
                  <th className="border-line border-b p-2 font-medium">{requirement.name}</th>
                  {blocks.map((block) => {
                    const linked = result.traceability.some(
                      (row) => row.requirementId === requirement.id && row.blockId === block.id,
                    );
                    return (
                      <td
                        key={block.id}
                        className="border-line border-b p-2 text-center"
                        aria-label={
                          linked
                            ? `${requirement.name} relié à ${block.name}`
                            : `${requirement.name} non relié à ${block.name}`
                        }
                      >
                        {linked ? '✓' : '—'}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="mt-3 text-ink-muted text-xs">
        {result.traceability.length} relation(s) d’index recalculée(s) depuis le graphe.
      </p>
    </div>
  );
}
