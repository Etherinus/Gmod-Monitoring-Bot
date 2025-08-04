function formatDateTime(dateInput) {
    try {
        const date = new Date(dateInput);
        if (isNaN(date.getTime())) return "Invalid date";

        const hours = date.getHours().toString().padStart(2, '0');
        const minutes = date.getMinutes().toString().padStart(2, '0');
        const day = date.getDate().toString().padStart(2, '0');
        const month = (date.getMonth() + 1).toString().padStart(2, '0');
        const year = date.getFullYear();

        return `${hours}:${minutes} ${day}.${month}.${year}`;
    } catch {
        return "Invalid date";
    }
}

function formatDuration(startTime) {
    if (!startTime) return '??:??';
    try {
        const start = new Date(startTime);
        const now = new Date();
        if (isNaN(start.getTime())) return '??:??';

        let diffSeconds = Math.max(0, Math.floor((now - start) / 1000));

        const hours = Math.floor(diffSeconds / 3600);
        diffSeconds %= 3600;
        const minutes = Math.floor(diffSeconds / 60);

        const hoursString = hours > 0 ? `${hours}` : '0';
        const minutesString = minutes.toString().padStart(2, '0');

        return `${hoursString}:${minutesString}`;
    } catch {
        return '??:??';
    }
}

module.exports = {
    formatDateTime,
    formatDuration,
};