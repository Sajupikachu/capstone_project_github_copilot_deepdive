import cors from 'cors'
import express, { type ErrorRequestHandler, type Request, type Response } from 'express'
import { randomUUID } from 'node:crypto'
import type { SavedScenario, SimulationScenario } from '../frontend/src/models/domain'
import { simulateScenario } from '../frontend/src/services/simulationEngine'
import { InMemoryScenarioRepository, type ScenarioRepository } from './repositories/scenarioRepository'
import { renameScenarioSchema, scenarioInputSchema, simulationRequestSchema } from './schemas'

const createError = (status: number, code: string, message: string, fields?: unknown) => ({ status, code, message, ...(fields ? { fields } : {}) })

const errorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
  void _next
  if (error instanceof SyntaxError && 'body' in error) {
    response.status(400).json(createError(400, 'INVALID_JSON', 'Request body contains invalid JSON'))
    return
  }
  console.error(error)
  response.status(500).json(createError(500, 'INTERNAL_ERROR', 'An unexpected server error occurred'))
}

const scenarioResponse = (scenario: SavedScenario) => scenario

export function createApp(repository: ScenarioRepository = new InMemoryScenarioRepository()) {
  const app = express()
  const frontendOrigin = process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173'

  app.use(cors({ origin: frontendOrigin }))
  app.use(express.json({ limit: '100kb' }))

  app.get('/api/health', (_request, response) => {
    response.json({ status: 'ok', service: 'digital-twin-api' })
  })

  app.get('/api/scenarios', (_request, response) => {
    response.json(repository.list().map(scenarioResponse))
  })

  app.post('/api/scenarios', (request, response) => {
    const parsed = scenarioInputSchema.safeParse(request.body)
    if (!parsed.success) {
      response.status(400).json(createError(400, 'VALIDATION_ERROR', 'Scenario input is invalid', parsed.error.flatten().fieldErrors))
      return
    }

    const scenario: SimulationScenario = {
      ...parsed.data,
      id: randomUUID(),
      createdAt: new Date().toISOString(),
    }
    const saved: SavedScenario = { ...scenario, result: simulateScenario(scenario) }
    response.status(201).json(repository.save(saved))
  })

  app.get('/api/scenarios/:id', (request, response) => {
    const scenario = repository.getById(request.params.id)
    if (!scenario) {
      response.status(404).json(createError(404, 'SCENARIO_NOT_FOUND', 'Scenario was not found'))
      return
    }
    response.json(scenario)
  })

  app.put('/api/scenarios/:id', (request, response) => {
    const parsed = renameScenarioSchema.safeParse(request.body)
    if (!parsed.success) {
      response.status(400).json(createError(400, 'VALIDATION_ERROR', 'Scenario name is invalid', parsed.error.flatten().fieldErrors))
      return
    }
    const updated = repository.updateName(request.params.id, parsed.data.name)
    if (!updated) {
      response.status(404).json(createError(404, 'SCENARIO_NOT_FOUND', 'Scenario was not found'))
      return
    }
    response.json(updated)
  })

  app.delete('/api/scenarios/:id', (request, response) => {
    if (!repository.delete(request.params.id)) {
      response.status(404).json(createError(404, 'SCENARIO_NOT_FOUND', 'Scenario was not found'))
      return
    }
    response.status(204).send()
  })

  app.post('/api/simulations', (request, response) => {
    const parsed = simulationRequestSchema.safeParse(request.body)
    if (!parsed.success) {
      response.status(400).json(createError(400, 'VALIDATION_ERROR', 'Simulation input is invalid', parsed.error.flatten().fieldErrors))
      return
    }
    const scenario: SimulationScenario = {
      ...parsed.data.scenario,
      id: parsed.data.scenario.assemblyLine.id,
      createdAt: new Date().toISOString(),
    }
    response.json(simulateScenario(scenario))
  })

  app.use((_request: Request, response: Response) => {
    response.status(404).json(createError(404, 'NOT_FOUND', 'API route was not found'))
  })
  app.use(errorHandler)
  return app
}
