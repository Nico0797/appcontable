import { format, parseISO } from 'date-fns';
import { es } from 'date-fns/locale';

export function formatCurrency(value: number, currency: string = 'COP'): string {
  const safe = isFinite(value) ? value : 0;
  if (currency === 'COP') {
    const rounded = Math.round(safe);
    const withSep = rounded.toLocaleString('es-CO', { maximumFractionDigits: 0 });
    return `$ ${withSep}`;
  }
  if (currency === 'USD') {
    return `US$ ${safe.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  return `${currency} ${safe.toLocaleString()}`;
}

export function formatCurrencyCompact(value: number, currency: string = 'COP'): string {
  const safe = isFinite(value) ? value : 0;
  const abs = Math.abs(safe);
  const sign = safe < 0 ? '-' : '';
  const symbol = currency === 'COP' ? '$' : currency === 'USD' ? 'US$' : `${currency} `;
  if (abs >= 1_000_000_000) {
    return `${sign}${symbol}${(abs / 1_000_000_000).toLocaleString('es-CO', { maximumFractionDigits: 1 })}MM`;
  }
  if (abs >= 1_000_000) {
    return `${sign}${symbol}${(abs / 1_000_000).toLocaleString('es-CO', { maximumFractionDigits: 1 })}M`;
  }
  if (abs >= 1_000) {
    return `${sign}${symbol}${Math.round(abs / 1_000).toLocaleString('es-CO')}K`;
  }
  return formatCurrency(safe, currency);
}

export function shouldUseCompact(value: number): boolean {
  return Math.abs(value) >= 10_000_000;
}

export function formatDate(iso: string, pattern: string = 'd MMM yyyy'): string {
  try {
    const d = iso.includes('T') ? parseISO(iso) : parseISO(`${iso}T00:00:00`);
    return format(d, pattern, { locale: es });
  } catch {
    return iso;
  }
}

export function formatDateTime(iso: string): string {
  return formatDate(iso, "d MMM yyyy, h:mm a");
}

export function todayISO(): string {
  return new Date().toISOString();
}

export function todayDateOnly(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

export function paymentMethodLabel(method: string): string {
  switch (method) {
    case 'cash': return 'Efectivo';
    case 'transfer': return 'Transferencia';
    case 'card': return 'Tarjeta';
    case 'other': return 'Otro';
    default: return method;
  }
}

export function paymentStatusLabel(status: string): string {
  switch (status) {
    case 'paid': return 'Pagada';
    case 'partial': return 'Parcial';
    case 'pending': return 'Pendiente';
    default: return status;
  }
}

export function orderStatusLabel(status: string): string {
  switch (status) {
    case 'pending': return 'Pendiente';
    case 'preparing': return 'Preparando';
    case 'delivered': return 'Entregado';
    case 'cancelled': return 'Cancelado';
    default: return status;
  }
}
