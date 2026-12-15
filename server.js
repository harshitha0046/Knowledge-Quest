const express = require('express');
const cors = require('cors');
const path = require('path');
const { initDatabase } = require('./database/db');
const { seedDatabase } = require('./database/seed');
const quizRoutes = require('./routes/quizRoutes');
const playerRoutes = require('./routes/playerRoutes');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// API Routes
app.use('/api/quiz', quizRoutes);
app.use('/api/players', playerRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', game: 'Knowledge Quest' });
});

async function startServer() {
  try {
    await initDatabase();
    await seedDatabase();
    app.listen(PORT, () => {
      console.log(`=================================================`);
      console.log(`🚀 KNOWLEDGE QUEST running at http://localhost:${PORT}`);
      console.log(`=================================================`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();