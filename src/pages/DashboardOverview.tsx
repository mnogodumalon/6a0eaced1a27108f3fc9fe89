import { useDashboardData } from '@/hooks/useDashboardData';
import type { Kalenderanfrage2027 } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';
import { formatDate } from '@/lib/formatters';
import { useState, useMemo } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { StatCard } from '@/components/StatCard';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Kalenderanfrage2027Dialog } from '@/components/dialogs/Kalenderanfrage2027Dialog';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import {
  IconAlertCircle,
  IconTool,
  IconRefresh,
  IconCheck,
  IconPlus,
  IconCalendar,
  IconMapPin,
  IconUser,
  IconSearch,
  IconPencil,
  IconTrash,
  IconPhone,
  IconMail,
  IconBuilding,
  IconInbox,
  IconChevronDown,
  IconChevronUp,
} from '@tabler/icons-react';

const APPGROUP_ID = '6a0eaced1a27108f3fc9fe89';
const REPAIR_ENDPOINT = '/claude/build/repair';

type GroupedEntries = {
  monthKey: string;
  monthLabel: string;
  entries: Kalenderanfrage2027[];
};

function groupByMonth(entries: Kalenderanfrage2027[]): GroupedEntries[] {
  const map = new Map<string, Kalenderanfrage2027[]>();
  for (const e of entries) {
    const raw = e.fields.datum;
    let key = 'Kein Datum';
    if (raw) {
      const d = new Date(raw);
      if (!isNaN(d.getTime())) {
        key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      }
    }
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(e);
  }
  const sorted = [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
  return sorted.map(([key, list]) => {
    let label = key;
    if (key !== 'Kein Datum') {
      const [year, month] = key.split('-');
      const d = new Date(parseInt(year), parseInt(month) - 1, 1);
      label = d.toLocaleDateString('de-DE', { month: 'long', year: 'numeric' });
    }
    return { monthKey: key, monthLabel: label, entries: list };
  });
}

export default function DashboardOverview() {
  const { kalenderanfrage2027, loading, error, fetchAll } = useDashboardData();

  const [search, setSearch] = useState('');
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editRecord, setEditRecord] = useState<Kalenderanfrage2027 | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Kalenderanfrage2027 | null>(null);
  const [expandedEntry, setExpandedEntry] = useState<string | null>(null);
  const [collapsedMonths, setCollapsedMonths] = useState<Set<string>>(new Set());

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    if (!q) return kalenderanfrage2027;
    return kalenderanfrage2027.filter((e) => {
      const f = e.fields;
      return (
        f.kurztitel?.toLowerCase().includes(q) ||
        f.ort?.toLowerCase().includes(q) ||
        f.kontakt_vorname?.toLowerCase().includes(q) ||
        f.kontakt_nachname?.toLowerCase().includes(q) ||
        f.veranstalter_name?.toLowerCase().includes(q)
      );
    });
  }, [kalenderanfrage2027, search]);

  const grouped = useMemo(() => groupByMonth(filtered), [filtered]);

  const now = new Date();
  const upcoming = kalenderanfrage2027.filter((e) => {
    if (!e.fields.datum) return false;
    return new Date(e.fields.datum) >= now;
  }).length;
  const thisMonth = kalenderanfrage2027.filter((e) => {
    if (!e.fields.datum) return false;
    const d = new Date(e.fields.datum);
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  }).length;

  const toggleMonth = (key: string) => {
    setCollapsedMonths((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await LivingAppsService.deleteKalenderanfrage2027Entry(deleteTarget.record_id);
    setDeleteTarget(null);
    fetchAll();
  };

  const openCreate = () => {
    setEditRecord(null);
    setDialogOpen(true);
  };

  const openEdit = (e: Kalenderanfrage2027) => {
    setEditRecord(e);
    setDialogOpen(true);
  };

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Kalenderanfragen 2027</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Alle Terminanfragen im Überblick</p>
        </div>
        <Button onClick={openCreate} className="shrink-0">
          <IconPlus size={16} className="mr-1.5 shrink-0" />
          Neue Anfrage
        </Button>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <StatCard
          title="Anfragen gesamt"
          value={String(kalenderanfrage2027.length)}
          description="Alle Einträge"
          icon={<IconCalendar size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Bevorstehend"
          value={String(upcoming)}
          description="Ab heute"
          icon={<IconCheck size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Diesen Monat"
          value={String(thisMonth)}
          description={now.toLocaleDateString('de-DE', { month: 'long' })}
          icon={<IconBuilding size={18} className="text-muted-foreground" />}
        />
      </div>

      {/* Search */}
      <div className="relative">
        <IconSearch size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground shrink-0" />
        <Input
          placeholder="Suchen nach Titel, Ort, Kontakt oder Veranstalter…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {/* Timeline */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 gap-3 text-center">
          <IconInbox size={48} className="text-muted-foreground" stroke={1.5} />
          <p className="font-medium text-foreground">Keine Anfragen gefunden</p>
          <p className="text-sm text-muted-foreground max-w-xs">
            {search ? 'Keine Treffer für deine Suche.' : 'Klicke auf "Neue Anfrage", um die erste Kalenderanfrage anzulegen.'}
          </p>
          {!search && (
            <Button onClick={openCreate} variant="outline" size="sm">
              <IconPlus size={14} className="mr-1 shrink-0" />
              Erste Anfrage anlegen
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {grouped.map(({ monthKey, monthLabel, entries }) => {
            const collapsed = collapsedMonths.has(monthKey);
            return (
              <div key={monthKey}>
                {/* Month header */}
                <button
                  onClick={() => toggleMonth(monthKey)}
                  className="flex items-center gap-2 mb-3 w-full text-left group"
                >
                  <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                    {monthLabel}
                  </span>
                  <span className="text-xs text-muted-foreground bg-muted rounded-full px-2 py-0.5">
                    {entries.length}
                  </span>
                  <div className="flex-1 h-px bg-border" />
                  {collapsed
                    ? <IconChevronDown size={14} className="text-muted-foreground shrink-0" />
                    : <IconChevronUp size={14} className="text-muted-foreground shrink-0" />}
                </button>

                {!collapsed && (
                  <div className="space-y-2">
                    {entries
                      .slice()
                      .sort((a, b) => (a.fields.datum ?? '').localeCompare(b.fields.datum ?? ''))
                      .map((entry) => {
                        const isExpanded = expandedEntry === entry.record_id;
                        const hasContact =
                          entry.fields.kontakt_vorname ||
                          entry.fields.kontakt_nachname ||
                          entry.fields.kontakt_email ||
                          entry.fields.kontakt_telefon;
                        const hasVer =
                          entry.fields.veranstalter_name || entry.fields.veranstalter_anmerkungen;

                        return (
                          <div
                            key={entry.record_id}
                            className="bg-card border border-border rounded-2xl overflow-hidden"
                          >
                            {/* Card main row */}
                            <div
                              className="flex items-start gap-3 p-4 cursor-pointer hover:bg-accent/30 transition-colors"
                              onClick={() =>
                                setExpandedEntry(isExpanded ? null : entry.record_id)
                              }
                            >
                              {/* Date block */}
                              <div className="shrink-0 w-12 text-center bg-primary/10 rounded-xl p-2">
                                {entry.fields.datum ? (
                                  <>
                                    <div className="text-xs font-medium text-primary leading-none">
                                      {new Date(entry.fields.datum).toLocaleDateString('de-DE', {
                                        month: 'short',
                                      })}
                                    </div>
                                    <div className="text-lg font-bold text-primary leading-tight">
                                      {new Date(entry.fields.datum).getDate()}
                                    </div>
                                  </>
                                ) : (
                                  <IconCalendar
                                    size={20}
                                    className="text-muted-foreground mx-auto"
                                    stroke={1.5}
                                  />
                                )}
                              </div>

                              {/* Content */}
                              <div className="flex-1 min-w-0">
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <p className="font-semibold text-foreground truncate">
                                      {entry.fields.kurztitel || (
                                        <span className="text-muted-foreground italic">
                                          Kein Titel
                                        </span>
                                      )}
                                    </p>
                                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1">
                                      {entry.fields.datum && (
                                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                                          <IconCalendar size={12} className="shrink-0" />
                                          {entry.fields.datum.length > 10
                                            ? entry.fields.datum.slice(11, 16) + ' Uhr'
                                            : formatDate(entry.fields.datum)}
                                        </span>
                                      )}
                                      {entry.fields.ort && (
                                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                                          <IconMapPin size={12} className="shrink-0" />
                                          <span className="truncate max-w-[200px]">
                                            {entry.fields.ort}
                                          </span>
                                        </span>
                                      )}
                                      {(entry.fields.kontakt_vorname ||
                                        entry.fields.kontakt_nachname) && (
                                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                                          <IconUser size={12} className="shrink-0" />
                                          {[
                                            entry.fields.kontakt_vorname,
                                            entry.fields.kontakt_nachname,
                                          ]
                                            .filter(Boolean)
                                            .join(' ')}
                                        </span>
                                      )}
                                    </div>
                                  </div>

                                  {/* Actions */}
                                  <div className="flex items-center gap-1 shrink-0">
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="h-8 w-8"
                                      onClick={(ev) => {
                                        ev.stopPropagation();
                                        openEdit(entry);
                                      }}
                                    >
                                      <IconPencil size={14} className="shrink-0" />
                                    </Button>
                                    <Button
                                      variant="ghost"
                                      size="icon"
                                      className="h-8 w-8 text-destructive hover:text-destructive"
                                      onClick={(ev) => {
                                        ev.stopPropagation();
                                        setDeleteTarget(entry);
                                      }}
                                    >
                                      <IconTrash size={14} className="shrink-0" />
                                    </Button>
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Expanded detail */}
                            {isExpanded && (hasContact || hasVer) && (
                              <div className="border-t border-border px-4 py-3 bg-muted/30 grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {hasContact && (
                                  <div>
                                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">
                                      Kontakt
                                    </p>
                                    <div className="space-y-1">
                                      {(entry.fields.kontakt_vorname ||
                                        entry.fields.kontakt_nachname) && (
                                        <div className="flex items-center gap-2 text-sm">
                                          <IconUser
                                            size={14}
                                            className="text-muted-foreground shrink-0"
                                          />
                                          <span>
                                            {[
                                              entry.fields.kontakt_vorname,
                                              entry.fields.kontakt_nachname,
                                            ]
                                              .filter(Boolean)
                                              .join(' ')}
                                          </span>
                                        </div>
                                      )}
                                      {entry.fields.kontakt_email && (
                                        <div className="flex items-center gap-2 text-sm">
                                          <IconMail
                                            size={14}
                                            className="text-muted-foreground shrink-0"
                                          />
                                          <a
                                            href={`mailto:${entry.fields.kontakt_email}`}
                                            className="text-primary hover:underline truncate"
                                            onClick={(ev) => ev.stopPropagation()}
                                          >
                                            {entry.fields.kontakt_email}
                                          </a>
                                        </div>
                                      )}
                                      {entry.fields.kontakt_telefon && (
                                        <div className="flex items-center gap-2 text-sm">
                                          <IconPhone
                                            size={14}
                                            className="text-muted-foreground shrink-0"
                                          />
                                          <a
                                            href={`tel:${entry.fields.kontakt_telefon}`}
                                            className="text-primary hover:underline"
                                            onClick={(ev) => ev.stopPropagation()}
                                          >
                                            {entry.fields.kontakt_telefon}
                                          </a>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                )}
                                {hasVer && (
                                  <div>
                                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">
                                      Veranstalter
                                    </p>
                                    <div className="space-y-1">
                                      {entry.fields.veranstalter_name && (
                                        <div className="flex items-center gap-2 text-sm">
                                          <IconBuilding
                                            size={14}
                                            className="text-muted-foreground shrink-0"
                                          />
                                          <span className="truncate">
                                            {entry.fields.veranstalter_name}
                                          </span>
                                        </div>
                                      )}
                                      {entry.fields.veranstalter_anmerkungen && (
                                        <p className="text-sm text-muted-foreground whitespace-pre-line pl-5 line-clamp-4">
                                          {entry.fields.veranstalter_anmerkungen}
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Dialogs */}
      <Kalenderanfrage2027Dialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onSubmit={async (fields) => {
          if (editRecord) {
            await LivingAppsService.updateKalenderanfrage2027Entry(editRecord.record_id, fields);
          } else {
            await LivingAppsService.createKalenderanfrage2027Entry(fields);
          }
          fetchAll();
        }}
        defaultValues={editRecord?.fields}
        enablePhotoScan={AI_PHOTO_SCAN['Kalenderanfrage2027']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Kalenderanfrage2027']}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Anfrage löschen"
        description={`Soll "${deleteTarget?.fields.kurztitel || 'diese Anfrage'}" wirklich gelöscht werden?`}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-9 w-36" />
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {[...Array(3)].map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-10 w-full rounded-xl" />
      <div className="space-y-2">
        {[...Array(5)].map((_, i) => (
          <Skeleton key={i} className="h-20 rounded-2xl" />
        ))}
      </div>
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  const [repairing, setRepairing] = useState(false);
  const [repairStatus, setRepairStatus] = useState('');
  const [repairDone, setRepairDone] = useState(false);
  const [repairFailed, setRepairFailed] = useState(false);

  const handleRepair = async () => {
    setRepairing(true);
    setRepairStatus('Reparatur wird gestartet...');
    setRepairFailed(false);

    const errorContext = JSON.stringify({
      type: 'data_loading',
      message: error.message,
      stack: (error.stack ?? '').split('\n').slice(0, 10).join('\n'),
      url: window.location.href,
    });

    try {
      const resp = await fetch(REPAIR_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ appgroup_id: APPGROUP_ID, error_context: errorContext }),
      });

      if (!resp.ok || !resp.body) {
        setRepairing(false);
        setRepairFailed(true);
        return;
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';
        for (const raw of lines) {
          const line = raw.trim();
          if (!line.startsWith('data: ')) continue;
          const content = line.slice(6);
          if (content.startsWith('[STATUS]')) {
            setRepairStatus(content.replace(/^\[STATUS]\s*/, ''));
          }
          if (content.startsWith('[DONE]')) {
            setRepairDone(true);
            setRepairing(false);
          }
          if (content.startsWith('[ERROR]') && !content.includes('Dashboard-Links')) {
            setRepairFailed(true);
          }
        }
      }
    } catch {
      setRepairing(false);
      setRepairFailed(true);
    }
  };

  if (repairDone) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <div className="w-12 h-12 rounded-2xl bg-green-500/10 flex items-center justify-center">
          <IconCheck size={22} className="text-green-500" />
        </div>
        <div className="text-center">
          <h3 className="font-semibold text-foreground mb-1">Dashboard repariert</h3>
          <p className="text-sm text-muted-foreground max-w-xs">
            Das Problem wurde behoben. Bitte lade die Seite neu.
          </p>
        </div>
        <Button size="sm" onClick={() => window.location.reload()}>
          <IconRefresh size={14} className="mr-1" />
          Neu laden
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <IconAlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">
          {repairing ? repairStatus : error.message}
        </p>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={onRetry} disabled={repairing}>
          Erneut versuchen
        </Button>
        <Button size="sm" onClick={handleRepair} disabled={repairing}>
          {repairing ? (
            <span className="inline-block w-3.5 h-3.5 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin mr-1" />
          ) : (
            <IconTool size={14} className="mr-1" />
          )}
          {repairing ? 'Reparatur läuft...' : 'Dashboard reparieren'}
        </Button>
      </div>
      {repairFailed && (
        <p className="text-sm text-destructive">
          Automatische Reparatur fehlgeschlagen. Bitte kontaktiere den Support.
        </p>
      )}
    </div>
  );
}
