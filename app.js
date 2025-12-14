// ===========================
// DOM Elements
// ===========================
const uploadArea = document.getElementById('uploadArea');
const fileInput = document.getElementById('fileInput');
const browseBtn = document.getElementById('browseBtn');
const uploadSection = document.getElementById('uploadSection');
const resultsSection = document.getElementById('resultsSection');
const loadingSection = document.getElementById('loadingSection');
const errorSection = document.getElementById('errorSection');
const decodedContent = document.getElementById('decodedContent');
const safetyAnalysis = document.getElementById('safetyAnalysis');
const previewImage = document.getElementById('previewImage');
const resetBtn = document.getElementById('resetBtn');
const retryBtn = document.getElementById('retryBtn');
const errorMessage = document.getElementById('errorMessage');

// Store current decoded content for sharing
let currentContent = '';
let currentContentType = '';

// ===========================
// Known URL Shorteners
// ===========================
const URL_SHORTENERS = [
    'bit.ly', 'tinyurl.com', 'goo.gl', 'ow.ly', 't.co',
    'is.gd', 'buff.ly', 'adf.ly', 'bit.do', 'mcaf.ee',
    'su.pr', 'tiny.cc', 'bc.vc', 'budurl.com', 'clck.ru',
    'db.tt', 'filoops.info', 'linkbun.ch', 'ity.im', 'q.gs',
    'po.st', 'shorte.st', 'tinyarrows.com', 'tr.im', 'tweez.me',
    'v.gd', 'x.co', 'cutt.ly', 'rebrand.ly', 'short.io'
];

// ===========================
// Event Listeners
// ===========================
browseBtn.addEventListener('click', () => fileInput.click());
uploadArea.addEventListener('click', () => fileInput.click());
fileInput.addEventListener('change', handleFileSelect);
resetBtn.addEventListener('click', resetApp);
retryBtn.addEventListener('click', resetApp);

// Drag and drop functionality
uploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    uploadArea.classList.add('drag-over');
});

uploadArea.addEventListener('dragleave', () => {
    uploadArea.classList.remove('drag-over');
});

uploadArea.addEventListener('drop', (e) => {
    e.preventDefault();
    uploadArea.classList.remove('drag-over');

    const files = e.dataTransfer.files;
    if (files.length > 0) {
        handleFile(files[0]);
    }
});

// ===========================
// File Handling
// ===========================
function handleFileSelect(e) {
    const file = e.target.files[0];
    if (file) {
        handleFile(file);
    }
}

function handleFile(file) {
    // Validate file type
    const validTypes = ['image/png', 'image/jpeg', 'image/jpg'];
    if (!validTypes.includes(file.type)) {
        showError('Invalid file type. Please upload a PNG or JPG image.');
        return;
    }

    // Validate file size (max 10MB)
    if (file.size > 10 * 1024 * 1024) {
        showError('File size too large. Please upload an image smaller than 10MB.');
        return;
    }

    // Show loading state
    showLoading();

    // Read and process the file
    const reader = new FileReader();
    reader.onload = (e) => {
        const img = new Image();
        img.onload = () => {
            decodeQRCode(img);
            previewImage.src = e.target.result;
        };
        img.onerror = () => {
            showError('Failed to load image. Please try another file.');
        };
        img.src = e.target.result;
    };
    reader.onerror = () => {
        showError('Failed to read file. Please try again.');
    };
    reader.readAsDataURL(file);
}

// ===========================
// QR Code Decoding
// ===========================
function decodeQRCode(image) {
    try {
        // Create canvas to extract image data
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');

        canvas.width = image.width;
        canvas.height = image.height;
        ctx.drawImage(image, 0, 0);

        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

        // Decode QR code using jsQR library
        const code = jsQR(imageData.data, imageData.width, imageData.height, {
            inversionAttempts: "dontInvert",
        });

        if (code) {
            displayResults(code.data);
        } else {
            showError('No QR code detected in the image. Please ensure the QR code is clear and try again.');
        }
    } catch (error) {
        console.error('Decoding error:', error);
        showError('An error occurred while decoding. Please try again.');
    }
}

// ===========================
// Content Type Detection
// ===========================
function detectContentType(content) {
    // URL Detection
    if (isValidURL(content)) {
        return {
            type: 'url',
            label: 'Website URL',
            icon: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M10 13C10.4295 13.5741 10.9774 14.0491 11.6066 14.3929C12.2357 14.7367 12.9315 14.9411 13.6467 14.9923C14.3618 15.0435 15.0796 14.9403 15.7513 14.6897C16.4231 14.4392 17.0331 14.047 17.54 13.54L20.54 10.54C21.4508 9.59695 21.9548 8.33394 21.9434 7.02296C21.932 5.71198 21.4061 4.45791 20.4791 3.53087C19.5521 2.60383 18.298 2.07799 16.987 2.0666C15.676 2.0552 14.413 2.55918 13.47 3.46997L11.75 5.17997" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M14 11C13.5705 10.4259 13.0226 9.95083 12.3934 9.60704C11.7642 9.26324 11.0685 9.05885 10.3533 9.00763C9.63816 8.95641 8.92037 9.05961 8.24861 9.31018C7.57685 9.56077 6.96684 9.95295 6.45996 10.46L3.45996 13.46C2.54917 14.403 2.04519 15.666 2.05659 16.977C2.06798 18.288 2.59382 19.5421 3.52086 20.4691C4.4479 21.3961 5.70197 21.922 7.01295 21.9334C8.32393 21.9448 9.58694 21.4408 10.53 20.53L12.24 18.82" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>`
        };
    }

    // Wi-Fi Detection (WIFI:T:WPA;S:NetworkName;P:password;;)
    if (content.startsWith('WIFI:')) {
        return {
            type: 'wifi',
            label: 'Wi-Fi Credentials',
            icon: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M5 12.55C7.09 10.46 9.96 9.24 13 9.24C16.04 9.24 18.91 10.46 21 12.55M1.07 8.62C4.15 5.54 8.42 3.76 13 3.76C17.58 3.76 21.85 5.54 24.93 8.62M8.53 16.11C9.57 15.07 11.22 14.42 13 14.42C14.78 14.42 16.43 15.07 17.47 16.11M12 20H12.01" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>`
        };
    }

    // Email Detection
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (emailRegex.test(content) || content.startsWith('mailto:')) {
        return {
            type: 'email',
            label: 'Email Address',
            icon: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M4 4H20C21.1 4 22 4.9 22 6V18C22 19.1 21.1 20 20 20H4C2.9 20 2 19.1 2 18V6C2 4.9 2.9 4 4 4Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M22 6L12 13L2 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>`
        };
    }

    // Phone Detection
    const phoneRegex = /^[\+]?[(]?[0-9]{1,4}[)]?[-\s\.]?[(]?[0-9]{1,4}[)]?[-\s\.]?[0-9]{1,9}$/;
    if (content.startsWith('tel:') || (phoneRegex.test(content) && content.length >= 10)) {
        return {
            type: 'phone',
            label: 'Phone Number',
            icon: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M22 16.92V19.92C22.0011 20.4832 21.7595 21.0214 21.3375 21.4014C20.9156 21.7813 20.3527 21.9671 19.79 21.91C16.7428 21.5856 13.8089 20.5341 11.19 18.85C8.77382 17.3147 6.72533 15.2662 5.18999 12.85C3.49997 10.2178 2.44824 7.27097 2.12999 4.20997C2.07304 3.64915 2.25787 3.08876 2.63598 2.66734C3.01409 2.24592 3.55006 2.00259 4.10999 1.99997H7.10999C8.11564 1.98994 8.96924 2.72589 9.10999 3.71997C9.23662 4.68004 9.47144 5.6227 9.80999 6.52997C10.0853 7.26088 9.90937 8.08418 9.35999 8.63997L8.08999 9.90997C9.51355 12.4135 11.5864 14.4864 14.09 15.91L15.36 14.64C15.9158 14.0906 16.7391 13.9147 17.47 14.19C18.3773 14.5285 19.3199 14.7634 20.28 14.89C21.2856 15.0318 22.0259 15.9044 22 16.92Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>`
        };
    }

    // Plain Text (fallback)
    return {
        type: 'text',
        label: 'Plain Text',
        icon: `<svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M14 2H6C5.46957 2 4.96086 2.21071 4.58579 2.58579C4.21071 2.96086 4 3.46957 4 4V20C4 20.5304 4.21071 21.0391 4.58579 21.4142C4.96086 21.7893 5.46957 22 6 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V8L14 2Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M14 2V8H20" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M16 13H8" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M16 17H8" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M10 9H9H8" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`
    };
}

// ===========================
// Parse Wi-Fi Credentials
// ===========================
function parseWiFi(content) {
    const parts = content.match(/WIFI:T:([^;]*);S:([^;]*);P:([^;]*);/);
    if (parts) {
        return {
            encryption: parts[1] || 'None',
            ssid: parts[2] || 'Unknown',
            password: parts[3] || 'None'
        };
    }
    return null;
}

// ===========================
// Results Display
// ===========================
function displayResults(content) {
    currentContent = content;
    const contentType = detectContentType(content);
    currentContentType = contentType.type;

    // Build content HTML with type badge
    let contentHTML = `
        <div class="content-type-badge">
            <span class="type-icon">${contentType.icon}</span>
            <span class="type-label">${contentType.label}</span>
        </div>
        <div class="content-label">Decoded Content</div>
    `;

    // Display based on content type
    if (contentType.type === 'url') {
        contentHTML += `
            <div class="content-text">
                <a href="${escapeHTML(content)}" target="_blank" rel="noopener noreferrer" class="content-link">
                    ${escapeHTML(content)}
                    <svg class="link-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M18 13V19C18 20.1046 17.1046 21 16 21H5C3.89543 21 3 20.1046 3 19V8C3 6.89543 3.89543 6 5 6H11" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                        <path d="M15 3H21V9" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                        <path d="M10 14L21 3" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                    </svg>
                </a>
            </div>
            <div class="action-buttons">
                <button class="btn-action" onclick="copyToClipboard()">
                    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <rect x="9" y="9" width="13" height="13" rx="2" stroke="currentColor" stroke-width="2"/>
                        <path d="M5 15H4C2.89543 15 2 14.1046 2 13V4C2 2.89543 2.89543 2 4 2H13C14.1046 2 15 2.89543 15 4V5" stroke="currentColor" stroke-width="2"/>
                    </svg>
                    Copy Link
                </button>
                <div class="share-dropdown">
                    <button class="btn-action" onclick="toggleShareMenu()">
                        <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                            <circle cx="18" cy="5" r="3" stroke="currentColor" stroke-width="2"/>
                            <circle cx="6" cy="12" r="3" stroke="currentColor" stroke-width="2"/>
                            <circle cx="18" cy="19" r="3" stroke="currentColor" stroke-width="2"/>
                            <path d="M8.59 13.51L15.42 17.49M15.41 6.51L8.59 10.49" stroke="currentColor" stroke-width="2"/>
                        </svg>
                        Share
                    </button>
                    <div class="share-menu hidden" id="shareMenu">
                        <button onclick="shareViaEmail()">
                            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M4 4H20C21.1 4 22 4.9 22 6V18C22 19.1 21.1 20 20 20H4C2.9 20 2 19.1 2 18V6C2 4.9 2.9 4 4 4Z" stroke="currentColor" stroke-width="2"/>
                                <path d="M22 6L12 13L2 6" stroke="currentColor" stroke-width="2"/>
                            </svg>
                            Email
                        </button>
                        <button onclick="shareViaWhatsApp()">
                            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" fill="currentColor"/>
                            </svg>
                            WhatsApp
                        </button>
                        <button onclick="shareViaSystem()" id="systemShareBtn">
                            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                                <path d="M4 12V20C4 20.5304 4.21071 21.0391 4.58579 21.4142C4.96086 21.7893 5.46957 22 6 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V12" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                                <path d="M16 6L12 2L8 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                                <path d="M12 2V15" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                            </svg>
                            More Options
                        </button>
                    </div>
                </div>
            </div>
        `;
    } else if (contentType.type === 'wifi') {
        const wifi = parseWiFi(content);
        if (wifi) {
            contentHTML += `
                <div class="wifi-details">
                    <div class="wifi-item">
                        <span class="wifi-label">Network Name (SSID):</span>
                        <span class="wifi-value">${escapeHTML(wifi.ssid)}</span>
                    </div>
                    <div class="wifi-item">
                        <span class="wifi-label">Password:</span>
                        <span class="wifi-value">${escapeHTML(wifi.password)}</span>
                    </div>
                    <div class="wifi-item">
                        <span class="wifi-label">Encryption:</span>
                        <span class="wifi-value">${escapeHTML(wifi.encryption)}</span>
                    </div>
                </div>
            `;
        } else {
            contentHTML += `<div class="content-text">${escapeHTML(content)}</div>`;
        }
    } else if (contentType.type === 'email') {
        const email = content.replace('mailto:', '');
        contentHTML += `
            <div class="content-text">
                <a href="mailto:${escapeHTML(email)}" class="content-link">
                    ${escapeHTML(email)}
                </a>
            </div>
        `;
    } else if (contentType.type === 'phone') {
        const phone = content.replace('tel:', '');
        contentHTML += `
            <div class="content-text">
                <a href="tel:${escapeHTML(phone)}" class="content-link">
                    ${escapeHTML(phone)}
                </a>
            </div>
        `;
    } else {
        contentHTML += `<div class="content-text">${escapeHTML(content)}</div>`;
    }

    decodedContent.innerHTML = contentHTML;

    // Display safety analysis if it's a URL
    if (contentType.type === 'url') {
        const analysis = analyzeURL(content);
        displaySafetyAnalysis(analysis);
    } else {
        safetyAnalysis.innerHTML = `
            <div class="info-message">
                <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="2"/>
                    <path d="M12 16V12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                    <circle cx="12" cy="8" r="1" fill="currentColor"/>
                </svg>
                <span>Safety analysis is only available for website URLs.</span>
            </div>
        `;
    }

    // Show results section
    showResults();
}

// ===========================
// URL Safety Analysis
// ===========================
function analyzeURL(url) {
    const warnings = [];
    let riskLevel = 'safe'; // safe, caution, unsafe

    try {
        const urlObj = new URL(url);

        // Check 1: HTTPS
        const hasHTTPS = urlObj.protocol === 'https:';
        if (!hasHTTPS) {
            warnings.push({
                severity: 'medium',
                message: 'This link does not use HTTPS, which may be unsafe.',
                explanation: 'Without HTTPS, your data could be intercepted by third parties.'
            });
            riskLevel = 'caution';
        }

        // Check 2: URL Shortener
        const isShortener = URL_SHORTENERS.some(shortener =>
            urlObj.hostname.includes(shortener)
        );
        if (isShortener) {
            warnings.push({
                severity: 'medium',
                message: 'This QR uses a shortened URL, which can hide the final destination.',
                explanation: 'URL shorteners mask where the link actually leads. Exercise caution.'
            });
            riskLevel = 'caution';
        }

        // Check 3: IP-based URL
        const isIPBased = /^(\d{1,3}\.){3}\d{1,3}$/.test(urlObj.hostname) ||
            /^\[?[0-9a-fA-F:]+\]?$/.test(urlObj.hostname);
        if (isIPBased) {
            warnings.push({
                severity: 'high',
                message: 'This link uses an IP address instead of a domain name.',
                explanation: 'Legitimate websites typically use domain names, not IP addresses.'
            });
            riskLevel = 'unsafe';
        }

        // Check 4: Unusual port
        const hasUnusualPort = urlObj.port && !['80', '443', ''].includes(urlObj.port);
        if (hasUnusualPort) {
            warnings.push({
                severity: 'medium',
                message: `This link uses an unusual port (${urlObj.port}).`,
                explanation: 'Non-standard ports may indicate a suspicious or non-standard service.'
            });
            if (riskLevel === 'safe') riskLevel = 'caution';
        }

        // Check 5: Excessive subdomains
        const subdomainCount = urlObj.hostname.split('.').length - 2;
        if (subdomainCount > 2) {
            warnings.push({
                severity: 'low',
                message: 'This link has multiple subdomains.',
                explanation: 'While not always malicious, excessive subdomains can be used to deceive users.'
            });
            if (riskLevel === 'safe') riskLevel = 'caution';
        }

        // Check 6: Suspicious keywords
        const suspiciousPatterns = [
            { pattern: /login/i, keyword: 'login' },
            { pattern: /verify/i, keyword: 'verify' },
            { pattern: /account/i, keyword: 'account' },
            { pattern: /secure/i, keyword: 'secure' },
            { pattern: /update/i, keyword: 'update' },
            { pattern: /confirm/i, keyword: 'confirm' }
        ];

        suspiciousPatterns.forEach(({ pattern, keyword }) => {
            if (pattern.test(urlObj.pathname) || pattern.test(urlObj.hostname)) {
                warnings.push({
                    severity: 'medium',
                    message: `This link contains the keyword "${keyword}" which is often used in phishing.`,
                    explanation: 'Be especially careful if you weren\'t expecting this link.'
                });
                if (isIPBased || isShortener || !hasHTTPS) {
                    riskLevel = 'unsafe';
                }
            }
        });

        // Check 7: Malicious TLDs (Top-Level Domains)
        const suspiciousTLDs = ['.tk', '.ml', '.ga', '.cf', '.gq', '.xyz', '.top', '.work', '.click', '.link'];
        const hasSuspiciousTLD = suspiciousTLDs.some(tld => urlObj.hostname.endsWith(tld));
        if (hasSuspiciousTLD) {
            warnings.push({
                severity: 'high',
                message: 'This domain uses a TLD commonly associated with spam or malicious sites.',
                explanation: 'Free or cheap domain extensions are often abused by scammers.'
            });
            riskLevel = 'unsafe';
        }

        // Check 8: Homograph/IDN attack detection
        if (/[^\x00-\x7F]/.test(urlObj.hostname)) {
            warnings.push({
                severity: 'high',
                message: 'This URL contains non-ASCII characters (possible homograph attack).',
                explanation: 'Attackers use similar-looking characters to impersonate legitimate sites.'
            });
            riskLevel = 'unsafe';
        }

        // Check 9: Suspicious URL patterns
        const urlString = url.toLowerCase();
        if (urlString.includes('@')) {
            warnings.push({
                severity: 'high',
                message: 'This URL contains an @ symbol, which can hide the real destination.',
                explanation: 'Everything before @ is ignored by browsers, potentially masking the true domain.'
            });
            riskLevel = 'unsafe';
        }

        // Check 10: Excessive hyphens in domain
        const hyphenCount = (urlObj.hostname.match(/-/g) || []).length;
        if (hyphenCount > 3) {
            warnings.push({
                severity: 'medium',
                message: 'This domain contains many hyphens, which is unusual.',
                explanation: 'Excessive hyphens may indicate an attempt to mimic a legitimate domain.'
            });
            if (riskLevel === 'safe') riskLevel = 'caution';
        }

        // Check 11: Domain length
        if (urlObj.hostname.length > 50) {
            warnings.push({
                severity: 'low',
                message: 'This domain name is unusually long.',
                explanation: 'Extremely long domains may be used to confuse or deceive users.'
            });
            if (riskLevel === 'safe') riskLevel = 'caution';
        }

        // Check 12: Suspicious path patterns
        if (urlObj.pathname.includes('..') || urlObj.pathname.includes('//')) {
            warnings.push({
                severity: 'high',
                message: 'This URL contains suspicious path patterns.',
                explanation: 'Path traversal patterns may indicate an attack attempt.'
            });
            riskLevel = 'unsafe';
        }

    } catch (error) {
        warnings.push({
            severity: 'high',
            message: 'This link has an invalid URL format.',
            explanation: 'The URL structure is malformed or unrecognized.'
        });
        riskLevel = 'unsafe';
    }

    return { warnings, riskLevel };
}

function displaySafetyAnalysis(analysis) {
    const { warnings, riskLevel } = analysis;

    // Determine status text, class, and icon
    let statusText, statusClass, iconSVG, statusDescription;

    if (riskLevel === 'safe') {
        statusText = 'Likely Safe';
        statusClass = 'status-safe';
        statusDescription = 'No major security concerns detected.';
        iconSVG = `
            <svg class="safety-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 22C12 22 20 18 20 12V5L12 2L4 5V12C4 18 12 22 12 22Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M9 12L11 14L15 10" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            </svg>
        `;
    } else if (riskLevel === 'caution') {
        statusText = 'Be Cautious';
        statusClass = 'status-caution';
        statusDescription = 'Some concerns detected. Proceed with care.';
        iconSVG = `
            <svg class="safety-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 22C12 22 20 18 20 12V5L12 2L4 5V12C4 18 12 22 12 22Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M12 8V12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                <circle cx="12" cy="16" r="1" fill="currentColor"/>
            </svg>
        `;
    } else {
        statusText = 'Potentially Unsafe';
        statusClass = 'status-unsafe';
        statusDescription = 'Multiple red flags detected. Exercise extreme caution.';
        iconSVG = `
            <svg class="safety-icon" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M12 22C12 22 20 18 20 12V5L12 2L4 5V12C4 18 12 22 12 22Z" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                <path d="M15 9L9 15M9 9L15 15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
            </svg>
        `;
    }

    // Build warnings HTML
    let warningsHTML = '';
    if (warnings.length > 0) {
        warnings.forEach(warning => {
            const severityClass = `warning-${warning.severity}`;
            warningsHTML += `
                <div class="warning-item ${severityClass}">
                    <div class="warning-icon">
                        ${warning.severity === 'high' ? '⚠️' : warning.severity === 'medium' ? '⚡' : 'ℹ️'}
                    </div>
                    <div class="warning-content">
                        <div class="warning-message">${warning.message}</div>
                        <div class="warning-explanation">${warning.explanation}</div>
                    </div>
                </div>
            `;
        });
    } else {
        warningsHTML = `
            <div class="no-warnings">
                <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M9 12L11 14L15 10" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                    <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="2"/>
                </svg>
                <span>All basic security checks passed</span>
            </div>
        `;
    }

    safetyAnalysis.innerHTML = `
        <div class="safety-header">
            ${iconSVG}
            <div>
                <div class="safety-status ${statusClass}">${statusText}</div>
                <div class="safety-description">${statusDescription}</div>
            </div>
        </div>
        <div class="safety-warnings">
            ${warningsHTML}
        </div>
        <div class="safety-disclaimer">
            <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <circle cx="12" cy="12" r="10" stroke="currentColor" stroke-width="2"/>
                <path d="M12 16V12" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                <circle cx="12" cy="8" r="1" fill="currentColor"/>
            </svg>
            <span>This tool provides basic safety checks and does not guarantee link security.</span>
        </div>
    `;
}

// ===========================
// Share & Copy Functions
// ===========================
function copyToClipboard() {
    navigator.clipboard.writeText(currentContent).then(() => {
        showToast('Link copied to clipboard!');
    }).catch(() => {
        showToast('Failed to copy link', 'error');
    });
}

function toggleShareMenu() {
    const menu = document.getElementById('shareMenu');
    menu.classList.toggle('hidden');
}

function shareViaEmail() {
    const subject = encodeURIComponent('Check out this link');
    const body = encodeURIComponent(`I found this link in a QR code:\n\n${currentContent}`);
    window.open(`mailto:?subject=${subject}&body=${body}`, '_blank');
    toggleShareMenu();
}

function shareViaWhatsApp() {
    const text = encodeURIComponent(`Check out this link: ${currentContent}`);
    window.open(`https://wa.me/?text=${text}`, '_blank');
    toggleShareMenu();
}

function shareViaSystem() {
    if (navigator.share) {
        navigator.share({
            title: 'QR Code Link',
            text: 'Check out this link from a QR code',
            url: currentContent
        }).catch(() => {
            showToast('Sharing cancelled', 'info');
        });
    } else {
        showToast('System sharing not supported on this device', 'error');
    }
    toggleShareMenu();
}

function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);

    setTimeout(() => {
        toast.classList.add('show');
    }, 10);

    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Close share menu when clicking outside
document.addEventListener('click', (e) => {
    const shareDropdown = document.querySelector('.share-dropdown');
    const shareMenu = document.getElementById('shareMenu');
    if (shareMenu && !shareDropdown.contains(e.target)) {
        shareMenu.classList.add('hidden');
    }
});

// ===========================
// Utility Functions
// ===========================
function isValidURL(string) {
    try {
        new URL(string);
        return true;
    } catch (_) {
        return false;
    }
}

function escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

// ===========================
// UI State Management
// ===========================
function showLoading() {
    uploadSection.classList.add('hidden');
    resultsSection.classList.add('hidden');
    errorSection.classList.add('hidden');
    loadingSection.classList.remove('hidden');
}

function showResults() {
    uploadSection.classList.add('hidden');
    loadingSection.classList.add('hidden');
    errorSection.classList.add('hidden');
    resultsSection.classList.remove('hidden');
}

function showError(message) {
    uploadSection.classList.add('hidden');
    loadingSection.classList.add('hidden');
    resultsSection.classList.add('hidden');
    errorSection.classList.remove('hidden');
    errorMessage.textContent = message;
}

function resetApp() {
    uploadSection.classList.remove('hidden');
    resultsSection.classList.add('hidden');
    loadingSection.classList.add('hidden');
    errorSection.classList.add('hidden');
    fileInput.value = '';
    currentContent = '';
    currentContentType = '';
}
