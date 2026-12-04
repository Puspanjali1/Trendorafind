// Turns a short recording from the browser into text using Groq's Whisper transcription API.
// Works in every browser, because the browser only records audio and the server does the speech work.
const GROQ_URL = 'https://api.groq.com/openai/v1/audio/transcriptions';
const MODEL = 'whisper-large-v3-turbo';

export async function transcribe(req, res) {
  if (!process.env.GROQ_API_KEY) {
    return res.status(503).json({ message: 'Voice search is not set up on the server yet' });
  }
  if (!req.file) {
    return res.status(400).json({ message: 'No audio was received' });
  }

  const ext = req.file.mimetype.includes('mp4') ? 'mp4' : 'webm';
  const form = new FormData();
  form.append('file', new Blob([req.file.buffer], { type: req.file.mimetype }), `speech.${ext}`);
  form.append('model', MODEL);
  form.append('language', 'en');
  form.append('response_format', 'json');

  let response;
  try {
    response = await fetch(GROQ_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.GROQ_API_KEY}` },
      body: form,
    });
  } catch (err) {
    console.error('Transcription request failed:', err.message);
    return res.status(502).json({ message: 'Voice search could not reach its speech service' });
  }

  if (!response.ok) {
    console.error('Transcription rejected:', response.status, await response.text());
    return res.status(502).json({ message: 'Voice search could not understand that. Please try again.' });
  }

  const data = await response.json();
  res.json({ text: (data.text ?? '').trim() });
}
