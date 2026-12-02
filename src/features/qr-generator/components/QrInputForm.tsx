'use client';

import { useTranslations } from 'next-intl';
import { PrankLockForm } from '@/features/prank-lock/components/PrankLockForm';
import { PromptPayForm } from '@/features/promptpay/PromptPayForm';
import type { QrContentType, QrFormState, WifiEncryption } from '../types';

interface QrInputFormProps {
  activeType: QrContentType;
  formState: QrFormState;
  onChange: <K extends QrContentType>(
    type: K,
    nextValue: QrFormState[K]
  ) => void;
  compact?: boolean;
}

const INPUT_CLASS =
  'mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 transition focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/15 lg:mt-2 lg:px-4 lg:py-3 lg:text-base';

export function QrInputForm({
  activeType,
  formState,
  onChange,
  compact = false,
}: QrInputFormProps) {
  const t = useTranslations('studio.forms');

  switch (activeType) {
    case 'url':
      return (
        <div>
          <label
            htmlFor="qr-url"
            className="block text-sm font-semibold text-zinc-800"
          >
            {t('url.label')}
            <span className="ml-0.5 text-orange-600" aria-hidden="true">*</span>
          </label>
          <input
            id="qr-url"
            type="url"
            value={formState.url.url}
            onChange={(e) => onChange('url', { url: e.target.value })}
            placeholder={t('url.placeholder')}
            className={INPUT_CLASS}
          />
          <p className="mt-1.5 hidden text-xs text-zinc-500 lg:block">
            {t('url.hint')}
          </p>
        </div>
      );

    case 'wifi':
      return (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="wifi-ssid"
                className="block text-sm font-semibold text-zinc-800"
              >
                {t('wifi.ssid')}
                <span className="ml-0.5 text-orange-600" aria-hidden="true">*</span>
              </label>
              <input
                id="wifi-ssid"
                type="text"
                value={formState.wifi.ssid}
                onChange={(e) =>
                  onChange('wifi', { ...formState.wifi, ssid: e.target.value })
                }
                placeholder={t('wifi.ssidPlaceholder')}
                className={INPUT_CLASS}
              />
            </div>

            <div>
              <label
                htmlFor="wifi-encryption"
                className="block text-sm font-semibold text-zinc-800"
              >
                {t('wifi.encryption')}
              </label>
              <select
                id="wifi-encryption"
                value={formState.wifi.encryption}
                onChange={(e) =>
                  onChange('wifi', {
                    ...formState.wifi,
                    encryption: e.target.value as WifiEncryption,
                  })
                }
                className={INPUT_CLASS}
              >
                <option value="WPA">{t('wifi.wpa')}</option>
                <option value="WEP">{t('wifi.wep')}</option>
                <option value="nopass">{t('wifi.nopass')}</option>
              </select>
            </div>
          </div>

          {formState.wifi.encryption !== 'nopass' && (
            <div>
              <label
                htmlFor="wifi-password"
                className="block text-sm font-semibold text-zinc-800"
              >
                {t('wifi.password')}
              </label>
              <input
                id="wifi-password"
                type="text"
                value={formState.wifi.password}
                onChange={(e) =>
                  onChange('wifi', {
                    ...formState.wifi,
                    password: e.target.value,
                  })
                }
                placeholder={t('wifi.passwordPlaceholder')}
                className={INPUT_CLASS}
              />
            </div>
          )}

          <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-zinc-700">
            <input
              type="checkbox"
              checked={formState.wifi.hidden}
              onChange={(e) =>
                onChange('wifi', {
                  ...formState.wifi,
                  hidden: e.target.checked,
                })
              }
              className="h-4 w-4 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-900"
            />
            {t('wifi.hidden')}
          </label>
        </div>
      );

    case 'vcard':
      return (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="vcard-first"
                className="block text-sm font-semibold text-zinc-800"
              >
                {t('vcard.firstName')}
                <span className="ml-0.5 text-orange-600" aria-hidden="true">*</span>
              </label>
              <input
                id="vcard-first"
                type="text"
                value={formState.vcard.firstName}
                onChange={(e) =>
                  onChange('vcard', {
                    ...formState.vcard,
                    firstName: e.target.value,
                  })
                }
                placeholder={t('vcard.firstNamePlaceholder')}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label
                htmlFor="vcard-last"
                className="block text-sm font-semibold text-zinc-800"
              >
                {t('vcard.lastName')}
              </label>
              <input
                id="vcard-last"
                type="text"
                value={formState.vcard.lastName}
                onChange={(e) =>
                  onChange('vcard', {
                    ...formState.vcard,
                    lastName: e.target.value,
                  })
                }
                placeholder={t('vcard.lastNamePlaceholder')}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="vcard-phone"
                className="block text-sm font-semibold text-zinc-800"
              >
                {t('vcard.phone')}
              </label>
              <input
                id="vcard-phone"
                type="tel"
                value={formState.vcard.phone}
                onChange={(e) =>
                  onChange('vcard', {
                    ...formState.vcard,
                    phone: e.target.value,
                  })
                }
                placeholder={t('vcard.phonePlaceholder')}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label
                htmlFor="vcard-email"
                className="block text-sm font-semibold text-zinc-800"
              >
                {t('vcard.email')}
              </label>
              <input
                id="vcard-email"
                type="email"
                value={formState.vcard.email}
                onChange={(e) =>
                  onChange('vcard', {
                    ...formState.vcard,
                    email: e.target.value,
                  })
                }
                placeholder={t('vcard.emailPlaceholder')}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="vcard-org"
                className="block text-sm font-semibold text-zinc-800"
              >
                {t('vcard.organization')}
              </label>
              <input
                id="vcard-org"
                type="text"
                value={formState.vcard.organization}
                onChange={(e) =>
                  onChange('vcard', {
                    ...formState.vcard,
                    organization: e.target.value,
                  })
                }
                placeholder={t('vcard.organizationPlaceholder')}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label
                htmlFor="vcard-title"
                className="block text-sm font-semibold text-zinc-800"
              >
                {t('vcard.title')}
              </label>
              <input
                id="vcard-title"
                type="text"
                value={formState.vcard.title}
                onChange={(e) =>
                  onChange('vcard', {
                    ...formState.vcard,
                    title: e.target.value,
                  })
                }
                placeholder={t('vcard.titlePlaceholder')}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="vcard-website"
              className="block text-sm font-semibold text-zinc-800"
            >
              {t('vcard.website')}
            </label>
            <input
              id="vcard-website"
              type="url"
              value={formState.vcard.website}
              onChange={(e) =>
                onChange('vcard', {
                  ...formState.vcard,
                  website: e.target.value,
                })
              }
              placeholder={t('vcard.websitePlaceholder')}
              className={INPUT_CLASS}
            />
          </div>
        </div>
      );

    case 'text':
      return (
        <div>
          <div className="flex items-center justify-between">
            <label
              htmlFor="qr-text"
              className="block text-sm font-semibold text-zinc-800"
            >
              {t('text.label')}
              <span className="ml-0.5 text-orange-600" aria-hidden="true">*</span>
            </label>
            <span className="text-xs text-zinc-400">
              {t('text.charCount', { count: formState.text.text.length })}
            </span>
          </div>
          <textarea
            id="qr-text"
            rows={4}
            value={formState.text.text}
            onChange={(e) => onChange('text', { text: e.target.value })}
            placeholder={t('text.placeholder')}
            className={INPUT_CLASS}
          />
        </div>
      );

    case 'email':
      return (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="email-to"
                className="block text-sm font-semibold text-zinc-800"
              >
                {t('email.to')}
                <span className="ml-0.5 text-orange-600" aria-hidden="true">*</span>
              </label>
              <input
                id="email-to"
                type="email"
                value={formState.email.to}
                onChange={(e) =>
                  onChange('email', { ...formState.email, to: e.target.value })
                }
                placeholder={t('email.toPlaceholder')}
                className={INPUT_CLASS}
              />
            </div>
            <div>
              <label
                htmlFor="email-subject"
                className="block text-sm font-semibold text-zinc-800"
              >
                {t('email.subject')}
              </label>
              <input
                id="email-subject"
                type="text"
                value={formState.email.subject}
                onChange={(e) =>
                  onChange('email', {
                    ...formState.email,
                    subject: e.target.value,
                  })
                }
                placeholder={t('email.subjectPlaceholder')}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="email-body"
              className="block text-sm font-semibold text-zinc-800"
            >
              {t('email.body')}
            </label>
            <textarea
              id="email-body"
              rows={3}
              value={formState.email.body}
              onChange={(e) =>
                onChange('email', { ...formState.email, body: e.target.value })
              }
              placeholder={t('email.bodyPlaceholder')}
              className={INPUT_CLASS}
            />
          </div>
        </div>
      );

    case 'whatsapp':
      return (
        <div className="space-y-4">
          <div>
            <label
              htmlFor="wa-phone"
              className="block text-sm font-semibold text-zinc-800"
            >
              {t('whatsapp.phone')}
              <span className="ml-0.5 text-orange-600" aria-hidden="true">*</span>
            </label>
            <input
              id="wa-phone"
              type="tel"
              value={formState.whatsapp.phone}
              onChange={(e) =>
                onChange('whatsapp', {
                  ...formState.whatsapp,
                  phone: e.target.value,
                })
              }
              placeholder={t('whatsapp.phonePlaceholder')}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label
              htmlFor="wa-message"
              className="block text-sm font-semibold text-zinc-800"
            >
              {t('whatsapp.message')}
            </label>
            <textarea
              id="wa-message"
              rows={3}
              value={formState.whatsapp.message}
              onChange={(e) =>
                onChange('whatsapp', {
                  ...formState.whatsapp,
                  message: e.target.value,
                })
              }
              placeholder={t('whatsapp.messagePlaceholder')}
              className={INPUT_CLASS}
            />
          </div>
        </div>
      );

    case 'promptpay':
      return (
        <PromptPayForm
          value={formState.promptpay}
          onChange={(next) => onChange('promptpay', next)}
        />
      );

    case 'prank':
      return (
        <PrankLockForm
          value={formState.prank}
          onChange={(next) => onChange('prank', next)}
          compact={compact}
        />
      );
  }
}
