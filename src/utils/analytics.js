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
