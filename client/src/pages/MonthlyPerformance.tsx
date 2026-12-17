import { useEffect, useMemo, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useAuth } from "@/_core/hooks/useAuth";
import { loadMonthlyPerformance, money, saveMonthlyPerformance, type MonthlyValue } from "@/lib/trading";
import { trpc } from "@/lib/trpc";

const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const demoValues = [180, 120, -90, 330, 230, 180, -140, 380, 0, 0, 0, 0];
const defaultValues = (year: number): MonthlyValue[] => months.map((label, index) => ({ month: index + 1, label, pnl: demoValues[index], year } as MonthlyValue & { year: number }));

export default function MonthlyPerformance() {
  const auth = useAuth();
  const year = new Date().getFullYear();
  const [localValues, setLocalValues] = useState<MonthlyValue[]>(() => {
    const stored = loadMonthlyPerformance(year);
    return stored.length ? stored : defaultValues(year);
  });
  const query = trpc.trading.monthlyPerformance.list.useQuery({ year }, {
    enabled: auth.isAuthenticated,
    retry: false,
  });
  const utils = trpc.useUtils();
  const upsertMutation = trpc.trading.monthlyPerformance.upsert.useMutation({
    onSuccess: () => utils.trading.monthlyPerformance.list.invalidate({ year }),
  });

  useEffect(() => {
    if (!auth.isAuthenticated) saveMonthlyPerformance(year, localValues);
  }, [auth.isAuthenticated, localValues, year]);

  const values = useMemo<MonthlyValue[]>(() => {
    if (!auth.isAuthenticated) return localValues;
    const saved = new Map((query.data ?? []).map(item => [item.month, Number(item.profitLoss)]));
    return months.map((label, index) => ({ month: index + 1, label, pnl: saved.get(index + 1) ?? 0 }));
  }, [auth.isAuthenticated, localValues, query.data]);

  const updateValue = (month: number, value: number) => {
    if (auth.isAuthenticated) {
      upsertMutation.mutate({ year, month, pnl: value });
      return;
    }
    setLocalValues(current => current.map(item => item.month === month ? { ...item, pnl: value } : item));
  };

  const total = values.reduce((sum, item) => sum + item.pnl, 0);

  return (
    <div className="space-y-5">
      <div className="card flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-start sm:p-6">
        <div>
          <h2 className="text-xl font-semibold">Monthly Performance</h2>
          <p className="text-sm text-[#8ea4bd] mt-1">Track balance progression and monthly return.</p>
          <p className="text-xs text-[#55708c] mt-2">{auth.isAuthenticated ? `Database-backed results for ${year}` : "Preview mode: saved locally until you sign in"}</p>
        </div>
        <div className={`text-left text-2xl font-bold sm:text-right ${total >= 0 ? "text-[#2bd897]" : "text-[#ff6b7a]"}`}>{money(total)}<div className="text-xs text-[#8ea4bd] font-normal mt-1">Year-to-date P&amp;L</div></div>
      </div>

      <div className="grid lg:grid-cols-[1.35fr_.65fr] gap-5">
        <div className="card min-w-0 p-4 sm:p-5">
          <div className="h-[250px] sm:h-[330px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={values}>
                <CartesianGrid stroke="#1d354e" strokeDasharray="3 3" />
                <XAxis dataKey="label" stroke="#6d87a2" fontSize={11} />
                <YAxis stroke="#6d87a2" fontSize={11} />
                <Tooltip contentStyle={{ background: "#101d30", border: "1px solid #29445f" }} formatter={(value) => money(Number(value))} />
                <Bar dataKey="pnl" isAnimationActive={false} fill="#35c8e4" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card p-4 sm:p-5">
          <h3 className="font-semibold mb-3">Monthly input</h3>
          <div className="space-y-2 max-h-[330px] overflow-y-auto pr-2">
            {values.map(item => <label key={item.month} className="flex items-center gap-3 text-sm">
              <span className="w-8 text-[#8ea4bd]">{item.label}</span>
              <input type="number" value={item.pnl} onChange={event => updateValue(item.month, Number(event.target.value))} className="flex-1 bg-[#0b1829] border border-[#29445f] rounded-lg px-3 py-2" />
              <span className={item.pnl >= 0 ? "text-[#2bd897]" : "text-[#ff6b7a]"}>{money(item.pnl)}</span>
            </label>)}
          </div>
          {query.isLoading && auth.isAuthenticated && <p className="text-xs text-[#8ea4bd] mt-3">Loading saved performance…</p>}
          {upsertMutation.isPending && <p className="text-xs text-[#35c8e4] mt-3">Saving latest month…</p>}
        </div>
      </div>

      <div className="card p-5 text-sm text-[#b7d3e4]">
        <b className="text-white">ការពន្យល់ជាភាសាខ្មែរ</b>
        <p className="mt-1 text-xs leading-5">បញ្ចូលប្រាក់ចំណេញ ឬខាតប្រចាំខែ ដើម្បីមើលទិសដៅលទ្ធផលរបស់អ្នក។ ទិន្នន័យនឹងរក្សាទុកតាមគណនីនៅក្នុង database នៅពេលអ្នកបានចូលប្រើប្រាស់។</p>
      </div>
    </div>
  );
}
