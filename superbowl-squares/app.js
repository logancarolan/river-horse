/**
 * Super Bowl Squares Application
 * A secure, SharePoint-compatible web app for managing Super Bowl Squares pools
 */

(function() {
    'use strict';

    // ============================================
    // Security Utilities
    // ============================================

    /**
     * Sanitize user input to prevent XSS attacks
     * @param {string} input - Raw user input
     * @returns {string} - Sanitized string
     */
    function sanitizeInput(input) {
        if (typeof input !== 'string') return '';
        return input
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#x27;')
            .trim();
    }

    /**
     * Validate input against allowed pattern
     * @param {string} input - User input
     * @param {RegExp} pattern - Allowed pattern
     * @returns {boolean}
     */
    function validateInput(input, pattern) {
        return pattern.test(input);
    }

    /**
     * Generate cryptographically secure random number
     * @param {number} max - Maximum value (exclusive)
     * @returns {number}
     */
    function secureRandom(max) {
        const array = new Uint32Array(1);
        window.crypto.getRandomValues(array);
        return array[0] % max;
    }

    /**
     * Secure Fisher-Yates shuffle using crypto random
     * @param {Array} array - Array to shuffle
     * @returns {Array} - Shuffled array
     */
    function secureShuffleArray(array) {
        const shuffled = [...array];
        for (let i = shuffled.length - 1; i > 0; i--) {
            const j = secureRandom(i + 1);
            [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
        }
        return shuffled;
    }

    // ============================================
    // Application State
    // ============================================

    const STORAGE_KEY = 'superBowlSquaresData';
    const PATTERNS = {
        name: /^[A-Za-z0-9\s\-_']+$/,
        initials: /^[A-Za-z0-9]+$/
    };

    let gameState = {
        team1Name: 'Team 1',
        team2Name: 'Team 2',
        columnNumbers: null, // Numbers 0-9 for team 1 (columns)
        rowNumbers: null,    // Numbers 0-9 for team 2 (rows)
        squares: {},         // { "row-col": { name, initials } }
        scores: {
            q1: { team1: null, team2: null },
            q2: { team1: null, team2: null },
            q3: { team1: null, team2: null },
            q4: { team1: null, team2: null }
        },
        isLocked: false,
        numbersGenerated: false
    };

    // ============================================
    // DOM Elements
    // ============================================

    const elements = {
        // Setup
        team1Name: document.getElementById('team1Name'),
        team2Name: document.getElementById('team2Name'),
        saveTeamsBtn: document.getElementById('saveTeamsBtn'),
        team1Label: document.getElementById('team1Label'),
        team2Label: document.getElementById('team2Label'),

        // Admin
        generateNumbersBtn: document.getElementById('generateNumbersBtn'),
        lockBoardBtn: document.getElementById('lockBoardBtn'),
        unlockBoardBtn: document.getElementById('unlockBoardBtn'),
        resetGameBtn: document.getElementById('resetGameBtn'),
        exportGameBtn: document.getElementById('exportGameBtn'),
        boardStatus: document.getElementById('boardStatus'),
        squareCount: document.getElementById('squareCount'),

        // Grid
        squaresGrid: document.getElementById('squaresGrid'),

        // Scores
        q1Team1: document.getElementById('q1Team1'),
        q1Team2: document.getElementById('q1Team2'),
        q2Team1: document.getElementById('q2Team1'),
        q2Team2: document.getElementById('q2Team2'),
        q3Team1: document.getElementById('q3Team1'),
        q3Team2: document.getElementById('q3Team2'),
        q4Team1: document.getElementById('q4Team1'),
        q4Team2: document.getElementById('q4Team2'),
        updateScoresBtn: document.getElementById('updateScoresBtn'),

        // Winners
        winnersList: document.getElementById('winnersList'),

        // Modals
        claimModal: document.getElementById('claimModal'),
        modalClose: document.getElementById('modalClose'),
        claimForm: document.getElementById('claimForm'),
        playerName: document.getElementById('playerName'),
        playerInitials: document.getElementById('playerInitials'),
        selectedRow: document.getElementById('selectedRow'),
        selectedCol: document.getElementById('selectedCol'),
        cancelClaimBtn: document.getElementById('cancelClaimBtn'),

        confirmModal: document.getElementById('confirmModal'),
        confirmTitle: document.getElementById('confirmTitle'),
        confirmMessage: document.getElementById('confirmMessage'),
        confirmYesBtn: document.getElementById('confirmYesBtn'),
        confirmNoBtn: document.getElementById('confirmNoBtn')
    };

    // ============================================
    // Storage Functions
    // ============================================

    function saveState() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(gameState));
        } catch (e) {
            console.error('Failed to save state:', e);
            alert('Warning: Unable to save data. Your changes may be lost on refresh.');
        }
    }

    function loadState() {
        try {
            const saved = localStorage.getItem(STORAGE_KEY);
            if (saved) {
                const parsed = JSON.parse(saved);
                // Validate loaded data structure
                if (typeof parsed === 'object' && parsed !== null) {
                    gameState = {
                        ...gameState,
                        ...parsed,
                        // Ensure nested objects exist
                        squares: parsed.squares || {},
                        scores: parsed.scores || gameState.scores
                    };
                }
            }
        } catch (e) {
            console.error('Failed to load state:', e);
        }
    }

    // ============================================
    // Grid Functions
    // ============================================

    function createGrid() {
        elements.squaresGrid.innerHTML = '';

        // Create header row with column numbers
        const headerRow = document.createElement('div');
        headerRow.className = 'grid-row header-row';

        // Empty corner cell
        const cornerCell = document.createElement('div');
        cornerCell.className = 'grid-cell corner-cell';
        headerRow.appendChild(cornerCell);

        // Column number headers
        for (let col = 0; col < 10; col++) {
            const headerCell = document.createElement('div');
            headerCell.className = 'grid-cell header-cell column-header';
            headerCell.setAttribute('data-col', col);
            if (gameState.columnNumbers) {
                headerCell.textContent = gameState.columnNumbers[col];
            } else {
                headerCell.textContent = '?';
                headerCell.classList.add('not-assigned');
            }
            headerRow.appendChild(headerCell);
        }
        elements.squaresGrid.appendChild(headerRow);

        // Create data rows
        for (let row = 0; row < 10; row++) {
            const gridRow = document.createElement('div');
            gridRow.className = 'grid-row';

            // Row number header
            const rowHeader = document.createElement('div');
            rowHeader.className = 'grid-cell header-cell row-header';
            rowHeader.setAttribute('data-row', row);
            if (gameState.rowNumbers) {
                rowHeader.textContent = gameState.rowNumbers[row];
            } else {
                rowHeader.textContent = '?';
                rowHeader.classList.add('not-assigned');
            }
            gridRow.appendChild(rowHeader);

            // Square cells
            for (let col = 0; col < 10; col++) {
                const cell = document.createElement('div');
                cell.className = 'grid-cell square-cell';
                cell.setAttribute('data-row', row);
                cell.setAttribute('data-col', col);

                const key = `${row}-${col}`;
                const squareData = gameState.squares[key];

                if (squareData) {
                    cell.classList.add('claimed');
                    cell.textContent = sanitizeInput(squareData.initials);
                    cell.title = sanitizeInput(squareData.name);
                } else {
                    cell.classList.add('available');
                    if (!gameState.isLocked) {
                        cell.addEventListener('click', () => openClaimModal(row, col));
                    }
                }

                gridRow.appendChild(cell);
            }

            elements.squaresGrid.appendChild(gridRow);
        }

        updateSquareCount();
        updateBoardStatus();
    }

    function updateSquareCount() {
        const claimed = Object.keys(gameState.squares).length;
        elements.squareCount.textContent = `Squares claimed: ${claimed}/100`;
    }

    function updateBoardStatus() {
        if (gameState.isLocked) {
            elements.boardStatus.textContent = 'Board Status: Locked';
            elements.boardStatus.className = 'status-locked';
            elements.lockBoardBtn.classList.add('hidden');
            elements.unlockBoardBtn.classList.remove('hidden');
        } else {
            elements.boardStatus.textContent = 'Board Status: Open for entries';
            elements.boardStatus.className = 'status-unlocked';
            elements.lockBoardBtn.classList.remove('hidden');
            elements.unlockBoardBtn.classList.add('hidden');
        }
    }

    // ============================================
    // Modal Functions
    // ============================================

    function openClaimModal(row, col) {
        if (gameState.isLocked) {
            alert('The board is locked. No more entries are allowed.');
            return;
        }

        const key = `${row}-${col}`;
        if (gameState.squares[key]) {
            alert('This square is already claimed.');
            return;
        }

        elements.selectedRow.value = row;
        elements.selectedCol.value = col;
        elements.playerName.value = '';
        elements.playerInitials.value = '';
        elements.claimModal.classList.add('active');
        elements.playerName.focus();
    }

    function closeClaimModal() {
        elements.claimModal.classList.remove('active');
        elements.claimForm.reset();
    }

    function showConfirmModal(title, message, onConfirm) {
        elements.confirmTitle.textContent = title;
        elements.confirmMessage.textContent = message;
        elements.confirmModal.classList.add('active');

        const handleYes = () => {
            elements.confirmModal.classList.remove('active');
            elements.confirmYesBtn.removeEventListener('click', handleYes);
            elements.confirmNoBtn.removeEventListener('click', handleNo);
            onConfirm();
        };

        const handleNo = () => {
            elements.confirmModal.classList.remove('active');
            elements.confirmYesBtn.removeEventListener('click', handleYes);
            elements.confirmNoBtn.removeEventListener('click', handleNo);
        };

        elements.confirmYesBtn.addEventListener('click', handleYes);
        elements.confirmNoBtn.addEventListener('click', handleNo);
    }

    // ============================================
    // Game Actions
    // ============================================

    function saveTeamNames() {
        const team1 = elements.team1Name.value.trim();
        const team2 = elements.team2Name.value.trim();

        if (team1 && validateInput(team1, PATTERNS.name)) {
            gameState.team1Name = sanitizeInput(team1);
        }
        if (team2 && validateInput(team2, PATTERNS.name)) {
            gameState.team2Name = sanitizeInput(team2);
        }

        elements.team1Label.textContent = gameState.team1Name;
        elements.team2Label.textContent = gameState.team2Name;
        saveState();
    }

    function claimSquare(event) {
        event.preventDefault();

        const name = elements.playerName.value.trim();
        const initials = elements.playerInitials.value.trim().toUpperCase();
        const row = parseInt(elements.selectedRow.value, 10);
        const col = parseInt(elements.selectedCol.value, 10);

        // Validate inputs
        if (!validateInput(name, PATTERNS.name)) {
            alert('Invalid name. Use only letters, numbers, spaces, hyphens, underscores, and apostrophes.');
            return;
        }
        if (!validateInput(initials, PATTERNS.initials)) {
            alert('Invalid initials. Use only letters and numbers.');
            return;
        }
        if (isNaN(row) || isNaN(col) || row < 0 || row > 9 || col < 0 || col > 9) {
            alert('Invalid square selection.');
            return;
        }

        const key = `${row}-${col}`;
        if (gameState.squares[key]) {
            alert('This square is already claimed.');
            closeClaimModal();
            return;
        }

        gameState.squares[key] = {
            name: sanitizeInput(name),
            initials: sanitizeInput(initials)
        };

        saveState();
        createGrid();
        closeClaimModal();
    }

    function generateNumbers() {
        if (gameState.numbersGenerated) {
            showConfirmModal(
                'Regenerate Numbers?',
                'Numbers have already been generated. Regenerating will change the game results. Are you sure?',
                doGenerateNumbers
            );
        } else {
            doGenerateNumbers();
        }
    }

    function doGenerateNumbers() {
        const numbers = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
        gameState.columnNumbers = secureShuffleArray(numbers);
        gameState.rowNumbers = secureShuffleArray(numbers);
        gameState.numbersGenerated = true;
        saveState();
        createGrid();
        calculateWinners();
    }

    function lockBoard() {
        showConfirmModal(
            'Lock Board?',
            'This will prevent any new entries. You can unlock it later if needed. Continue?',
            () => {
                gameState.isLocked = true;
                saveState();
                createGrid();
            }
        );
    }

    function unlockBoard() {
        gameState.isLocked = false;
        saveState();
        createGrid();
    }

    function resetGame() {
        showConfirmModal(
            'Reset Game?',
            'This will clear ALL data including team names, claimed squares, and scores. This cannot be undone. Are you sure?',
            () => {
                gameState = {
                    team1Name: 'Team 1',
                    team2Name: 'Team 2',
                    columnNumbers: null,
                    rowNumbers: null,
                    squares: {},
                    scores: {
                        q1: { team1: null, team2: null },
                        q2: { team1: null, team2: null },
                        q3: { team1: null, team2: null },
                        q4: { team1: null, team2: null }
                    },
                    isLocked: false,
                    numbersGenerated: false
                };
                saveState();
                initializeUI();
            }
        );
    }

    function exportGame() {
        const exportData = {
            exportDate: new Date().toISOString(),
            gameData: gameState,
            winners: getWinnersData()
        };

        const dataStr = JSON.stringify(exportData, null, 2);
        const blob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(blob);

        const a = document.createElement('a');
        a.href = url;
        a.download = `superbowl-squares-${Date.now()}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }

    // ============================================
    // Scoring Functions
    // ============================================

    function updateScores() {
        gameState.scores.q1.team1 = parseScoreInput(elements.q1Team1.value);
        gameState.scores.q1.team2 = parseScoreInput(elements.q1Team2.value);
        gameState.scores.q2.team1 = parseScoreInput(elements.q2Team1.value);
        gameState.scores.q2.team2 = parseScoreInput(elements.q2Team2.value);
        gameState.scores.q3.team1 = parseScoreInput(elements.q3Team1.value);
        gameState.scores.q3.team2 = parseScoreInput(elements.q3Team2.value);
        gameState.scores.q4.team1 = parseScoreInput(elements.q4Team1.value);
        gameState.scores.q4.team2 = parseScoreInput(elements.q4Team2.value);

        saveState();
        calculateWinners();
    }

    function parseScoreInput(value) {
        const num = parseInt(value, 10);
        if (isNaN(num) || num < 0 || num > 99) {
            return null;
        }
        return num;
    }

    function calculateWinners() {
        // Clear previous winner highlights
        document.querySelectorAll('.square-cell').forEach(cell => {
            cell.classList.remove('winner-q1', 'winner-q2', 'winner-q3', 'winner-final');
        });

        if (!gameState.numbersGenerated) {
            elements.winnersList.innerHTML = '<p class="no-winners">Generate numbers first to see winners</p>';
            return;
        }

        const winners = getWinnersData();
        displayWinners(winners);
        highlightWinners(winners);
    }

    function getWinnersData() {
        const winners = {
            q1: null,
            q2: null,
            q3: null,
            final: null
        };

        const quarters = [
            { key: 'q1', label: 'Q1', scores: gameState.scores.q1 },
            { key: 'q2', label: 'Q2 (Halftime)', scores: gameState.scores.q2 },
            { key: 'q3', label: 'Q3', scores: gameState.scores.q3 },
            { key: 'final', label: 'Final', scores: gameState.scores.q4 }
        ];

        quarters.forEach(q => {
            if (q.scores.team1 !== null && q.scores.team2 !== null) {
                const team1LastDigit = q.scores.team1 % 10;
                const team2LastDigit = q.scores.team2 % 10;

                // Find which row/col has these numbers
                const col = gameState.columnNumbers.indexOf(team1LastDigit);
                const row = gameState.rowNumbers.indexOf(team2LastDigit);

                if (col !== -1 && row !== -1) {
                    const key = `${row}-${col}`;
                    const squareData = gameState.squares[key];

                    winners[q.key] = {
                        row,
                        col,
                        team1Score: q.scores.team1,
                        team2Score: q.scores.team2,
                        team1Digit: team1LastDigit,
                        team2Digit: team2LastDigit,
                        player: squareData ? squareData.name : 'Unclaimed',
                        label: q.label
                    };
                }
            }
        });

        return winners;
    }

    function displayWinners(winners) {
        const quarterKeys = ['q1', 'q2', 'q3', 'final'];
        let hasWinners = false;

        let html = '';
        quarterKeys.forEach(key => {
            const winner = winners[key];
            if (winner) {
                hasWinners = true;
                const playerName = sanitizeInput(winner.player);
                html += `
                    <div class="winner-card winner-${key}">
                        <h3>${sanitizeInput(winner.label)}</h3>
                        <p class="winner-name">${playerName}</p>
                        <p class="winner-score">
                            ${sanitizeInput(gameState.team1Name)}: ${winner.team1Score} (${winner.team1Digit}) -
                            ${sanitizeInput(gameState.team2Name)}: ${winner.team2Score} (${winner.team2Digit})
                        </p>
                    </div>
                `;
            }
        });

        if (!hasWinners) {
            html = '<p class="no-winners">Enter scores above to see winners</p>';
        }

        elements.winnersList.innerHTML = html;
    }

    function highlightWinners(winners) {
        const quarterKeys = ['q1', 'q2', 'q3', 'final'];
        quarterKeys.forEach(key => {
            const winner = winners[key];
            if (winner) {
                const cell = document.querySelector(
                    `.square-cell[data-row="${winner.row}"][data-col="${winner.col}"]`
                );
                if (cell) {
                    cell.classList.add(`winner-${key}`);
                }
            }
        });
    }

    // ============================================
    // Initialization
    // ============================================

    function initializeUI() {
        // Set team names in inputs and labels
        elements.team1Name.value = gameState.team1Name;
        elements.team2Name.value = gameState.team2Name;
        elements.team1Label.textContent = gameState.team1Name;
        elements.team2Label.textContent = gameState.team2Name;

        // Set score inputs
        if (gameState.scores.q1.team1 !== null) elements.q1Team1.value = gameState.scores.q1.team1;
        if (gameState.scores.q1.team2 !== null) elements.q1Team2.value = gameState.scores.q1.team2;
        if (gameState.scores.q2.team1 !== null) elements.q2Team1.value = gameState.scores.q2.team1;
        if (gameState.scores.q2.team2 !== null) elements.q2Team2.value = gameState.scores.q2.team2;
        if (gameState.scores.q3.team1 !== null) elements.q3Team1.value = gameState.scores.q3.team1;
        if (gameState.scores.q3.team2 !== null) elements.q3Team2.value = gameState.scores.q3.team2;
        if (gameState.scores.q4.team1 !== null) elements.q4Team1.value = gameState.scores.q4.team1;
        if (gameState.scores.q4.team2 !== null) elements.q4Team2.value = gameState.scores.q4.team2;

        // Create the grid
        createGrid();

        // Calculate winners if numbers are generated
        if (gameState.numbersGenerated) {
            calculateWinners();
        }
    }

    function attachEventListeners() {
        // Team setup
        elements.saveTeamsBtn.addEventListener('click', saveTeamNames);

        // Admin controls
        elements.generateNumbersBtn.addEventListener('click', generateNumbers);
        elements.lockBoardBtn.addEventListener('click', lockBoard);
        elements.unlockBoardBtn.addEventListener('click', unlockBoard);
        elements.resetGameBtn.addEventListener('click', resetGame);
        elements.exportGameBtn.addEventListener('click', exportGame);

        // Scores
        elements.updateScoresBtn.addEventListener('click', updateScores);

        // Claim modal
        elements.modalClose.addEventListener('click', closeClaimModal);
        elements.cancelClaimBtn.addEventListener('click', closeClaimModal);
        elements.claimForm.addEventListener('submit', claimSquare);

        // Close modals on outside click
        elements.claimModal.addEventListener('click', (e) => {
            if (e.target === elements.claimModal) {
                closeClaimModal();
            }
        });
        elements.confirmModal.addEventListener('click', (e) => {
            if (e.target === elements.confirmModal) {
                elements.confirmModal.classList.remove('active');
            }
        });

        // Keyboard navigation
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                closeClaimModal();
                elements.confirmModal.classList.remove('active');
            }
        });

        // Auto-generate initials from name
        elements.playerName.addEventListener('input', () => {
            const name = elements.playerName.value.trim();
            if (name && !elements.playerInitials.value) {
                const words = name.split(/\s+/);
                const initials = words
                    .slice(0, 3)
                    .map(w => w.charAt(0).toUpperCase())
                    .join('');
                elements.playerInitials.placeholder = initials;
            }
        });
    }

    // Initialize application
    function init() {
        loadState();
        attachEventListeners();
        initializeUI();
    }

    // Start the app when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();
