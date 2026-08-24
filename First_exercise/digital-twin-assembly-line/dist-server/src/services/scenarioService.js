const comparisonMetrics = [
    ['Completed output', (result) => result.completedOutputUnits],
    ['Throughput per hour', (result) => result.throughputPerHour],
    ['Utilization', (result) => result.lineUtilizationPercent],
    ['Production loss', (result) => result.productionLossUnits],
];
export function compareScenarios(baseline, candidate) {
    return comparisonMetrics.map(([label, readValue]) => {
        const baselineValue = readValue(baseline.result);
        const candidateValue = readValue(candidate.result);
        const delta = candidateValue - baselineValue;
        const isImprovement = label === 'Production loss' ? delta < 0 : delta > 0;
        return {
            label,
            baseline: baselineValue,
            candidate: candidateValue,
            delta,
            percentDelta: baselineValue === 0 ? 0 : (delta / baselineValue) * 100,
            direction: delta === 0 ? 'unchanged' : isImprovement ? 'improvement' : 'deterioration',
        };
    });
}
