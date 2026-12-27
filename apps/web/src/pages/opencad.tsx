import dynamic from 'next/dynamic';
import { RouteLoading } from '@/app/route-loading';

const Page = dynamic(() => import('@/features/ide-3d/page'), { ssr: false, loading: RouteLoading });

export default function OpenCadRoute() {
  return <Page />;
}
