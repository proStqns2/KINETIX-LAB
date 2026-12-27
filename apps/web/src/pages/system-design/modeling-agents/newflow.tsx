import dynamic from 'next/dynamic';
import { RouteLoading } from '@/app/route-loading';

const Page = dynamic(() => import('@/features/workflow/newflow-page'), { ssr: false, loading: RouteLoading });

export default function NewflowRoute() {
  return <Page />;
}
