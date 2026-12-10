import { Markdown } from "@/components/Markdown";
import { NotReady } from "@/components/NotReady";
import { PrintButton } from "@/components/PrintButton";
import { getResult } from "@/lib/results";

export default async function MemoPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const state = await getResult(id);
  if (state.status !== "ok") return <NotReady id={id} state={state} />;
  const { memo } = state.result;
  if (!memo) return <NotReady id={id} state={{ status: "pending" }} />;
  return (
    <div className="mx-auto max-w-3xl">
      <div className="no-print mb-4 flex justify-end">
        <PrintButton />
      </div>
      <article className="rounded-xl border border-slate-200 bg-white p-8 print:border-0 print:p-0">
        <Markdown>{memo}</Markdown>
      </article>
    </div>
  );
}
