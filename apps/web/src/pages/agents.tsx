import dynamic from 'next/dynamic';
import { RouteLoading } from '@/app/route-loading';

const Page = dynamic(() => import('@/features/agents/page'), { ssr: false, loading: RouteLoading });

export default function AgentsRoute() {
  return <Page />;
}
