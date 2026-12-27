import dynamic from 'next/dynamic';
import { RouteLoading } from '@/app/route-loading';

const Page = dynamic(() => import('@/features/workflow/n8n-page'), { ssr: false, loading: RouteLoading });

export default function N8nRoute() {
  return <Page />;
}
