import dynamic from 'next/dynamic';
import { RouteLoading } from '@/app/route-loading';

const Page = dynamic(() => import('@/features/simlab/page'), { ssr: false, loading: RouteLoading });

export default function SimLabRoute() {
  return <Page />;
}
