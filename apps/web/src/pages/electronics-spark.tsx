import dynamic from 'next/dynamic';
import { RouteLoading } from '@/app/route-loading';

const Page = dynamic(() => import('@/features/electronics-spark/page'), {
  ssr: false,
  loading: RouteLoading,
});

export default function ElectronicsSparkRoute() {
  return <Page />;
}
