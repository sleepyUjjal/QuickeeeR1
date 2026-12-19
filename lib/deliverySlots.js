export const DELIVERY_TIERS = {
  standard: { key: 'standard', label: 'Standard', surcharge: 0 },
  fast: { key: 'fast', label: 'Fast', surcharge: 49 },
  express: { key: 'express', label: 'Express', surcharge: 99 },
};

export const DELIVERY_SLOTS = [
  { id: 'standard', tier: 'standard', label: 'Standard', note: '3–5 days' },
  { id: 'fast', tier: 'fast', label: 'Fast', note: 'Tomorrow' },
  { id: 'express', tier: 'express', label: 'Express', note: 'Within 2 hours' },
];

export const DEFAULT_DELIVERY_SLOT_ID = 'standard';

export function getDeliverySlot(slotId) {
  return DELIVERY_SLOTS.find((slot) => slot.id === slotId) || null;
}

export function getSlotTier(slotId) {
  const slot = getDeliverySlot(slotId);
  if (!slot) return null;
  return DELIVERY_TIERS[slot.tier] || null;
}

export function getSlotSurcharge(slotId) {
  return getSlotTier(slotId)?.surcharge ?? 0;
}
