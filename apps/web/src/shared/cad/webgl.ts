export interface WebGLSupport {
  supported: boolean;
  message: string | null;
}

/** Teste le contexte avant l'import/la création de THREE.WebGLRenderer. */
export function detectWebGL(): WebGLSupport {
  if (typeof document === 'undefined')
    return { supported: false, message: 'WebGL indisponible hors navigateur.' };
  try {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl2') ?? canvas.getContext('webgl');
    if (!context) return { supported: false, message: 'Aucun contexte WebGL n’est disponible.' };
    context.getExtension('WEBGL_lose_context')?.loseContext();
    return { supported: true, message: null };
  } catch (error) {
    return { supported: false, message: error instanceof Error ? error.message : String(error) };
  }
}
