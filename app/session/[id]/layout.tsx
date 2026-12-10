import { SessionTabs } from "@/components/SessionTabs";
import { COMPANY } from "@/lib/demo/scenario";

export default async function SessionLayout({ children, params }: { children: React.ReactNode; params: Promise<{ id: string }> }) {
  const { id } = await params;
  const isDemo = id === "demo";
  return (
    <div>
      <div className="no-print border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 pt-6">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight">{isDemo ? COMPANY.name : "Live analysis"}</h1>
            {isDemo && (
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                Sample run · fictional company
              </span>
            )}
          </div>
          {isDemo && (
            <p className="mt-1 text-sm text-slate-600">
              Options: A. Expand to Texas · B. Grocery product line · C. Pay down debt
            </p>
          )}
          <div className="mt-4">
            <SessionTabs id={id} />
          </div>
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-4 py-8">{children}</div>
    </div>
  );
}
