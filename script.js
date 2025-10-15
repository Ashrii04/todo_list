// Todo App with Games - Complete JavaScript Implementation

class TodoApp {
    constructor() {
        this.todos = JSON.parse(localStorage.getItem('todos')) || [];
        this.filter = 'all';
        this.soundEnabled = JSON.parse(localStorage.getItem('soundEnabled')) ?? true;
        this.animationsEnabled = JSON.parse(localStorage.getItem('animationsEnabled')) ?? true;
        this.theme = localStorage.getItem('theme') || 'instagram';
        
        this.initializeElements();
        this.bindEvents();
        this.render();
        this.createParticles();
        this.applyTheme(this.theme);
        
        // Initialize games
        this.snakeGame = new SnakeGame();
        this.memoryGame = new MemoryGame();
        this.rpsGame = new RPSGame();
    }

    initializeElements() {
        this.todoInput = document.getElementById('todoInput');
        this.addBtn = document.getElementById('addBtn');
        this.todoList = document.getElementById('todoList');
        this.emptyState = document.getElementById('emptyState');
        this.progressFill = document.getElementById('progressFill');
        this.filterBtns = document.querySelectorAll('.filter-btn');
        this.settingsBtn = document.getElementById('settingsBtn');
        this.settingsPanel = document.getElementById('settingsPanel');
        this.closeSettings = document.getElementById('closeSettings');
        this.overlay = document.getElementById('overlay');
        this.totalTasks = document.getElementById('totalTasks');
        this.completedTasks = document.getElementById('completedTasks');
        this.pendingTasks = document.getElementById('pendingTasks');
        this.soundToggle = document.getElementById('soundToggle');
        this.animationToggle = document.getElementById('animationToggle');
        this.clearAllBtn = document.getElementById('clearAllBtn');
        this.themeBtns = document.querySelectorAll('.theme-btn');
    }

    bindEvents() {
        // Todo functionality
        this.addBtn.addEventListener('click', () => this.addTodo());
        this.todoInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') this.addTodo();
        });

        // Filter events
        this.filterBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.setFilter(e.target.dataset.filter);
            });
        });

        // Settings events
        this.settingsBtn.addEventListener('click', () => this.openSettings());
        this.closeSettings.addEventListener('click', () => this.closeSettingsPanel());
        this.overlay.addEventListener('click', () => this.closeSettingsPanel());
        
        // Settings options
        this.soundToggle.addEventListener('change', (e) => {
            this.soundEnabled = e.target.checked;
            localStorage.setItem('soundEnabled', JSON.stringify(this.soundEnabled));
        });

        this.animationToggle.addEventListener('change', (e) => {
            this.animationsEnabled = e.target.checked;
            localStorage.setItem('animationsEnabled', JSON.stringify(this.animationsEnabled));
            document.body.style.setProperty('--transition', 
                this.animationsEnabled ? 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)' : 'none');
        });

        this.clearAllBtn.addEventListener('click', () => this.clearAllTodos());

        // Theme events
        this.themeBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.applyTheme(e.target.dataset.theme);
            });
        });

        // Game events
        document.getElementById('playSnake').addEventListener('click', () => this.openGame('snake'));
        document.getElementById('playMemory').addEventListener('click', () => this.openGame('memory'));
        document.getElementById('playRPS').addEventListener('click', () => this.openGame('rps'));

        // Close game events
        document.querySelectorAll('.close-game').forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.closeGame(e.target.dataset.game);
            });
        });
    }

    addTodo() {
        const text = this.todoInput.value.trim();
        if (!text) return;

        const todo = {
            id: Date.now(),
            text: text,
            completed: false,
            createdAt: new Date().toISOString()
        };

        this.todos.unshift(todo);
        this.todoInput.value = '';
        this.saveTodos();
        this.render();
        this.playSound('add');
        this.animateAdd();
    }

    toggleTodo(id) {
        const todo = this.todos.find(t => t.id === id);
        if (todo) {
            todo.completed = !todo.completed;
            this.saveTodos();
            this.render();
            this.playSound(todo.completed ? 'complete' : 'incomplete');
        }
    }

    deleteTodo(id) {
        this.todos = this.todos.filter(t => t.id !== id);
        this.saveTodos();
        this.render();
        this.playSound('delete');
    }

    editTodo(id, newText) {
        const todo = this.todos.find(t => t.id === id);
        if (todo && newText.trim()) {
            todo.text = newText.trim();
            this.saveTodos();
            this.render();
            this.playSound('edit');
        }
    }

    setFilter(filter) {
        this.filter = filter;
        this.filterBtns.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.filter === filter);
        });
        this.render();
    }

    getFilteredTodos() {
        switch (this.filter) {
            case 'completed':
                return this.todos.filter(todo => todo.completed);
            case 'pending':
                return this.todos.filter(todo => !todo.completed);
            default:
                return this.todos;
        }
    }

    render() {
        const filteredTodos = this.getFilteredTodos();
        
        if (filteredTodos.length === 0) {
            this.todoList.innerHTML = '';
            this.emptyState.classList.remove('hidden');
        } else {
            this.emptyState.classList.add('hidden');
            this.todoList.innerHTML = filteredTodos.map(todo => this.createTodoHTML(todo)).join('');
            this.bindTodoEvents();
        }

        this.updateStats();
        this.updateProgress();
    }

    createTodoHTML(todo) {
        return `
            <li class="todo-item ${todo.completed ? 'completed' : ''}" data-id="${todo.id}">
                <div class="todo-checkbox ${todo.completed ? 'checked' : ''}" data-id="${todo.id}">
                    ${todo.completed ? '<i class="fas fa-check"></i>' : ''}
                </div>
                <span class="todo-text" data-id="${todo.id}">${this.escapeHtml(todo.text)}</span>
                <div class="todo-actions">
                    <button class="action-btn edit-btn" data-id="${todo.id}">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button class="action-btn delete-btn" data-id="${todo.id}">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </li>
        `;
    }

    bindTodoEvents() {
        // Checkbox events
        document.querySelectorAll('.todo-checkbox').forEach(checkbox => {
            checkbox.addEventListener('click', (e) => {
                const id = parseInt(e.currentTarget.dataset.id);
                this.toggleTodo(id);
            });
        });

        // Delete events
        document.querySelectorAll('.delete-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = parseInt(e.currentTarget.dataset.id);
                if (confirm('Are you sure you want to delete this task?')) {
                    this.deleteTodo(id);
                }
            });
        });

        // Edit events
        document.querySelectorAll('.edit-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const id = parseInt(e.currentTarget.dataset.id);
                this.startEdit(id);
            });
        });
    }

    startEdit(id) {
        const todo = this.todos.find(t => t.id === id);
        const textElement = document.querySelector(`.todo-text[data-id="${id}"]`);
        
        if (todo && textElement) {
            const input = document.createElement('input');
            input.type = 'text';
            input.value = todo.text;
            input.className = 'edit-input';
            input.style.cssText = `
                flex: 1;
                padding: 0.5rem;
                border: 2px solid var(--instagram-purple);
                border-radius: 5px;
                font-size: 1rem;
                background: white;
            `;

            const saveEdit = () => {
                this.editTodo(id, input.value);
            };

            const cancelEdit = () => {
                this.render();
            };

            input.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') saveEdit();
                if (e.key === 'Escape') cancelEdit();
            });

            input.addEventListener('blur', saveEdit);

            textElement.parentNode.replaceChild(input, textElement);
            input.focus();
            input.select();
        }
    }

    updateStats() {
        const total = this.todos.length;
        const completed = this.todos.filter(t => t.completed).length;
        const pending = total - completed;

        this.totalTasks.textContent = total;
        this.completedTasks.textContent = completed;
        this.pendingTasks.textContent = pending;
    }

    updateProgress() {
        const total = this.todos.length;
        const completed = this.todos.filter(t => t.completed).length;
        const percentage = total === 0 ? 0 : (completed / total) * 100;
        
        this.progressFill.style.width = `${percentage}%`;
    }

    openSettings() {
        this.settingsPanel.classList.add('active');
        this.overlay.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    closeSettingsPanel() {
        this.settingsPanel.classList.remove('active');
        this.overlay.classList.remove('active');
        document.body.style.overflow = '';
        this.closeAllGames();
    }

    clearAllTodos() {
        if (confirm('Are you sure you want to delete all tasks? This cannot be undone.')) {
            this.todos = [];
            this.saveTodos();
            this.render();
            this.playSound('clear');
        }
    }

    applyTheme(themeName) {
        this.theme = themeName;
        localStorage.setItem('theme', themeName);
        
        // Remove existing theme classes
        document.body.className = '';
        
        // Add new theme class
        if (themeName !== 'instagram') {
            document.body.classList.add(themeName);
        }

        // Update active theme button
        this.themeBtns.forEach(btn => {
            btn.classList.toggle('active', btn.dataset.theme === themeName);
        });
    }

    // Game Methods
    openGame(gameType) {
        const gameModal = document.getElementById(`${gameType}Game`);
        gameModal.classList.add('active');
        
        // Initialize specific games
        switch (gameType) {
            case 'snake':
                this.snakeGame.init();
                break;
            case 'memory':
                this.memoryGame.init();
                break;
            case 'rps':
                this.rpsGame.init();
                break;
        }
    }

    closeGame(gameType) {
        const gameModal = document.getElementById(`${gameType}Game`);
        gameModal.classList.remove('active');
    }

    closeAllGames() {
        document.querySelectorAll('.game-modal').forEach(modal => {
            modal.classList.remove('active');
        });
    }

    // Utility Methods
    saveTodos() {
        localStorage.setItem('todos', JSON.stringify(this.todos));
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    playSound(type) {
        if (!this.soundEnabled) return;
        
        // Create audio context for sound effects
        try {
            const audioContext = new (window.AudioContext || window.webkitAudioContext)();
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            let frequency, duration;
            switch (type) {
                case 'add':
                    frequency = 800;
                    duration = 200;
                    break;
                case 'complete':
                    frequency = 1000;
                    duration = 300;
                    break;
                case 'delete':
                    frequency = 400;
                    duration = 150;
                    break;
                case 'edit':
                    frequency = 600;
                    duration = 100;
                    break;
                case 'clear':
                    frequency = 300;
                    duration = 500;
                    break;
                default:
                    frequency = 500;
                    duration = 100;
            }
            
            oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
            gainNode.gain.setValueAtTime(0.1, audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + duration / 1000);
            
            oscillator.start(audioContext.currentTime);
            oscillator.stop(audioContext.currentTime + duration / 1000);
        } catch (e) {
            // Fallback for browsers that don't support Web Audio API
            console.log(`Sound: ${type}`);
        }
    }

    animateAdd() {
        if (!this.animationsEnabled) return;
        
        // Add floating animation to the add button
        this.addBtn.style.transform = 'scale(0.8) rotate(180deg)';
        setTimeout(() => {
            this.addBtn.style.transform = '';
        }, 300);
    }

    createParticles() {
        const particlesContainer = document.getElementById('particles');
        
        const createParticle = () => {
            const particle = document.createElement('div');
            particle.className = 'particle';
            particle.style.left = Math.random() * 100 + '%';
            particle.style.animationDelay = Math.random() * 6 + 's';
            particlesContainer.appendChild(particle);
            
            setTimeout(() => {
                particle.remove();
            }, 6000);
        };

        // Create particles periodically
        setInterval(createParticle, 2000);
    }
}

// Snake Game Class
class SnakeGame {
    constructor() {
        this.canvas = document.getElementById('snakeCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.scoreElement = document.getElementById('snakeScore');
        this.startBtn = document.getElementById('startSnake');
        
        this.gridSize = 20;
        this.tileCount = this.canvas.width / this.gridSize;
        
        this.reset();
        this.bindEvents();
    }

    init() {
        this.reset();
        this.draw();
    }

    bindEvents() {
        this.startBtn.addEventListener('click', () => this.start());
        
        document.addEventListener('keydown', (e) => {
            if (!this.gameRunning) return;
            
            switch (e.key) {
                case 'ArrowUp':
                    if (this.dy === 0) { this.dx = 0; this.dy = -1; }
                    break;
                case 'ArrowDown':
                    if (this.dy === 0) { this.dx = 0; this.dy = 1; }
                    break;
                case 'ArrowLeft':
                    if (this.dx === 0) { this.dx = -1; this.dy = 0; }
                    break;
                case 'ArrowRight':
                    if (this.dx === 0) { this.dx = 1; this.dy = 0; }
                    break;
            }
        });
    }

    reset() {
        this.snake = [
            { x: 10, y: 10 }
        ];
        this.food = this.generateFood();
        this.dx = 0;
        this.dy = 0;
        this.score = 0;
        this.gameRunning = false;
        this.scoreElement.textContent = this.score;
    }

    start() {
        if (this.gameRunning) return;
        
        this.reset();
        this.gameRunning = true;
        this.dx = 1;
        this.dy = 0;
        this.gameLoop();
    }

    gameLoop() {
        if (!this.gameRunning) return;
        
        setTimeout(() => {
            this.update();
            this.draw();
            this.gameLoop();
        }, 150);
    }

    update() {
        const head = { x: this.snake[0].x + this.dx, y: this.snake[0].y + this.dy };
        
        // Check wall collision
        if (head.x < 0 || head.x >= this.tileCount || head.y < 0 || head.y >= this.tileCount) {
            this.gameOver();
            return;
        }
        
        // Check self collision
        if (this.snake.some(segment => segment.x === head.x && segment.y === head.y)) {
            this.gameOver();
            return;
        }
        
        this.snake.unshift(head);
        
        // Check food collision
        if (head.x === this.food.x && head.y === this.food.y) {
            this.score += 10;
            this.scoreElement.textContent = this.score;
            this.food = this.generateFood();
        } else {
            this.snake.pop();
        }
    }

    draw() {
        // Clear canvas
        this.ctx.fillStyle = '#fafafa';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // Draw snake
        this.ctx.fillStyle = '#833ab4';
        this.snake.forEach(segment => {
            this.ctx.fillRect(segment.x * this.gridSize, segment.y * this.gridSize, this.gridSize - 2, this.gridSize - 2);
        });
        
        // Draw food
        this.ctx.fillStyle = '#fd1d1d';
        this.ctx.fillRect(this.food.x * this.gridSize, this.food.y * this.gridSize, this.gridSize - 2, this.gridSize - 2);
    }

    generateFood() {
        let food;
        do {
            food = {
                x: Math.floor(Math.random() * this.tileCount),
                y: Math.floor(Math.random() * this.tileCount)
            };
        } while (this.snake.some(segment => segment.x === food.x && segment.y === food.y));
        
        return food;
    }

    gameOver() {
        this.gameRunning = false;
        alert(`Game Over! Your score: ${this.score}`);
    }
}

// Memory Game Class
class MemoryGame {
    constructor() {
        this.grid = document.getElementById('memoryGrid');
        this.movesElement = document.getElementById('memoryMoves');
        this.startBtn = document.getElementById('startMemory');
        
        this.cards = ['🎯', '🎮', '🎨', '🎭', '🎪', '🎸', '🎺', '🎻'];
        this.gameCards = [];
        this.flippedCards = [];
        this.moves = 0;
        this.matches = 0;
        
        this.bindEvents();
    }

    init() {
        this.reset();
        this.createGrid();
    }

    bindEvents() {
        this.startBtn.addEventListener('click', () => this.init());
    }

    reset() {
        this.gameCards = [...this.cards, ...this.cards].sort(() => Math.random() - 0.5);
        this.flippedCards = [];
        this.moves = 0;
        this.matches = 0;
        this.movesElement.textContent = this.moves;
        this.grid.innerHTML = '';
    }

    createGrid() {
        this.gameCards.forEach((card, index) => {
            const cardElement = document.createElement('button');
            cardElement.className = 'memory-card';
            cardElement.dataset.index = index;
            cardElement.textContent = '?';
            cardElement.addEventListener('click', () => this.flipCard(index));
            this.grid.appendChild(cardElement);
        });
    }

    flipCard(index) {
        if (this.flippedCards.length === 2) return;
        if (this.flippedCards.includes(index)) return;
        
        const cardElement = this.grid.children[index];
        cardElement.textContent = this.gameCards[index];
        cardElement.classList.add('flipped');
        this.flippedCards.push(index);
        
        if (this.flippedCards.length === 2) {
            this.moves++;
            this.movesElement.textContent = this.moves;
            
            setTimeout(() => this.checkMatch(), 1000);
        }
    }

    checkMatch() {
        const [first, second] = this.flippedCards;
        const firstCard = this.grid.children[first];
        const secondCard = this.grid.children[second];
        
        if (this.gameCards[first] === this.gameCards[second]) {
            firstCard.classList.add('matched');
            secondCard.classList.add('matched');
            this.matches++;
            
            if (this.matches === this.cards.length) {
                setTimeout(() => {
                    alert(`Congratulations! You won in ${this.moves} moves!`);
                }, 500);
            }
        } else {
            firstCard.textContent = '?';
            secondCard.textContent = '?';
            firstCard.classList.remove('flipped');
            secondCard.classList.remove('flipped');
        }
        
        this.flippedCards = [];
    }
}

// Rock Paper Scissors Game Class
class RPSGame {
    constructor() {
        this.playerScoreElement = document.getElementById('playerScore');
        this.computerScoreElement = document.getElementById('computerScore');
        this.resultElement = document.getElementById('rpsResult');
        this.choiceBtns = document.querySelectorAll('.rps-btn');
        
        this.playerScore = 0;
        this.computerScore = 0;
        this.choices = ['rock', 'paper', 'scissors'];
        this.emojis = { rock: '🪨', paper: '📄', scissors: '✂️' };
        
        this.bindEvents();
    }

    init() {
        this.playerScore = 0;
        this.computerScore = 0;
        this.updateScores();
        this.resultElement.textContent = 'Choose your weapon!';
    }

    bindEvents() {
        this.choiceBtns.forEach(btn => {
            btn.addEventListener('click', (e) => {
                this.playRound(e.target.dataset.choice);
            });
        });
    }

    playRound(playerChoice) {
        const computerChoice = this.choices[Math.floor(Math.random() * this.choices.length)];
        const result = this.getResult(playerChoice, computerChoice);
        
        this.resultElement.innerHTML = `
            <div style="margin-bottom: 1rem;">
                You: ${this.emojis[playerChoice]} vs Computer: ${this.emojis[computerChoice]}
            </div>
            <div style="font-weight: bold; color: var(--instagram-purple);">
                ${result}
            </div>
        `;
        
        if (result === 'You win!') {
            this.playerScore++;
        } else if (result === 'Computer wins!') {
            this.computerScore++;
        }
        
        this.updateScores();
        
        if (this.playerScore === 5 || this.computerScore === 5) {
            setTimeout(() => {
                const winner = this.playerScore === 5 ? 'You' : 'Computer';
                alert(`Game Over! ${winner} won the match!`);
                this.init();
            }, 1500);
        }
    }

    getResult(player, computer) {
        if (player === computer) return "It's a tie!";
        
        if (
            (player === 'rock' && computer === 'scissors') ||
            (player === 'paper' && computer === 'rock') ||
            (player === 'scissors' && computer === 'paper')
        ) {
            return 'You win!';
        } else {
            return 'Computer wins!';
        }
    }

    updateScores() {
        this.playerScoreElement.textContent = this.playerScore;
        this.computerScoreElement.textContent = this.computerScore;
    }
}

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new TodoApp();
});