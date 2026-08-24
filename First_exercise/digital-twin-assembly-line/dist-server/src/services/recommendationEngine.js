export function generateRecommendations(line, result) {
    const recommendations = [];
    const bottleneck = line.stations.find((station) => result.bottleneckStationIds.includes(station.id));
    if (bottleneck) {
        recommendations.push({
            priority: 'high',
            title: `Reduce ${bottleneck.name} cycle time`,
            reason: 'This station has the lowest effective capacity and constrains the line.',
            estimatedImpactUnits: Math.max(0, result.productionLossUnits),
            stationId: bottleneck.id,
            dominantLossDriver: 'Cycle time constraint',
        });
    }
    line.stations.filter((station) => station.downtimePercent > 15).forEach((station) => {
        recommendations.push({
            priority: 'medium',
            title: `Investigate ${station.name} maintenance losses`,
            reason: `Downtime is ${station.downtimePercent}%, above the 15% review threshold.`,
            stationId: station.id,
            dominantLossDriver: 'Downtime',
        });
    });
    line.stations.filter((station) => station.availabilityPercent < 90).forEach((station) => {
        recommendations.push({
            priority: 'medium',
            title: `Review ${station.name} resource availability`,
            reason: `Availability is ${station.availabilityPercent}%, limiting effective production time.`,
            stationId: station.id,
            dominantLossDriver: 'Availability',
        });
    });
    if (result.lineThroughputUnits > result.completedOutputUnits) {
        recommendations.push({
            priority: 'low',
            title: 'Review batch-size rounding',
            reason: 'Potential capacity is being left unused because output is rounded to complete batches.',
            estimatedImpactUnits: result.lineThroughputUnits - result.completedOutputUnits,
            dominantLossDriver: 'Batch rounding',
        });
    }
    const priorityOrder = { high: 0, medium: 1, low: 2 };
    return recommendations.sort((left, right) => priorityOrder[left.priority] - priorityOrder[right.priority]);
}
