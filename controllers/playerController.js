const { db } = require('../database/db');

// POST /api/players/login
async function loginOrCreatePlayer(req, res) {
  try {
    const { username, avatar = '🚀' } = req.body;
    if (!username || !username.trim()) {
      return res.status(400).json({ success: false, error: 'Username is required' });
    }

    const cleanName = username.trim().slice(0, 20);
    let player = await db.getAsync('SELECT * FROM players WHERE LOWER(username) = LOWER(?)', [cleanName]);

    if (!player) {
      const result = await db.runAsync(
        'INSERT INTO players (username, avatar) VALUES (?, ?)',
        [cleanName, avatar]
      );
      player = await db.getAsync('SELECT * FROM players WHERE id = ?', [result.lastID]);
    } else if (avatar && player.avatar !== avatar) {
      await db.runAsync('UPDATE players SET avatar = ? WHERE id = ?', [avatar, player.id]);
      player.avatar = avatar;
    }

    const history = await db.allAsync(
      'SELECT category_name, difficulty, score, correct_count, total_questions, is_daily, played_at FROM scores WHERE player_id = ? ORDER BY played_at DESC LIMIT 5',
      [player.id]
    );

    res.json({ success: true, player, history });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

// POST /api/players/score
async function submitScore(req, res) {
  try {
    const {
      playerId,
      categoryName,
      difficulty,
      score,
      correctCount,
      totalQuestions,
      bestStreak = 0,
      isDaily = false
    } = req.body;

    if (!playerId) {
      return res.status(400).json({ success: false, error: 'Player ID is required' });
    }

    await db.runAsync(
      `INSERT INTO scores (player_id, category_name, difficulty, score, correct_count, total_questions, is_daily)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [playerId, categoryName, difficulty, score, correctCount, totalQuestions, isDaily ? 1 : 0]
    );

    await db.runAsync(
      `UPDATE players
       SET total_score = total_score + ?,
           games_played = games_played + 1,
           best_streak = MAX(best_streak, ?)
       WHERE id = ?`,
      [score, bestStreak, playerId]
    );

    if (isDaily) {
      const today = new Date().toISOString().split('T')[0];
      await db.runAsync(
        `INSERT OR IGNORE INTO daily_completions (player_id, challenge_date, score)
         VALUES (?, ?, ?)`,
        [playerId, today, score]
      );
    }

    const updatedPlayer = await db.getAsync('SELECT * FROM players WHERE id = ?', [playerId]);
    res.json({ success: true, player: updatedPlayer });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

// GET /api/players/leaderboard
async function getLeaderboard(req, res) {
  try {
    const topPlayers = await db.allAsync(`
      SELECT id, username, avatar, total_score, games_played, best_streak
      FROM players
      ORDER BY total_score DESC, best_streak DESC
      LIMIT 15
    `);

    const recentHighScores = await db.allAsync(`
      SELECT s.score, s.category_name, s.difficulty, s.is_daily, s.played_at, p.username, p.avatar
      FROM scores s
      JOIN players p ON s.player_id = p.id
      ORDER BY s.score DESC
      LIMIT 10
    `);

    res.json({ success: true, topPlayers, recentHighScores });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

module.exports = {
  loginOrCreatePlayer,
  submitScore,
  getLeaderboard
};