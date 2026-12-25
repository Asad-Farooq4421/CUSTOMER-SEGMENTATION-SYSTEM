import { redirect } from 'next/navigation';

// The tool lives on the home page. This keeps old links working.
export default function SegmentationPage() {
  redirect('/');
}
