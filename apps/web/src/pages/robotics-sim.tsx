import dynamic from 'next/dynamic';
import { RouteLoading } from '@/app/route-loading';

const Page = dynamic(() => import('@/features/robotics-sim/page'), { ssr: false, loading: RouteLoading });

export default function RoboticsSimRoute() {
  return <Page />;
}
