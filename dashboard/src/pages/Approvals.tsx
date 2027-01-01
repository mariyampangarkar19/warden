import { useState } from "react";
import { api } from "../api/client";
import { useApi } from "../api/useApi";
import { ApprovalItem } from "../components/ApprovalItem";
import { Card, Empty, Loading, PageHeader } from "../components/ui";

export function Approvals() {
  const [tab, setTab] = useState<"pending" | "">("pending");
  const { data, error, loading, reload } = useApi(() => api.approvals(tab), [tab]);
  const shown = tab === "" ? data?.filter((a) => a.status !== "pending") : data;

  return (
    <>
      <PageHeader
        kicker="Gate C · Holding"
        title="Approvals"
        subtitle="Risky actions are held here until you release or reject them. Personal data stays redacted while you decide."
        action={
          <div className="seg" role="tablist">
            <button role="tab" aria-selected={tab === "pending"} className={tab === "pending" ? "on" : ""} onClick={() => setTab("pending")}>Waiting</button>
            <button role="tab" aria-selected={tab === ""} className={tab === "" ? "on" : ""} onClick={() => setTab("")}>Decided</button>
          </div>
        }
      />
      <Loading error={error} loading={loading} />
      {shown && !shown.length && (
        <Card>
          <Empty>{tab === "pending" ? "You're all caught up. Nothing is waiting." : "Nothing decided yet."}</Empty>
        </Card>
      )}
      <div className="stack">
        {shown?.map((a) => (
          <Card key={a.id}><ApprovalItem a={a} onDone={reload} /></Card>
        ))}
      </div>
    </>
  );
}
