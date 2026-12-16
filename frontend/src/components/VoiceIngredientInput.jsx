import React, { useState, useRef, useEffect } from 'react';
import { Mic, Square, Sparkles, Plus, Trash2, AlertTriangle, CheckCircle2, Volume2 } from 'lucide-react';
import api from '../api/client';

export default function VoiceIngredientInput({
  ingredients,
  setIngredients,
  confirmed,
  setConfirmed,
}) {
  const [speechEngine, setSpeechEngine] = useState('whisper');
  const [speechLang, setSpeechLang] = useState('auto');
  const [recording, setRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [transcript, setTranscript] = useState('');
  const [processing, setProcessing] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');
  const [manualName, setManualName] = useState('');

  const recognitionRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const streamRef = useRef(null);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  const clearTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setElapsedSec(0);
  };

  const stopRecording = () => {
    setRecording(false);
    clearTimer();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  const transcribeWithWhisper = async (chunks, mimeType) => {
    setProcessing(true);
    setStatusMsg('Transcribing voice recording with Whisper AI...');
    try {
      const blob = new Blob(chunks, { type: mimeType || 'audio/webm' });
      const fd = new FormData();
      fd.append('audio', blob, 'ingredients.webm');
      fd.append('language', speechLang);

      const { data } = await api.post('/ai/stt/transcribe', fd, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (data.transcript && data.transcript.trim()) {
        setTranscript(data.transcript.trim());
        setStatusMsg(`Whisper (${data.detected_language || 'auto'}) recognized speech. Standardizing ingredients...`);
        await runStandardization(data.transcript.trim());
      } else {
        setError('Whisper could not detect clear speech. Please speak closer to the mic or type ingredients below.');
        setStatusMsg('');
        setProcessing(false);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Whisper speech transcription failed.');
      setStatusMsg('');
      setProcessing(false);
    }
  };

  const startRecording = async () => {
    setError('');
    setStatusMsg('');
    setConfirmed(false);

    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
    } catch {
      setError('Microphone permission denied. Please allow microphone access or type/add ingredients manually below.');
      return;
    }

    setRecording(true);
    setElapsedSec(0);
    timerRef.current = setInterval(() => setElapsedSec((s) => s + 1), 1000);
    setStatusMsg(
      speechEngine === 'whisper'
        ? 'Recording audio for Whisper AI... Speak your pickle ingredients, then click Stop Recording.'
        : 'Listening with Browser Speech... Speak your pickle ingredients clearly.'
    );

    chunksRef.current = [];
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    let browserTranscript = '';

    const preferredMime = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
      ? 'audio/webm;codecs=opus'
      : 'audio/webm';

    try {
      const mr = new MediaRecorder(stream, { mimeType: preferredMime });
      mediaRecorderRef.current = mr;
      mr.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      mr.onstop = async () => {
        if (chunksRef.current.length === 0) return;
        if (speechEngine === 'whisper' || !browserTranscript.trim()) {
          await transcribeWithWhisper(chunksRef.current, preferredMime);
        }
      };
      mr.start();
    } catch {
      if (speechEngine === 'whisper') {
        setError('Audio recording is not supported in this browser.');
        stopRecording();
        return;
      }
    }

    if (speechEngine === 'browser' && SpeechRecognition) {
      const rec = new SpeechRecognition();
      recognitionRef.current = rec;
      rec.lang = speechLang === 'auto' ? 'en-IN' : speechLang;
      rec.continuous = true;
      rec.interimResults = true;

      rec.onresult = (event) => {
        let finalStr = '';
        for (let i = 0; i < event.results.length; i++) {
          finalStr += event.results[i][0].transcript + ' ';
        }
        browserTranscript = finalStr.trim();
        setTranscript(browserTranscript);
      };

      rec.onend = () => {
        if (browserTranscript.trim()) {
          setRecording(false);
          clearTimer();
          if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
            mediaRecorderRef.current.stop();
          }
          if (streamRef.current) {
            streamRef.current.getTracks().forEach((t) => t.stop());
            streamRef.current = null;
          }
          runStandardization(browserTranscript.trim());
        }
      };

      try {
        rec.start();
      } catch {}
    }
  };

  const runStandardization = async (textToProcess) => {
    const input = (textToProcess ?? transcript).trim();
    if (!input) {
      setError('Please record or enter at least one ingredient before standardizing.');
      return;
    }
    setProcessing(true);
    setError('');
    setStatusMsg('AI RAG pipeline is standardizing your ingredients...');
    setConfirmed(false);

    try {
      const { data } = await api.post('/ai/ingredients/standardize', {
        transcript: input,
        language: speechLang,
      });

      const incoming = (data.ingredients || []).map((it) => ({
        original_input: it.original_input,
        standardized_name: it.standardized_name,
        malayalam_name: it.malayalam_name || '',
        ingredient_id: it.ingredient_id || null,
        category: it.category || 'Ingredient',
        is_uncertain: Boolean(it.is_uncertain),
        match_reason: it.match_reason || '',
      }));

      setIngredients((prev) => [...prev, ...incoming]);
      if (data.uncertain_count > 0) {
        setStatusMsg(
          `Standardized ${incoming.length} ingredient(s). ${data.uncertain_count} item(s) highlighted in amber need your review before confirming.`
        );
      } else {
        setStatusMsg(`Standardized ${incoming.length} ingredient(s)! Please verify and confirm below.`);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to standardize ingredients.');
      setStatusMsg('');
    } finally {
      setProcessing(false);
    }
  };

  const addManualIngredient = () => {
    const val = manualName.trim();
    if (!val) return;
    setConfirmed(false);
    setIngredients((prev) => [
      ...prev,
      {
        original_input: val,
        standardized_name: val,
        malayalam_name: '',
        ingredient_id: null,
        category: 'Manual Entry',
        is_uncertain: false,
      },
    ]);
    setManualName('');
  };

  const updateRow = (idx, field, val) => {
    setConfirmed(false);
    setIngredients((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: val, is_uncertain: field === 'standardized_name' ? false : row.is_uncertain } : row))
    );
  };

  const removeRow = (idx) => {
    setConfirmed(false);
    setIngredients((prev) => prev.filter((_, i) => i !== idx));
  };

  return (
    <div className="bg-cream rounded-3xl border-2 border-sage/30 p-5 sm:p-6 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="font-serif text-xl font-bold text-espresso flex items-center gap-2">
            <Volume2 className="w-5 h-5 text-terracotta" />
            AI Voice-Based Ingredient Entry
          </h3>
          <p className="text-xs text-clay mt-0.5">
            Powered by Whisper AI — speak in Malayalam, English, or Manglish (e.g., "Manga, mulaku podi, uluva, kaduku, nallenna").
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={speechEngine}
            onChange={(e) => setSpeechEngine(e.target.value)}
            disabled={recording}
            className="px-3 py-2 rounded-xl bg-white border border-beige text-xs font-semibold text-espresso"
          >
            <option value="whisper">Whisper AI (Recommended)</option>
            <option value="browser">Browser Speech API</option>
          </select>

          <select
            value={speechLang}
            onChange={(e) => setSpeechLang(e.target.value)}
            disabled={recording}
            className="px-3 py-2 rounded-xl bg-white border border-beige text-xs font-semibold text-espresso"
          >
            <option value="auto">Auto (ML / EN / Manglish)</option>
            <option value="en-IN">English / Manglish (en-IN)</option>
            <option value="ml-IN">Malayalam (ml-IN)</option>
          </select>
        </div>
      </div>

      {/* Prominent Voice Button */}
      <div className="flex flex-wrap items-center gap-3">
        {!recording ? (
          <button
            type="button"
            onClick={startRecording}
            disabled={processing}
            className="px-6 py-3.5 rounded-2xl bg-terracotta hover:bg-terracotta-dark disabled:opacity-50 text-white font-bold text-sm shadow-warm inline-flex items-center gap-2.5 transition"
          >
            <Mic className="w-5 h-5" /> Add Ingredients Using Voice
          </button>
        ) : (
          <button
            type="button"
            onClick={stopRecording}
            className="px-6 py-3.5 rounded-2xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm shadow-warm inline-flex items-center gap-2.5 animate-pulse"
          >
            <Square className="w-4 h-4 fill-white" /> Stop Recording ({elapsedSec}s)
          </button>
        )}

        <button
          type="button"
          onClick={() => setTranscript('Manga, mulaku podi, uluva, kaduku, manjal podi, nallenna')}
          className="px-3.5 py-2 rounded-xl bg-white border border-beige text-xs font-medium text-clay hover:text-espresso"
        >
          Try Manglish Sample
        </button>
      </div>

      {/* Recognized Transcript Box (Editable) */}
      <div className="space-y-2">
        <label className="block text-xs font-semibold text-clay">
          Recognized Voice Transcript (Editable — you can also type Manglish/Malayalam/English directly):
        </label>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            placeholder="Spoken ingredients will appear here..."
            className="flex-1 px-4 py-2.5 rounded-xl bg-white border border-beige text-sm"
          />
          <button
            type="button"
            onClick={() => runStandardization()}
            disabled={processing || !transcript.trim()}
            className="px-5 py-2.5 rounded-xl bg-sage hover:bg-sage-dark disabled:opacity-50 text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
          >
            <Sparkles className="w-4 h-4" /> {processing ? 'Processing...' : 'Standardize with AI'}
          </button>
        </div>
      </div>

      {statusMsg && (
        <div className="p-3 rounded-xl bg-sage-light/70 border border-sage/30 text-xs text-sage-dark font-medium">
          {statusMsg}
        </div>
      )}
      {error && (
        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
          {error}
        </div>
      )}

      {/* Manual Add Row */}
      <div className="flex gap-2">
        <input
          type="text"
          value={manualName}
          onChange={(e) => setManualName(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addManualIngredient(); } }}
          placeholder="Or add an ingredient manually (e.g., Curry Leaves)"
          className="flex-1 px-3.5 py-2 rounded-xl bg-white border border-beige text-sm"
        />
        <button
          type="button"
          onClick={addManualIngredient}
          className="px-4 py-2 rounded-xl bg-white border border-beige hover:border-sage text-espresso text-xs font-semibold inline-flex items-center gap-1"
        >
          <Plus className="w-4 h-4" /> Add Manual
        </button>
      </div>

      {/* Verification Table */}
      {ingredients.length > 0 && (
        <div className="bg-white rounded-2xl border border-beige overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-beige/60 text-clay font-semibold">
                <tr>
                  <th className="px-4 py-2.5">Original Spoken / Entered</th>
                  <th className="px-4 py-2.5">Standardized Ingredient</th>
                  <th className="px-4 py-2.5">Malayalam</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-3 py-2.5 text-right">Remove</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-beige">
                {ingredients.map((row, idx) => (
                  <tr key={idx} className={row.is_uncertain ? 'bg-amber-50/70' : ''}>
                    <td className="px-4 py-2.5 text-clay font-medium">{row.original_input}</td>
                    <td className="px-4 py-2.5">
                      <input
                        type="text"
                        value={row.standardized_name}
                        onChange={(e) => updateRow(idx, 'standardized_name', e.target.value)}
                        className="w-full px-2.5 py-1 rounded-lg border border-beige bg-cream/60 text-espresso font-semibold text-xs sm:text-sm"
                      />
                    </td>
                    <td className="px-4 py-2.5 text-clay">
                      <input
                        type="text"
                        value={row.malayalam_name || ''}
                        onChange={(e) => updateRow(idx, 'malayalam_name', e.target.value)}
                        placeholder="—"
                        className="w-28 px-2 py-1 rounded-lg border border-beige/70 bg-transparent text-xs"
                      />
                    </td>
                    <td className="px-4 py-2.5">
                      {row.is_uncertain ? (
                        <span className="inline-flex items-center gap-1 text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full text-[11px] font-semibold">
                          <AlertTriangle className="w-3 h-3" /> Check
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-sage-dark bg-sage-light px-2 py-0.5 rounded-full text-[11px] font-semibold">
                          <CheckCircle2 className="w-3 h-3" /> Ready
                        </span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => removeRow(idx)}
                        className="p-1.5 text-clay hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="p-4 bg-beige/40 border-t border-beige flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <label className="flex items-center gap-2.5 cursor-pointer text-xs sm:text-sm font-semibold text-espresso">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
                className="w-4 h-4 accent-sage"
              />
              I have verified and confirm this exact ingredient list for my pickle recipe.
            </label>
            {confirmed && (
              <span className="text-xs font-bold text-sage-dark inline-flex items-center gap-1">
                <CheckCircle2 className="w-4 h-4" /> Confirmed for Publishing
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
