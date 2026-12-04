export function decodeShipCategory(shipType) {
  const code = Number(shipType);
  if (!Number.isFinite(code) || code <= 0) return 'Unclassified';

  if (code >= 70 && code <= 79) return 'Cargo';
  if (code >= 80 && code <= 89) return 'Tanker';
  if (code >= 60 && code <= 69) return 'Passenger';
  if (code >= 50 && code <= 59) return 'Special / Tug / Pilot';
  if (code >= 40 && code <= 49) return 'High Speed Craft';
  if (code >= 30 && code <= 39) return 'Fishing / Towing';
  if (code >= 20 && code <= 29) return 'Wing in Ground';
  if (code >= 90 && code <= 99) return 'Other Vessel';
  return 'Unclassified';
}

const NAV_STAT_LABELS = {
  0: 'Underway (Engine)',
  1: 'At Anchor',
  2: 'Not Under Command',
  3: 'Restricted Maneuverability',
  4: 'Constrained by Draught',
  5: 'Moored',
  6: 'Aground',
  7: 'Engaged in Fishing',
  8: 'Underway (Sailing)',
  11: 'Power-driven Towing Astern',
  12: 'Power-driven Pushing Ahead',
  14: 'AIS-SART / Active',
  15: 'Undefined',
};

export function decodeNavStatus(navStat) {
  const code = Number(navStat);
  if (!Number.isFinite(code)) return 'Unknown';
  return NAV_STAT_LABELS[code] || `Status ${code}`;
}
