const express = require('express');
const axios = require('axios');
const { authenticate, requireRole } = require('../middleware/auth');
const { audioUpload } = require('../middleware/upload');

const router = express.Router();
const AI_SERVICE_URL = process.env.AI_SERVICE_URL || 'http://localhost:8001';

// POST /api/ai/ingredients/standardize (Seller)
router.post('/ingredients/standardize', authenticate, requireRole('seller'), async (req, res) => {
  const { transcript, language = 'auto' } = req.body;
  if (!transcript || !transcript.trim()) {
    return res.status(400).json({ error: 'Ingredient speech transcript is required.' });
  }
  try {
    const response = await axios.post(
      `${AI_SERVICE_URL}/ai/ingredients/standardize`,
      { transcript: transcript.trim(), language },
      { timeout: 30000 }
    );
    res.json(response.data);
  } catch (err) {
    console.error('AI ingredient standardization error:', err.message);
    const status = err.response?.status || 503;
    res.status(status).json({
      error: err.response?.data?.detail || 'AI ingredient standardization service is unavailable. Please check that the Python AI service is running on port 8001.',
    });
  }
});

// POST /api/ai/stt/transcribe (Seller fallback speech-to-text using faster-whisper)
router.post('/stt/transcribe', authenticate, requireRole('seller'), audioUpload.single('audio'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'Audio recording file is required.' });
  }
  try {
    const formData = new FormData();
    const blob = new Blob([req.file.buffer], { type: req.file.mimetype || 'audio/webm' });
    formData.append('audio', blob, req.file.originalname || 'recording.webm');
    if (req.body.language) {
      formData.append('language', req.body.language);
    }

    const fetchRes = await fetch(`${AI_SERVICE_URL}/ai/stt/transcribe`, {
      method: 'POST',
      body: formData,
    });
    const data = await fetchRes.json();
    if (!fetchRes.ok) {
      return res.status(fetchRes.status).json({ error: data.detail || 'Transcription failed.' });
    }
    res.json(data);
  } catch (err) {
    console.error('AI STT error:', err.message);
    res.status(503).json({
      error: 'Fallback speech-to-text service is unavailable. Ensure the Python AI service is running.',
    });
  }
});

// POST /api/ai/buyer/discover (Public Buyer AI Product Discovery Assistant)
router.post('/buyer/discover', async (req, res) => {
  const { query: userQuery, history = [] } = req.body;
  if (!userQuery || !userQuery.trim()) {
    return res.status(400).json({ error: 'Please enter a question or search query.' });
  }
  try {
    const response = await axios.post(
      `${AI_SERVICE_URL}/ai/buyer/discover`,
      { query: userQuery.trim(), history },
      { timeout: 30000 }
    );
    res.json(response.data);
  } catch (err) {
    console.error('AI buyer discovery error:', err.message);
    res.status(503).json({
      error: 'AI shopping assistant is currently unavailable. Please try normal search or ensure the AI service is running.',
    });
  }
});

// POST /api/ai/seller/assistant (Seller-only Business Assistant)
router.post('/seller/assistant', authenticate, requireRole('seller'), async (req, res) => {
  const { prompt, taskType = 'general', productContext = null } = req.body;
  if (!prompt || !prompt.trim()) {
    return res.status(400).json({ error: 'Please enter a question or request for your business assistant.' });
  }
  try {
    const response = await axios.post(
      `${AI_SERVICE_URL}/ai/seller/assistant`,
      {
        seller_id: req.user.seller_id,
        prompt: prompt.trim(),
        task_type: taskType,
        product_context: productContext,
      },
      { timeout: 30000 }
    );
    res.json(response.data);
  } catch (err) {
    console.error('AI seller assistant error:', err.message);
    res.status(503).json({
      error: 'AI business assistant is currently unavailable. Please ensure the AI service is running.',
    });
  }
});

module.exports = router;
