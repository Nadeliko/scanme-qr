'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import {
  AlertTriangle,
  Check,
  Clock,
  ExternalLink,
  LifeBuoy,
  Loader2,
  Mail,
  RefreshCw,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  SUPPORT_CATEGORIES,
  SUPPORT_STATUSES,
  type SupportCategory,
  type SupportTicketItem,
  type SupportTicketStatus,
} from '../types';

interface AdminSupportPanelProps {
  onOpenCountChange?: (openCount: number) => void;
}

const STATUS_BADGE: Record<SupportTicketStatus, string> = {
  open: 'bg-orange-100 text-orange-800 border-orange-200',
  in_progress: 'bg-sky-100 text-sky-800 border-sky-200',
  resolved: 'bg-emerald-100 text-emerald-800 border-emerald-200',
};

export function AdminSupportPanel({
  onOpenCountChange,
}: AdminSupportPanelProps) {
  const t = useTranslations('support');
  const [tickets, setTickets] = useState<SupportTicketItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [tableMissing, setTableMissing] = useState(false);
  const [statusFilter, setStatusFilter] = useState<
    SupportTicketStatus | 'all'
  >('all');
  const [categoryFilter, setCategoryFilter] = useState<
    SupportCategory | 'all'
  >('all');
  const [query, setQuery] = useState('');

  const [draftReplies, setDraftReplies] = useState<Record<string, string>>({});
  const [draftStatuses, setDraftStatuses] = useState<
    Record<string, SupportTicketStatus>
  >({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);

  const loadTickets = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/support', { cache: 'no-store' });
      if (!res.ok) return;
      const json = (await res.json()) as {
        tickets?: SupportTicketItem[];
        counts?: { open?: number };
        tableMissing?: boolean;
      };
      const list = json.tickets ?? [];
      setTickets(list);
      setTableMissing(Boolean(json.tableMissing));
      onOpenCountChange?.(
        json.counts?.open ?? list.filter((x) => x.status === 'open').length
      );
      const nextReplies: Record<string, string> = {};
      const nextStatuses: Record<string, SupportTicketStatus> = {};
      for (const item of list) {
        nextReplies[item.id] = item.adminReply;
        nextStatuses[item.id] = item.status;
      }
      setDraftReplies(nextReplies);
      setDraftStatuses(nextStatuses);
    } finally {
      setLoading(false);
    }
  }, [onOpenCountChange]);

  useEffect(() => {
    void loadTickets();
  }, [loadTickets]);

  const counts = useMemo(
    () => ({
      all: tickets.length,
      open: tickets.filter((x) => x.status === 'open').length,
      in_progress: tickets.filter((x) => x.status === 'in_progress').length,
      resolved: tickets.filter((x) => x.status === 'resolved').length,
    }),
    [tickets]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tickets.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && item.category !== categoryFilter)
        return false;
      if (!q) return true;
      return (
        item.ticketCode.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.subject.toLowerCase().includes(q) ||
        item.message.toLowerCase().includes(q)
      );
    });
  }, [tickets, statusFilter, categoryFilter, query]);

  const handleSaveTicket = async (ticket: SupportTicketItem) => {
    setSavingId(ticket.id);
    try {
      const nextStatus = draftStatuses[ticket.id] ?? ticket.status;
      const nextReply = draftReplies[ticket.id] ?? ticket.adminReply;
      const res = await fetch(`/api/admin/support/${ticket.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus, adminReply: nextReply }),
      });
      if (!res.ok) return;
      const json = (await res.json()) as { ticket?: SupportTicketItem };
      if (json.ticket) {
        const updated = json.ticket;
        setTickets((prev) => {
          const next = prev.map((x) => (x.id === updated.id ? updated : x));
          onOpenCountChange?.(next.filter((x) => x.status === 'open').length);
          return next;
        });
        setSavedId(ticket.id);
        window.setTimeout(() => setSavedId(null), 1800);
      }
    } finally {
      setSavingId(null);
    }
  };

  const handleDeleteTicket = async (id: string) => {
    const res = await fetch(`/api/admin/support/${id}`, { method: 'DELETE' });
    if (!res.ok) return;
    setTickets((prev) => {
      const next = prev.filter((x) => x.id !== id);
      onOpenCountChange?.(next.filter((x) => x.status === 'open').length);
      return next;
    });
  };

  if (tableMissing) {
    return (
      <div className="mt-6 rounded-3xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
        <div className="flex items-center gap-2 font-bold">
          <AlertTriangle className="h-5 w-5 text-amber-600" />
          <span>{t('admin.tableMissingTitle')}</span>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-amber-800">
          {t('admin.tableMissingDesc')}
        </p>
      </div>
    );
  }

  return (
    <div className="mt-6 space-y-5">
      {/* Top Filter & Search Bar */}
      <div className="flex flex-col gap-3 rounded-3xl border border-zinc-200 bg-white p-4 shadow-studio sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', ...SUPPORT_STATUSES] as const).map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                statusFilter === st
                  ? 'bg-orange-500 text-white shadow-sm'
                  : 'bg-zinc-100 text-zinc-600 hover:bg-orange-50 hover:text-orange-700'
              }`}
            >
              <span>
                {st === 'all' ? t('admin.filterAll') : t(`status.${st}`)}
              </span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                  statusFilter === st
                    ? 'bg-white/25 text-white'
                    : 'bg-white text-zinc-700'
                }`}
              >
                {counts[st]}
              </span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={categoryFilter}
            onChange={(e) =>
              setCategoryFilter(e.target.value as SupportCategory | 'all')
            }
            className="rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-semibold text-zinc-700 focus:border-orange-500 focus:outline-none"
          >
            <option value="all">{t('admin.allCategories')}</option>
            {SUPPORT_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {t(`categories.${c}.label`)}
              </option>
            ))}
          </select>

          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('admin.searchPlaceholder')}
              className="w-48 rounded-xl border border-zinc-200 bg-white py-1.5 pl-8 pr-3 text-xs text-zinc-800 placeholder:text-zinc-400 focus:border-orange-500 focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={() => void loadTickets()}
            disabled={loading}
            className="inline-flex items-center gap-1 rounded-xl border border-zinc-200 bg-white px-3 py-1.5 text-xs font-bold text-zinc-700 hover:border-orange-300 hover:text-orange-700"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Ticket List */}
      {loading ? (
        <div className="flex items-center justify-center rounded-3xl border border-zinc-200 bg-white py-14 text-sm text-zinc-500">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-orange-500" />
          {t('myTickets.loading')}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-zinc-200 bg-white py-14 text-center">
          <LifeBuoy className="h-9 w-9 text-zinc-300" />
          <p className="mt-2 text-sm font-bold text-zinc-700">
            {t('admin.emptyTitle')}
          </p>
          <p className="mt-1 text-xs text-zinc-500">{t('admin.emptyDesc')}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((ticket) => {
            const currentStatus = draftStatuses[ticket.id] ?? ticket.status;
            const currentReply = draftReplies[ticket.id] ?? ticket.adminReply;
            const mailtoSubject = encodeURIComponent(
              `Re: [#${ticket.ticketCode}] ${ticket.subject}`
            );

            return (
              <article
                key={ticket.id}
                className="rounded-3xl border border-zinc-200 bg-white p-5 shadow-studio"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-extrabold text-zinc-900">
                        #{ticket.ticketCode}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-extrabold ${STATUS_BADGE[ticket.status]}`}
                      >
                        {t(`status.${ticket.status}`)}
                      </span>
                      <span className="rounded-full bg-orange-50 px-2.5 py-0.5 text-[10px] font-bold text-orange-700">
                        {t(`categories.${ticket.category}.label`)}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] text-zinc-400">
                        <Clock className="h-3 w-3" />
                        {new Date(ticket.createdAt).toLocaleString()}
                      </span>
                    </div>

                    <h3 className="text-base font-extrabold text-zinc-900">
                      {ticket.subject}
                    </h3>

                    <div className="flex flex-wrap items-center gap-3 text-xs text-zinc-600">
                      {ticket.name && (
                        <span className="font-semibold text-zinc-800">
                          {ticket.name}
                        </span>
                      )}
                      <a
                        href={`mailto:${ticket.email}?subject=${mailtoSubject}`}
                        className="inline-flex items-center gap-1 font-mono text-orange-600 hover:underline"
                      >
                        <Mail className="h-3.5 w-3.5" />
                        {ticket.email}
                      </a>
                      {ticket.pageUrl && (
                        <a
                          href={
                            ticket.pageUrl.startsWith('http')
                              ? ticket.pageUrl
                              : `https://qreating.app${ticket.pageUrl}`
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-sky-600 hover:underline"
                        >
                          <ExternalLink className="h-3 w-3" />
                          <span className="max-w-[220px] truncate">
                            {ticket.pageUrl}
                          </span>
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <a
                      href={`mailto:${ticket.email}?subject=${mailtoSubject}`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-orange-200 bg-orange-50 px-3 py-1.5 text-xs font-bold text-orange-700 transition hover:bg-orange-100"
                    >
                      <Mail className="h-3.5 w-3.5" />
                      {t('admin.emailReply')}
                    </a>
                    <button
                      type="button"
                      onClick={() => void handleDeleteTicket(ticket.id)}
                      title={t('admin.delete')}
                      className="rounded-xl border border-red-200 bg-red-50 p-2 text-red-600 transition hover:bg-red-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <p className="mt-3 whitespace-pre-wrap rounded-2xl border border-zinc-100 bg-zinc-50/80 p-3.5 text-xs leading-relaxed text-zinc-800">
                  {ticket.message}
                </p>

                {ticket.attachments.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {ticket.attachments.map((src, i) => (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        key={i}
                        src={src}
                        alt={`Attachment ${i + 1}`}
                        onClick={() => setLightboxSrc(src)}
                        className="h-20 w-20 cursor-pointer rounded-xl border border-orange-200 object-cover shadow-sm transition hover:scale-105"
                      />
                    ))}
                  </div>
                )}

                {/* Admin Reply & Status Controls */}
                <div className="mt-4 grid grid-cols-1 gap-3 border-t border-zinc-100 pt-4 lg:grid-cols-12">
                  <div className="lg:col-span-8">
                    <label className="block text-[11px] font-bold text-zinc-600">
                      {t('admin.replyLabel')}
                    </label>
                    <textarea
                      rows={2}
                      value={currentReply}
                      onChange={(e) =>
                        setDraftReplies((prev) => ({
                          ...prev,
                          [ticket.id]: e.target.value,
                        }))
                      }
                      placeholder={t('admin.replyPlaceholder')}
                      className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs text-zinc-900 placeholder:text-zinc-400 focus:border-orange-500 focus:outline-none"
                    />
                  </div>

                  <div className="flex flex-col justify-between gap-2 lg:col-span-4">
                    <div>
                      <label className="block text-[11px] font-bold text-zinc-600">
                        {t('admin.statusLabel')}
                      </label>
                      <select
                        value={currentStatus}
                        onChange={(e) =>
                          setDraftStatuses((prev) => ({
                            ...prev,
                            [ticket.id]: e.target.value as SupportTicketStatus,
                          }))
                        }
                        className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-xs font-bold text-zinc-800 focus:border-orange-500 focus:outline-none"
                      >
                        {SUPPORT_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {t(`status.${st}`)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <button
                      type="button"
                      disabled={savingId === ticket.id}
                      onClick={() => void handleSaveTicket(ticket)}
                      className={`inline-flex w-full items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold text-white shadow-sm transition ${
                        savedId === ticket.id
                          ? 'bg-emerald-600'
                          : 'bg-orange-500 hover:bg-orange-600 disabled:opacity-60'
                      }`}
                    >
                      {savingId === ticket.id ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : savedId === ticket.id ? (
                        <Check className="h-3.5 w-3.5" />
                      ) : (
                        <Save className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {savedId === ticket.id
                          ? t('admin.saved')
                          : t('admin.saveUpdate')}
                      </span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {lightboxSrc && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setLightboxSrc(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxSrc(null)}
            aria-label="Close"
            className="absolute right-4 top-4 rounded-full bg-white/15 p-2 text-white hover:bg-white/25"
          >
            <X className="h-6 w-6" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightboxSrc}
            alt="Screenshot attachment"
            className="max-h-[88dvh] max-w-[92vw] rounded-2xl object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
