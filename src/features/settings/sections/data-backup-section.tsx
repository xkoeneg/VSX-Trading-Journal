import { useRef, useState } from "react";
import { toast } from "sonner";
import { DatabaseBackup, Download, FileSpreadsheet, Upload } from "lucide-react";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { SegmentedControl } from "@/components/common/segmented-control";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  backupSummary,
  buildTradesFile,
  parseBackup,
  planTradesImport,
  tradesToCsv,
  type BackupFile,
} from "@/lib/backup";
import { readBackupFile, type PictureFile } from "@/lib/backup-zip";
import { DangerZoneCard } from "@/features/settings/danger-zone-card";
import { ResetJournalDialog } from "@/features/settings/reset-journal-dialog";
import { fileStamp, saveFile } from "@/lib/save-file";
import { useAccounts } from "@/providers/accounts-provider";
import { useBackup } from "@/providers/use-backup";
import { useTrades } from "@/providers/trades-provider";

type Busy = "backup" | "restore" | "reset" | "trades-export" | "trades-import" | null;
type TradesFormat = "csv" | "json";

const FORMATS = [
  { value: "csv", label: ".csv" },
  { value: "json", label: ".json" },
] as const;

const count = (n: number) => `${n} ${n === 1 ? "trade" : "trades"}`;
const prettyJson = (value: unknown) => JSON.stringify(value, null, 2);

export function DataBackupSection() {
  const { accounts } = useAccounts();
  const { trades } = useTrades();
  const { screenshots, makeBackup, restore, resetAll, importTrades } = useBackup();
  const [busy, setBusy] = useState<Busy>(null);
  const [format, setFormat] = useState<TradesFormat>("csv");
  // The file waiting for "Restore" to be confirmed; kept after the dialog closes so its text doesn't vanish while fading.
  const [pending, setPending] = useState<{ file: BackupFile; pictures: PictureFile[] } | null>(
    null,
  );
  const [withPictures, setWithPictures] = useState(true);
  const [progress, setProgress] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const restoreInput = useRef<HTMLInputElement>(null);
  const tradesInput = useRef<HTMLInputElement>(null);

  async function exportBackup() {
    setBusy("backup");
    try {
      const made = await makeBackup(withPictures, (done, total) =>
        setProgress(total > 0 ? `Packing pictures ${done}/${total}` : null),
      );
      saveFile(
        `vsx-backup-${fileStamp()}.${made.extension}`,
        made.content,
        made.extension === "zip" ? "application/zip" : "application/json",
      );
      toast.success(
        made.missing > 0
          ? `Backup saved · ${made.missing} ${made.missing === 1 ? "picture" : "pictures"} couldn't be downloaded`
          : "Backup saved to your downloads",
      );
    } catch {
      toast.error("Couldn't create the backup");
    } finally {
      setProgress(null);
      setBusy(null);
    }
  }

  async function chooseBackup(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      const opened = await readBackupFile(file);
      if (!opened.ok) {
        toast.error(opened.error);
        return;
      }
      const parsed = parseBackup(opened.text);
      if (!parsed.ok) {
        toast.error(parsed.error);
        return;
      }
      setPending({ file: parsed.file, pictures: opened.pictures });
      setConfirmOpen(true);
    } catch {
      toast.error("Couldn't read that file");
    }
  }

  async function confirmRestore() {
    if (!pending) return;
    let copied = false;
    setBusy("restore");
    try {
      // A safety copy of what is there now (the data only), in case the wrong file was picked.
      const before = await makeBackup(false);
      saveFile(`vsx-before-restore-${fileStamp()}.json`, before.content, "application/json");
      copied = true;
      await restore(pending.file, pending.pictures);
      toast.success("Backup restored");
    } catch {
      toast.error(
        copied
          ? "Restore failed part-way. Your data from before is in the copy that was downloaded."
          : "Restore failed before anything was changed.",
      );
    } finally {
      setBusy(null);
    }
  }

  async function confirmReset() {
    let copied = false;
    setBusy("reset");
    try {
      // A full copy first, WITH pictures: erasing also deletes the picture files.
      const before = await makeBackup(true, (done, total) =>
        setProgress(total > 0 ? `Packing pictures ${done}/${total}` : null),
      );
      if (before.missing > 0) {
        toast.error(
          `Nothing was erased: ${before.missing} ${before.missing === 1 ? "picture" : "pictures"} couldn't be copied into the safety backup.`,
        );
        return;
      }
      if (before.gone > 0) {
        toast.info(
          `${before.gone} ${before.gone === 1 ? "picture was" : "pictures were"} already gone from storage, skipped.`,
        );
      }
      saveFile(
        `vsx-before-reset-${fileStamp()}.${before.extension}`,
        before.content,
        "application/zip",
      );
      copied = true;
      setProgress("Erasing…");
      await resetAll();
      setResetOpen(false);
      toast.success("Journal erased. The backup is in your downloads.");
    } catch {
      toast.error(
        copied
          ? "Reset failed part-way. Your data from before is in the backup that was downloaded."
          : "Reset failed before anything was erased.",
      );
    } finally {
      setProgress(null);
      setBusy(null);
    }
  }

  async function exportTrades() {
    setBusy("trades-export");
    try {
      const stamp = fileStamp();
      if (format === "csv") {
        saveFile(`vsx-trades-${stamp}.csv`, tradesToCsv(trades, accounts), "text/csv");
      } else {
        saveFile(
          `vsx-trades-${stamp}.json`,
          prettyJson(buildTradesFile(trades, accounts, screenshots)),
          "application/json",
        );
      }
      toast.success(`${count(trades.length)} exported`);
    } catch {
      toast.error("Couldn't export the trades");
    } finally {
      setBusy(null);
    }
  }

  async function chooseTrades(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy("trades-import");
    try {
      const parsed = planTradesImport(await file.text(), file.name, accounts, trades);
      if (!parsed.ok) {
        toast.error(parsed.error);
        return;
      }
      const { plan } = parsed;
      if (plan.trades.length > 0) await importTrades(plan);
      const notes = [
        plan.duplicates > 0 ? `${plan.duplicates} already there` : null,
        plan.noAccount > 0 ? `${plan.noAccount} skipped (account not found)` : null,
        plan.unreadable > 0 ? `${plan.unreadable} unreadable` : null,
      ].filter((n): n is string => n !== null);
      const head =
        plan.trades.length > 0 ? `${count(plan.trades.length)} imported` : "No new trades";
      const message = [head, ...notes].join(" · ");
      if (plan.trades.length > 0) toast.success(message);
      else toast.message(message);
    } catch {
      toast.error("Couldn't import the trades");
    } finally {
      setBusy(null);
    }
  }

  const working = busy !== null;

  return (
    <section className="grid gap-3">
      <div>
        <h3 className="text-sm font-semibold">Data backup</h3>
        <p className="text-xs text-muted-foreground">Copy your journal, or move your trades.</p>
      </div>

      <div className="surface-inset grid gap-3 p-4">
        <div className="flex items-start gap-3">
          <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
            <DatabaseBackup className="size-4" />
          </div>
          <div className="grid gap-0.5">
            <span className="text-[10px] font-semibold tracking-widest text-primary uppercase">
              Recommended
            </span>
            <h4 className="text-sm font-semibold">Full system backup &amp; restore</h4>
          </div>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Everything in one file: accounts, trades, playbook, Life Discipline, notices, wiki,
          notebook and settings. Restoring replaces what is here.
        </p>
        <div className="flex items-center justify-between gap-3 rounded-lg border bg-card/60 px-3 py-2">
          <Label htmlFor="backup-pictures" className="grid gap-0.5 text-sm font-medium">
            Include pictures
            <span className="text-xs font-normal text-muted-foreground">
              Trade screenshots and profile photo (.zip). Off = data only.
            </span>
          </Label>
          <Switch id="backup-pictures" checked={withPictures} onCheckedChange={setWithPictures} />
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <Button variant="outline" disabled={working} onClick={() => void exportBackup()}>
            <Download className="size-4" />
            {busy === "backup" ? (progress ?? "Preparing…") : "Export backup"}
          </Button>
          <Button
            variant="outline"
            disabled={working}
            onClick={() => restoreInput.current?.click()}
          >
            <Upload className="size-4" />
            {busy === "restore" ? "Restoring…" : "Import & restore"}
          </Button>
        </div>
        <input
          ref={restoreInput}
          type="file"
          accept=".zip,.json,application/zip,application/json"
          className="hidden"
          onChange={(e) => void chooseBackup(e)}
        />
      </div>

      <div className="surface-inset grid gap-3 p-4">
        <div className="flex items-center gap-3">
          <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
            <FileSpreadsheet className="size-4" />
          </div>
          <h4 className="text-sm font-semibold">Trades only export</h4>
        </div>
        <p className="text-xs leading-relaxed text-muted-foreground">
          Just your trades. <b>.json</b> keeps every detail; <b>.csv</b> is a simple spreadsheet and
          imports the basic trade only.
        </p>
        <SegmentedControl options={FORMATS} value={format} onChange={setFormat} className="w-fit" />
        <Button disabled={working || trades.length === 0} onClick={() => void exportTrades()}>
          <Download className="size-4" />
          {busy === "trades-export" ? "Exporting…" : `Export trades (.${format})`}
        </Button>
        <Button
          variant="outline"
          disabled={working || accounts.length === 0}
          onClick={() => tradesInput.current?.click()}
        >
          <Upload className="size-4" />
          {busy === "trades-import" ? "Importing…" : "Import trades (.csv / .json)"}
        </Button>
        <input
          ref={tradesInput}
          type="file"
          accept=".csv,.json,text/csv,application/json"
          className="hidden"
          onChange={(e) => void chooseTrades(e)}
        />
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          Trades go to the account with the same name. Duplicates are skipped.
        </p>
      </div>

      <DangerZoneCard disabled={working} onReset={() => setResetOpen(true)} />

      <ResetJournalDialog
        open={resetOpen}
        onOpenChange={setResetOpen}
        accountCount={accounts.length}
        tradeCount={trades.length}
        busy={busy === "reset"}
        progress={progress}
        onConfirm={() => void confirmReset()}
      />

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        icon={DatabaseBackup}
        confirmLabel="Restore"
        title="Replace everything with this backup?"
        description={
          pending ? (
            <>
              Everything here becomes this file
              {backupSummary(pending.file.data).length > 0
                ? `: ${backupSummary(pending.file.data).join(", ")}`
                : ""}
              . A copy of your current data is downloaded first.
            </>
          ) : (
            ""
          )
        }
        onConfirm={() => void confirmRestore()}
      />
    </section>
  );
}
