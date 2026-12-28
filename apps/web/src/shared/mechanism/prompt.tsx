import type { SparkImage } from '@kinetix/spark-core';
import { Button } from '@kinetix/ui';
import { ArrowRight, ImagePlus, X } from 'lucide-react';
import Image from '@/shared/image';
import { type ChangeEvent, type FormEvent, useId, useRef, useState } from 'react';
import { useLab } from '@/store/lab';

export const EXAMPLES = [
  'Bielle-manivelle, manivelle 45 mm et bielle 140 mm',
  'Joint de cardan entre deux arbres concourants',
  'Réducteur planétaire à 3 satellites',
  "Benne d'un camion levée par vérin",
] as const;

export const PLACEHOLDER = 'Une manivelle de 40 mm entraîne une bielle de 120 mm';

const MAX_IMAGE_BYTES = 1_000_000;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
const isImageType = (type: string): type is SparkImage['mimeType'] =>
  (IMAGE_TYPES as readonly string[]).includes(type);

/** Lecture locale d'un fichier autorisé ; l'image ne quitte le navigateur que lors d'une analyse demandée. */
function readImage(file: File): Promise<SparkImage> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('lecture impossible'));
    reader.onload = () => {
      const result = String(reader.result ?? '');
      const separator = result.indexOf(',');
      const header = result.slice(0, separator);
      const data = result.slice(separator + 1);
      const mimeType = header.slice(5, -7);
      if (
        separator < 0 ||
        !header.startsWith('data:') ||
        !header.endsWith(';base64') ||
        !isImageType(mimeType) ||
        !data
      ) {
        reject(new Error('format illisible'));
        return;
      }
      resolve({ data, mimeType });
    };
    reader.readAsDataURL(file);
  });
}

interface PromptProps {
  label: string;
  allowAi?: boolean;
  examples?: number;
}

/** Saisie d'un énoncé. Champ vide : l'exemple affiché est calculé. Entrée lance le calcul, Maj + Entrée va à la ligne. */
export function PromptForm({ label, allowAi = true, examples = EXAMPLES.length }: PromptProps) {
  const id = useId();
  const submit = useLab((s) => s.submit);
  const pending = useLab((s) => s.outcome?.kind === 'ai-pending');
  const [text, setText] = useState('');
  const [image, setImage] = useState<SparkImage | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [reading, setReading] = useState(false);
  const file = useRef<HTMLInputElement>(null);

  const run = (value: string, includeImage = false) => {
    setText(value);
    void submit(value, { allowAi, image: includeImage ? (image ?? undefined) : undefined });
  };
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    run(text.trim() || (image ? 'Analyse de l’image fournie' : PLACEHOLDER), Boolean(image));
  };
  const choose = async (e: ChangeEvent<HTMLInputElement>) => {
    const chosen = e.target.files?.[0];
    e.target.value = '';
    if (!chosen) return;
    setImage(null);
    setImageError(null);
    if (!isImageType(chosen.type)) {
      setImageError('Formats acceptés : JPEG, PNG ou WebP.');
      return;
    }
    if (chosen.size > MAX_IMAGE_BYTES) {
      setImageError('Image de plus de 1 Mo : compressez-la avant de l’envoyer.');
      return;
    }
    setReading(true);
    try {
      setImage(await readImage(chosen));
    } catch {
      setImageError('Impossible de lire cette image. Choisissez un autre fichier.');
    } finally {
      setReading(false);
    }
  };
  const preview = image ? `data:${image.mimeType};base64,${image.data}` : null;

  return (
    <form onSubmit={onSubmit} className="@container">
      <label htmlFor={id} className="mb-2 block font-medium text-sm">
        {label}
      </label>
      <div className="flex @md:flex-row flex-col items-end gap-2 rounded-xl border border-line-strong bg-sunken/90 p-2 shadow-lg transition-[border-color,box-shadow] focus-within:border-accent focus-within:ring-2 focus-within:ring-accent/20">
        <textarea
          id={id}
          rows={2}
          value={text}
          maxLength={1500}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) onSubmit(e);
          }}
          placeholder={PLACEHOLDER}
          className="min-h-12 w-full flex-1 resize-none bg-transparent px-2 py-1 text-base text-ink outline-none placeholder:text-ink-faint"
        />
        <Button type="submit" variant="primary" disabled={pending || reading}>
          {image ? 'Analyser l’image' : 'Tracer'}
          <ArrowRight size={16} aria-hidden="true" />
        </Button>
      </div>
      {allowAi && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="home-prompt-secondary"
            disabled={pending || reading}
            onClick={() => file.current?.click()}
          >
            <ImagePlus size={16} aria-hidden="true" />
            {reading ? 'Lecture…' : image ? 'Changer l’image' : 'Analyser une image'}
          </Button>
          <input
            ref={file}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            aria-label="Image de mécanisme"
            className="hidden"
            onChange={choose}
          />
          {image && preview && (
            <div className="flex items-center gap-2 rounded-md border border-line bg-sunken p-1.5">
              <Image
                src={preview}
                alt="Aperçu de l’image à analyser"
                width={40}
                height={40}
                unoptimized
                className="size-10 rounded object-cover"
              />
              <span className="text-ink-muted text-xs">Image prête</span>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Retirer l’image"
                onClick={() => {
                  setImage(null);
                  setImageError(null);
                }}
              >
                <X size={15} aria-hidden="true" />
              </Button>
            </div>
          )}
        </div>
      )}
      {imageError && (
        <p role="alert" className="mt-2 text-danger text-sm">
          {imageError}
        </p>
      )}
      <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1" aria-label="Exemples d'énoncés">
        {EXAMPLES.slice(0, examples).map((e) => (
          <li key={e}>
            <button
              type="button"
              onClick={() => {
                setImage(null);
                run(e);
              }}
              className="home-prompt-example py-1 text-left text-ink-muted text-sm underline decoration-line-strong underline-offset-4 hover:text-ink hover:decoration-accent"
            >
              {e}
            </button>
          </li>
        ))}
      </ul>
    </form>
  );
}
