const axios = require('axios');
const { BATTLEMETRICS_TIMEOUT_MS } = require('../utils/constants');
const { createLogger } = require('../utils/logger');

const logger = createLogger('BattleMetricsService');
const SERVER_ID_PATTERN = /^\d+$/;

const apiClient = axios.create({
    baseURL: 'https://api.battlemetrics.com',
    timeout: BATTLEMETRICS_TIMEOUT_MS,
    headers: { 'User-Agent': 'Gmod-Monitoring-Bot/1.0'},
});

function isValidServerId(serverId) {
    return typeof serverId === 'string' && SERVER_ID_PATTERN.test(serverId);
}

function buildPlayersMap(included = []) {
    const players = new Map();

    for (const item of included) {
        if (item?.type !== 'player') {
            continue;
        }

        if (item.id && item.attributes?.name) {
            players.set(item.id, item.attributes.name);
        }
    }

    return players;
}

function extractActiveSessions(included = [], playersMap) {
    const activeSessions = new Map();

    for (const item of included) {
        if (item?.type !== 'session') {
            continue;
        }

        const startTime = item.attributes?.start;
        const stopTime = item.attributes?.stop;
        if (!startTime || stopTime) {
            continue;
        }

        const playerId = item.relationships?.player?.data?.id;
        if (!playerId || !playersMap.has(playerId)) {
            continue;
        }

        const previous = activeSessions.get(playerId);
        if (!previous || new Date(startTime) < new Date(previous)) {
            activeSessions.set(playerId, startTime);
        }
    }

    return activeSessions;
}

function toPlayersList(activeSessions, playersMap) {
    return [...activeSessions.entries()]
        .map(([id, startTime]) => ({
            id,
            name: playersMap.get(id),
            startTime,
        }))
        .sort((left, right) => new Date(left.startTime) - new Date(right.startTime));
}

async function fetchServerData(serverId) {
    if (!isValidServerId(serverId)) {
        logger.warn('Invalid server ID format.', { serverId });
        return null;
    }

    try {
        const response = await apiClient.get(`/servers/${serverId}`, {
            params: { include: 'player,session' },
        });

        const serverInfo = response.data?.data;
        if (!serverInfo) {
            logger.warn('BattleMetrics response did not include server data.', { serverId });
            return null;
        }

        const included = response.data?.included || [];
        const playersMap = buildPlayersMap(included);
        const activeSessions = extractActiveSessions(included, playersMap);

        return {
            serverInfo,
            players: toPlayersList(activeSessions, playersMap),
        };
    } catch (error) {
        if (error.response) {
            logger.error('BattleMetrics API returned an error response.', {
                serverId,
                status: error.response.status,
                data: error.response.data,
            });
        } else if (error.request) {
            logger.error('BattleMetrics request timed out or received no response.', { serverId });
        } else {
            logger.error('Failed to execute BattleMetrics request.', {
                serverId,
                message: error.message,
            });
        }

        return null;
    }
}

module.exports = {
    fetchServerData,
};
