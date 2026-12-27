import dynamic from 'next/dynamic';
import { RouteLoading } from '@/app/route-loading';

const Page = dynamic(() => import('@/features/exports/page'), { ssr: false, loading: RouteLoading });

export default function ExportsRoute() {
  return <Page />;
}
