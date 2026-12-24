import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api/client";
import { useApi } from "../api/useApi";
import type { Step } from "../api/types";
import { Card, DecisionBadge, Json, Loading, PageHeader, PiiTags, StatusPill, fmtTime } from "../components/ui";

const KIND_LABEL: Record<string, string> = { model: "Model call", tool: "Tool call", tool_result: "Tool output" };

export function RunDetail() {
  const { id = "" } = useParams();
  const { data, error, loading } = useApi(() => api.run(id), [id]);

  return (
    <>
      <PageHeader
        title={`Run ${id}`}
        subtitle={data ? `${data.agent} · policy ${data.policy_version} · model ${data.model}` : undefined}
        action={<Link to="/runs" className="btn btn-ghost">← Runs</Link>}
      />
      <Loading error={error} loading={loading} />
      {data && (
        <Card title="Step trace" action={<StatusPill status={data.status} />}>
          <ol className="trace">
            {data.steps.map((s) => <TraceStep key={s.id} step={s} />)}
          </ol>
          {/* TODO(stage 3): "Replay under…" button + side-by-side diff of two runs */}
        </Card>
      )}
    </>
  );
}

function TraceStep({ step }: { step: Step }) {
  const [open, setOpen] = useState(step.decision !== "allow");
  return (
    <li className={`trace-step trace-${step.decision}`}>
      <button className="trace-head" onClick={() => setOpen(!open)} aria-expanded={open}>
        <span className="trace-index">{step.index + 1}</span>
        <span className="trace-kind">{KIND_LABEL[step.kind] ?? step.kind}</span>
        <span className="mono trace-name">{step.name}</span>
        <DecisionBadge decision={step.decision} />
        <span className="muted small trace-time">{fmtTime(step.created_at)}</span>
      </button>
      {open && (
        <div className="trace-body">
          <dl>
            <dt>Reason</dt><dd>{step.reason}</dd>
            <dt>Personal data masked</dt><dd><PiiTags items={step.pii_found} /></dd>
            {step.injection_flags.length > 0 && (
              <>
                <dt>Injection signals</dt>
                <dd className="tags">{step.injection_flags.map((f) => <span key={f} className="tag tag-inj">{f}</span>)}</dd>
              </>
            )}
          </dl>
          <div className="io">
            <div><div className="io-label">Input (as the model or tool saw it)</div><Json value={step.input_masked} /></div>
            {step.output && <div><div className="io-label">Output</div><Json value={step.output} /></div>}
          </div>
        </div>
      )}
    </li>
  );
}
