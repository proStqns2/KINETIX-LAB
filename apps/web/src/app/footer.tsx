import { Link } from '@tanstack/react-router';

export const REPOSITORY = 'https://github.com/proStqns2/KINETIX-LAB';
const { shortSha, sha } = __BUILD_INFO__;

export function Footer() {
  return (
    <footer className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-line border-t bg-sunken px-4 py-4 text-ink-muted text-sm sm:px-6">
      <p>KINETIX LAB · laboratoire d’ingénierie sciences & IA</p>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
        <a href={REPOSITORY} className="py-1 hover:text-ink">
          Code source
        </a>
        <Link to="/status" className="py-1 font-mono text-xs hover:text-ink" title={`Commit ${sha}`}>
          build {shortSha}
        </Link>
      </div>
    </footer>
  );
}
