import { Link, useParams } from "react-router-dom";
import { api } from "../api/client";
import { useApi } from "../api/useApi";
import type { Step } from "../api/types";
import { Icon } from "../components/Icon";
import { MaskedText } from "../components/MaskedText";
import { Card, DecisionBadge, Loading, PageHeader, RawJson, StatusPill, fmtTime } from "../components/ui";
import { agentName, piiSentence, stepFields, stepTitle, stepWhy } from "../lib/describe";

export function RunDetail() {
  const { id = "" } = useParams();
  const { data, error, loading } = useApi(() => api.run(id), [id]);

  return (
    <>
      <Link to="/activity" className="back"><Icon name="back" size={16} /> Activity</Link>
      <PageHeader
        kicker={`Inspection log #${id.slice(0, 6).toUpperCase()}`}
        title={data ? `${agentName(data.agent)} run` : "Run"}
        subtitle={data ? `Started ${fmtTime(data.started_at)} · ${data.steps.length} steps, top to bottom in the order they happened.` : undefined}
        action={data && <StatusPill status={data.status} />}
      />
      <Loading error={error} loading={loading} />
      {data && (
        <Card>
          <ol className="timeline">
            {data.steps.map((s) => <TimelineStep key={s.id} step={s} />)}
          </ol>
          <p className="meta run-foot">
            Run {data.id} · rules version {data.policy_version} · model {data.model}
          </p>
          {/* TODO(stage 3): "Replay under…" button + side-by-side comparison of two runs */}
        </Card>
      )}
    </>
  );
}

function TimelineStep({ step }: { step: Step }) {
  const fields = stepFields(step);
  return (
    <li className={`tl tl-${step.decision}`}>
      <span className="tl-dot">
        <span className="tl-no">{String(step.index + 1).padStart(2, "0")}</span>
      </span>
      <div className="tl-body">
        <div className="tl-head">
          <h3><Icon name={step.kind === "model" ? "model" : "tool"} size={15} className="muted" /> {stepTitle(step)}</h3>
          <DecisionBadge decision={step.decision} />
        </div>
        <p className="tl-why">{stepWhy(step)}</p>
        {step.pii_found.length > 0 && (
          <p className="tl-mask"><Icon name="lock" size={13} /> Redacted {piiSentence(step.pii_found)} before passing it on.</p>
        )}
        {fields.length > 0 && (
          <dl className="fields">
            {fields.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd><MaskedText text={v} /></dd>
              </div>
            ))}
          </dl>
        )}
        <RawJson value={{ input: step.input_masked, output: step.output, reason: step.reason }} />
      </div>
    </li>
  );
}
