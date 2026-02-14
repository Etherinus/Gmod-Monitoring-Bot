function toDate(dateInput) {
    const date = new Date(dateInput);
    return Number.isNaN(date.getTime()) ? null : date;
}

function formatDateTime(dateInput) {
    const date = toDate(dateInput);
    if (!date) {
        return 'Invalid date';
    }

    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();

    return `${hours}:${minutes} ${day}.${month}.${year}`;
}

function formatDuration(startTime, now = new Date()) {
    const start = toDate(startTime);
    const end = toDate(now);

    if (!start || !end) {
        return '??:??';
    }

    const diffSeconds = Math.max(0, Math.floor((end.getTime() - start.getTime()) / 1000));
    const hours = Math.floor(diffSeconds / 3600);
    const minutes = Math.floor((diffSeconds % 3600) / 60);

    return `${hours}:${String(minutes).padStart(2, '0')}`;
}

module.exports = {
    formatDateTime,
    formatDuration,
};
