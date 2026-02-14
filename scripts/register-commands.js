const { Collection } = require('discord.js');
const { loadConfig } = require('../src/config');
const { loadCommands, registerCommands } = require('../src/services/CommandService');
const { createLogger } = require('../src/utils/logger');

const logger = createLogger('RegisterCommandsScript');

async function main() {
    const config = loadConfig();
    const clientLike = { commands: new Collection() };
    const commands = loadCommands(clientLike);

    if (commands.length === 0) {
        logger.warn('No command modules found. Registration skipped.');
        return;
    }

    const result = await registerCommands({
        token: config.token,
        clientId: config.clientId,
        guildId: config.guildId,
        commands,
    });

    logger.info('Slash command registration completed.', {
        count: result.count,
        scope: result.scope,
    });
}

main().catch(error => {
    logger.error('Slash command registration failed.', error);
    process.exit(1);
});
