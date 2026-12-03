'use client';

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from 'react';
import { useLocale, useTranslations } from 'next-intl';
import {
  Briefcase,
  Bug,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  HelpCircle,
  ImagePlus,
  Loader2,
  Mail,
  MessageSquareText,
  PenTool,
  QrCode,
  Send,
  UserCircle2,
  X,
} from 'lucide-react';
import { QReatingLogo } from '@/components/brand/QReatingLogo';
import { SITE_CONFIG } from '@/config/site';
import { useAuth } from '@/features/auth/AuthContext';
import type {
  SupportCategory,
  SupportTicketItem,
  SupportTicketStatus,
} from '../types';

const CATEGORY_CARDS: Array<{
  id: SupportCategory;
  icon: typeof Bug;
}> = [
  { id: 'bug', icon: Bug },
  { id: 'qr_scan', icon: QrCode },
  { id: 'canvas', icon: PenTool },
  { id: 'account', icon: UserCircle2 },
  { id: 'business', icon: Briefcase },
  { id: 'other', icon: HelpCircle },
];

const STATUS_STYLE: Record<SupportTicketStatus, string> = {
  open: 'bg-orange-100 text-orange-800 border-orange-200',
  in_progress: 'bg-sky-100 text-sky-800 border-sky-200',
  resolved: 'bg-emerald-100 text-emerald-800 border-emerald-200',
};

const MAX_ATTACHMENTS = 3;

function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read_failed'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('decode_failed'));
      img.onload = () => {
        const maxSide = 1200;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function SupportCenterClient() {
  const t = useTranslations('support');
  const locale = useLocale();
  const { user } = useAuth();

  const [category, setCategory] = useState<SupportCategory>('bug');
  const [categoryMenuOpen, setCategoryMenuOpen] = useState(false);
  const categoryMenuRef = useRef<HTMLDivElement | null>(null);
  const [name, setName] = useState('');

  useEffect(() => {
    if (!categoryMenuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (
        categoryMenuRef.current &&
        !categoryMenuRef.current.contains(e.target as Node)
      ) {
        setCategoryMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [categoryMenuOpen]);
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [attachments, setAttachments] = useState<string[]>([]);
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedTicket, setSubmittedTicket] =
    useState<SupportTicketItem | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const [myTickets, setMyTickets] = useState<SupportTicketItem[]>([]);
  const [loadingTickets, setLoadingTickets] = useState(false);

  useEffect(() => {
    if (!user) return;
    setName((prev) => prev || user.name || '');
    setEmail((prev) => prev || user.email || '');
  }, [user]);

  const loadMyTickets = useCallback(async () => {
    if (!user) {
      setMyTickets([]);
      return;
    }
    setLoadingTickets(true);
    try {
      const res = await fetch('/api/support', { cache: 'no-store' });
      if (!res.ok) return;
      const json = (await res.json()) as { tickets?: SupportTicketItem[] };
      setMyTickets(json.tickets ?? []);
    } finally {
      setLoadingTickets(false);
    }
  }, [user]);

  useEffect(() => {
    void loadMyTickets();
  }, [loadMyTickets]);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SITE_CONFIG.contactEmail);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleAttachImages = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    const remaining = MAX_ATTACHMENTS - attachments.length;
    if (remaining <= 0) return;

    const picked = files.slice(0, remaining);
    const compressed: string[] = [];
    for (const file of picked) {
      try {
        const dataUrl = await compressImageFile(file);
        compressed.push(dataUrl);
      } catch {
        // skip unreadable file
      }
    }
    if (compressed.length > 0) {
      setAttachments((prev) => [...prev, ...compressed].slice(0, MAX_ATTACHMENTS));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setErrorMsg(null);
    setSubmitting(true);

    try {
      const res = await fetch('/api/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category,
          name: name.trim(),
          email: email.trim(),
          subject: subject.trim(),
          message: message.trim(),
          attachments,
          locale,
        }),
      });
      const json = (await res.json()) as {
        ticket?: SupportTicketItem;
        error?: string;
      };
      if (!res.ok || !json.ticket) {
        setErrorMsg(json.error ?? t('form.errorGeneric'));
        return;
      }
      setSubmittedTicket(json.ticket);
      setSubject('');
      setMessage('');
      setAttachments([]);
      if (user) {
        void loadMyTickets();
      }
    } catch {
      setErrorMsg(t('form.errorGeneric'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-14">
      {/* Clean Spacious Header + Direct Email Pill */}
      <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-center gap-4">
          <QReatingLogo className="h-12 w-12 shrink-0 sm:h-14 sm:w-14" />
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight text-zinc-900 sm:text-5xl">
              {t('title')}
            </h1>
            <p className="mt-1.5 text-sm font-medium text-zinc-500 sm:text-base">
              {t('subtitle')}
            </p>
          </div>
        </div>

        {/* Minimal Direct Email Pill */}
        <div className="inline-flex items-center gap-2 self-start rounded-2xl border border-orange-200 bg-white px-3.5 py-2.5 shadow-sm sm:self-auto">
          <Mail className="h-4 w-4 shrink-0 text-orange-500" />
          <a
            href={`mailto:${SITE_CONFIG.contactEmail}`}
            className="font-mono text-xs font-bold text-zinc-800 hover:text-orange-600 sm:text-sm"
          >
            {SITE_CONFIG.contactEmail}
          </a>
          <button
            type="button"
            onClick={handleCopyEmail}
            className="inline-flex items-center gap-1 rounded-lg bg-orange-50 px-2 py-1 text-xs font-bold text-orange-700 transition hover:bg-orange-100"
          >
            {copiedEmail ? (
              <Check className="h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Main Clean & Spacious Support Card */}
      <section className="rounded-3xl border border-orange-100 bg-white p-6 shadow-studio sm:p-10">
        {submittedTicket ? (
          <div className="flex flex-col items-center py-10 text-center">
            <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600">
              <CheckCircle2 className="h-9 w-9" />
            </span>
            <h2 className="mt-5 text-2xl font-extrabold text-zinc-900">
              {t('success.title')}
            </h2>
            <p className="mt-2 max-w-md text-sm text-zinc-500 sm:text-base">
              {t('success.desc')}
            </p>

            <div className="mt-6 rounded-2xl border border-orange-200 bg-orange-50/70 px-6 py-4">
              <span className="block text-xs font-bold uppercase tracking-wider text-orange-700">
                {t('success.ticketCodeLabel')}
              </span>
              <span className="mt-1 block font-mono text-3xl font-extrabold text-zinc-900">
                #{submittedTicket.ticketCode}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setSubmittedTicket(null)}
              className="mt-7 inline-flex items-center gap-2 rounded-2xl bg-orange-500 px-6 py-3 text-sm font-extrabold text-white shadow-sm shadow-orange-500/25 transition hover:bg-orange-600 sm:text-base"
            >
              <Send className="h-4 w-4" />
              {t('success.newTicket')}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Single Clean Category Dropdown Selector (includes Other) */}
            <div className="relative" ref={categoryMenuRef}>
              <label className="block text-sm font-bold text-zinc-800">
                {t('form.categoryLabel')}
                <span className="ml-0.5 text-orange-600">*</span>
              </label>
              {(() => {
                const activeMeta =
                  CATEGORY_CARDS.find((c) => c.id === category) ??
                  CATEGORY_CARDS[0];
                const ActiveIcon = activeMeta.icon;
                return (
                  <button
                    type="button"
                    aria-expanded={categoryMenuOpen}
                    onClick={() => setCategoryMenuOpen((p) => !p)}
                    className="mt-1.5 flex w-full items-center justify-between gap-3 rounded-2xl border border-zinc-200 bg-white px-4 py-3.5 text-left text-base font-bold text-zinc-900 transition hover:border-orange-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/15"
                  >
                    <span className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
                        <ActiveIcon className="h-4 w-4" />
                      </span>
                      <span>{t(`categories.${category}.label`)}</span>
                    </span>
                    <ChevronDown
                      className={`h-5 w-5 text-zinc-400 transition-transform ${
                        categoryMenuOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                );
              })()}

              {categoryMenuOpen && (
                <div className="absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-2xl border border-orange-200 bg-white p-1.5 shadow-2xl shadow-zinc-950/15">
                  {CATEGORY_CARDS.map(({ id, icon: Icon }) => {
                    const active = category === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          setCategory(id);
                          setCategoryMenuOpen(false);
                        }}
                        className={`flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-3 text-left text-sm font-bold transition ${
                          active
                            ? 'bg-orange-50 text-orange-700'
                            : 'text-zinc-800 hover:bg-zinc-50'
                        }`}
                      >
                        <span className="flex items-center gap-2.5">
                          <Icon
                            className={`h-4 w-4 ${
                              active ? 'text-orange-600' : 'text-zinc-400'
                            }`}
                          />
                          <span>{t(`categories.${id}.label`)}</span>
                        </span>
                        {active && <Check className="h-4 w-4 text-orange-600" />}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Name + Email */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="support-name"
                  className="block text-sm font-bold text-zinc-800"
                >
                  {t('form.nameLabel')}
                </label>
                <input
                  id="support-name"
                  type="text"
                  maxLength={80}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t('form.namePlaceholder')}
                  className="mt-1.5 w-full rounded-2xl border border-zinc-200 bg-white px-4 py-3 text-base text-zinc-900 placeholder:text-zinc-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/15"
                />
              </div>

              <div>
                <label
                  htmlFor="support-email"
                  className="block text-sm font-bold text-zinc-800"
                >
                  {t('form.emailLabel')}
                  <span className="ml-0.5 text-orange-600">*</span>
                </label>
                <input
                  id="support-email"
                  type="email"
                  required
                  maxLength={120}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t('form.emailPlaceholder')}
                  className="mt-1.5 w-full rounded-2xl border border-zinc-200 bg-white px-4 py-3 text-base text-zinc-900 placeholder:text-zinc-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/15"
                />
              </div>
            </div>

            {/* Subject */}
            <div>
              <label
                htmlFor="support-subject"
                className="block text-sm font-bold text-zinc-800"
              >
                {t('form.subjectLabel')}
                <span className="ml-0.5 text-orange-600">*</span>
              </label>
              <input
                id="support-subject"
                type="text"
                required
                minLength={3}
                maxLength={140}
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder={t('form.subjectPlaceholder')}
                className="mt-1.5 w-full rounded-2xl border border-zinc-200 bg-white px-4 py-3 text-base text-zinc-900 placeholder:text-zinc-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/15"
              />
            </div>

            {/* Message */}
            <div>
              <label
                htmlFor="support-message"
                className="block text-sm font-bold text-zinc-800"
              >
                {t('form.messageLabel')}
                <span className="ml-0.5 text-orange-600">*</span>
              </label>
              <textarea
                id="support-message"
                rows={5}
                required
                minLength={10}
                maxLength={3000}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={t('form.messagePlaceholder')}
                className="mt-1.5 w-full rounded-2xl border border-zinc-200 bg-white px-4 py-3 text-base text-zinc-900 placeholder:text-zinc-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/15"
              />
            </div>

            {/* Image Attachments (up to 3 screenshots) */}
            <div>
              <span className="block text-sm font-bold text-zinc-800">
                {t('form.attachmentsLabel')}
              </span>

              <div className="mt-2 flex flex-wrap items-center gap-3">
                {attachments.map((src, idx) => (
                  <div
                    key={idx}
                    className="group relative h-24 w-24 overflow-hidden rounded-2xl border border-orange-200 bg-zinc-50"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={src}
                      alt={`Attachment ${idx + 1}`}
                      onClick={() => setLightboxSrc(src)}
                      className="h-full w-full cursor-pointer object-cover"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setAttachments((prev) =>
                          prev.filter((_, i) => i !== idx)
                        )
                      }
                      aria-label="Remove image"
                      className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/70 text-white transition hover:bg-red-600"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}

                {attachments.length < MAX_ATTACHMENTS && (
                  <label className="flex h-24 min-w-[160px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-orange-200 bg-orange-50/40 px-4 text-xs font-bold text-orange-700 transition hover:border-orange-400 hover:bg-orange-50">
                    <ImagePlus className="h-5 w-5" />
                    <span>
                      {t('form.addImages')} ({attachments.length}/
                      {MAX_ATTACHMENTS})
                    </span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      multiple
                      onChange={(e) => void handleAttachImages(e)}
                      className="hidden"
                    />
                  </label>
                )}
              </div>
            </div>

            {errorMsg && (
              <p className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-orange-500 px-6 py-4 text-base font-extrabold text-white shadow-md shadow-orange-500/25 transition hover:bg-orange-600 disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Send className="h-5 w-5" />
              )}
              <span>
                {submitting ? t('form.submitting') : t('form.submit')}
              </span>
            </button>
          </form>
        )}
      </section>

      {/* Member's Own Support Ticket History */}
      {user && (
        <section className="mt-8 rounded-3xl border border-orange-100 bg-white p-6 shadow-studio sm:p-8">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MessageSquareText className="h-5 w-5 text-orange-500" />
              <h2 className="text-base font-extrabold text-zinc-900 sm:text-lg">
                {t('myTickets.title')}
              </h2>
            </div>
            <span className="rounded-full bg-orange-50 px-3 py-0.5 text-xs font-bold text-orange-700">
              {myTickets.length}
            </span>
          </div>

          {loadingTickets ? (
            <div className="flex items-center justify-center py-8 text-sm text-zinc-500">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-orange-500" />
              {t('myTickets.loading')}
            </div>
          ) : myTickets.length === 0 ? (
            <p className="mt-3 text-sm text-zinc-500">{t('myTickets.empty')}</p>
          ) : (
            <div className="mt-4 space-y-4">
              {myTickets.map((ticket) => (
                <div
                  key={ticket.id}
                  className="rounded-2xl border border-zinc-200/80 bg-[#fffcfa] p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-extrabold text-zinc-900">
                        #{ticket.ticketCode}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${STATUS_STYLE[ticket.status]}`}
                      >
                        {t(`status.${ticket.status}`)}
                      </span>
                      <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-xs font-semibold text-zinc-600">
                        {t(`categories.${ticket.category}.label`)}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs text-zinc-400">
                      <Clock className="h-3.5 w-3.5" />
                      {new Date(ticket.createdAt).toLocaleString()}
                    </span>
                  </div>

                  <p className="mt-2.5 text-base font-bold text-zinc-900">
                    {ticket.subject}
                  </p>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-zinc-600">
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
                          className="h-16 w-16 cursor-pointer rounded-xl border border-zinc-200 object-cover transition hover:opacity-85"
                        />
                      ))}
                    </div>
                  )}

                  {ticket.adminReply && (
                    <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
                      <span className="block text-xs font-extrabold uppercase tracking-wider text-emerald-700">
                        {t('myTickets.adminReplyLabel')}
                      </span>
                      <p className="mt-1 whitespace-pre-wrap text-sm font-medium text-emerald-950">
                        {ticket.adminReply}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Full-size Image Lightbox */}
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
            alt="Full preview"
            className="max-h-[88dvh] max-w-[92vw] rounded-2xl object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
