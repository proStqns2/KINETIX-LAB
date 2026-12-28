import dynamic from 'next/dynamic';
import { RouteLoading } from '@/app/route-loading';

const Page = dynamic(() => import('@/features/mechanical-agent/page'), { ssr: false, loading: RouteLoading });

export default function MechanicalAgentRoute() {
  return <Page />;
}
