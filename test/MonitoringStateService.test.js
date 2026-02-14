const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');

const {
    addOrUpdateMonitoredMessage,
    deleteMonitoredMessage,
    flushPendingStateWrites,
    getMonitoredChannel,
    loadMonitoringState,
    resetStateForTests,
    setStateFilePathForTests,
} = require('../src/services/MonitoringStateService');

function createTempStateFilePath() {
    return path.join(
        os.tmpdir(),
        `gmod-monitor-state-${Date.now()}-${Math.random().toString(16).slice(2)}.json`
    );
}

async function cleanup(filePath) {
    await fs.rm(filePath, { force: true }).catch(() => null);
}

test('queued state writes persist the latest payload', async () => {
    const statePath = createTempStateFilePath();

    resetStateForTests();
    setStateFilePathForTests(statePath);

    addOrUpdateMonitoredMessage('channel-1', 'message-1', 'server-1');
    addOrUpdateMonitoredMessage('channel-1', 'message-2', 'server-2');
    addOrUpdateMonitoredMessage('channel-2', 'message-3', null);

    await flushPendingStateWrites();

    const savedState = JSON.parse(await fs.readFile(statePath, 'utf8'));
    assert.deepEqual(savedState['channel-1'], { messageId: 'message-2', serverId: 'server-2' });
    assert.deepEqual(savedState['channel-2'], { messageId: 'message-3', serverId: null });

    await cleanup(statePath);
});

test('load and delete operations keep memory and disk in sync', async () => {
    const statePath = createTempStateFilePath();

    resetStateForTests();
    setStateFilePathForTests(statePath);

    const initialState = {
        'channel-9': { messageId: 'message-9', serverId: null },
    };

    await fs.mkdir(path.dirname(statePath), { recursive: true });
    await fs.writeFile(statePath, JSON.stringify(initialState, null, 2), 'utf8');

    await loadMonitoringState();
    assert.deepEqual(getMonitoredChannel('channel-9'), { messageId: 'message-9', serverId: null });

    assert.equal(deleteMonitoredMessage('channel-9'), true);
    await flushPendingStateWrites();

    const savedState = JSON.parse(await fs.readFile(statePath, 'utf8'));
    assert.equal(savedState['channel-9'], undefined);

    await cleanup(statePath);
});
