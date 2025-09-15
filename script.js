/**
 * SYSTEM: S.P.G.I. (Static Password Generator Interface)
 * AUTHOR: spyd.exe
 * SCOPE: Core Application Logic
 * VERSION: 1.1
 */
(function() {
    'use strict';

    // --- DOM ELEMENT CACHE ---
    const dom = {
        platformSelect: document.getElementById('platform-select'),
        customPlatformInput: document.getElementById('custom-platform-input'),
        usernameInput: document.getElementById('username-input'),
        lengthSlider: document.getElementById('length-slider'),
        lengthValue: document.getElementById('length-value'),
        uppercaseCheck: document.getElementById('uppercase-check'),
        lowercaseCheck: document.getElementById('lowercase-check'),
        numbersCheck: document.getElementById('numbers-check'),
        symbolsCheck: document.getElementById('symbols-check'),
        generateBtn: document.getElementById('generate-btn'),
        passwordOutputs: document.querySelectorAll('.password-text'),
        outputContainer: document.getElementById('password-outputs'),
        meterNeedle: document.getElementById('meter-needle'),
        strengthText: document.getElementById('strength-text'),
        entropyValue: document.getElementById('entropy-value'),
        historyList: document.getElementById('history-list'),
        exportBtn: document.getElementById('export-btn'),
        downloadJsonBtn: document.getElementById('download-json-btn'),
        downloadCsvBtn: document.getElementById('download-csv-btn'),
        suggestionsList: document.getElementById('suggestions-list'),
        loadSuggestionsBtn: document.getElementById('load-suggestions-btn'),
        themeToggle: document.getElementById('theme-toggle'),
        matrixCanvas: document.getElementById('matrix-canvas'),
        body: document.body
    };

    // --- CHARACTER SETS & CONFIGURATION ---
    const CHAR_SETS = {
        UPPERCASE: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
        LOWERCASE: 'abcdefghijklmnopqrstuvwxyz',
        NUMBERS: '0123456789',
        SYMBOLS: '!@#$%^&*()_+-=[]{}|;:,.<>?'
    };

    // Predefined suggestions if file is missing
    const FALLBACK_SUGGESTIONS = [
        "Tr0ub4dour&3", "c0rrectH0rseB@ttery", "p@$$w0rd!Secur3", 
        "M0n@rchButterfly#", "Ch@mpi0nSh1p2023!", "Bl@ckB3rryP13", 
        "F1r3w@llPr0t3ct", "D3v1c3M@n@g3r!", "T3l3c0mmun1c@t3", 
        "Qw3rty123!@#", "S3cur1tyF1rst!", "P@ssphr@s3G3n", 
        "M@st3rK3yL0ck", "V@ultG uard1an", "Encrypt0r2023!"
    ];

    let sessionHistory = [];
    const typingSpeed = 30; // ms per character
    let matrixInterval;

    // --- CORE LOGIC ---

    /**
     * Generates a single secure password based on provided options.
     * @param {number} length - The desired length of the password.
     * @param {object} options - Configuration object { useUpper, useLower, useNums, useSyms, username }.
     * @returns {string} The generated password.
     */
    function generatePassword(length, options) {
        let charPool = '';
        let password = '';
        let guaranteeChars = '';

        if (options.useUpper) {
            charPool += CHAR_SETS.UPPERCASE;
            guaranteeChars += CHAR_SETS.UPPERCASE[Math.floor(Math.random() * CHAR_SETS.UPPERCASE.length)];
        }
        if (options.useLower) {
            charPool += CHAR_SETS.LOWERCASE;
            guaranteeChars += CHAR_SETS.LOWERCASE[Math.floor(Math.random() * CHAR_SETS.LOWERCASE.length)];
        }
        if (options.useNums) {
            charPool += CHAR_SETS.NUMBERS;
            guaranteeChars += CHAR_SETS.NUMBERS[Math.floor(Math.random() * CHAR_SETS.NUMBERS.length)];
        }
        if (options.useSyms) {
            charPool += CHAR_SETS.SYMBOLS;
            guaranteeChars += CHAR_SETS.SYMBOLS[Math.floor(Math.random() * CHAR_SETS.SYMBOLS.length)];
        }

        if (charPool === '') return '[SELECT CHAR SET]';

        // Add username if provided
        let effectiveLength = length;
        if (options.username) {
            effectiveLength -= options.username.length;
            if (effectiveLength < 6) effectiveLength = 6; // Ensure minimum length
        }

        const remainingLength = effectiveLength - guaranteeChars.length;
        for (let i = 0; i < remainingLength; i++) {
            password += charPool[Math.floor(Math.random() * charPool.length)];
        }

        // Combine guaranteed chars with random chars and shuffle
        let finalPasswordArray = (password + guaranteeChars).split('');
        
        // Fisher-Yates shuffle
        for (let i = finalPasswordArray.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [finalPasswordArray[i], finalPasswordArray[j]] = [finalPasswordArray[j], finalPasswordArray[i]];
        }
        
        // Inject username at a random position
        if (options.username) {
            const spliceIndex = Math.floor(Math.random() * (finalPasswordArray.length + 1));
            finalPasswordArray.splice(spliceIndex, 0, options.username);
        }

        return finalPasswordArray.join('');
    }

    /**
     * Calculates password entropy.
     * @param {number} passwordLength - The length of the password.
     * @param {number} poolSize - The size of the character pool.
     * @returns {number} The entropy in bits.
     */
    function calculateEntropy(passwordLength, poolSize) {
        if (poolSize === 0) return 0;
        return passwordLength * Math.log2(poolSize);
    }
    
    /**
     * Updates the strength visualizer based on entropy.
     * @param {number} entropy - The calculated entropy.
     */
    function updateStrengthVisualizer(entropy) {
        let strength = 'WEAK';
        let rotation = -90; // -90 is far left, 90 is far right

        if (entropy >= 100) {
            strength = 'MILITARY GRADE';
            rotation = 90;
        } else if (entropy >= 75) {
            strength = 'VERY STRONG';
            rotation = 60;
        } else if (entropy >= 50) {
            strength = 'STRONG';
            rotation = 20;
        } else if (entropy >= 30) {
            strength = 'MODERATE';
            rotation = -20;
        } else {
            strength = 'WEAK';
            rotation = -60;
        }
        
        dom.strengthText.textContent = `[ ${strength} ]`;
        dom.meterNeedle.style.transform = `translateX(-50%) rotate(${rotation}deg)`;
        dom.entropyValue.textContent = entropy.toFixed(2);
    }

    /**
     * Downloads history as JSON file
     */
    function downloadJSON() {
        if (sessionHistory.length === 0) {
            alert('No history to export!');
            return;
        }
        
        const jsonStr = JSON.stringify(sessionHistory, null, 2);
        const blob = new Blob([jsonStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `spgi_session_history_${Date.now()}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    /**
     * Downloads history as CSV file
     */
    function downloadCSV() {
        if (sessionHistory.length === 0) {
            alert('No history to export!');
            return;
        }
        
        // CSV header
        let csv = 'Platform,Username,Password 1,Password 2,Password 3,Timestamp\n';
        
        sessionHistory.forEach(entry => {
            // Escape commas and quotes in values
            const platform = `"${entry.platform.replace(/"/g, '""')}"`;
            const username = `"${entry.username.replace(/"/g, '""')}"`;
            // Passwords might have commas or quotes, so wrap and escape quotes
            const passwords = entry.passwords.map(p => `"${p.replace(/"/g, '""')}"`).join(',');
            const timestamp = `"${entry.timestamp}"`;
            csv += `${platform},${username},${passwords},${timestamp}\n`;
        });
        
        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `spgi_session_history_${Date.now()}.csv`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    /**
     * Simulates a typing effect for a given element.
     * @param {HTMLElement} element - The target element to type into.
     * @param {string} text - The text to type.
     */
    function typeEffect(element, text) {
        let i = 0;
        element.textContent = '';
        const typingInterval = setInterval(() => {
            if (i < text.length) {
                element.textContent += text.charAt(i);
                i++;
            } else {
                clearInterval(typingInterval);
            }
        }, typingSpeed);
    }
    
    // --- EVENT HANDLERS ---
    
    function handleGenerateClick() {
        const length = parseInt(dom.lengthSlider.value, 10);
        const options = {
            useUpper: dom.uppercaseCheck.checked,
            useLower: dom.lowercaseCheck.checked,
            useNums: dom.numbersCheck.checked,
            useSyms: dom.symbolsCheck.checked,
            username: dom.usernameInput.value.trim()
        };
        
        const charPoolSize = (options.useUpper ? CHAR_SETS.UPPERCASE.length : 0) +
                             (options.useLower ? CHAR_SETS.LOWERCASE.length : 0) +
                             (options.useNums ? CHAR_SETS.NUMBERS.length : 0) +
                             (options.useSyms ? CHAR_SETS.SYMBOLS.length : 0);

        if (charPoolSize === 0) {
            typeEffect(dom.passwordOutputs[0], "[ERROR: NO CHARACTER SETS SELECTED]");
            updateStrengthVisualizer(0);
            return;
        }
        
        let platform = dom.platformSelect.value;
        if (platform === 'Custom') {
            platform = dom.customPlatformInput.value.trim() || 'Custom';
        }

        const generatedPasswords = [];
        for (let i = 0; i < dom.passwordOutputs.length; i++) {
            const password = generatePassword(length, options);
            generatedPasswords.push(password);
            typeEffect(dom.passwordOutputs[i], password);
        }
        
        const entropy = calculateEntropy(length, charPoolSize);
        updateStrengthVisualizer(entropy);
        
        const historyEntry = {
            platform,
            username: options.username || 'N/A',
            passwords: generatedPasswords,
            timestamp: new Date().toLocaleString()
        };
        sessionHistory.unshift(historyEntry);
        updateHistoryDisplay();
    }
    
    function handleCopyToClipboard(event) {
        const target = event.target;
        if (!target.classList.contains('copy-btn')) return;

        const outputId = target.dataset.targetId;
        const passwordElement = document.querySelector(`.password-text[data-output-id='${outputId}']`);
        const passwordText = passwordElement.textContent;

        // Don't copy if password is empty or error message
        if (!passwordText || passwordText.includes('ERROR') || passwordText.includes('SELECT')) return;

        navigator.clipboard.writeText(passwordText).then(() => {
            target.textContent = 'COPIED';
            target.classList.add('copied');
            setTimeout(() => {
                target.textContent = 'COPY';
                target.classList.remove('copied');
            }, 2000);
        }).catch(err => {
            console.error('SYSTEM: Failed to copy text.', err);
            // Fallback for browsers without clipboard API
            const textArea = document.createElement('textarea');
            textArea.value = passwordText;
            document.body.appendChild(textArea);
            textArea.select();
            try {
                document.execCommand('copy');
                target.textContent = 'COPIED';
                target.classList.add('copied');
                setTimeout(() => {
                    target.textContent = 'COPY';
                    target.classList.remove('copied');
                }, 2000);
            } catch (fallbackErr) {
                console.error('SYSTEM: Fallback copy method also failed.', fallbackErr);
            }
            document.body.removeChild(textArea);
        });
    }
    
    function updateHistoryDisplay() {
        dom.historyList.innerHTML = '';
        sessionHistory.slice(0, 10).forEach(entry => { // Limit to 10 most recent
            const li = document.createElement('li');
            li.textContent = `[${entry.platform}] ${entry.passwords[0].substring(0, 12)}...`;
            li.title = `Platform: ${entry.platform}\nUsername: ${entry.username}\nPasswords:\n${entry.passwords.join('\n')}\nTime: ${entry.timestamp}`;
            
            // Add click to copy functionality
            li.addEventListener('click', () => {
                navigator.clipboard.writeText(entry.passwords[0]).then(() => {
                    li.textContent = `[COPIED] ${li.textContent}`;
                    setTimeout(() => li.textContent = `[${entry.platform}] ${entry.passwords[0].substring(0, 12)}...`, 1500);
                });
            });
            
            dom.historyList.appendChild(li);
        });
    }

    function exportHistory() {
        if (sessionHistory.length === 0) {
            alert('No history to export!');
            return;
        }
        
        let exportData = ' GENESYS PASSWORD GENERATOR Session Export\n';
        exportData += `Timestamp: ${new Date().toLocaleString()}\n\n`;
        
        sessionHistory.forEach(entry => {
            exportData += `----------------------------------------\n`;
            exportData += `Platform: ${entry.platform}\n`;
            exportData += `Username: ${entry.username}\n`;
            exportData += `Generated Passwords:\n`;
            entry.passwords.forEach(p => (exportData += `  - ${p}\n`));
            exportData += `Timestamp: ${entry.timestamp}\n`;
            exportData += `----------------------------------------\n\n`;
        });

        const blob = new Blob([exportData], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `spgi_export_${Date.now()}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    async function loadSuggestions() {
        try {
            const response = await fetch('assets/suggestions.txt');
            if (!response.ok) throw new Error('Network response was not ok.');
            const text = await response.text();
            const suggestions = text.split('\n').filter(s => s.trim() !== '');
            populateSuggestions(suggestions);
        } catch (error) {
            console.log('SYSTEM: Failed to load suggestions file, using fallback.', error);
            populateSuggestions(FALLBACK_SUGGESTIONS);
        }
    }
    
    function populateSuggestions(suggestions) {
        dom.suggestionsList.innerHTML = '';
        suggestions.forEach(suggestion => {
            const li = document.createElement('li');
            li.textContent = suggestion;
            li.title = 'Click to copy';
            li.addEventListener('click', () => {
                navigator.clipboard.writeText(suggestion).then(() => {
                    li.textContent = `[COPIED] ${suggestion}`;
                    setTimeout(() => li.textContent = suggestion, 1500);
                });
            });
            dom.suggestionsList.appendChild(li);
        });
    }

    // --- AESTHETIC FUNCTIONS ---
    
    function matrixRain() {
        const ctx = dom.matrixCanvas.getContext('2d');
        
        function resizeCanvas() {
            dom.matrixCanvas.width = window.innerWidth;
            dom.matrixCanvas.height = window.innerHeight;
        }
        
        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);

        const katakana = 'アァカサタナハマヤャラワガザダバパイィキシチニヒミリヰギジヂビピウゥクスツヌフムユュルグズブプエェケセテネヘメレヱゲゼデベペオォコソトノホモヨョロヲゴゾドボポヴッン';
        const latin = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        const nums = '0123456789';
        const alphabet = katakana + latin + nums;
        
        const fontSize = 16;
        const columns = Math.floor(dom.matrixCanvas.width / fontSize);
        const rainDrops = Array(columns).fill(1);

        const draw = () => {
            ctx.fillStyle = 'rgba(0, 0, 0, 0.05)';
            ctx.fillRect(0, 0, dom.matrixCanvas.width, dom.matrixCanvas.height);
            
            ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--primary-accent');
            ctx.font = `${fontSize}px monospace`;

            for (let i = 0; i < rainDrops.length; i++) {
                const text = alphabet.charAt(Math.floor(Math.random() * alphabet.length));
                ctx.fillText(text, i * fontSize, rainDrops[i] * fontSize);

                if (rainDrops[i] * fontSize > dom.matrixCanvas.height && Math.random() > 0.975) {
                    rainDrops[i] = 0;
                }
                rainDrops[i]++;
            }
        };

        matrixInterval = setInterval(draw, 33);
    }
    
    // --- INITIALIZATION & SELF-CHECK ---

    function selfCheck() {
        let passed = true;
        if (typeof(Storage) === "undefined") {
            console.warn("SYSTEM WARNING: localStorage not supported. Certain features may be disabled.");
            passed = false;
        }
        console.log(`SYSTEM: Integrity check status: ${passed ? 'PASSED' : 'FAILED'}`);
    }

    function initialize() {
        selfCheck();
        
        // --- Event Listeners ---
        dom.generateBtn.addEventListener('click', handleGenerateClick);
        dom.downloadJsonBtn.addEventListener('click', downloadJSON);
        dom.downloadCsvBtn.addEventListener('click', downloadCSV);

        dom.lengthSlider.addEventListener('input', e => dom.lengthValue.textContent = e.target.value);
        dom.outputContainer.addEventListener('click', handleCopyToClipboard);
        dom.platformSelect.addEventListener('change', e => {
            dom.customPlatformInput.style.display = (e.target.value === 'Custom') ? 'block' : 'none';
        });
        dom.exportBtn.addEventListener('click', exportHistory);
        dom.loadSuggestionsBtn.addEventListener('click', loadSuggestions);
        dom.themeToggle.addEventListener('change', () => dom.body.classList.toggle('alternate-theme'));
        
        // Initialize Matrix background
        matrixRain();
        
        // Load some suggestions on startup
        loadSuggestions();
    }

    document.addEventListener('DOMContentLoaded', initialize);

})();