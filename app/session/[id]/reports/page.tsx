import { ReportTabs } from "@/components/ReportTabs";
import { NotReady } from "@/components/NotReady";
import { getResult } from "@/lib/results";

export default async function ReportsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const state = await getResult(id);
  if (state.status !== "ok") return <NotReady id={id} state={state} />;
  return <ReportTabs result={state.result} />;
}
