import dynamic from 'next/dynamic';
import { RouteLoading } from '@/app/route-loading';

const Page = dynamic(() => import('@/features/modeling-studio/page'), { ssr: false, loading: RouteLoading });

export default function ModelingRoute() {
  return <Page />;
}
