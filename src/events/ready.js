const { ActivityType, Events } = require('discord.js');
const { fetchServerData } = require('../services/BattleMetricsService');
const { loadCommands, registerCommands } = require('../services/CommandService');
const { deleteMonitoredMessage, getMonitoredEntries, loadMonitoringState } = require('../services/MonitoringStateService');
const { buildServerEmbed } = require('../utils/discordUtils');
const { DISCORD_UPDATE_CONCURRENCY, ERROR_CODES_TO_REMOVE_MONITOR } = require('../utils/constants');
const { createLogger } = require('../utils/logger');

const logger = createLogger('ReadyEvent');

let isUpdateInProgress = false;

async function runWithConcurrency(items, limit, worker) {
    const queue = [...items];
    const workerCount = Math.max(1, Math.min(limit, queue.length));

    const workers = Array.from({ length: workerCount }, async () => {
        while (queue.length > 0) {
            const next = queue.shift();
            await worker(next);
        }
    });

    await Promise.all(workers);
}

async function updateSingleMonitor(client, [channelId, monitorInfo], serverDataMap) {
    try {
        const channel = await client.channels.fetch(channelId).catch(() => null);
        if (!channel?.isTextBased()) {
            deleteMonitoredMessage(channelId);
            return false;
        }

        const message = await channel.messages.fetch(monitorInfo.messageId).catch(() => null);
        if (!message || !message.editable) {
            if (!message) {
                deleteMonitoredMessage(channelId);
            }
            return false;
        }

        const serverData = serverDataMap.get(monitorInfo.serverId) || null;
        await message.edit({
            embeds: [buildServerEmbed(serverData?.serverInfo, monitorInfo.serverId)],
        });

        return true;
    } catch (error) {
        if (ERROR_CODES_TO_REMOVE_MONITOR.includes(error.code)) {
            deleteMonitoredMessage(channelId);
            return false;
        }

        logger.error('Failed to update monitoring message.', {
            channelId,
            messageId: monitorInfo?.messageId,
            error,
        });
        return false;
    }
}

async function runMonitoringUpdate(client) {
    if (!client.isReady()) {
        return;
    }

    if (isUpdateInProgress) {
        logger.debug('Skipping tick because previous update is still running.');
        return;
    }

    isUpdateInProgress = true;

    try {
        const entries = getMonitoredEntries().filter(([, monitorInfo]) => (
            monitorInfo?.messageId && monitorInfo?.serverId
        ));

        if (entries.length === 0) {
            return;
        }

        const uniqueServerIds = [...new Set(entries.map(([, info]) => info.serverId))];
        const serverDataPairs = await Promise.all(uniqueServerIds.map(async serverId => {
            const data = await fetchServerData(serverId);
            return [serverId, data];
        }));

        const serverDataMap = new Map(serverDataPairs);

        let updatedCount = 0;
        await runWithConcurrency(entries, DISCORD_UPDATE_CONCURRENCY, async entry => {
            if (await updateSingleMonitor(client, entry, serverDataMap)) {
                updatedCount += 1;
            }
        });

        if (updatedCount > 0) {
            logger.info('Updated monitoring messages.', { updatedCount });
        }
    } finally {
        isUpdateInProgress = false;
    }
}

async function maybeRegisterCommands(client, commands) {
    const config = client.appConfig;
    if (!config.autoRegisterCommands) {
        logger.info('Auto command registration disabled. Run `npm run register` manually when needed.');
        return;
    }

    const result = await registerCommands({
        token: config.token,
        clientId: config.clientId,
        guildId: config.guildId,
        commands,
    });

    logger.info('Commands registered.', result);
}

module.exports = {
    name: Events.ClientReady,
    once: true,
    async execute(client) {
        const config = client.appConfig;

        logger.info(`Bot connected as ${client.user.tag}.`);
        client.user.setActivity('Gmod servers', { type: ActivityType.Watching });

        await loadMonitoringState();

        const commands = loadCommands(client);
        try {
            await maybeRegisterCommands(client, commands);
        } catch (error) {
            logger.error('Automatic command registration failed.', error);
        }

        setTimeout(() => {
            void runMonitoringUpdate(client);
        }, 5000);

        setInterval(() => {
            void runMonitoringUpdate(client);
        }, config.updateIntervalMs);

        logger.info('Monitoring scheduler started.', {
            intervalMs: config.updateIntervalMs,
            commandCount: commands.length,
        });
    },
};
