import dynamic from 'next/dynamic';
import { RouteLoading } from '@/app/route-loading';

const Page = dynamic(() => import('@/features/cad-3d/page'), { ssr: false, loading: RouteLoading });

export default function CadRoute() {
  return <Page />;
}
