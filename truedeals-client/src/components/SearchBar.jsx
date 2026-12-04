import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, Mic, MicOff, Search, X } from 'lucide-react';
import toast from 'react-hot-toast';
import { api } from '../lib/api.js';
import { formatINR } from '../lib/format.js';

// Recording works in every modern browser, including Brave, because it only uses the microphone.
// The server turns the recording into text, so no browser speech service is needed.
const canRecord =
  typeof window !== 'undefined' &&
  !!navigator.mediaDevices?.getUserMedia &&
  typeof window.MediaRecorder !== 'undefined';

const RECORD_SECONDS = 6;

function micErrorMessage(err) {
  if (err?.name === 'NotAllowedError' || err?.name === 'SecurityError') {
    return 'Microphone access is blocked. Click the lock icon in the address bar, allow the microphone, and try again.';
  }
  if (err?.name === 'NotFoundError') return 'No microphone was found. Check that one is connected.';
  return 'Could not start the microphone. Please try again.';
}

export default function SearchBar({ value, onChange, suggestions = [] }) {
  const [focused, setFocused] = useState(false);
  const [micState, setMicState] = useState('idle'); // idle | listening | processing
  const recorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const blurTimerRef = useRef(null);

  useEffect(
    () => () => {
      clearTimeout(timerRef.current);
      clearTimeout(blurTimerRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
    },
    []
  );

  function releaseMicrophone() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  }

  async function sendRecording(blob, type) {
    const fd = new FormData();
    fd.append('audio', blob, `speech.${type.includes('mp4') ? 'mp4' : 'webm'}`);
    try {
      const data = await api('/voice/transcribe', { method: 'POST', formData: fd });
      if (data.text) onChange(data.text);
      else toast.error('Nothing was heard. Please try again.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setMicState('idle');
    }
  }

  function finishRecording(type) {
    releaseMicrophone();
    const blob = new Blob(chunksRef.current, { type });
    chunksRef.current = [];
    if (blob.size < 1000) {
      setMicState('idle');
      toast.error('Nothing was heard. Please speak and try again.');
      return;
    }
    setMicState('processing');
    sendRecording(blob, type);
  }

  async function startRecording() {
    let stream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      toast.error(micErrorMessage(err));
      return;
    }

    streamRef.current = stream;
    const mimeType = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'].find((t) =>
      window.MediaRecorder.isTypeSupported(t)
    );
    const recorder = new window.MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    const type = recorder.mimeType || mimeType || 'audio/webm';

    chunksRef.current = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };
    recorder.onstop = () => finishRecording(type);

    recorderRef.current = recorder;
    recorder.start();
    setMicState('listening');
    timerRef.current = setTimeout(stopRecording, RECORD_SECONDS * 1000);
  }

  function stopRecording() {
    clearTimeout(timerRef.current);
    if (recorderRef.current?.state === 'recording') recorderRef.current.stop();
  }

  function toggleMic() {
    if (micState === 'listening') stopRecording();
    else if (micState === 'idle') startRecording();
  }

  const showSuggestions = focused && value.trim() && suggestions.length > 0;

  return (
    <div className="relative">
      <div className="flex items-center gap-2 rounded-full border border-neutral-300 bg-white px-4 py-2 focus-within:border-blue-500">
        <Search size={18} className="flex-shrink-0 text-neutral-500" aria-hidden="true" />
        <input
          type="search"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => {
            blurTimerRef.current = setTimeout(() => setFocused(false), 150);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setFocused(false);
          }}
          placeholder={micState === 'listening' ? 'Listening… speak now' : 'Search for products, brands and more'}
          aria-label="Search products"
          autoComplete="off"
          className="min-w-0 flex-1 bg-transparent text-sm text-neutral-900 placeholder-neutral-500 focus:outline-none"
        />
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            aria-label="Clear search"
            className="flex-shrink-0 text-neutral-500 hover:text-neutral-900"
          >
            <X size={16} />
          </button>
        )}
        {canRecord && (
          <button
            type="button"
            onClick={toggleMic}
            disabled={micState === 'processing'}
            aria-label={micState === 'listening' ? 'Stop recording' : 'Search by voice'}
            className={`flex-shrink-0 rounded-full p-1.5 transition disabled:opacity-60 ${
              micState === 'listening'
                ? 'animate-pulse bg-red-100 text-red-600'
                : 'text-neutral-600 hover:bg-neutral-100'
            }`}
          >
            {micState === 'processing' ? (
              <Loader2 size={18} className="animate-spin" />
            ) : micState === 'listening' ? (
              <MicOff size={18} />
            ) : (
              <Mic size={18} />
            )}
          </button>
        )}
      </div>

      {showSuggestions && (
        <ul className="absolute left-0 right-0 top-full z-30 mt-2 max-h-96 overflow-y-auto rounded-xl border border-neutral-200 bg-white shadow-lg">
          {suggestions.map((p) => (
            <li key={p._id}>
              <Link
                to={`/product/${p._id}`}
                onClick={() => setFocused(false)}
                className="flex items-center gap-3 px-4 py-2.5 hover:bg-neutral-50"
              >
                <img src={p.imageUrl} alt="" className="h-10 w-10 flex-shrink-0 rounded object-cover" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-neutral-900">{p.name}</span>
                  <span className="block truncate text-xs text-neutral-500">{p.category}</span>
                </span>
                <span className="flex-shrink-0 text-sm font-medium text-neutral-900">{formatINR(p.price)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
