import dynamic from 'next/dynamic';
import { RouteLoading } from '@/app/route-loading';

const Page = dynamic(() => import('@/features/thermal-lab/page'), { ssr: false, loading: RouteLoading });

export default function ThermalLabRoute() {
  return <Page />;
}
