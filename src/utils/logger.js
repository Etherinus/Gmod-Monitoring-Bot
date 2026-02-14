const util = require('node:util');

const LEVELS = Object.freeze({
    DEBUG: 'debug',
    INFO: 'info',
    WARN: 'warn',
    ERROR: 'error',
});

const LEVEL_CONFIG = Object.freeze({
    [LEVELS.DEBUG]: { label: 'DEBUG', priority: 10, color: '\x1b[90m' },
    [LEVELS.INFO]: { label: 'INFO ', priority: 20, color: '\x1b[36m' },
    [LEVELS.WARN]: { label: 'WARN ', priority: 30, color: '\x1b[33m' },
    [LEVELS.ERROR]: { label: 'ERROR', priority: 40, color: '\x1b[31m' },
});

const RESET = '\x1b[0m';
const DIM = '\x1b[2m';
const SCOPE_WIDTH = 22;

function supportsColor() {
    return process.stdout.isTTY && process.env.NO_COLOR !== '1';
}

function getMinLogPriority() {
    const level = String(process.env.LOG_LEVEL || 'info').toLowerCase();
    return LEVEL_CONFIG[level]?.priority ?? LEVEL_CONFIG[LEVELS.INFO].priority;
}

function paint(text, colorCode, enabled) {
    if (!enabled) {
        return text;
    }

    return `${colorCode}${text}${RESET}`;
}

function formatTime(date = new Date()) {
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');
    return `${hours}:${minutes}:${seconds}`;
}

function formatScalar(value) {
    if (typeof value === 'string') {
        return /\s/.test(value) ? `"${value}"` : value;
    }

    if (typeof value === 'number' || typeof value === 'boolean' || value === null || value === undefined) {
        return String(value);
    }

    return util.inspect(value, {
        colors: false,
        compact: true,
        breakLength: Infinity,
        depth: 3,
        sorted: true,
    });
}

function formatMetadata(metadata) {
    if (metadata === undefined) {
        return '';
    }

    if (metadata instanceof Error) {
        return `${metadata.name}: ${metadata.message}`;
    }

    if (typeof metadata !== 'object' || metadata === null) {
        return formatScalar(metadata);
    }

    const entries = Object.entries(metadata);
    if (entries.length === 0) {
        return '';
    }

    return entries
        .map(([key, value]) => `${key}=${formatScalar(value)}`)
        .join(' ');
}

function write(level, scope, message, metadata) {
    const config = LEVEL_CONFIG[level];
    if (!config || config.priority < getMinLogPriority()) {
        return;
    }

    const color = supportsColor();
    const timestamp = paint(formatTime(), DIM, color);
    const levelColor = color ? `\x1b[1m${config.color}` : '';
    const levelLabel = paint(config.label, levelColor, color);
    const scopeLabel = paint(scope.padEnd(SCOPE_WIDTH), DIM, color);
    const metaText = formatMetadata(metadata);
    const divider = metaText ? paint(' | ', DIM, color) : '';

    const line = `${timestamp} ${levelLabel} ${scopeLabel} ${message}${divider}${metaText}`;

    if (level === LEVELS.ERROR) {
        console.error(line);
    } else if (level === LEVELS.WARN) {
        console.warn(line);
    } else {
        console.log(line);
    }
}

function createLogger(scope) {
    return Object.freeze({
        debug(message, metadata) {
            write(LEVELS.DEBUG, scope, message, metadata);
        },
        info(message, metadata) {
            write(LEVELS.INFO, scope, message, metadata);
        },
        warn(message, metadata) {
            write(LEVELS.WARN, scope, message, metadata);
        },
        error(message, metadata) {
            write(LEVELS.ERROR, scope, message, metadata);
        },
    });
}

module.exports = {
    createLogger,
};
