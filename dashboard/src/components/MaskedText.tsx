import { entityLabel } from "../lib/describe";
import { Icon } from "./Icon";

const TOKEN = /<([A-Z_]+)_([0-9a-f]{8})>/g;

/** Shows text with Warden's placeholders as small "hidden: Emirates ID" chips. */
export function MaskedText({ text }: { text: string }) {
  const parts: (string | { entity: string; id: string })[] = [];
  let last = 0;
  for (const m of text.matchAll(TOKEN)) {
    parts.push(text.slice(last, m.index));
    parts.push({ entity: m[1], id: m[2] });
    last = m.index! + m[0].length;
  }
  parts.push(text.slice(last));
  return (
    <span className="masked-text">
      {parts.map((p, i) =>
        typeof p === "string" ? (
          p
        ) : (
          <span key={i} className="redacted" title={`Redacted before the AI saw it. Token ${p.id}`}>
            <Icon name="lock" size={11} />
            {entityLabel(p.entity)}
          </span>
        ),
      )}
    </span>
  );
}
