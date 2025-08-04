module.exports = {
    UPDATE_INTERVAL_MS: 60 * 1000,
    MAX_RECENT_SERVERS: 24,
    MAX_PLAYERS_PER_EMBED: 35,
    MAX_EMBED_DESCRIPTION_LENGTH: 4000,
    MAX_PLAYER_EMBEDS: 10,
    STATE_FILE: 'monitoring_state.json',
    COLORS: {
        INFO: 0x5865F2,
        SUCCESS: 0x00FF00,
        ERROR: 0xFF0000,
        ONLINE: 0x00FF00,
        OFFLINE: 0xFF0000,
        PLAYER_LIST: 0x0099FF
    },
    SELECT_MENU_IDS: {
        SERVER_SELECT: 'select_server_persistent',
        RESET_OPTION_VALUE: 'reset_selection',
        NO_SERVERS_PLACEHOLDER_VALUE: 'no_servers_placeholder',
    },
    ERROR_CODES_TO_REMOVE_MONITOR: [
        10003,
        10008,
        50001,
        50013,
    ]
};