import { z } from 'zod';
export const stationSchema = z.object({
    id: z.string().min(1),
    name: z.string().trim().min(1),
    sequence: z.number().int().positive(),
    cycleTimeSeconds: z.number().finite().positive(),
    downtimePercent: z.number().finite().min(0).max(100),
    availabilityPercent: z.number().finite().min(0).max(100),
});
export const assemblyLineSchema = z.object({
    id: z.string().min(1),
    name: z.string().trim().min(1),
    stations: z.array(stationSchema).min(2).max(20),
    shiftDurationMinutes: z.number().finite().positive(),
    batchSize: z.number().int().positive(),
});
export const scenarioInputSchema = z.object({
    name: z.string().trim().min(1).max(120),
    assemblyLine: assemblyLineSchema,
    isBaseline: z.boolean().optional().default(false),
});
export const simulationRequestSchema = z.object({
    scenario: scenarioInputSchema,
});
export const renameScenarioSchema = z.object({
    name: z.string().trim().min(1).max(120),
});
