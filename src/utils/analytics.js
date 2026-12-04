const RAIL_SPEED_BUCKETS = [
  { label: '0 km/h', min: 0, max: 0 },
  { label: '1–40', min: 1, max: 40 },
  { label: '41–80', min: 41, max: 80 },
  { label: '81–120', min: 81, max: 120 },
  { label: '121–160', min: 121, max: 160 },
  { label: '160+', min: 161, max: Infinity },
];

export function computeRailwayStats(trains = []) {
  const totalCount = trains.length;
  if (totalCount === 0) {
    return {
      totalCount: 0,
      movingCount: 0,
      stoppedCount: 0,
      avgMovingSpeed: 0,
      peakSpeed: 0,
      fastestTrain: null,
      categoryBreakdown: [],
      speedDistribution: RAIL_SPEED_BUCKETS.map((b) => ({ band: b.label, count: 0 })),
    };
  }

  let movingCount = 0;
  let movingSpeedSum = 0;
  let peakSpeed = 0;
  let fastestTrain = null;
  const categoryMap = new Map();
  const bucketCounts = RAIL_SPEED_BUCKETS.map(() => 0);

  for (const train of trains) {
    const speed = typeof train.speed === 'number' && Number.isFinite(train.speed) ? train.speed : 0;

    if (speed > 0) {
      movingCount += 1;
      movingSpeedSum += speed;
    }

    if (speed >= peakSpeed) {
      if (speed > peakSpeed || fastestTrain === null) {
        peakSpeed = speed;
        fastestTrain = train;
      }
    }

    const cat = train.trainCategory || 'Unclassified';
    categoryMap.set(cat, (categoryMap.get(cat) || 0) + 1);

    const bucketIdx = RAIL_SPEED_BUCKETS.findIndex((b) => speed >= b.min && speed <= b.max);
    if (bucketIdx !== -1) {
      bucketCounts[bucketIdx] += 1;
    }
  }

  const categoryBreakdown = Array.from(categoryMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  const speedDistribution = RAIL_SPEED_BUCKETS.map((b, idx) => ({
    band: b.label,
    count: bucketCounts[idx],
  }));

  return {
    totalCount,
    movingCount,
    stoppedCount: totalCount - movingCount,
    avgMovingSpeed: movingCount > 0 ? Math.round(movingSpeedSum / movingCount) : 0,
    peakSpeed: Math.round(peakSpeed),
    fastestTrain,
    categoryBreakdown,
    speedDistribution,
  };
}

const SEA_SPEED_BUCKETS = [
  { label: '0–0.5 kt', min: 0, max: 0.5 },
  { label: '0.6–5', min: 0.5001, max: 5 },
  { label: '5.1–10', min: 5.0001, max: 10 },
  { label: '10.1–15', min: 10.0001, max: 15 },
  { label: '15.1–20', min: 15.0001, max: 20 },
  { label: '20+ kt', min: 20.0001, max: Infinity },
];

export function computeMaritimeStats(vessels = []) {
  const totalCount = vessels.length;
  if (totalCount === 0) {
    return {
      totalCount: 0,
      underwayCount: 0,
      mooredOrAnchoredCount: 0,
      avgUnderwaySog: 0,
      peakSog: 0,
      fastestVessel: null,
      typeBreakdown: [],
      navStatusBreakdown: [],
      speedDistribution: SEA_SPEED_BUCKETS.map((b) => ({ band: b.label, count: 0 })),
    };
  }

  let underwayCount = 0;
  let underwayMovingCount = 0;
  let underwaySogSum = 0;
  let peakSog = 0;
  let fastestVessel = null;
  const typeMap = new Map();
  const navMap = new Map();
  const bucketCounts = SEA_SPEED_BUCKETS.map(() => 0);

  for (const vessel of vessels) {
    const sog = typeof vessel.sog === 'number' && Number.isFinite(vessel.sog) ? vessel.sog : 0;
    const isUnderway = sog > 0.5 || vessel.navStat === 0 || vessel.navStat === 8;

    if (isUnderway) underwayCount += 1;
    if (sog > 0.5) {
      underwayMovingCount += 1;
      underwaySogSum += sog;
    }

    if (sog > peakSog || fastestVessel === null) {
      if (sog > peakSog) {
        peakSog = sog;
        fastestVessel = vessel;
      } else if (fastestVessel === null) {
        fastestVessel = vessel;
      }
    }

    const cat = vessel.shipCategory || 'Unclassified';
    typeMap.set(cat, (typeMap.get(cat) || 0) + 1);

    const nav = vessel.navStatusLabel || 'Unknown';
    navMap.set(nav, (navMap.get(nav) || 0) + 1);

    const bucketIdx = SEA_SPEED_BUCKETS.findIndex((b) => sog >= b.min && sog <= b.max);
    if (bucketIdx !== -1) {
      bucketCounts[bucketIdx] += 1;
    }
  }

  const typeBreakdown = Array.from(typeMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  const navStatusBreakdown = Array.from(navMap.entries())
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  const speedDistribution = SEA_SPEED_BUCKETS.map((b, idx) => ({
    band: b.label,
    count: bucketCounts[idx],
  }));

  return {
    totalCount,
    underwayCount,
    mooredOrAnchoredCount: totalCount - underwayCount,
    avgUnderwaySog:
      underwayMovingCount > 0 ? Number((underwaySogSum / underwayMovingCount).toFixed(1)) : 0,
    peakSog: Number(peakSog.toFixed(1)),
    fastestVessel,
    typeBreakdown,
    navStatusBreakdown,
    speedDistribution,
  };
}
