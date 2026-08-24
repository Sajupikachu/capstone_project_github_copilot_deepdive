# Manual Calculation Validation

These fixtures verify the business rules independently of the UI.

## Fixture A: Balanced Two-Station Line

- Shift: 60 minutes
- Batch size: 10 units
- Station A: 30-second cycle, 0% downtime, 100% availability
- Station B: 60-second cycle, 0% downtime, 100% availability

Expected calculations:

- Effective time for each station: 60 minutes
- Station A capacity: 120 units
- Station B capacity: 60 units
- Line throughput: 60 units per shift
- Completed output: 60 units
- Bottleneck: Station B
- Station B utilization: 100%

## Fixture B: Downtime and Availability Loss

- Shift: 480 minutes
- Station: 60-second cycle, 10% downtime, 90% availability

Expected calculations:

- Effective time: `480 x 0.90 x 0.90 = 388.8 minutes`
- Capacity: `388.8 x 60 / 60 = 388.8 units`

## Fixture C: Full-Batch Rounding

- Line throughput: 95 units
- Batch size: 10 units

Expected completed output: `floor(95 / 10) x 10 = 90 units`.

## Validation Record

Run `npm test` after changing the calculation engine. The automated fixtures in `src/tests/` must agree with these hand calculations.