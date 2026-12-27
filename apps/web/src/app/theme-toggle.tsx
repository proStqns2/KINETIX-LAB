import { Button } from '@kinetix/ui';
import { Moon, Sun } from 'lucide-react';
import { useLab } from '@/store/lab';

export function ThemeToggle() {
  const theme = useLab((s) => s.theme);
  const setTheme = useLab((s) => s.setTheme);
  const dark = theme === 'studio';
  const label = dark ? 'Passer au thème clair Cathédrale' : 'Passer au thème sombre Studio Grid';
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      title={label}
      className="bg-transparent"
      onClick={() => setTheme(dark ? 'cathedrale' : 'studio')}
    >
      {dark ? <Sun size={18} aria-hidden="true" /> : <Moon size={18} aria-hidden="true" />}
    </Button>
  );
}
