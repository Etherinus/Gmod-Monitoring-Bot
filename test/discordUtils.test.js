const assert = require('node:assert/strict');
const test = require('node:test');

const {
    buildPlayerListEmbeds,
    buildServerEmbed,
    createPlayerPaginationRow,
    createServerSelectionMenu,
} = require('../src/utils/discordUtils');
const { BUTTON_IDS, COLORS, SELECT_MENU_IDS } = require('../src/utils/constants');

test('buildServerEmbed returns error embed without server data', () => {
    const embed = buildServerEmbed(null, '12345');

    assert.equal(embed.data.color, COLORS.ERROR);
    assert.match(embed.data.description, /12345/);
});

test('buildServerEmbed includes main online fields', () => {
    const embed = buildServerEmbed({
        id: '42',
        attributes: {
            name: 'Test Server',
            status: 'online',
            ip: '127.0.0.1',
            port: 27015,
            details: { map: 'gm_flatgrass' },
            players: 12,
            maxPlayers: 64,
            updatedAt: '2026-01-02T00:00:00.000Z',
        },
    });

    assert.equal(embed.data.color, COLORS.ONLINE);
    assert.match(embed.data.description, /Status: \*\*Online\*\*/);
    assert.match(embed.data.description, /Players: \*\*12\/64\*\*/);
});

test('buildPlayerListEmbeds renders player list and footer metadata', () => {
    const embeds = buildPlayerListEmbeds([
        { name: 'Alice', startTime: '2026-01-01T11:00:00.000Z' },
        { name: 'Bob', startTime: '2026-01-01T10:00:00.000Z' },
    ], 'My Server', '101');

    assert.ok(embeds.length >= 1);
    assert.match(embeds[0].data.title, /Players Online: My Server/);
    assert.match(embeds[0].data.footer.text, /ID: 101/);
});

test('createServerSelectionMenu includes fallback and reset options when recents are empty', () => {
    const selectMenu = createServerSelectionMenu(new Map()).toJSON().components[0];

    assert.equal(selectMenu.options[0].value, SELECT_MENU_IDS.NO_SERVERS_PLACEHOLDER_VALUE);
    assert.equal(selectMenu.options[1].value, SELECT_MENU_IDS.SHOW_PLAYERS_OPTION_VALUE);
    assert.equal(selectMenu.options[2].value, SELECT_MENU_IDS.RESET_OPTION_VALUE);
});

test('createPlayerPaginationRow builds prev/next buttons with expected target pages', () => {
    const row = createPlayerPaginationRow('22755366', '123', 1, 3).toJSON().components;

    assert.equal(row[0].custom_id, `${BUTTON_IDS.PLAYER_PAGINATION_PREFIX}:22755366:0:123`);
    assert.equal(row[1].disabled, true);
    assert.equal(row[2].custom_id, `${BUTTON_IDS.PLAYER_PAGINATION_PREFIX}:22755366:2:123`);
});
