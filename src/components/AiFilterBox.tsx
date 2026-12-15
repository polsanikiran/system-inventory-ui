import { useRef, useState } from 'react';
import type { AiFilter, AiFilterCondition } from '../types';
import { COLUMNS } from '../lib/columns';

const OPERATOR_LABELS: Record<AiFilterCondition['operator'], string> = {
  contains: 'contains',
  notContains: "doesn't contain",
  equals: '=',
  notEquals: '≠',
  startsWith: 'starts with',
  endsWith: 'ends with',
  isEmpty: 'is empty',
  isNotEmpty: 'is not empty',
  gt: '>',
  gte: '≥',
  lt: '<',
  lte: '≤',
};

const UNITS: Partial<Record<AiFilterCondition['column'], string>> = {
  memory: 'GB',
  storage: 'GB',
  weight: 'kg',
  powerSupply: 'W',
};

const labelOf = (key: string) => COLUMNS.find((c) => c.key === key)?.label ?? key;

function describe(c: AiFilterCondition): string {
  const numeric = ['gt', 'gte', 'lt', 'lte'].includes(c.operator);
  const unit = numeric && UNITS[c.column] ? ` ${UNITS[c.column]}` : '';
  const value = c.operator === 'isEmpty' || c.operator === 'isNotEmpty' ? '' : ` ${numeric ? c.value : `"${c.value}"`}${unit}`;
  return `${labelOf(c.column)} ${OPERATOR_LABELS[c.operator]}${value}`;
}

interface Props {
  filter: AiFilter | null;
  busy: boolean;
  error: string | null;
  onApply: (prompt: string) => void;
  onClear: () => void;
  onRemoveCondition: (index: number) => void;
  onCancel: () => void;
}

const EXAMPLES = [
  'NVIDIA graphics with at least 32GB of memory',
  'Errored records created this month',
  'Light systems under 10 kg with a Ryzen processor, or anything with a 1000W+ PSU',
];

/** Multi-line free-text box; the API's AI agent turns the text into filter conditions. */
export function AiFilterBox({ filter, busy, error, onApply, onClear, onRemoveCondition, onCancel }: Props) {
  const [prompt, setPrompt] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const canApply = prompt.trim().length >= 2 && !busy;

  return (
    <section className="ai-box" aria-labelledby="ai-box-title">
      <div className="ai-box__header">
        <h2 id="ai-box-title">Ask AI to filter</h2>
        <span className="ai-box__hint">Describe what you're looking for. Ctrl+Enter to apply.</span>
      </div>

      <textarea
        ref={textareaRef}
        className="ai-box__input"
        rows={3}
        maxLength={2000}
        placeholder="e.g. Systems with an RTX card, at least 32GB RAM and a PSU of 750W or more"
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && canApply) {
            e.preventDefault();
            onApply(prompt.trim());
          }
        }}
        aria-describedby="ai-box-status"
      />

      <div className="ai-box__actions">
        {busy ? (
          <button type="button" className="btn" onClick={onCancel}>
            Cancel
          </button>
        ) : (
          <button type="button" className="btn btn--primary" disabled={!canApply} onClick={() => onApply(prompt.trim())}>
            Apply AI filter
          </button>
        )}
        <button
          type="button"
          className="btn"
          disabled={busy || (!filter && !prompt)}
          onClick={() => {
            setPrompt('');
            onClear();
            textareaRef.current?.focus();
          }}
        >
          Clear
        </button>
        {busy && <span className="spinner" aria-hidden="true" />}
        <span id="ai-box-status" className="ai-box__status" role="status">
          {busy ? 'Asking Claude…' : ''}
        </span>
      </div>

      {!filter && !busy && !prompt && (
        <div className="ai-box__examples">
          Try:{' '}
          {EXAMPLES.map((example) => (
            <button key={example} type="button" className="link-btn" onClick={() => setPrompt(example)}>
              {example}
            </button>
          ))}
        </div>
      )}

      {error && (
        <p className="alert alert--error" role="alert">
          {error}
        </p>
      )}

      {filter && (
        <div className="ai-box__result">
          {filter.explanation && <p className="ai-box__explanation">{filter.explanation}</p>}
          {filter.conditions.length === 0 ? (
            <p className="muted">No conditions could be built from that request, so all rows are shown.</p>
          ) : (
            <ul className="chips" aria-label="AI filter conditions">
              {filter.conditions.map((c, i) => (
                <li key={`${c.column}-${c.operator}-${i}`} className="chip">
                  {i > 0 && <span className="chip__logic">{filter.logic.toUpperCase()}</span>}
                  <span>{describe(c)}</span>
                  <button
                    type="button"
                    className="chip__remove"
                    aria-label={`Remove condition ${describe(c)}`}
                    onClick={() => onRemoveCondition(i)}
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
