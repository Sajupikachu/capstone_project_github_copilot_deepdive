# Backend Service

## Run

From `digital-twin-assembly-line/`:

```bash
npm run server
```

The API listens on `http://localhost:3001` by default. Use `PORT` to change the port and `FRONTEND_ORIGIN` to configure the allowed frontend origin.

Run the frontend in a second terminal with `npm run dev`. Vite proxies `/api` requests to the backend at port 3001.

## Endpoints

- `GET /api/health`
- `GET /api/scenarios`
- `POST /api/scenarios`
- `GET /api/scenarios/:id`
- `PUT /api/scenarios/:id`
- `DELETE /api/scenarios/:id`
- `POST /api/simulations`

Scenario and simulation bodies are validated with Zod. Invalid requests return a JSON object containing `status`, `code`, `message`, and optional `fields`.

## Example Simulation Request

```json
{
  "scenario": {
    "name": "Baseline",
    "assemblyLine": {
      "id": "line-001",
      "name": "Demo Line",
      "shiftDurationMinutes": 480,
      "batchSize": 100,
      "stations": []
    }
  }
}
```

Populate `stations` with at least two valid station objects. Persistence is in memory for the MVP and is cleared when the server restarts.