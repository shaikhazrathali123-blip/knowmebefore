import { FaceScan } from "@/components/face-scan";
import { Top } from "@/components/ui";
import { pageUser } from "@/lib/auth";

export default async function Page() {
  await pageUser("/start/face");
  return <main className="page"><Top step={2} /><h1>Show us you are real</h1><FaceScan /></main>;
}
