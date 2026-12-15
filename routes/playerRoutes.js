const express = require('express');
const router = express.Router();
const {
  loginOrCreatePlayer,
  submitScore,
  getLeaderboard
} = require('../controllers/playerController');

router.post('/login', loginOrCreatePlayer);
router.post('/score', submitScore);
router.get('/leaderboard', getLeaderboard);

module.exports = router;