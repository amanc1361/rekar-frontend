'use client';

import { useState, useEffect, useMemo } from 'react';
import { Search, User, X, Check } from 'lucide-react';
import { listAgentsAction } from '@/features/agents/actions';
import { AGENT_TYPE_LABELS, AGENT_TYPE_BADGES } from '@/features/agents/helpers';
import { useTypeaheadNav } from '@/components/keyboard/useTypeaheadNav';
import { Badge } from '@/components/ui';
import type { SalesAgent, AgentType } from '@/types/api';

type Props = {
  tenantId: string;
  value: SalesAgent | null;
  onChange: (agent: SalesAgent | null) => void;
  filterType?: AgentType;
  placeholder?: string;
  disabled?: boolean;
};

export function AgentPicker({
  tenantId, value, onChange, filterType, placeholder = 'انتخاب agent...', disabled,
}: Props) {
  const [query, setQuery] = useState('');
  const [agents, setAgents] = useState<SalesAgent[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setLoading(true);
    (async () => {
      const r = await listAgentsAction(tenantId, {
        type: filterType, only_active: true, q: query,
      });
      if (!cancelled) {
        if (r.status === 'success') setAgents(r.data);
        setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [tenantId, query, open, filterType]);

  const filtered = useMemo(() => agents.slice(0, 20), [agents]);

  const handleSelect = (a: (typeof filtered)[number]) => {
    onChange(a);
    setOpen(false);
    setQuery('');
  };

  const { highlighted, setHighlighted, setOptionRef, onKeyDown } = useTypeaheadNav({
    items: filtered,
    isOpen: open && !disabled,
    onSelect: handleSelect,
    onOpen: () => setOpen(true),
    onClose: () => setOpen(false),
    resetKey: query,
  });

  if (value) {
    return (
      <div className="flex items-center gap-2 p-2 rounded-md border border-[var(--border-primary)] bg-[var(--bg-secondary)]/40">
        <User size={14} className="text-[var(--text-tertiary)] shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-medium truncate">{value.full_name}</span>
            <Badge variant={AGENT_TYPE_BADGES[value.agent_type]} size="sm">
              {AGENT_TYPE_LABELS[value.agent_type]}
            </Badge>
          </div>
          <div className="text-xs text-[var(--text-tertiary)] tabular-nums" dir="ltr">{value.code}</div>
        </div>
        {!disabled && (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="p-1 text-[var(--text-tertiary)] hover:text-[var(--danger)]"
          >
            <X size={12} />
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="relative">
      <div className="relative">
        <Search size={12} className="absolute top-1/2 -translate-y-1/2 right-3 text-[var(--text-tertiary)]" />
        <input
          type="text"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 200)}
          onKeyDown={onKeyDown}
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          disabled={disabled}
          placeholder={placeholder}
          className="w-full h-10 ps-3 pe-9 rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] text-sm disabled:opacity-50"
        />
      </div>

      {open && !disabled && (
        <div className="absolute z-30 w-full mt-1 max-h-80 overflow-y-auto rounded-md border border-[var(--border-primary)] bg-[var(--bg-primary)] shadow-lg">
          {loading ? (
            <div className="p-3 text-xs text-[var(--text-tertiary)] text-center">در حال بارگذاری...</div>
          ) : filtered.length === 0 ? (
            <div className="p-3 text-xs text-[var(--text-tertiary)] text-center">agent یافت نشد</div>
          ) : (
            filtered.map((a, i) => (
              <button
                key={a.id}
                type="button"
                ref={setOptionRef(i)}
                role="option"
                aria-selected={i === highlighted}
                onMouseEnter={() => setHighlighted(i)}
                onMouseDown={() => handleSelect(a)}
                className={`w-full text-start p-2 flex items-center gap-2 ${i === highlighted ? 'bg-[var(--bg-secondary)]' : 'hover:bg-[var(--bg-secondary)]'}`}
              >
                <User size={12} className="text-[var(--text-tertiary)]" />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-medium truncate">{a.full_name}</span>
                    <Badge variant={AGENT_TYPE_BADGES[a.agent_type]} size="sm">
                      {AGENT_TYPE_LABELS[a.agent_type]}
                    </Badge>
                  </div>
                  <div className="text-xs text-[var(--text-tertiary)] tabular-nums" dir="ltr">{a.code}</div>
                </div>
                <Check size={11} className="opacity-0" />
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
