import dynamic from 'next/dynamic';
import { RouteLoading } from '@/app/route-loading';

const Page = dynamic(() => import('@/features/home/page').then((m) => m.HomePage), {
  ssr: false,
  loading: RouteLoading,
});

export default function HomeRoute() {
  return <Page />;
}
