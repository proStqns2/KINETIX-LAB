import dynamic from 'next/dynamic';
import { RouteLoading } from '@/app/route-loading';

const Page = dynamic(() => import('@/features/learn-3d-modeling/page'), {
  ssr: false,
  loading: RouteLoading,
});

export default function Learn3dModelingRoute() {
  return <Page />;
}
