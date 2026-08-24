import { createApp } from './app';
import { SQLiteScenarioRepository } from './repositories/sqliteScenarioRepository';
const port = Number(process.env.PORT ?? 3001);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535');
}
createApp(new SQLiteScenarioRepository()).listen(port, () => {
    console.log(`Digital twin API listening on http://localhost:${port}`);
});
