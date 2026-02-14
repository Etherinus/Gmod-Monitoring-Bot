const COLORS = Object.freeze({
    INFO: 0x5865F2,
    SUCCESS: 0x57F287,
    ERROR: 0xED4245,
    ONLINE: 0x57F287,
    OFFLINE: 0xED4245,
    PLAYER_LIST: 0x00A8FC,
});

const SELECT_MENU_IDS = Object.freeze({
    SERVER_SELECT: 'select_server_persistent',
    SHOW_PLAYERS_OPTION_VALUE: 'show_players_online',
    RESET_OPTION_VALUE: 'reset_selection',
    NO_SERVERS_PLACEHOLDER_VALUE: 'no_servers_placeholder',
});

const BUTTON_IDS = Object.freeze({
    PLAYER_PAGINATION_PREFIX: 'players_page',
});

const ERROR_CODES_TO_REMOVE_MONITOR = Object.freeze([
    10003,
    10008,
    50001,
    50013,
]);

module.exports = Object.freeze({
    DEFAULT_UPDATE_INTERVAL_MS: 60 * 1000,
    DISCORD_UPDATE_CONCURRENCY: 5,
    BATTLEMETRICS_TIMEOUT_MS: 10 * 1000,
    MAX_RECENT_SERVERS: 24,
    MAX_PLAYERS_PER_EMBED: 35,
    MAX_EMBED_DESCRIPTION_LENGTH: 4000,
    MAX_PLAYER_EMBEDS: 10,
    STATE_FILE: 'monitoring_state.json',
    COLORS,
    SELECT_MENU_IDS,
    BUTTON_IDS,
    ERROR_CODES_TO_REMOVE_MONITOR,
});
