import useSWR, { mutate } from "swr";
import { toast } from "sonner";
import { fetcher } from "../utils/fetcher";

export function ActiveSchedules() {
  const { data: schedules, error } = useSWR<any[]>("/api/schedules", fetcher);

  const handleDelete = async (scheduleId: string) => {
    if (!window.confirm("Are you sure you want to delete this schedule?"))
      return;
    try {
      await fetch(`/api/schedule?id=${scheduleId}`, { method: "DELETE" });
      mutate("/api/schedules");
    } catch (e) {
      console.error(e);
      toast.error("Failed to delete schedule");
    }
  };

  if (!schedules)
    return (
      <div className="glass-card border border-zinc-800 rounded-2xl p-8 mb-8 shadow-[0_8px_32px_rgba(0,0,0,0.2)]">
        Loading schedules...
      </div>
    );

  return (
    <section className="glass-card border border-zinc-800 rounded-2xl p-8 mb-8 shadow-[0_8px_32px_rgba(0,0,0,0.2)] transition-all duration-200 hover:border-white/10 hover:shadow-[0_12px_40px_rgba(0,0,0,0.3)]">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-semibold text-zinc-100 flex items-center gap-3 accent-bar">
          Active Schedules
        </h2>
        <button
          className="bg-white/5 border border-zinc-800 text-zinc-400 w-10 h-10 rounded-lg cursor-pointer transition-all flex items-center justify-center hover:bg-white/10 hover:text-zinc-100"
          onClick={() => mutate("/api/schedules")}
          title="Refresh"
        >
          ↻
        </button>
      </div>
      {schedules.length === 0 ? (
        <p className="text-zinc-400 text-center">No active schedules found.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-zinc-800">
          <table className="w-full border-collapse">
            <thead>
              <tr>
                <th className="p-4 text-left text-sm bg-black/20 text-zinc-400 font-medium uppercase text-xs tracking-wider border-b border-zinc-800">
                  Schedule ID
                </th>
                <th className="p-4 text-left text-sm bg-black/20 text-zinc-400 font-medium uppercase text-xs tracking-wider border-b border-zinc-800">
                  Action
                </th>
                <th className="p-4 text-left text-sm bg-black/20 text-zinc-400 font-medium uppercase text-xs tracking-wider border-b border-zinc-800">
                  Spec
                </th>
                <th className="p-4 text-left text-sm bg-black/20 text-zinc-400 font-medium uppercase text-xs tracking-wider border-b border-zinc-800">
                  Next Run
                </th>
                <th className="p-4 text-left text-sm bg-black/20 text-zinc-400 font-medium uppercase text-xs tracking-wider border-b border-zinc-800">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {schedules.map((s) => (
                <tr
                  key={s.scheduleId}
                  className="transition-colors hover:bg-white/[0.03]"
                >
                  <td className="p-4 text-sm border-b border-zinc-800 last:border-b-0">
                    <code className="font-mono bg-black/30 px-2 py-1 rounded text-[0.85em] text-indigo-300">
                      {s.scheduleId}
                    </code>
                  </td>
                  <td className="p-4 text-sm border-b border-zinc-800 last:border-b-0">
                    {s.action.startWorkflow?.workflowType.name}
                  </td>
                  <td className="p-4 text-sm border-b border-zinc-800 last:border-b-0">
                    Interval:{" "}
                    {s.spec?.interval.map((i: any) => i.every).join(", ")}
                  </td>
                  <td className="p-4 text-sm border-b border-zinc-800 last:border-b-0">
                    {s.nextRunTime
                      ? new Date(s?.nextRunTime).toLocaleString()
                      : "-"}
                  </td>
                  <td className="p-4 text-sm border-b border-zinc-800 last:border-b-0">
                    <button
                      className="px-3 py-1.5 text-xs font-medium rounded-md border border-red-500/30 bg-black/20 text-red-300 cursor-pointer transition-all hover:bg-red-500/10 hover:border-red-500 hover:text-red-500"
                      onClick={() => handleDelete(s?.scheduleId)}
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
