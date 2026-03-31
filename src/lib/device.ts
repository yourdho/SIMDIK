/**
 * Utility to generate a semi-persistent device identifier.
 * Combine browser fingerprinting with a stored UUID.
 */

export async function getDeviceId(): Promise<string> {
    if (typeof window === 'undefined') return '';

    // 1. Try to get from localStorage
    let deviceId = localStorage.getItem('school_cash_device_id');

    if (!deviceId) {
        // 2. Generate a new UUID if not exists
        // crypto.randomUUID() might be unavailable in non-secure contexts (e.g., HTTP on IP)
        if (typeof crypto !== 'undefined' && crypto.randomUUID) {
            deviceId = crypto.randomUUID();
        } else {
            // Fallback: simple v4 UUID generator
            deviceId = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
                const r = Math.random() * 16 | 0;
                const v = c === 'x' ? r : (r & 0x3 | 0x8);
                return v.toString(16);
            });
        }
        localStorage.setItem('school_cash_device_id', deviceId);
    }

    // 3. Simple Fingerprinting Components
    const fingerprint = [
        navigator.userAgent,
        screen.width,
        screen.height,
        navigator.language,
        new Date().getTimezoneOffset(),
    ].join('|');

    // 4. Combine and encode safely
    const combined = `${deviceId}:${fingerprint}`;
    // Use btoa safely with Unicode
    return btoa(encodeURIComponent(combined)).substring(0, 190);
}
