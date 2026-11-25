import { useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { Upload } from "lucide-react";
import { FormField } from "@/components/common/form-field";
import { FormSection } from "@/components/common/form-section";
import { ModalActions, ModalForm } from "@/components/common/modal-parts";
import { ModalShell } from "@/components/common/modal-shell";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { notifyDailyLoss } from "@/features/trades/daily-loss-toast";
import { ImportPreview } from "@/features/trades/import-preview";
import { useBrokerTime } from "@/features/trades/use-broker-time";
import { cycleStartOf, dailyLossAlert, type DailyLossTrade } from "@/lib/account";
import { BROKER_OFFSET_OPTIONS, parseBrokerOffset } from "@/lib/broker-time";
import { splitImport, toNewTrades } from "@/lib/mt-import";
import { parseMtReport, readMtReportText } from "@/lib/mt-report";
import { useAccounts } from "@/providers/accounts-provider";
import { useTrades } from "@/providers/trades-provider";
import type { NewTrade } from "@/types/trading";

/** The chosen report, as text: kept so it can be read again when the broker time changes. */
interface Report {
  name: string;
  text: string;
}

const count = (n: number) => `${n} ${n === 1 ? "trade" : "trades"}`;

/** The form lives inside the modal, so it starts fresh (no file, no preview) on every open. */
function ImportForm({ onClose }: { onClose: () => void }) {
  const { accounts, visibleAccounts, payouts } = useAccounts();
  const { trades, addTrades, updateTrade } = useTrades();
  const [accountId, setAccountId] = useState(visibleAccounts[0]?.id ?? "");
  const [followed, setFollowed] = useState(true);
  const [brokerTime, setBrokerTime] = useBrokerTime();
  const [report, setReport] = useState<Report | null>(null);
  const [reading, setReading] = useState(false);
  // Only the most recently chosen file may fill the preview.
  const latest = useRef(0);

  // The report's times depend on the broker's clock, so changing it reads the same file again.
  const result = useMemo(
    () => (report ? parseMtReport(report.name, report.text, brokerTime) : null),
    [report, brokerTime],
  );
  // Which parsed trades are new, to update or already there (changes with the account).
  const split = useMemo(
    () => (result ? splitImport(result.trades, accountId, trades) : null),
    [result, accountId, trades],
  );

  async function chooseFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    const mine = ++latest.current;
    setReport(null);
    if (!file) return;
    setReading(true);
    try {
      const text = await readMtReportText(file);
      if (mine === latest.current) setReport({ name: file.name, text });
    } catch {
      if (mine === latest.current) toast.error("Couldn't read that file");
    } finally {
      if (mine === latest.current) setReading(false);
    }
  }

  const newCount = split?.fresh.length ?? 0;
  const fixCount = split?.fixes.length ?? 0;

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!split || (newCount === 0 && fixCount === 0)) return;
    const incoming = toNewTrades(split.fresh, accountId, followed, trades);
    const added = addTrades(incoming);
    const fixed = new Map<string, NewTrade>();
    for (const fix of split.fixes) {
      updateTrade(fix.before.id, fix.update);
      fixed.set(fix.before.id, fix.update);
    }
    toast.success(
      [
        added > 0 ? `${count(added)} imported` : null,
        fixed.size > 0 ? `${count(fixed.size)} updated` : null,
      ]
        .filter((part) => part !== null)
        .join(" · "),
    );

    const account = accounts.find((a) => a.id === accountId);
    if (account) {
      const after: DailyLossTrade[] = [...trades.map((t) => fixed.get(t.id) ?? t), ...incoming];
      const changed = [...incoming, ...split.fixes.flatMap((f) => [f.before, f.update])];
      notifyDailyLoss(
        dailyLossAlert(account, trades, after, changed, cycleStartOf(account.id, payouts)),
        { skipAlready: incoming.length === 0 },
      );
    }
    onClose();
  }

  const canImport =
    !reading && split !== null && (newCount > 0 || fixCount > 0) && accounts.length > 0;
  const label = [
    newCount > 0 ? `Import ${newCount}` : null,
    fixCount > 0 ? `Update ${fixCount}` : null,
  ]
    .filter((part) => part !== null)
    .join(" · ");

  return (
    <ModalForm
      onSubmit={submit}
      footer={<ModalActions onCancel={onClose} disabled={!canImport} submit={label || "Import"} />}
    >
      <FormSection title="Report">
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField label="Account" hint="Every imported trade goes to this account.">
            <Select name="accountId" value={accountId} onValueChange={setAccountId}>
              <SelectTrigger>
                <SelectValue placeholder="Add an account first" />
              </SelectTrigger>
              <SelectContent>
                {accounts.map((a) => (
                  <SelectItem key={a.id} value={a.id}>
                    {a.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <FormField
            label="Broker server time"
            hint="The report's own clock. It is shown in your time."
          >
            <Select
              name="brokerTime"
              value={String(brokerTime)}
              onValueChange={(v) => setBrokerTime(parseBrokerOffset(v))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {BROKER_OFFSET_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
        </div>
        <FormField label="MetaTrader report" hint="CSV, TSV or HTML.">
          <Input
            name="report"
            type="file"
            accept=".csv,.tsv,.txt,.html,.htm"
            onChange={chooseFile}
          />
        </FormField>
      </FormSection>
      {reading && <p className="text-sm text-muted-foreground">Reading the file…</p>}
      {result && split && (
        <ImportPreview
          result={result}
          fresh={split.fresh}
          fixes={fixCount}
          duplicates={split.duplicates}
        />
      )}
      <FormSection title="Rules adherence">
        <label className="flex items-center justify-between gap-3 text-sm">
          <span>I followed my trading rules on these</span>
          <Switch name="followed" checked={followed} onCheckedChange={setFollowed} />
        </label>
      </FormSection>
    </ModalForm>
  );
}

/** Imports closed trades from a MetaTrader 4/5 report. Controlled: the top-bar Import button owns `open`. */
export function ImportTradesDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <ModalShell
      open={open}
      onOpenChange={onOpenChange}
      icon={Upload}
      title="Import trades"
      description="Upload a MetaTrader 4/5 report. Closed buy/sell trades are added to the account you pick; trades already imported are skipped (or corrected, if the report knows better)."
    >
      <ImportForm onClose={() => onOpenChange(false)} />
    </ModalShell>
  );
}
