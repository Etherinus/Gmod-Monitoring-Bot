const fs = require('fs').promises;
const path = require('path');
const { STATE_FILE, MAX_RECENT_SERVERS } = require('../utils/constants');
const { fetchServerData } = require('./BattleMetricsService');

let monitoredMessages = new Map();
let recentlyUsedServers = new Map();

async function saveMonitoringState() {
    try {
        const objectToSave = Object.fromEntries(monitoredMessages);
        await fs.writeFile(STATE_FILE, JSON.stringify(objectToSave, null, 2));
        console.log(`[State Service] Monitoring state saved to ${STATE_FILE}.`);
    } catch (error) {
        console.error('[State Service] Error saving monitoring state:', error);
    }
}

async function loadMonitoringState() {
    try {
        const data = await fs.readFile(STATE_FILE, 'utf8');
        const loadedObject = JSON.parse(data);
        monitoredMessages = new Map(Object.entries(loadedObject));
        console.log(`[State Service] Monitoring state loaded. Tracking ${monitoredMessages.size} channels.`);

        const serverIdsInState = new Set();
        monitoredMessages.forEach(monitorInfo => {
            if (monitorInfo?.serverId) {
                serverIdsInState.add(monitorInfo.serverId);
            }
        });

        console.log(`[State Service] Preloading names for ${serverIdsInState.size} servers from state...`);
        const promises = Array.from(serverIdsInState).map(async (serverId) => {
            if (!recentlyUsedServers.has(serverId)) {
                 const serverData = await fetchServerData(serverId);
                 if (serverData?.serverInfo) {
                    addOrUpdateRecentServer(serverData.serverInfo);
                 } else {
                     console.warn(`[State Service] Failed to preload data for server ${serverId} on startup.`);
                 }
            }
        });
        await Promise.allSettled(promises);
        console.log("[State Service] Name preloading finished.");

    } catch (error) {
        if (error.code === 'ENOENT') {
            console.log(`[State Service] State file ${STATE_FILE} not found, will be created on first save.`);
            monitoredMessages = new Map();
        } else {
            console.error('[State Service] Error loading monitoring state:', error);
            monitoredMessages = new Map();
        }
    }
}

function getMonitoredMessages() {
    return monitoredMessages;
}

function getMonitoredChannel(channelId) {
    return monitoredMessages.get(channelId);
}

function addOrUpdateMonitoredMessage(channelId, messageId, serverId) {
    monitoredMessages.set(channelId, { messageId, serverId });
    saveMonitoringState();
}

function updateMonitoredServerId(channelId, serverId) {
    const monitorInfo = monitoredMessages.get(channelId);
    if (monitorInfo) {
        monitorInfo.serverId = serverId;
        monitoredMessages.set(channelId, monitorInfo);
        saveMonitoringState();
    }
}


function deleteMonitoredMessage(channelId) {
    if (monitoredMessages.has(channelId)) {
        monitoredMessages.delete(channelId);
        saveMonitoringState();
        console.log(`[State Service] Monitoring for channel ${channelId} removed.`);
        return true;
    }
    return false;
}

function addOrUpdateRecentServer(serverData) {
    if (!serverData?.id || !serverData.attributes) {
        console.warn('[State Service] Attempted to add invalid server data to recents.');
        return;
    }
    const { id, attributes } = serverData;
    const serverEntry = {
        id: id,
        name: attributes.name || `Server ${id}`,
        ip: attributes.ip || '?',
        port: attributes.port || '?',
        lastUsed: Date.now()
    };
    recentlyUsedServers.set(id, serverEntry);

    if (recentlyUsedServers.size > MAX_RECENT_SERVERS) {
        let oldestKey = null;
        let oldestTimestamp = Infinity;
        for (const [key, value] of recentlyUsedServers.entries()) {
            if (value.lastUsed < oldestTimestamp) {
                oldestTimestamp = value.lastUsed;
                oldestKey = key;
            }
        }
        if (oldestKey) {
            recentlyUsedServers.delete(oldestKey);
        }
    }
}

function getRecentServers() {
    return recentlyUsedServers;
}

module.exports = {
    loadMonitoringState,
    saveMonitoringState,
    getMonitoredMessages,
    getMonitoredChannel,
    addOrUpdateMonitoredMessage,
    updateMonitoredServerId,
    deleteMonitoredMessage,
    addOrUpdateRecentServer,
    getRecentServers,
};