const fs = require('node:fs');
const path = require('node:path');
const { REST, Routes } = require('discord.js');
const { createLogger } = require('../utils/logger');

const logger = createLogger('CommandService');

function loadCommands(client) {
    const commands = [];
    const commandsPath = path.join(__dirname, '..', 'commands');
    const commandFiles = fs.readdirSync(commandsPath)
        .filter(file => file.endsWith('.js'))
        .sort((left, right) => left.localeCompare(right));

    if (client?.commands?.clear) {
        client.commands.clear();
    }

    for (const filename of commandFiles) {
        const filePath = path.join(commandsPath, filename);
        const command = require(filePath);

        if (!command?.data || typeof command.execute !== 'function') {
            logger.warn('Skipping command module with invalid interface.', { filePath });
            continue;
        }

        commands.push(command.data.toJSON());

        if (client?.commands?.set) {
            client.commands.set(command.data.name, command);
        }

        logger.info(`Loaded /${command.data.name}.`);
    }

    return commands;
}

async function registerCommands({ token, clientId, guildId, commands }) {
    const rest = new REST({ version: '10' }).setToken(token);
    const route = guildId
        ? Routes.applicationGuildCommands(clientId, guildId)
        : Routes.applicationCommands(clientId);

    const result = await rest.put(route, { body: commands });
    return {
        count: result.length,
        scope: guildId ? `guild:${guildId}` : 'global',
    };
}

module.exports = {
    loadCommands,
    registerCommands,
};
