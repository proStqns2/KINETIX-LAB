import { findMechanism, type Params, type Space } from '@kinetix/domain-kinematics';
import { parseLabSearch } from '@kinetix/modeling-core/bridge';
import { Link as TanStackLink, useNavigate as useTanstackNavigate, useRouter } from '@tanstack/react-router';
import { type AnchorHTMLAttributes, type ReactNode, useCallback, useMemo } from 'react';

export type SearchValue = string | number | boolean | null | undefined;
export type SearchParams = Record<string, SearchValue>;

export interface SparkSearch {
  m?: string;
  space?: Space;
  intro?: '1';
  [param: string]: string | number | undefined;
}
export interface IdSearch {
  id?: string;
}
export interface ProjectSearch {
  project?: string;
}
export interface SimlabSearch {
  vue?: 'automatique';
}
export interface ElecLabSearch {
  circuit?: string;
}
export interface RdmLabSearch {
  beam?: string;
}
export interface TpSearch {
  tp?: 'tp01' | 'tp02' | 'tp03' | 'tp04' | 'tp05' | 'tp06';
}
export type CompatibleSearch = SparkSearch &
  IdSearch &
  ProjectSearch &
  SimlabSearch &
  ElecLabSearch &
  RdmLabSearch &
  TpSearch & { [param: string]: string | number | undefined };

const pathname = (asPath: string): string => asPath.split('?')[0] || '/';

const rawSearch = (asPath: string): Record<string, unknown> => {
  const query = asPath.split('?')[1] ?? '';
  return Object.fromEntries(new URLSearchParams(query).entries());
};

const sparkSearch = (raw: Record<string, unknown>): SparkSearch => {
  const def = findMechanism(String(raw.m ?? ''));
  const intro = raw.intro === '1' ? ('1' as const) : undefined;
  if (!def) return intro ? { intro } : {};
  const params: Params = {};
  for (const { id } of def.params) {
    const value = Number(raw[id]);
    if (raw[id] !== undefined && Number.isFinite(value)) params[id] = value;
  }
  const requestedSpace = raw.space === 'plan' || raw.space === 'spatial' ? raw.space : undefined;
  const space = requestedSpace && requestedSpace !== def.space ? requestedSpace : undefined;
  return { m: def.id, ...params, ...(space ? { space } : {}), ...(intro ? { intro } : {}) };
};

const parseSearch = (path: string, raw: Record<string, unknown>): CompatibleSearch => {
  if (path === '/spark') return sparkSearch(raw);
  if (path === '/cad-3d') {
    const base = sparkSearch(raw);
    const theta = Number(raw.theta);
    return { ...base, ...(raw.theta !== undefined && Number.isFinite(theta) ? { theta } : {}) };
  }
  if (path === '/sysml') return parseLabSearch(raw);
  if (path === '/simlab') return { ...(raw.vue === 'automatique' ? { vue: 'automatique' as const } : {}) };
  if (path === '/elec-lab') return { ...(typeof raw.circuit === 'string' ? { circuit: raw.circuit } : {}) };
  if (path === '/rdm-lab') return { ...(typeof raw.beam === 'string' ? { beam: raw.beam } : {}) };
  if (path === '/tp') {
    const tp = raw.tp;
    return {
      ...(tp === 'tp01' || tp === 'tp02' || tp === 'tp03' || tp === 'tp04' || tp === 'tp05' || tp === 'tp06'
        ? { tp }
        : {}),
    };
  }
  if (path === '/workbench') {
    return { ...(typeof raw.project === 'string' ? { project: raw.project } : {}) };
  }
  if (path === '/agents' || path === '/system-design/modeling-agents') {
    return { ...(typeof raw.id === 'string' ? { id: raw.id } : {}) };
  }
  return raw as CompatibleSearch;
};

export function withSearch(to: string, search?: SearchParams): string {
  const [base, existing = ''] = to.split('?');
  const params = new URLSearchParams(existing);
  if (search) {
    for (const [key, value] of Object.entries(search)) {
      if (value === undefined || value === null || value === '') params.delete(key);
      else params.set(key, String(value));
    }
  }
  const query = params.toString();
  return `${base}${query ? `?${query}` : ''}`;
}

type LinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & {
  to: string;
  search?: SearchParams;
  replace?: boolean;
  scroll?: boolean;
  children?: ReactNode;
};

/** Lien TanStack Router avec l'API `to`/`search` utilisée par les ateliers existants. */
export function Link({ to, search, replace, scroll, children, ...props }: LinkProps) {
  const router = useRouter();
  const href = withSearch(to, search);
  const current = pathname(router.state.location.href);
  const active = !search && current === to.split('?')[0];

  // Pages served as standalone HTML documents (e.g. /Open-CAD.html) must trigger
  // a full-page navigation instead of a client-side router transition, otherwise
  // the SPA would try to resolve them as internal routes and 404.
  const isExternalDoc =
    /\.html(?:[?#]|$)/i.test(to) || /^https?:\/\//i.test(to) || to.startsWith('//');
  if (isExternalDoc) {
    return (
      <a href={href} {...props}>
        {children}
      </a>
    );
  }

  return (
    <TanStackLink
      to={href}
      replace={replace}
      aria-current={props['aria-current'] ?? (active ? 'page' : undefined)}
      {...props}
    >
      {children}
    </TanStackLink>
  );
}

export function useSearch(options: { from: '/spark' }): SparkSearch;
export function useSearch(options: { from: '/cad-3d' }): SparkSearch & { theta?: number };
export function useSearch(options: { from: '/sysml' }): ReturnType<typeof parseLabSearch>;
export function useSearch(options: { from: '/agents' | '/system-design/modeling-agents' }): IdSearch;
export function useSearch(options: { from: '/workbench' }): ProjectSearch;
export function useSearch(options: { from: '/simlab' }): SimlabSearch;
export function useSearch(options: { from: '/elec-lab' }): ElecLabSearch;
export function useSearch(options: { from: '/rdm-lab' }): RdmLabSearch;
export function useSearch(options: { from: '/tp' }): TpSearch;
export function useSearch(options?: { from?: string }): CompatibleSearch;
export function useSearch(_options: { from?: string } = {}): CompatibleSearch {
  const router = useRouter();
  const href = router.state.location.href;
  const path = pathname(href);
  return useMemo(() => parseSearch(path, rawSearch(href)), [path, href]);
}

export interface NavigateOptions {
  to?: string;
  search?: SearchParams;
  replace?: boolean;
  resetScroll?: boolean;
}

export function useNavigate(options?: { from?: string }) {
  const router = useRouter();
  const tanstackNavigate = useTanstackNavigate();
  const from = options?.from;
  return useCallback(
    async (next: NavigateOptions = {}) => {
      const to = next.to ?? from ?? pathname(router.state.location.href);
      const href = withSearch(to, next.search);
      if (next.resetScroll === false) {
        if (next.replace) return tanstackNavigate({ to: href, replace: true, noScroll: true });
        return tanstackNavigate({ to: href, noScroll: true });
      }
      if (next.replace) return tanstackNavigate({ to: href, replace: true });
      return tanstackNavigate({ to: href });
    },
    [from, router, tanstackNavigate],
  );
}

export function useRouterState<T>({
  select,
}: {
  select: (state: { location: { pathname: string; search: CompatibleSearch } }) => T;
}): T {
  const router = useRouter();
  const href = router.state.location.href;
  const path = pathname(href);
  const search = useMemo(() => parseSearch(path, rawSearch(href)), [path, href]);
  return select({ location: { pathname: path, search } });
}
