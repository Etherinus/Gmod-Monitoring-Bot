const { Events, REST, Routes, ActivityType } = require('discord.js');
const fs = require('node:fs');
const path = require('node:path');
const config = require('../config');
const { loadMonitoringState, getMonitoredMessages, deleteMonitoredMessage } = require('../services/MonitoringStateService');
const { fetchServerData } = require('../services/BattleMetricsService');
const { buildServerEmbed, createServerSelectionMenu } = require('../utils/discordUtils');
const { UPDATE_INTERVAL_MS, ERROR_CODES_TO_REMOVE_MONITOR } = require('../utils/constants');

async function updateMonitoredMessagesTask(client) {
    if (!client.isReady()) {
        console.log('[Update Task] Client is not ready yet, skipping update.');
        return;
    }
    console.log('[Update Task] Starting message update task...');

    const monitored = getMonitoredMessages();
    if (monitored.size === 0) {
        return;
    }

    let updatedCount = 0;
    const updatePromises = [];

    for (const [channelId, monitorInfo] of monitored.entries()) {
        if (!monitorInfo?.messageId || !monitorInfo.serverId) {
            continue;
        }

        const promise = (async () => {
            try {
                const channel = await client.channels.fetch(channelId).catch(() => null);
                if (!channel?.isTextBased()) {
                    console.warn(`[Update Task] Channel ${channelId} not found or not text-based. Removing monitoring.`);
                    deleteMonitoredMessage(channelId);
                    return;
                }

                const message = await channel.messages.fetch(monitorInfo.messageId).catch(() => null);
                if (!message) {
                    console.warn(`[Update Task] Message ${monitorInfo.messageId} in channel ${channelId} not found. Removing monitoring.`);
                    deleteMonitoredMessage(channelId);
                    return;
                }

                if (!message.editable) {
                    console.warn(`[Update Task] No permission to edit message ${monitorInfo.messageId} in channel ${channelId}. Skipping update.`);
                    return;
                }

                const data = await fetchServerData(monitorInfo.serverId);
                const newEmbed = buildServerEmbed(data?.serverInfo, monitorInfo.serverId);

                await message.edit({ embeds: [newEmbed]});
                updatedCount++;

            } catch (error) {
                if (ERROR_CODES_TO_REMOVE_MONITOR.includes(error.code)) {
                    console.warn(`[Update Task] Discord API error (${error.code}) while updating ${channelId}/${monitorInfo?.messageId}. Removing monitoring.`);
                    deleteMonitoredMessage(channelId);
                } else {
                    console.error(`[Update Task] Unknown error while updating ${channelId}/${monitorInfo?.messageId}:`, error)
                }
            }
        })();
        updatePromises.push(promise);
    }

    await Promise.allSettled(updatePromises);
    if (updatedCount > 0) {
        console.log(`[Update Task] Updated ${updatedCount} monitoring messages.`);
    }
}


module.exports = {
    name: Events.ClientReady,
    once: true,
    async execute(client) {
        console.log(`Bot logged in as ${client.user.tag}`);

        client.user.setActivity('Gmod servers', { type: ActivityType.Watching });

        await loadMonitoringState();

        const commands = [];
        const commandsPath = path.join(__dirname, '..', 'commands');
        const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

        for (const file of commandFiles) {
            const filePath = path.join(commandsPath, file);
            const command = require(filePath);
            if ('data' in command && 'execute' in command) {
                commands.push(command.data.toJSON());
                client.commands.set(command.data.name, command);
                console.log(`[Command Loader] Command /${command.data.name} loaded.`);
            } else {
                console.warn(`[Command Loader] The file ${filePath} is missing 'data' or 'execute'.`);
            }
        }

        const rest = new REST({ version: '10' }).setToken(config.token);

        try {
            console.log(`[Command Loader] Started registering ${commands.length} application (/) commands.`);
            const data = await rest.put(
                Routes.applicationGuildCommands(config.clientId, config.guildId),
                { body: commands },
            );
            console.log(`[Command Loader] Successfully registered ${data.length} application commands for guild ${config.guildId}.`);

        } catch (error) {
            console.error('[Command Loader] Error registering commands:', error);
        }

        setTimeout(() => updateMonitoredMessagesTask(client), 5000);
        setInterval(() => updateMonitoredMessagesTask(client), UPDATE_INTERVAL_MS);
        console.log(`[Ready Event] Monitoring auto-update started with an interval of ${UPDATE_INTERVAL_MS / 1000} seconds.`);
    },
};