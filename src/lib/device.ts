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
        deviceId = crypto.randomUUID();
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
