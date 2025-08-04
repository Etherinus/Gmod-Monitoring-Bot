const axios = require('axios');

async function fetchServerData(serverId) {
    if (!serverId || !/^\d+$/.test(serverId)) {
        console.warn(`[BM Service] Invalid server ID format: ${serverId}`);
        return null;
    }

    const url = `https://api.battlemetrics.com/servers/${serverId}?include=player,session`;
    try {
        const response = await axios.get(url, { timeout: 10000 });

        if (response.status !== 200 || !response.data || !response.data.data) {
             console.warn(`[BM Service] Unsuccessful API response for ${serverId}. Status: ${response.status}`);
             return null;
        }

        const serverInfo = response.data.data;
        const includedData = response.data.included || [];

        const playersMap = new Map();
        const activeSessions = new Map();

        includedData.forEach(item => {
            if (item.type === 'player' && item.id && item.attributes?.name) {
                playersMap.set(item.id, item.attributes.name);
            }
        });

        includedData.forEach(item => {
            if (item.type === 'session' && item.attributes?.start && !item.attributes.stop) {
                const playerId = item.relationships?.player?.data?.id;
                if (playerId && playersMap.has(playerId)) {
                    const currentStartTime = item.attributes.start;
                    if (!activeSessions.has(playerId) || new Date(currentStartTime) < new Date(activeSessions.get(playerId))) {
                        activeSessions.set(playerId, currentStartTime);
                    }
                }
            }
        });

        const playersList = Array.from(activeSessions.entries())
            .map(([playerId, startTime]) => ({
                id: playerId,
                name: playersMap.get(playerId),
                startTime: startTime
            }))
            .sort((a, b) => new Date(a.startTime) - new Date(b.startTime));

        return { serverInfo, players: playersList };

    } catch (error) {
        if (error.response) {
            console.error(`[BM Service] BattleMetrics API error for ${serverId}. Status: ${error.response.status}. Response: ${JSON.stringify(error.response.data)}`);
        } else if (error.request) {
            console.error(`[BM Service] No response from BattleMetrics for ${serverId}. Network error or timeout.`);
        } else {
            console.error(`[BM Service] Error setting up BattleMetrics request for ${serverId}:`, error.message);
        }
        return null;
    }
}

module.exports = { fetchServerData };