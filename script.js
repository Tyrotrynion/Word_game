/* Data definitions */
const gameData = {
    animals: [
        'DOLPHIN', 'SHARK', 'TIGER', 'LION', 'RABBIT', 'MONKEY', 'SNAKE', 
        'PANDA', 'ZEBRA', 'WOLF', 'GOAT', 'BEAR', 'GIRAFFE', 'ELEPHANT', 
        'KANGAROO', 'TURTLE', 'DEER', 'OCTOPUS', 'RACCOON', 'CRAB'
    ],
    fruits: [
        'APPLE', 'MANGO', 'GRAPE', 'PEACH', 'LEMON', 'GUAVA', 'WATERMELON', 
        'PEAR', 'PLUM', 'KIWI', 'BANANA', 'ORANGE', 'CHERRY', 'PAPAYA', 
        'TOMATO', 'LYCHEE', 'COCONUT', 'AVOCADO', 'PINEAPPLE', 'STRAWBERRY'
    ],
    countries: [
        'JAPAN', 'MALAYSIA', 'BRAZIL', 'SPAIN', 'ITALY', 'EGYPT', 'CHILE', 
        'PERU', 'FRANCE', 'CANADA', 'MEXICO', 'TURKEY', 'POLAND', 'SWEDEN', 
        'GREECE', 'NORWAY', 'GERMANY', 'AUSTRALIA', 'ARGENTINA', 'PORTUGAL'
    ]
};

/* Game state variables */
let playerName = "Player";
let currentCategory = "";
let stagesData = [];
let currentStageIndex = 0;
let score = 0;
let lives = 5;

let currentWord = "";
let scrambledArray = [];
let answerSlots = [];

let timerInterval;
let timeLeft = 20;

/* Carousel logic */
let currentCarouselSlide = 0;

function initCarousel() {
    const track = document.getElementById('carouselTrack');
    if (!track) return; // Only run if carousel element exists on current page

    const slides = track.querySelectorAll('.carousel-slide');
    const totalSlides = slides.length;

    // Change image every 3.5 sec
    setInterval(() => {
        currentCarouselSlide++;
        if (currentCarouselSlide >= totalSlides) {
            currentCarouselSlide = 0;
        }
        track.style.transform = `translateX(-${currentCarouselSlide * 100}%)`;
    }, 3500);
}

// Start carousel and pre-fill name when page loads
document.addEventListener('DOMContentLoaded', () => {
    initCarousel();
    updateNavProfile(); // <-- Update nav bar on every page
    
    // Pre-fill name on home page if returning from another page
    const nameInput = document.getElementById('playerName');
    if (nameInput) {
        const savedName = sessionStorage.getItem('wordGamePlayerName');
        if (savedName && savedName !== 'Player') {
            nameInput.value = savedName; 
        }
    }
});

/* Page logic: index.html & category.html */
function showCategorySelect() {
    const nameInput = document.getElementById('playerName');
    if (nameInput) {
        sessionStorage.setItem('wordGamePlayerName', nameInput.value.trim() || 'Player');
    }
    window.location.href = 'category.html';
}

function startGame(category) {
    sessionStorage.setItem('wordGameCategory', category);
    window.location.href = 'game.html';
}

/* Page logic: game.html */
function checkGameInit() {
    currentCategory = sessionStorage.getItem('wordGameCategory');
    playerName = sessionStorage.getItem('wordGamePlayerName') || 'Player';

    // Redirect to home if accessed directly without category selection
    if (!currentCategory) {
        window.location.href = 'index.html';
        return;
    }
    
    initGamePlay();
}

function shuffleArray(array) {
    let arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
}

function initGamePlay() {
    score = 0;
    lives = 5;
    currentStageIndex = 0;
    stagesData = shuffleArray(gameData[currentCategory]);
    loadStage();
}

function loadStage() {
    if (lives <= 0) {
        handleGameOver(false);
        return;
    }
    if (currentStageIndex >= stagesData.length) {
        handleGameOver(true);
        return;
    }

    currentWord = stagesData[currentStageIndex];
    
    let letters = currentWord.split('');
    do {
        letters = shuffleArray(letters);
    } while (letters.join('') === currentWord && currentWord.length > 1);

    scrambledArray = letters.map((char, index) => ({
        char: char,
        originalIndex: index,
        used: false
    }));

    answerSlots = new Array(currentWord.length).fill(null);
    updateUI();
    startTimer();
}

function updateUI() {
    document.getElementById('ui-stage').textContent = `${currentStageIndex + 1}/20`;
    document.getElementById('ui-score').textContent = score;
    
    const livesContainer = document.getElementById('ui-lives');
    livesContainer.innerHTML = '';
    for(let i=0; i<5; i++) {
        livesContainer.innerHTML += i < lives ? '❤️' : '🤍';
    }

    // Image render logic
    const imgContainer = document.getElementById('ui-image');
    let folderName = currentCategory;
    if (currentCategory === 'countries') folderName = 'flags';

    imgContainer.innerHTML = `<img src="images/${folderName}/${currentWord.toLowerCase()}.jpg" alt="${currentWord}">`;

    const lettersContainer = document.getElementById('ui-letters');
    lettersContainer.innerHTML = '';
    scrambledArray.forEach((item, index) => {
        const btn = document.createElement('button');
        btn.className = `letter-btn ${item.used ? 'hidden' : ''}`;
        btn.textContent = item.char;
        btn.onclick = () => selectLetter(index);
        lettersContainer.appendChild(btn);
    });

    const slotsContainer = document.getElementById('ui-slots');
    slotsContainer.innerHTML = '';
    for(let i=0; i<answerSlots.length; i++) {
        const slotIndex = answerSlots[i];
        const slotDiv = document.createElement('div');
        slotDiv.className = `slot ${slotIndex !== null ? 'filled' : ''}`;
        
        if (slotIndex !== null) {
            slotDiv.textContent = scrambledArray[slotIndex].char;
            slotDiv.onclick = () => deselectLetter(i);
        }
        slotsContainer.appendChild(slotDiv);
    }
}

function selectLetter(scrambledIndex) {
    if (scrambledArray[scrambledIndex].used) return;
    const emptyIndex = answerSlots.indexOf(null);
    if (emptyIndex !== -1) {
        answerSlots[emptyIndex] = scrambledIndex;
        scrambledArray[scrambledIndex].used = true;
        updateUI();

        if (answerSlots.indexOf(null) === -1) {
            checkAnswer();
        }
    }
}

function deselectLetter(slotIndex) {
    const scrambledIndex = answerSlots[slotIndex];
    if (scrambledIndex !== null) {
        scrambledArray[scrambledIndex].used = false;
        answerSlots[slotIndex] = null;
        updateUI();
    }
}

function startTimer() {
    clearInterval(timerInterval);
    timeLeft = 20;
    const bar = document.getElementById('ui-timer-bar');
    bar.style.transition = 'none';
    bar.style.width = '100%';
    bar.style.backgroundColor = 'var(--success)';
    
    document.getElementById('ui-timer-text').textContent = timeLeft;
    setTimeout(() => { bar.style.transition = 'width 1s linear, background-color 0.3s'; }, 50);

    timerInterval = setInterval(() => {
        timeLeft--;
        document.getElementById('ui-timer-text').textContent = timeLeft;
        const percentage = (timeLeft / 20) * 100;
        bar.style.width = percentage + '%';

        if(percentage < 50) bar.style.backgroundColor = 'var(--warning)';
        if(percentage < 25) bar.style.backgroundColor = 'var(--danger)';

        if (timeLeft <= 0) {
            clearInterval(timerInterval);
            handleTimeOut();
        }
    }, 1000);
}

function checkAnswer() {
    clearInterval(timerInterval);
    const userWord = answerSlots.map(index => scrambledArray[index].char).join('');
    
    if (userWord === currentWord) {
        score += 5;
        speakWord(currentWord, true); // Voice API Trigger: Correct Answer
        showStageResult("Correct!", "You earned 5 points.", "success");
    } else {
        lives--;
        speakWord(currentWord, false); // Voice API Trigger: Wrong Answer
        showStageResult("Wrong!", `Incorrect answer. You lost a life.`, "error", currentWord);
    }
}

function handleTimeOut() {
    lives--;
    speakWord(currentWord, false); // Voice API Trigger: Time Out
    showStageResult("Time's Up!", "You didn't finish in time. You lost a life.", "error", currentWord);
}

function showStageResult(title, msg, type, correctAnswer = null) {
    const popup = document.getElementById('resultPopup');
    popup.className = `popup ${type}`;
    document.getElementById('resultTitle').textContent = title;
    document.getElementById('resultMessage').textContent = msg;
    document.getElementById('resultButtons').style.display = 'none';
    
    const correctDisplay = document.getElementById('correctAnswerDisplay');
    if (correctDisplay) {
        if (correctAnswer) {
            correctDisplay.style.display = 'block';
            correctDisplay.textContent = `Answer: ${correctAnswer}`;
        } else {
            correctDisplay.style.display = 'none';
        }
    }
    
    const overlay = document.getElementById('resultOverlay');
    overlay.classList.add('active');

    // Give player 3.5 sec to read the correct answer or 2 seconds if they got it right
    const delay = correctAnswer ? 3500 : 2000;

    setTimeout(() => {
        overlay.classList.remove('active');
        currentStageIndex++;
        loadStage();
    }, delay);
}

function handleGameOver(isWin) {
    const popup = document.getElementById('resultPopup');
    document.getElementById('resultButtons').style.display = 'block';
    
    if (isWin) {
        popup.className = 'popup success';
        document.getElementById('resultTitle').textContent = "Run Cleared!";
        document.getElementById('resultMessage').textContent = `Congratulations! You survived all 20 stages. Total Score: ${score}`;
        saveScore();
    } else {
        popup.className = 'popup error';
        document.getElementById('resultTitle').textContent = "Game Over";
        document.getElementById('resultMessage').textContent = `You lost all 5 lives! Total Score: ${score}`;
    }
    
    document.getElementById('resultOverlay').classList.add('active');
}

function retryCategory() {
    document.getElementById('resultOverlay').classList.remove('active');
    initGamePlay();
}

function promptQuit() {
    clearInterval(timerInterval);
    document.getElementById('quitOverlay').classList.add('active');
}

function cancelQuit() {
    document.getElementById('quitOverlay').classList.remove('active');
    
    // Resume timer
    timerInterval = setInterval(() => {
        timeLeft--;
        document.getElementById('ui-timer-text').textContent = timeLeft;
        const bar = document.getElementById('ui-timer-bar');
        const percentage = (timeLeft / 20) * 100;
        bar.style.width = percentage + '%';
        if(percentage < 50) bar.style.backgroundColor = 'var(--warning)';
        if(percentage < 25) bar.style.backgroundColor = 'var(--danger)';

        if (timeLeft <= 0) {
            clearInterval(timerInterval);
            handleTimeOut();
            document.getElementById('quitOverlay').classList.remove('active');
        }
    }, 1000);
}

function confirmQuit() {
    window.location.href = 'index.html';
}

/* Page logic: score.html (Leaderboard) */
function saveScore() {
    if (score === 0) return;
    
    let leaderboard = JSON.parse(localStorage.getItem('wordScrambleLeaderboard') || '[]');
    
    leaderboard.push({
        name: playerName,
        score: score,
        category: currentCategory.charAt(0).toUpperCase() + currentCategory.slice(1),
        date: new Date().toLocaleDateString()
    });

    leaderboard.sort((a, b) => b.score - a.score);
    leaderboard = leaderboard.slice(0, 10);
    localStorage.setItem('wordScrambleLeaderboard', JSON.stringify(leaderboard));
}

function loadLeaderboard() {
    const tbody = document.getElementById('leaderboard-body');
    if (!tbody) return;

    tbody.innerHTML = '';
    let leaderboard = JSON.parse(localStorage.getItem('wordScrambleLeaderboard') || '[]');
    
    if (leaderboard.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;">No high scores yet! Be the first!</td></tr>';
        return;
    }

    leaderboard.forEach((entry, index) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>#${index + 1}</td>
            <td><strong>${entry.name}</strong></td>
            <td>${entry.category}</td>
            <td style="color:var(--primary); font-weight:bold;">${entry.score} pts</td>
        `;
        tbody.appendChild(tr);
    });
}

/* User profile logic */
function updateNavProfile() {
    const container = document.getElementById('user-nav-container');
    if (!container) return;

    const savedName = sessionStorage.getItem('wordGamePlayerName');
    
    // Only show if a name exists and not default anonymous player
    if (savedName && savedName !== 'Player') {
        container.innerHTML = `
            <div class="user-nav">
                <a href="profile.html" class="user-avatar" title="View Profile">
                    👤 <span>${savedName}</span>
                </a>
                <a href="#" onclick="logoutUser()">Log Out</a>
            </div>
        `;
    } else {
        container.innerHTML = ''; // Keep it empty if there isn't anyone logged in
    }
}

function logoutUser() {
    // Clear session memory & go back to Home page
    sessionStorage.removeItem('wordGamePlayerName');
    sessionStorage.removeItem('wordGameCategory');
    window.location.href = 'index.html';
}

function loadProfileScores() {
    updateNavProfile(); // Make nav updated
    
    const tbody = document.getElementById('profile-body');
    const playerNameDisplay = document.getElementById('profile-player-name');
    if (!tbody) return;

    const savedName = sessionStorage.getItem('wordGamePlayerName');
    
    if (!savedName || savedName === 'Player') {
        playerNameDisplay.textContent = "Guest Player";
        tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;">You need to log in to see your history!</td></tr>';
        return;
    }

    playerNameDisplay.textContent = savedName + "'s";
    
    let leaderboard = JSON.parse(localStorage.getItem('wordScrambleLeaderboard') || '[]');
    
    // Filter leaderboard to only show runs matching this player's name
    let userScores = leaderboard.filter(entry => entry.name === savedName);
    
    if (userScores.length === 0) {
        tbody.innerHTML = '<tr><td colspan="4" style="text-align:center;">No completed runs yet. Go play!</td></tr>';
        return;
    }

    // Sort player's history highest score first
    userScores.sort((a, b) => b.score - a.score);

    userScores.forEach((entry, index) => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>#${index + 1}</td>
            <td>${entry.category}</td>
            <td style="color:var(--primary); font-weight:bold;">${entry.score} pts</td>
            <td>${entry.date}</td>
        `;
        tbody.appendChild(tr);
    });
}

// Voice API
function speakWord(word, isCorrect) {
    if ('speechSynthesis' in window) {
        // Cancel any currently playing speech
        window.speechSynthesis.cancel();

        // Decide what the voice should say based on whether they won or lost
        let textToSpeak = isCorrect ? `Correct! ${word}` : `Wrong! The answer was ${word}`;
        
        let speech = new SpeechSynthesisUtterance(textToSpeak);
        
        speech.volume = 1;     // Volume (0 to 1)
        speech.rate = 1;       // Speed of speech (0.1 to 10)
        speech.pitch = 1.2;    // Pitch (0 to 2)
        speech.lang = 'en-US'; // Set language to ENG
        
        window.speechSynthesis.speak(speech);
    } else {
        console.log("Voice feature is not supported in this browser.");
    }
}