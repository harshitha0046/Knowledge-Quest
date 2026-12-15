const { db } = require('../database/db');

// GET /api/quiz/categories
async function getCategories(req, res) {
  try {
    const categories = await db.allAsync(`
      SELECT c.id, c.name, c.icon, c.description, COUNT(q.id) AS question_count
      FROM categories c
      LEFT JOIN questions q ON c.id = q.category_id
      GROUP BY c.id
      ORDER BY c.id ASC
    `);
    res.json({ success: true, categories });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

// GET /api/quiz/questions?categoryId=1&difficulty=Easy&limit=5
async function getQuestions(req, res) {
  try {
    const { categoryId, difficulty, limit = 5 } = req.query;
    let query = `
      SELECT q.id, q.category_id, c.name AS category_name, q.difficulty, q.question_text, q.options_json
      FROM questions q
      JOIN categories c ON q.category_id = c.id
      WHERE 1=1
    `;
    const params = [];

    if (categoryId && categoryId !== 'all') {
      query += ' AND q.category_id = ?';
      params.push(Number(categoryId));
    }

    if (difficulty && ['Easy', 'Medium', 'Hard'].includes(difficulty)) {
      query += ' AND q.difficulty = ?';
      params.push(difficulty);
    }

    query += ' ORDER BY RANDOM() LIMIT ?';
    params.push(Number(limit));

    let rows = await db.allAsync(query, params);

    // Fallback: if specific category+difficulty has fewer questions than requested, pull additional from same category
    if (rows.length < Number(limit) && categoryId && categoryId !== 'all') {
      const existingIds = rows.map((r) => r.id);
      const placeholders = existingIds.length ? `AND q.id NOT IN (${existingIds.map(() => '?').join(',')})` : '';
      const fallbackRows = await db.allAsync(
        `SELECT q.id, q.category_id, c.name AS category_name, q.difficulty, q.question_text, q.options_json
         FROM questions q
         JOIN categories c ON q.category_id = c.id
         WHERE q.category_id = ? ${placeholders}
         ORDER BY RANDOM() LIMIT ?`,
        [Number(categoryId), ...existingIds, Number(limit) - rows.length]
      );
      rows = [...rows, ...fallbackRows];
    }

    const sanitizedQuestions = rows.map((row) => ({
      id: row.id,
      categoryId: row.category_id,
      categoryName: row.category_name,
      difficulty: row.difficulty,
      question: row.question_text,
      options: JSON.parse(row.options_json)
    }));

    res.json({ success: true, questions: sanitizedQuestions });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

// POST /api/quiz/verify
async function verifyAnswer(req, res) {
  try {
    const { questionId, selectedOptionIndex, timeRemaining = 0, streak = 0 } = req.body;

    const question = await db.getAsync('SELECT * FROM questions WHERE id = ?', [questionId]);
    if (!question) {
      return res.status(404).json({ success: false, error: 'Question not found' });
    }

    const isCorrect = Number(selectedOptionIndex) === question.correct_index;

    // Points logic: Base points by difficulty + speed bonus + streak bonus
    const baseMap = { Easy: 100, Medium: 150, Hard: 200 };
    const basePoints = baseMap[question.difficulty] || 100;
    const speedBonus = isCorrect ? Math.round(Number(timeRemaining) * 5) : 0;
    const streakBonus = isCorrect ? Math.min(streak * 25, 100) : 0;
    const pointsEarned = isCorrect ? basePoints + speedBonus + streakBonus : 0;

    res.json({
      success: true,
      isCorrect,
      correctIndex: question.correct_index,
      fact: question.fact,
      pointsEarned,
      breakdown: { basePoints: isCorrect ? basePoints : 0, speedBonus, streakBonus }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

// GET /api/quiz/daily?playerId=1
async function getDailyChallenge(req, res) {
  try {
    const today = new Date().toISOString().split('T')[0];
    const { playerId } = req.query;

    let completedToday = false;
    let previousScore = null;

    if (playerId) {
      const record = await db.getAsync(
        'SELECT * FROM daily_completions WHERE player_id = ? AND challenge_date = ?',
        [Number(playerId), today]
      );
      if (record) {
        completedToday = true;
        previousScore = record.score;
      }
    }

    // Deterministic daily selection using date seed
    const allQuestions = await db.allAsync(`
      SELECT q.id, q.category_id, c.name AS category_name, q.difficulty, q.question_text, q.options_json
      FROM questions q
      JOIN categories c ON q.category_id = c.id
      ORDER BY q.id ASC
    `);

    const dateNumeric = today.split('-').reduce((acc, val) => acc + Number(val), 0);
    const dailySet = [];
    for (let i = 0; i < Math.min(5, allQuestions.length); i++) {
      const idx = (dateNumeric * 7 + i * 11) % allQuestions.length;
      const item = allQuestions[idx];
      if (!dailySet.find((q) => q.id === item.id)) {
        dailySet.push({
          id: item.id,
          categoryId: item.category_id,
          categoryName: item.category_name,
          difficulty: item.difficulty,
          question: item.question_text,
          options: JSON.parse(item.options_json)
        });
      }
    }

    res.json({
      success: true,
      date: today,
      completedToday,
      previousScore,
      questions: dailySet
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

module.exports = {
  getCategories,
  getQuestions,
  verifyAnswer,
  getDailyChallenge
};