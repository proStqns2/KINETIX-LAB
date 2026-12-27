import dynamic from 'next/dynamic';
import { RouteLoading } from '@/app/route-loading';

const Page = dynamic(() => import('@/features/soon/page'), { ssr: false, loading: RouteLoading });

export default function SoonSystemRoute() {
  return <Page />;
}
