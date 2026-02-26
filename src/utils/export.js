/**
 * Utility to export data to CSV format
 * @param {Array} data - Array of objects to export
 * @param {string} filename - Name of the file to download
 * @param {Object} [columns] - Optional mapping of field paths to header names { 'path.to.val': 'Header Name' }
 */
export const exportToCSV = (data, filename = 'export.csv', columns = null) => {
    if (!data || !data.length) {
        console.warn("No data to export");
        return;
    }

    // Helper to safely access nested properties
    const getNestedValue = (obj, path) => {
        return path.split('.').reduce((acc, part) => (acc && acc[part] !== undefined) ? acc[part] : undefined, obj);
    };

    // Helper to format values for CSV
    const formatValue = (value) => {
        if (value === null || value === undefined) return '';
        if (Array.isArray(value)) return value.join('|'); // Join arrays with pipe
        if (typeof value === 'object') return JSON.stringify(value).replace(/"/g, '""'); // Stringify objects and escape quotes
        if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';

        // Convert to string and handle special characters
        const stringValue = String(value);

        // If value contains comma, double-quote, or newline, wrap in quotes
        if (stringValue.search(/("|,|\n)/g) >= 0) {
            return `"${stringValue.replace(/"/g, '""')}"`;
        }

        return stringValue;
    };

    // Determine headers and keys
    let headers = [];
    let keys = [];

    if (columns) {
        // Use provided columns mapping
        keys = Object.keys(columns);
        headers = Object.values(columns);
    } else {
        // Auto-discover headers from first item (flat keys only for simplicity if no mapping provided)
        keys = Object.keys(data[0]);
        headers = keys;
    }

    const headerRow = headers.join(',');

    const rows = data.map(item => {
        return keys.map(key => {
            // Try to get value using dot notation for nested paths
            const val = getNestedValue(item, key);
            return formatValue(val);
        }).join(',');
    });

    const csvContent = [headerRow, ...rows].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
};
