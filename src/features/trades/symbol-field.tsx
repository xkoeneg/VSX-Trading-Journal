import { useState } from "react";
import { CreatableSelect, type SelectGroup } from "@/components/common/creatable-select";
import { FormField } from "@/components/common/form-field";
import { useSymbolPrefs } from "@/features/trades/use-symbol-prefs";
import { CATALOG_TICKERS, SYMBOL_CATALOG } from "@/lib/symbol-catalog";
import { tradeSymbols } from "@/lib/trades";
import { useTrades } from "@/providers/trades-provider";

/**
 * The Symbol picker. "My symbols" = ones you added or traded before; below are the ready-made
 * groups (indices, metals, forex…). The star sets the default; the × removes a symbol from the list.
 */
export function SymbolField({ current }: { current: string | undefined }) {
  const { trades } = useTrades();
  const prefs = useSymbolPrefs();
  const [value, setValue] = useState(current ?? prefs.defaultSymbol);
  const shown = (s: string) => s === value || !prefs.hidden.includes(s);

  const mine = [...new Set([...prefs.extras, ...tradeSymbols(trades), value])].filter(
    (s) => s !== "" && !CATALOG_TICKERS.has(s) && shown(s),
  );
  const groups: SelectGroup[] = [
    ...(mine.length > 0
      ? [{ heading: "My symbols", options: mine.map((v) => ({ value: v })) }]
      : []),
    ...SYMBOL_CATALOG.map((g) => ({
      heading: g.group,
      options: g.symbols
        .filter((s) => shown(s.symbol))
        .map((s) => ({ value: s.symbol, hint: s.name === s.symbol ? undefined : s.name })),
    })).filter((g) => g.options.length > 0),
  ];

  return (
    <FormField label="Symbol" htmlFor="trade-symbol">
      <CreatableSelect
        id="trade-symbol"
        name="symbol"
        value={value}
        onChange={setValue}
        groups={groups}
        onCreate={prefs.add}
        onRemove={prefs.remove}
        placeholder="Pick a symbol"
        defaultValue={prefs.defaultSymbol}
        onSetDefault={prefs.setDefault}
        footer={
          prefs.hidden.length > 0 ? (
            <button
              type="button"
              onClick={prefs.restoreAll}
              className="border-t px-3 py-2 text-left text-xs text-muted-foreground hover:text-foreground"
            >
              Show {prefs.hidden.length} removed symbol{prefs.hidden.length === 1 ? "" : "s"}
            </button>
          ) : null
        }
      />
    </FormField>
  );
}
