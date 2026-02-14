const { Client, Collection, GatewayIntentBits } = require('discord.js');
const fs = require('node:fs');
const path = require('node:path');
const { loadConfig } = require('./config');
const { createLogger } = require('./utils/logger');

const logger = createLogger('Bootstrap');

function createDiscordClient() {
    const client = new Client({
        intents: [GatewayIntentBits.Guilds],
    });

    client.commands = new Collection();
    return client;
}

function registerProcessHandlers() {
    process.on('unhandledRejection', error => {
        logger.error('Unhandled promise rejection.', error);
    });

    process.on('uncaughtException', error => {
        logger.error('Uncaught exception. Shutting down process.', error);
        process.exit(1);
    });
}

function loadEventHandlers(client) {
    const eventsDir = path.join(__dirname, 'events');
    const eventFiles = fs.readdirSync(eventsDir)
        .filter(file => file.endsWith('.js'))
        .sort((left, right) => left.localeCompare(right));

    for (const fileName of eventFiles) {
        const filePath = path.join(eventsDir, fileName);
        const event = require(filePath);

        if (!event?.name || typeof event.execute !== 'function') {
            logger.warn('Skipping event module with invalid interface.', { filePath });
            continue;
        }

        const listener = (...args) => event.execute(...args, client);

        if (event.once) {
            client.once(event.name, listener);
        } else {
            client.on(event.name, listener);
        }

        logger.info(`Loaded event handler: ${event.name}`);
    }
}

async function bootstrap() {
    const config = loadConfig();
    const client = createDiscordClient();

    client.appConfig = config;

    registerProcessHandlers();
    loadEventHandlers(client);

    logger.info('Attempting Discord login...');
    await client.login(config.token);
    logger.info('Discord login successful.');
}

bootstrap().catch(error => {
    logger.error('Failed to start bot.', error);
    process.exit(1);
});
