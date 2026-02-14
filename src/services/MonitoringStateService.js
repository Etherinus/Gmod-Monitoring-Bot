const fs = require('node:fs/promises');
const path = require('node:path');
const { STATE_FILE, MAX_RECENT_SERVERS } = require('../utils/constants');
const { createLogger } = require('../utils/logger');
const { fetchServerData } = require('./BattleMetricsService');

const logger = createLogger('MonitoringStateService');

let monitoredMessages = new Map();
let recentlyUsedServers = new Map();
let stateFilePath = path.resolve(process.cwd(), STATE_FILE);
let pendingSave = Promise.resolve();

function getStateSnapshot() {
    return Object.fromEntries(monitoredMessages);
}

async function persistStateToDisk() {
    const nextState = JSON.stringify(getStateSnapshot(), null, 2);
    const tempPath = `${stateFilePath}.tmp`;

    await fs.mkdir(path.dirname(stateFilePath), { recursive: true });
    await fs.writeFile(tempPath, nextState, 'utf8');
    await fs.rename(tempPath, stateFilePath);

    logger.info('Monitoring state saved.', { path: stateFilePath });
}

function queueStateWrite() {
    pendingSave = pendingSave
        .then(() => persistStateToDisk())
        .catch(error => {
            logger.error('Failed to save monitoring state.', error);
        });

    return pendingSave;
}

function trimRecentServers() {
    if (recentlyUsedServers.size <= MAX_RECENT_SERVERS) {
        return;
    }

    const ordered = [...recentlyUsedServers.entries()]
        .sort((left, right) => left[1].lastUsed - right[1].lastUsed);

    const overflowCount = ordered.length - MAX_RECENT_SERVERS;
    for (let index = 0; index < overflowCount; index += 1) {
        recentlyUsedServers.delete(ordered[index][0]);
    }
}

function addOrUpdateRecentServer(serverData) {
    if (!serverData?.id || !serverData.attributes) {
        logger.warn('Skipped invalid recent server payload.', { serverData });
        return;
    }

    const { id, attributes } = serverData;
    recentlyUsedServers.set(String(id), {
        id: String(id),
        name: attributes.name || `Server ${id}`,
        ip: attributes.ip || '?',
        port: String(attributes.port || '?'),
        lastUsed: Date.now(),
    });

    trimRecentServers();
}

async function preloadRecentServersFromState() {
    const serverIds = new Set();

    for (const monitorInfo of monitoredMessages.values()) {
        if (monitorInfo?.serverId) {
            serverIds.add(String(monitorInfo.serverId));
        }
    }

    if (serverIds.size === 0) {
        return;
    }

    logger.info('Preloading recent server metadata from BattleMetrics.', { count: serverIds.size });

    const preloadTasks = [...serverIds].map(async serverId => {
        const data = await fetchServerData(serverId);
        if (data?.serverInfo) {
            addOrUpdateRecentServer(data.serverInfo);
        }
    });

    await Promise.allSettled(preloadTasks);
}

async function loadMonitoringState() {
    recentlyUsedServers = new Map();

    try {
        const raw = await fs.readFile(stateFilePath, 'utf8');
        const parsed = JSON.parse(raw);

        monitoredMessages = new Map(Object.entries(parsed));
        logger.info('Monitoring state loaded.', { channels: monitoredMessages.size });

        await preloadRecentServersFromState();
    } catch (error) {
        if (error.code === 'ENOENT') {
            monitoredMessages = new Map();
            logger.info('Monitoring state file not found, starting with empty state.', { path: stateFilePath });
            return;
        }

        monitoredMessages = new Map();
        logger.error('Failed to load monitoring state. Starting with empty state.', error);
    }
}

function getMonitoredMessages() {
    return monitoredMessages;
}

function getMonitoredEntries() {
    return [...monitoredMessages.entries()];
}

function getMonitoredChannel(channelId) {
    return monitoredMessages.get(channelId) || null;
}

function addOrUpdateMonitoredMessage(channelId, messageId, serverId) {
    monitoredMessages.set(channelId, {
        messageId: String(messageId),
        serverId: serverId ? String(serverId) : null,
    });

    queueStateWrite();
}

function updateMonitoredServerId(channelId, serverId) {
    const current = monitoredMessages.get(channelId);
    if (!current) {
        return;
    }

    monitoredMessages.set(channelId, {
        ...current,
        serverId: serverId ? String(serverId) : null,
    });

    queueStateWrite();
}

function deleteMonitoredMessage(channelId) {
    const removed = monitoredMessages.delete(channelId);

    if (removed) {
        queueStateWrite();
    }

    return removed;
}

function getRecentServers() {
    return recentlyUsedServers;
}

async function saveMonitoringState() {
    await queueStateWrite();
}

function flushPendingStateWrites() {
    return pendingSave;
}

function resetStateForTests() {
    monitoredMessages = new Map();
    recentlyUsedServers = new Map();
    pendingSave = Promise.resolve();
}

function setStateFilePathForTests(nextStateFilePath) {
    stateFilePath = nextStateFilePath;
}

module.exports = {
    loadMonitoringState,
    saveMonitoringState,
    getMonitoredMessages,
    getMonitoredEntries,
    getMonitoredChannel,
    addOrUpdateMonitoredMessage,
    updateMonitoredServerId,
    deleteMonitoredMessage,
    addOrUpdateRecentServer,
    getRecentServers,
    flushPendingStateWrites,
    resetStateForTests,
    setStateFilePathForTests,
};
