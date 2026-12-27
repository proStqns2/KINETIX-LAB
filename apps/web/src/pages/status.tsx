import dynamic from 'next/dynamic';
import { RouteLoading } from '@/app/route-loading';

const Page = dynamic(() => import('@/features/status/page'), { ssr: false, loading: RouteLoading });

export default function StatusRoute() {
  return <Page />;
}
