import dynamic from 'next/dynamic';
import { RouteLoading } from '@/app/route-loading';

const Page = dynamic(() => import('@/features/liaisons/page'), { ssr: false, loading: RouteLoading });

export default function LiaisonsRoute() {
  return <Page />;
}
