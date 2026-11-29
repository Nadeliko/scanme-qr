import generatePayload from 'promptpay-qr';

export type PromptPayTargetKind = 'phone' | 'nationalId' | 'ewallet' | 'invalid';

export interface PromptPayBuildResult {
  payload: string;
  isValid: boolean;
  kind: PromptPayTargetKind;
  sanitizedTarget: string;
}

/**
 * Strips non-digit characters and normalizes +66 / 66 prefix into a 10-digit Thai mobile number
 * when applicable.
 */
export function sanitizePromptPayTarget(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('66')) {
    return `0${digits.slice(2)}`;
  }
  return digits;
}

export function detectPromptPayKind(digits: string): PromptPayTargetKind {
  if (digits.length === 10 && digits.startsWith('0')) {
    return 'phone';
  }
  if (digits.length === 13) {
    return 'nationalId';
  }
  if (digits.length === 15) {
    return 'ewallet';
  }
  return 'invalid';
}

/**
 * Generates an official EMVCo Thai PromptPay QR payload completely client-side.
 */
export function buildPromptPayPayload(
  rawTarget: string,
  rawAmount?: string
): PromptPayBuildResult {
  const sanitizedTarget = sanitizePromptPayTarget(rawTarget);
  const kind = detectPromptPayKind(sanitizedTarget);

  if (kind === 'invalid') {
    return {
      payload: '',
      isValid: false,
      kind,
      sanitizedTarget,
    };
  }

  const parsedAmount = rawAmount ? Number.parseFloat(rawAmount) : NaN;
  const hasValidAmount = Number.isFinite(parsedAmount) && parsedAmount > 0;

  try {
    const payload = generatePayload(
      sanitizedTarget,
      hasValidAmount ? { amount: Math.round(parsedAmount * 100) / 100 } : {}
    );

    return {
      payload,
      isValid: Boolean(payload),
      kind,
      sanitizedTarget,
    };
  } catch {
    return {
      payload: '',
      isValid: false,
      kind: 'invalid',
      sanitizedTarget,
    };
  }
}
