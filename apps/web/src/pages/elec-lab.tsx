import dynamic from 'next/dynamic';
import { RouteLoading } from '@/app/route-loading';

const Page = dynamic(() => import('@/features/elec-lab/page'), { ssr: false, loading: RouteLoading });

export default function ElecLabRoute() {
  return <Page />;
}
