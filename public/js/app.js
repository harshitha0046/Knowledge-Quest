const state = {
  player: null,
  selectedDifficulty: 'Easy',
  selectedCategory: { id: 'all', name: 'Quick Mix' },
  questions: [],
  currentIndex: 0,
  score: 0,
  correctCount: 0,
  streak: 0,
  maxStreak: 0,
  timerInterval: null,
  timeLeft: 25,
  isDaily: false,
  answeredCurrent: false
};

const TIME_BY_DIFFICULTY = { Easy: 25, Medium: 20, Hard: 15 };

// DOM Elements
const views = {
  dashboard: document.getElementById('dashboardView'),
  quiz: document.getElementById('quizView'),
  results: document.getElementById('resultsView'),
  leaderboard: document.getElementById('leaderboardView')
};

function switchView(target) {
  Object.values(views).forEach((el) => el.classList.add('hidden'));
  views[target].classList.remove('hidden');
}

// Initialize App
async function init() {
  bindEvents();
  await loadSavedOrGuestPlayer();
  await loadCategories();
  await checkDailyStatus();
}

function bindEvents() {
  // Audio toggles
  document.getElementById('toggleSfxBtn').addEventListener('click', (e) => {
    const enabled = window.soundEngine.toggleSfx();
    e.target.textContent = enabled ? '🔊 SFX: ON' : '🔇 SFX: OFF';
    e.target.classList.toggle('active', enabled);
  });

  document.getElementById('toggleMusicBtn').addEventListener('click', (e) => {
    const enabled = window.soundEngine.toggleMusic();
    e.target.textContent = enabled ? '🎵 Music: ON' : '🎵 Music: OFF';
    e.target.classList.toggle('active', enabled);
  });

  // Profile modal
  document.getElementById('playerPill').addEventListener('click', () => {
    window.soundEngine.playClick();
    document.getElementById('usernameInput').value = state.player ? state.player.username : '';
    document.getElementById('profileModal').classList.remove('hidden');
  });

  document.getElementById('closeProfileBtn').addEventListener('click', () => {
    document.getElementById('profileModal').classList.add('hidden');
  });

  document.querySelectorAll('.avatar-opt').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.avatar-opt').forEach((b) => b.classList.remove('selected'));
      btn.classList.add('selected');
    });
  });

  document.getElementById('saveProfileBtn').addEventListener('click', savePlayerProfile);

  // Difficulty selection
  document.querySelectorAll('.diff-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      window.soundEngine.playClick();
      document.querySelectorAll('.diff-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.selectedDifficulty = btn.dataset.diff;
    });
  });

  // Navigation & Game Launchers
  document.getElementById('logoBtn').addEventListener('click', () => {
    stopTimer();
    switchView('dashboard');
  });

  document.getElementById('playAllCategoriesBtn').addEventListener('click', () => {
    startQuiz({ id: 'all', name: 'Quick Mix (All Categories)' }, false);
  });

  document.getElementById('startDailyBtn').addEventListener('click', () => {
    startQuiz({ id: 'daily', name: 'Daily Challenge' }, true);
  });

  document.getElementById('nextQuestionBtn').addEventListener('click', nextQuestion);
  document.getElementById('quitQuizBtn').addEventListener('click', () => {
    stopTimer();
    switchView('dashboard');
  });

  document.getElementById('playAgainBtn').addEventListener('click', () => {
    startQuiz(state.selectedCategory, state.isDaily);
  });

  document.getElementById('backToDashBtn').addEventListener('click', () => switchView('dashboard'));
  document.getElementById('navLeaderboardBtn').addEventListener('click', openLeaderboard);
  document.getElementById('viewLeaderboardFromResBtn').addEventListener('click', openLeaderboard);
  document.getElementById('closeLeaderboardBtn').addEventListener('click', () => switchView('dashboard'));
}

// Player Management
async function loadSavedOrGuestPlayer() {
  const savedName = localStorage.getItem('kq_username') || 'Explorer_' + Math.floor(100 + Math.random() * 900);
  const savedAvatar = localStorage.getItem('kq_avatar') || '🚀';
  await authenticatePlayer(savedName, savedAvatar);
}

async function savePlayerProfile() {
  const username = document.getElementById('usernameInput').value.trim();
  const selectedAvatarEl = document.querySelector('.avatar-opt.selected');
  const avatar = selectedAvatarEl ? selectedAvatarEl.dataset.avatar : '🚀';

  if (!username) return;
  window.soundEngine.playClick();
  await authenticatePlayer(username, avatar);
  document.getElementById('profileModal').classList.add('hidden');
  await checkDailyStatus();
}

async function authenticatePlayer(username, avatar) {
  const res = await fetch('/api/players/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, avatar })
  });
  const data = await res.json();
  if (data.success) {
    state.player = data.player;
    localStorage.setItem('kq_username', data.player.username);
    localStorage.setItem('kq_avatar', data.player.avatar);
    updatePlayerUI();
  }
}

function updatePlayerUI() {
  if (!state.player) return;
  document.getElementById('playerAvatarDisplay').textContent = state.player.avatar;
  document.getElementById('playerNameDisplay').textContent = state.player.username;
  document.getElementById('playerXpDisplay').textContent = `${state.player.total_score} XP`;
  document.getElementById('dashTotalXp').textContent = state.player.total_score;
  document.getElementById('dashGamesPlayed').textContent = state.player.games_played;
  document.getElementById('dashBestStreak').textContent = `${state.player.best_streak}🔥`;
}

// Categories & Daily Challenge
async function loadCategories() {
  const res = await fetch('/api/quiz/categories');
  const data = await res.json();
  if (!data.success) return;

  const grid = document.getElementById('categoriesGrid');
  grid.innerHTML = '';

  data.categories.forEach((cat) => {
    const card = document.createElement('div');
    card.className = 'category-card';
    card.innerHTML = `
      <div>
        <div class="cat-icon">${cat.icon}</div>
        <h4>${cat.name}</h4>
        <p>${cat.description}</p>
      </div>
      <div class="cat-footer">
        <span>${cat.question_count} Questions</span>
        <span>Start Quest →</span>
      </div>
    `;
    card.addEventListener('click', () => startQuiz({ id: cat.id, name: cat.name }, false));
    grid.appendChild(card);
  });
}

async function checkDailyStatus() {
  const playerId = state.player ? state.player.id : '';
  const res = await fetch(`/api/quiz/daily?playerId=${playerId}`);
  const data = await res.json();
  if (!data.success) return;

  document.getElementById('dailyDateLabel').textContent = data.date;
  const btn = document.getElementById('startDailyBtn');
  if (data.completedToday) {
    btn.textContent = `✅ Completed Today (${data.previousScore} pts) — Practice Again`;
  } else {
    btn.textContent = '⚡ Launch Daily Challenge';
  }
}

// Start Quiz Session
async function startQuiz(category, isDaily) {
  window.soundEngine.playClick();
  state.selectedCategory = category;
  state.isDaily = isDaily;
  state.currentIndex = 0;
  state.score = 0;
  state.correctCount = 0;
  state.streak = 0;
  state.maxStreak = 0;

  let url = `/api/quiz/questions?categoryId=${category.id}&difficulty=${state.selectedDifficulty}&limit=5`;
  if (isDaily) {
    url = `/api/quiz/daily?playerId=${state.player ? state.player.id : ''}`;
  }

  const res = await fetch(url);
  const data = await res.json();
  if (!data.success || !data.questions.length) {
    alert('No questions available for this selection yet.');
    return;
  }

  state.questions = data.questions;
  document.getElementById('quizCategoryBadge').textContent = category.name;
  document.getElementById('quizDifficultyBadge').textContent = isDaily ? 'Daily Mix' : state.selectedDifficulty;
  updateHudScore();
  switchView('quiz');
  renderQuestion();
}

function renderQuestion() {
  state.answeredCurrent = false;
  const q = state.questions[state.currentIndex];
  const total = state.questions.length;

  // Progress bar
  const pct = Math.round(((state.currentIndex + 1) / total) * 100);
  document.getElementById('questionCounter').textContent = `Question ${state.currentIndex + 1} of ${total}`;
  document.getElementById('progressPercent').textContent = `${pct}%`;
  document.getElementById('progressFill').style.width = `${pct}%`;

  document.getElementById('questionText').textContent = q.question;
  document.getElementById('factPanel').classList.add('hidden');

  // Randomize option presentation order while tracking original server index
  const indexedOptions = q.options.map((text, originalIndex) => ({ text, originalIndex }));
  for (let i = indexedOptions.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [indexedOptions[i], indexedOptions[j]] = [indexedOptions[j], indexedOptions[i]];
  }

  const optionsContainer = document.getElementById('optionsContainer');
  optionsContainer.innerHTML = '';
  const letters = ['A', 'B', 'C', 'D'];

  indexedOptions.forEach((optObj, idx) => {
    const btn = document.createElement('button');
    btn.className = 'option-btn';
    btn.dataset.originalIndex = optObj.originalIndex;
    btn.innerHTML = `
      <span class="opt-letter">${letters[idx]}</span>
      <span>${optObj.text}</span>
    `;
    btn.addEventListener('click', () => handleAnswerSelection(optObj.originalIndex, btn));
    optionsContainer.appendChild(btn);
  });

  startTimer();
}

function startTimer() {
  stopTimer();
  const baseTime = state.isDaily ? 20 : TIME_BY_DIFFICULTY[state.selectedDifficulty] || 20;
  state.timeLeft = baseTime;

  const timerBox = document.getElementById('timerBox');
  const timerText = document.getElementById('timerText');
  timerBox.classList.remove('danger');
  timerText.textContent = `${state.timeLeft}s`;

  state.timerInterval = setInterval(() => {
    state.timeLeft--;
    timerText.textContent = `${state.timeLeft}s`;

    if (state.timeLeft <= 5 && state.timeLeft > 0) {
      timerBox.classList.add('danger');
      window.soundEngine.playTick();
    }

    if (state.timeLeft <= 0) {
      stopTimer();
      handleAnswerSelection(-1, null); // Time expired
    }
  }, 1000);
}

function stopTimer() {
  if (state.timerInterval) {
    clearInterval(state.timerInterval);
    state.timerInterval = null;
  }
}

async function handleAnswerSelection(selectedOriginalIndex, clickedBtn) {
  if (state.answeredCurrent) return;
  state.answeredCurrent = true;
  stopTimer();

  const q = state.questions[state.currentIndex];
  const res = await fetch('/api/quiz/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      questionId: q.id,
      selectedOptionIndex: selectedOriginalIndex,
      timeRemaining: state.timeLeft,
      streak: state.streak
    })
  });

  const result = await res.json();
  const allOptionBtns = document.querySelectorAll('.option-btn');

  allOptionBtns.forEach((btn) => {
    btn.disabled = true;
    const origIdx = Number(btn.dataset.originalIndex);
    if (origIdx === result.correctIndex) {
      btn.classList.add('correct');
    } else if (btn === clickedBtn && !result.isCorrect) {
      btn.classList.add('wrong');
    }
  });

  const statusBadge = document.getElementById('answerStatusBadge');
  const pointsText = document.getElementById('pointsEarnedText');

  if (result.isCorrect) {
    window.soundEngine.playCorrect();
    const multiplier = state.isDaily ? 2 : 1;
    const earned = result.pointsEarned * multiplier;
    state.score += earned;
    state.correctCount++;
    state.streak++;
    state.maxStreak = Math.max(state.maxStreak, state.streak);

    statusBadge.textContent = state.isDaily ? '✅ CORRECT! (2X DAILY BONUS)' : '✅ CORRECT!';
    statusBadge.className = 'status-pill win';
    pointsText.textContent = `+${earned} PTS`;
  } else {
    window.soundEngine.playWrong();
    state.streak = 0;
    statusBadge.textContent = selectedOriginalIndex === -1 ? '⏰ TIME EXPIRED!' : '❌ INCORRECT';
    statusBadge.className = 'status-pill lose';
    pointsText.textContent = '+0 PTS';
  }

  updateHudScore();

  document.getElementById('factText').textContent = result.fact;
  const nextBtn = document.getElementById('nextQuestionBtn');
  nextBtn.textContent =
    state.currentIndex + 1 >= state.questions.length ? 'Finish Quest & See Results 🏆' : 'Next Question →';
  document.getElementById('factPanel').classList.remove('hidden');
}

function updateHudScore() {
  document.getElementById('liveScore').textContent = state.score;
  document.getElementById('liveStreak').textContent = `${state.streak}🔥`;
}

function nextQuestion() {
  window.soundEngine.playClick();
  state.currentIndex++;
  if (state.currentIndex < state.questions.length) {
    renderQuestion();
  } else {
    finishQuiz();
  }
}

async function finishQuiz() {
  window.soundEngine.playVictory();
  const total = state.questions.length;
  const accuracy = Math.round((state.correctCount / total) * 100);

  document.getElementById('finalScoreVal').textContent = state.score;
  document.getElementById('finalAccuracyVal').textContent = `${accuracy}%`;
  document.getElementById('finalCorrectVal').textContent = `${state.correctCount}/${total}`;
  document.getElementById('finalStreakVal').textContent = `${state.maxStreak}🔥`;
  document.getElementById('resultSubtitle').textContent = `Explorer ${state.player.username} completed ${state.selectedCategory.name}!`;

  switchView('results');

  if (state.player) {
    const res = await fetch('/api/players/score', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        playerId: state.player.id,
        categoryName: state.selectedCategory.name,
        difficulty: state.isDaily ? 'Daily' : state.selectedDifficulty,
        score: state.score,
        correctCount: state.correctCount,
        totalQuestions: total,
        bestStreak: state.maxStreak,
        isDaily: state.isDaily
      })
    });
    const data = await res.json();
    if (data.success) {
      state.player = data.player;
      updatePlayerUI();
      await checkDailyStatus();
    }
  }
}

async function openLeaderboard() {
  window.soundEngine.playClick();
  const res = await fetch('/api/players/leaderboard');
  const data = await res.json();
  if (!data.success) return;

  const topBody = document.getElementById('topPlayersBody');
  topBody.innerHTML = data.topPlayers
    .map(
      (p, idx) => `
      <tr>
        <td>#${idx + 1}</td>
        <td>${p.avatar} <strong>${p.username}</strong></td>
        <td>${p.games_played}</td>
        <td>${p.best_streak}🔥</td>
        <td><strong style="color:#10b981">${p.total_score} XP</strong></td>
      </tr>
    `
    )
    .join('');

  const highBody = document.getElementById('highScoresBody');
  highBody.innerHTML = data.recentHighScores
    .map(
      (s) => `
      <tr>
        <td>${s.avatar} ${s.username}</td>
        <td>${s.category_name}</td>
        <td>${s.difficulty}</td>
        <td><strong style="color:#60a5fa">${s.score}</strong></td>
      </tr>
    `
    )
    .join('');

  switchView('leaderboard');
}

document.addEventListener('DOMContentLoaded', init);