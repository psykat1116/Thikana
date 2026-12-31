const HOUR = 60 * 60 * 1000;

export const REFUND_HOURS = 48;

// Stays that have begun can no longer be cancelled
export const canCancel = (checkIn: Date | string) =>
  new Date(checkIn).getTime() > Date.now();

// Hosts always refund the guest; guests need to cancel early enough
export const isRefundable = (checkIn: Date | string, byHost = false) =>
  byHost ||
  new Date(checkIn).getTime() - Date.now() >= REFUND_HOURS * HOUR;
