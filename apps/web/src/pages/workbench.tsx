import dynamic from 'next/dynamic';
import { RouteLoading } from '@/app/route-loading';

const Page = dynamic(() => import('@/features/workbench/page'), { ssr: false, loading: RouteLoading });

export default function WorkbenchRoute() {
  return <Page />;
}
