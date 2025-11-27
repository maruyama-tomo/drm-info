document.addEventListener('DOMContentLoaded', _ => {
    /** @type {{ [name: string]: [level: string, keySystem: string, robustness?: string][] }} */
    const keySystemConfigurations = {
        'Apple FairPlay': [
            ['undefined', 'com.apple.fps'],
        ],
        'Microsoft PlayReady': [
            ['SL3000', 'com.microsoft.playready.recommendation.3000', '3000'],
            ['SL3000', 'com.microsoft.playready.recommendation', '3000'],
            ['SL2000', 'com.microsoft.playready.recommendation', '2000'],
            ['SL2000', 'com.microsoft.playready'],
        ],
        'Google Widevine': [
            ['L1', 'com.widevine.alpha', 'HW_SECURE_ALL'],
            ['L2', 'com.widevine.alpha', 'HW_SECURE_CRYPTO'],
            ['L3', 'com.widevine.alpha', 'SW_SECURE_CRYPTO'],
        ],
        'Google Widevine Windows CDM': [
            ['L1', 'com.widevine.alpha.experiment', 'HW_SECURE_ALL'],
        ],
    };
    /** @type {{ [name: string]: [contentType: string] }} */
    const contentTypes = {
        'AAC' : ['audio/mp4; codecs="mp4a.40.2"'],
        'AC-3': ['audio/mp4; codecs="ac-3"'],
        'Opus': ['audio/mp4; codecs="opus"'],
        'AVC' : ['video/mp4; codecs="avc1.4d4028"'],
        'HEVC': ['video/mp4; codecs="hvc1.1.6.L153.90"'],
        'AV1' : ['video/mp4; codecs="av01.0.13M.08"'],
        'VP9' : ['video/webm; codecs="vp09.00.50.08"'],
    };
    const hdcpVersions = ['2.3', '2.2', '2.1', '2.0', '1.4', '1.3', '1.2', '1.1', '1.0'];

    const main = document.querySelector('main');
    const template = main.querySelector('template');
    void Object.entries(keySystemConfigurations).map(async ([name, levels]) => {
        /** @type {DocumentFragment} */
        const fragment = template.content.cloneNode(true);
        fragment.querySelector('legend').textContent = name;
        const tbody = fragment.querySelector('tbody');
        (await Promise.allSettled(Object.entries(contentTypes).map(async ([name, contentType]) => {
            const tr = tbody.insertRow();
            tr.appendChild(document.createElement('th')).textContent = name;
            tr.insertCell();
            tr.insertCell();
            const initDataTypes = [/webm/.test(contentType) ? 'webm' : 'cenc'];
            const mediaType     = /audio/.test(contentType) ? 'audio' : 'video';
            for (const [level, keySystem, robustness] of levels) try {
                const access = await navigator.requestMediaKeySystemAccess(keySystem, [
                    { initDataTypes, [`${mediaType}Capabilities`]: [{ contentType, robustness }] }
                ]);
                tr.cells[1].textContent = level;
                return MediaKeys.prototype.getStatusForPolicy && void access.createMediaKeys().then(async keys => {
                    for (const minHdcpVersion of hdcpVersions) try {
                        if (await keys.getStatusForPolicy({ minHdcpVersion }) === 'usable') {
                            tr.cells[2].textContent = minHdcpVersion;
                            break;
                        }
                    } catch (_) {
                        continue;
                    }
                    tr.cells[2].textContent ||= 'N/A';
                });
            } catch (_) {
                continue;
            }
            throw new Error('unsupported');
        }))).some(r => r.status === 'fulfilled') && main.append(fragment);
    });
});
