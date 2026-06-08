import { useEffect, useRef, useCallback, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Play,
  Pause,
  RotateCcw,
  RefreshCw,
  ChevronLeft,
  Volume2,
} from "lucide-react";
import { Playlist } from "@/data/playlists";
import { WaveformVisualizer } from "@/components/WaveformVisualizer";

type PlaybackState = "idle" | "pre-pause" | "speaking" | "shadow-pause" | "paused" | "complete" | "listen-through";
type Speed = 0.75 | 1 | 1.25;

interface PlayerScreenProps {
  playlist: Playlist;
  onBack: () => void;
}

const STORAGE_KEY = (id: string) => `french-shadow-progress-${id}`;

export function PlayerScreen({ playlist, onBack }: PlayerScreenProps) {
  const [currentPhrase, setCurrentPhrase] = useState(0);
  const [playbackState, setPlaybackState] = useState<PlaybackState>("idle");
  const [speed, setSpeed] = useState<Speed>(1);
  const [showCompletion, setShowCompletion] = useState(false);
  const [listenThroughDone, setListenThroughDone] = useState(false);

  // Is this a conversation-style playlist (has speaker property)?
  const isConversation = playlist.phrases.some((p) => p.speaker !== undefined);

  const synthRef = useRef<SpeechSynthesis | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stateRef = useRef<PlaybackState>("idle");
  const phraseIndexRef = useRef(0);
  const speedRef = useRef<Speed>(1);
  const isPausedRef = useRef(false);
  const listenThroughDoneRef = useRef(false);

  useEffect(() => {
    synthRef.current = window.speechSynthesis;
    const saved = localStorage.getItem(STORAGE_KEY(playlist.id));
    if (saved) {
      const idx = parseInt(saved, 10);
      if (!isNaN(idx) && idx < playlist.phrases.length) {
        setCurrentPhrase(idx);
        phraseIndexRef.current = idx;
      }
    }
    return () => {
      clearTimeouts();
      synthRef.current?.cancel();
    };
  }, [playlist.id, playlist.phrases.length]);

  const clearTimeouts = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
  };

  const updateState = (s: PlaybackState) => {
    stateRef.current = s;
    setPlaybackState(s);
  };

  // Pick a French voice based on gender preference
  const getFrenchVoice = (speaker?: "female" | "male") => {
    const synth = synthRef.current!;
    const voices = synth.getVoices();
    const frVoices = voices.filter((v) => v.lang.startsWith("fr"));
    if (!frVoices.length) return voices.find((v) => v.lang.startsWith("fr")) ?? null;

    if (speaker === "male") {
      return (
        frVoices.find((v) =>
          v.name.toLowerCase().includes("thomas") ||
          v.name.toLowerCase().includes("male") ||
          v.name.toLowerCase().includes("homme")
        ) ?? frVoices[frVoices.length - 1]
      );
    }
    // default = female
    return (
      frVoices.find((v) =>
        v.name.toLowerCase().includes("female") ||
        v.name.toLowerCase().includes("femme") ||
        v.name.toLowerCase().includes("amélie") ||
        v.name.toLowerCase().includes("amelie") ||
        v.name.toLowerCase().includes("virginie") ||
        v.name.toLowerCase().includes("audrey") ||
        !v.name.toLowerCase().includes("thomas")
      ) ?? frVoices[0]
    );
  };

  // Listen-through: play all phrases back-to-back with no shadow pauses
  const speakListenThrough = useCallback(
    (index: number) => {
      if (isPausedRef.current) return;
      if (index >= playlist.phrases.length) {
        // Done with listen-through — transition to shadow mode
        listenThroughDoneRef.current = true;
        setListenThroughDone(true);
        phraseIndexRef.current = 0;
        setCurrentPhrase(0);
        updateState("idle");
        return;
      }

      phraseIndexRef.current = index;
      setCurrentPhrase(index);
      updateState("listen-through");

      const synth = synthRef.current!;
      synth.cancel();

      const phrase = playlist.phrases[index];
      const utterance = new SpeechSynthesisUtterance(phrase.text);
      utterance.lang = "fr-FR";
      utterance.rate = speedRef.current;
      utterance.pitch = phrase.speaker === "male" ? 0.85 : 1.1;
      utterance.volume = 1;

      const voice = getFrenchVoice(phrase.speaker);
      if (voice) utterance.voice = voice;

      utterance.onend = () => {
        if (isPausedRef.current) return;
        // Short gap between phrases (0.8s)
        timeoutRef.current = setTimeout(() => {
          if (isPausedRef.current) return;
          speakListenThrough(index + 1);
        }, 800);
      };
      utterance.onerror = () => {
        if (isPausedRef.current) return;
        timeoutRef.current = setTimeout(() => {
          if (isPausedRef.current) return;
          speakListenThrough(index + 1);
        }, 800);
      };

      synth.speak(utterance);
    },
    [playlist]
  );

  const speakPhrase = useCallback(
    (index: number) => {
      if (isPausedRef.current) return;
      if (index >= playlist.phrases.length) {
        updateState("complete");
        setShowCompletion(true);
        localStorage.removeItem(STORAGE_KEY(playlist.id));
        return;
      }

      phraseIndexRef.current = index;
      setCurrentPhrase(index);
      localStorage.setItem(STORAGE_KEY(playlist.id), String(index));

      // 2s pre-phrase pause
      updateState("pre-pause");
      timeoutRef.current = setTimeout(() => {
        if (isPausedRef.current) return;
        // Speak phrase
        updateState("speaking");
        const synth = synthRef.current!;
        synth.cancel();

        const phrase = playlist.phrases[index];
        const utterance = new SpeechSynthesisUtterance(phrase.text);
        utterance.lang = "fr-FR";
        utterance.rate = speedRef.current;
        utterance.pitch = phrase.speaker === "male" ? 0.85 : 1.1;
        utterance.volume = 1;

        const voice = getFrenchVoice(phrase.speaker);
        if (voice) utterance.voice = voice;

        utterance.onend = () => {
          if (isPausedRef.current) return;
          // 5s shadow pause
          updateState("shadow-pause");
          timeoutRef.current = setTimeout(() => {
            if (isPausedRef.current) return;
            speakPhrase(phraseIndexRef.current + 1);
          }, 5000);
        };

        utterance.onerror = () => {
          if (isPausedRef.current) return;
          updateState("shadow-pause");
          timeoutRef.current = setTimeout(() => {
            if (isPausedRef.current) return;
            speakPhrase(phraseIndexRef.current + 1);
          }, 5000);
        };

        synth.speak(utterance);
      }, 2000);
    },
    [playlist]
  );

  const handlePlayPause = () => {
    if (playbackState === "idle" || playbackState === "complete") {
      isPausedRef.current = false;
      setShowCompletion(false);
      // For conversations: play listen-through first (unless already done)
      if (isConversation && !listenThroughDoneRef.current) {
        phraseIndexRef.current = 0;
        setCurrentPhrase(0);
        speakListenThrough(0);
      } else {
        speakPhrase(phraseIndexRef.current);
      }
    } else if (playbackState === "paused") {
      isPausedRef.current = false;
      updateState("shadow-pause");
      timeoutRef.current = setTimeout(() => {
        if (isPausedRef.current) return;
        speakPhrase(phraseIndexRef.current + 1);
      }, 5000);
    } else {
      // Pause
      isPausedRef.current = true;
      clearTimeouts();
      synthRef.current?.cancel();
      updateState("paused");
    }
  };

  const handleReplay = () => {
    clearTimeouts();
    synthRef.current?.cancel();
    isPausedRef.current = false;
    speakPhrase(phraseIndexRef.current);
  };

  const handleRestart = () => {
    clearTimeouts();
    synthRef.current?.cancel();
    isPausedRef.current = false;
    phraseIndexRef.current = 0;
    setCurrentPhrase(0);
    setShowCompletion(false);
    listenThroughDoneRef.current = false;
    setListenThroughDone(false);
    localStorage.removeItem(STORAGE_KEY(playlist.id));
    updateState("idle");
  };

  const handleSpeedChange = (s: Speed) => {
    speedRef.current = s;
    setSpeed(s);
  };

  const progress =
    playlist.phrases.length > 0
      ? (currentPhrase / playlist.phrases.length) * 100
      : 0;

  const isSpeaking = playbackState === "speaking";
  const isShadowing = playbackState === "shadow-pause";
  const isPrePause = playbackState === "pre-pause";
  const isListenThrough = playbackState === "listen-through";
  const isPlaying = ["pre-pause", "speaking", "shadow-pause", "listen-through"].includes(
    playbackState
  );

  // Show French (and English) text on all playlists
  const showPhraseText = true;
  const currentPhrase_data = playlist.phrases[currentPhrase];
  const currentFrenchText = currentPhrase_data?.text ?? "";
  const currentEnglishText = currentPhrase_data?.englishText ?? "";

  return (
    <div
      className="min-h-screen w-full relative overflow-hidden flex flex-col"
      style={{ backgroundColor: "#FFFFFF" }}
    >
      {/* Fun colourful dots background */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <div className="absolute top-6 right-6 w-20 h-20 rounded-full opacity-15" style={{ backgroundColor: "#FF6B6B" }} />
        <div className="absolute top-32 left-4 w-12 h-12 rounded-full opacity-15" style={{ backgroundColor: "#FFD93D" }} />
        <div className="absolute bottom-40 right-4 w-16 h-16 rounded-full opacity-15" style={{ backgroundColor: "#6BCB77" }} />
        <div className="absolute bottom-20 left-8 w-10 h-10 rounded-full opacity-15" style={{ backgroundColor: "#4D96FF" }} />
        <div className="absolute top-1/2 right-2 w-8 h-8 rounded-full opacity-15" style={{ backgroundColor: "#FF6BCD" }} />
      </div>

      <div className="relative z-10 flex flex-col min-h-screen max-w-md mx-auto w-full px-6">
        {/* Top Nav */}
        <motion.div
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="flex items-center justify-between pt-10 pb-4"
        >
          <button
            onClick={onBack}
            className="flex items-center gap-2 group transition-all duration-200"
          >
            <div
              className="w-9 h-9 rounded-2xl flex items-center justify-center transition-all duration-200 group-hover:scale-110 shadow-sm"
              style={{ backgroundColor: "#F0F0F8", border: "2px solid #E0E0EE" }}
            >
              <ChevronLeft
                className="w-4 h-4"
                style={{ color: "#555577" }}
              />
            </div>
            <span
              className="text-sm font-bold"
              style={{
                color: "#777799",
                fontFamily: "'Plus Jakarta Sans', sans-serif",
              }}
            >
              Playlists
            </span>
          </button>

          {/* Speed toggle */}
          <div
            className="flex items-center gap-1 rounded-full p-1"
            style={{ backgroundColor: "#F0F0F8", border: "2px solid #E0E0EE" }}
          >
            {([0.75, 1, 1.25] as Speed[]).map((s) => (
              <button
                key={s}
                onClick={() => handleSpeedChange(s)}
                className="px-3 py-1 rounded-full text-xs font-bold transition-all duration-200"
                style={{
                  fontFamily: "'Plus Jakarta Sans', sans-serif",
                  backgroundColor: speed === s ? "#4D96FF" : "transparent",
                  color: speed === s ? "#fff" : "#777799",
                }}
              >
                {s}x
              </button>
            ))}
          </div>
        </motion.div>

        {/* Title */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="mt-6 mb-2"
        >
          <p
            className="text-xs font-bold tracking-widest uppercase mb-2"
            style={{
              color: "#FF6B6B",
              fontFamily: "'Plus Jakarta Sans', sans-serif",
            }}
          >
            🎵 Now Playing
          </p>
          <h1
            className="text-3xl font-black leading-tight"
            style={{
              color: "#1A1A2E",
              fontFamily: "'Plus Jakarta Sans', sans-serif",
            }}
          >
            {playlist.title}
          </h1>
        </motion.div>

        {/* Listen-through banner for conversations */}
        <AnimatePresence>
          {isConversation && !listenThroughDone && playbackState === "idle" && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.4 }}
              className="mt-3 rounded-2xl px-4 py-3 text-center"
              style={{
                backgroundColor: "#F0FFF4",
                border: "2px solid #86EFAC",
              }}
            >
              <p className="text-sm font-bold" style={{ color: "#22C55E", fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                📻 Écoutez d'abord la conversation complète
              </p>
              <p className="text-xs mt-1" style={{ color: "#86EFAC", fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                Then you'll practice phrase by phrase
              </p>
            </motion.div>
          )}
          {isConversation && listenThroughDone && playbackState === "idle" && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.4 }}
              className="mt-3 rounded-2xl px-6 py-4 text-center w-full"
              style={{
                backgroundColor: "#1877F2",
                border: "none",
              }}
            >
              <p className="text-xl font-bold" style={{ color: "#FFFFFF", fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                🗣️ Shadow Mode — À vous !
              </p>
              <p className="text-sm mt-2" style={{ color: "#FFFFFF", fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                Repeat each phrase after you hear it, or try to say the phrase that would come next in the conversation
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Phrase Counter */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="mt-5"
        >
          <div className="flex items-center justify-between mb-3">
            <span
              className="text-sm font-bold px-3 py-1 rounded-full"
              style={{
                color: "#4D96FF",
                backgroundColor: "#EEF4FF",
                fontFamily: "'Plus Jakarta Sans', sans-serif",
              }}
            >
              Phrase {currentPhrase + 1} / {playlist.phrases.length}
            </span>
            <AnimatePresence mode="wait">
              {isListenThrough && (
                <motion.span
                  key="listen-through"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  className="text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1"
                  style={{
                    backgroundColor: "#F0FFF4",
                    color: "#22C55E",
                    border: "2px solid #86EFAC",
                    fontFamily: "'Plus Jakarta Sans', sans-serif",
                  }}
                >
                  📻 Listening…
                </motion.span>
              )}
              {isPrePause && (
                <motion.span
                  key="pre-pause"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  className="text-xs font-bold px-3 py-1 rounded-full"
                  style={{
                    backgroundColor: "#FFF8E1",
                    color: "#F59E0B",
                    border: "2px solid #FDE68A",
                    fontFamily: "'Plus Jakarta Sans', sans-serif",
                  }}
                >
                  👂 Listening…
                </motion.span>
              )}
              {isSpeaking && (
                <motion.span
                  key="speaking"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  className="text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1"
                  style={{
                    backgroundColor: "#EEF4FF",
                    color: "#4D96FF",
                    border: "2px solid #BDD3FF",
                    fontFamily: "'Plus Jakarta Sans', sans-serif",
                  }}
                >
                  <Volume2 className="w-3 h-3" /> 🇫🇷 French
                </motion.span>
              )}
              {isShadowing && (
                <motion.span
                  key="shadowing"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  className="text-xs font-bold px-3 py-1 rounded-full"
                  style={{
                    backgroundColor: "#FFF0F3",
                    color: "#FF6B6B",
                    border: "2px solid #FFB3C1",
                    fontFamily: "'Plus Jakarta Sans', sans-serif",
                  }}
                >
                  🗣️ Your turn!
                </motion.span>
              )}
            </AnimatePresence>
          </div>
          {/* Progress bar */}
          <div
            className="w-full h-3 rounded-full overflow-hidden"
            style={{ backgroundColor: "#F0F0F8" }}
          >
            <motion.div
              className="h-full rounded-full"
              style={{ backgroundColor: "#6BCB77" }}
              initial={{ width: `${progress}%` }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.5, ease: "easeOut" }}
            />
          </div>
        </motion.div>

        {/* Waveform */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="mt-8 flex justify-center"
        >
          <WaveformVisualizer isPlaying={isSpeaking || isListenThrough} />
        </motion.div>

        {/* Phrase Text Display — Multi-Category French only */}
        {showPhraseText && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.35 }}
            className="mt-6 mx-2"
          >
            <AnimatePresence mode="wait">
              {(isSpeaking || isShadowing || isListenThrough) && currentFrenchText ? (
                <motion.div
                  key={currentPhrase + "-text"}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.35 }}
                  className="rounded-2xl px-6 py-4 text-center shadow-sm"
                  style={{
                    backgroundColor: isShadowing ? "#FFF0F3" : isListenThrough ? "#F0FFF4" : "#EEF4FF",
                    border: `2px solid ${isShadowing ? "#FFB3C1" : isListenThrough ? "#86EFAC" : "#BDD3FF"}`,
                  }}
                >
                  {/* Speaker label for conversations */}
                  {isConversation && currentPhrase_data?.speaker && (
                    <p
                      className="text-xs font-bold uppercase tracking-widest mb-2"
                      style={{
                        color: currentPhrase_data.speaker === "male" ? "#6366F1" : "#EC4899",
                        fontFamily: "'Plus Jakarta Sans', sans-serif",
                      }}
                    >
                      {currentPhrase_data.speaker === "male" ? "🧑 Domenique" : "👩 Sascha"}
                    </p>
                  )}
                  <p
                    className="text-2xl font-bold leading-snug"
                    style={{
                      color: isShadowing ? "#FF6B6B" : isListenThrough ? "#22C55E" : "#4D96FF",
                      fontFamily: "'Fraunces', serif",
                      letterSpacing: "0.01em",
                    }}
                  >
                    {currentFrenchText}
                  </p>
                  {currentEnglishText && (
                    <p
                      className="text-lg font-medium mt-2"
                      style={{
                        color: isShadowing ? "#FFB3C1" : isListenThrough ? "#86EFAC" : "#BDD3FF",
                        fontFamily: "'Plus Jakarta Sans', sans-serif",
                      }}
                    >
                      {currentEnglishText}
                    </p>
                  )}
                  <p
                    className="text-xs font-semibold mt-3 uppercase tracking-widest"
                    style={{
                      color: isShadowing ? "#FFB3C1" : isListenThrough ? "#86EFAC" : "#BDD3FF",
                      fontFamily: "'Plus Jakarta Sans', sans-serif",
                    }}
                  >
                    {isShadowing ? "🗣️ Répétez !" : isListenThrough ? "📻 Écoutez la conversation" : "👂 Écoutez"}
                  </p>
                </motion.div>
              ) : (
                <motion.div
                  key="placeholder"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 0.4 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.3 }}
                  className="rounded-2xl px-6 py-4 text-center"
                  style={{
                    backgroundColor: "#F0F0F8",
                    border: "2px solid #E0E0EE",
                  }}
                >
                  <p
                    className="text-sm font-medium"
                    style={{
                      color: "#AAAACC",
                      fontFamily: "'Plus Jakarta Sans', sans-serif",
                    }}
                  >
                    {playbackState === "idle" ? "Appuyez sur Play pour commencer" : "…"}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}

        {/* Main Play Button */}
        <motion.div
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.35, type: "spring", stiffness: 200 }}
          className="flex-1 flex items-center justify-center py-10"
        >
          <div className="relative flex items-center justify-center">
            {/* Shadow pulse ring during shadowing */}
            {isShadowing && (
              <>
                <motion.div
                  className="absolute rounded-full"
                  style={{
                    width: 168,
                    height: 168,
                    border: "3px solid #FF6B6B",
                    opacity: 0.6,
                  }}
                  animate={{ scale: [1, 1.18, 1], opacity: [0.6, 0.15, 0.6] }}
                  transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
                />
                <motion.div
                  className="absolute rounded-full"
                  style={{
                    width: 192,
                    height: 192,
                    border: "2px solid #FF6B6B",
                    opacity: 0.3,
                  }}
                  animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.05, 0.3] }}
                  transition={{
                    duration: 1.5,
                    repeat: Infinity,
                    ease: "easeInOut",
                    delay: 0.2,
                  }}
                />
              </>
            )}

            {/* Pre-pause subtle ring */}
            {isPrePause && (
              <motion.div
                className="absolute rounded-full"
                style={{
                  width: 164,
                  height: 164,
                  border: "3px solid #FFD93D",
                  opacity: 0.5,
                }}
                animate={{ opacity: [0.5, 0.1, 0.5] }}
                transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
              />
            )}

            {/* Play button */}
            <motion.button
              whileTap={{ scale: 0.94 }}
              onClick={handlePlayPause}
              className="relative w-36 h-36 rounded-full flex items-center justify-center transition-all duration-300"
              style={{
                backgroundColor: isShadowing ? "#FF6B6B" : isPrePause ? "#FFD93D" : isSpeaking ? "#4D96FF" : isListenThrough ? "#22C55E" : "#6BCB77",
                boxShadow: "0 8px 32px rgba(0,0,0,0.15), 0 2px 8px rgba(0,0,0,0.1)",
              }}
            >
              {playbackState === "paused" || playbackState === "idle" || playbackState === "complete" ? (
                <Play
                  className="w-14 h-14 text-white"
                  style={{ transform: "translateX(4px)" }}
                />
              ) : (
                <Pause className="w-14 h-14 text-white" />
              )}
            </motion.button>
          </div>
        </motion.div>

        {/* Controls */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.45 }}
          className="flex items-center justify-center gap-8 pb-12"
        >
          {/* Restart */}
          <button
            onClick={handleRestart}
            className="flex flex-col items-center gap-2 group"
          >
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center transition-all duration-200 group-hover:scale-110 shadow-sm"
              style={{ backgroundColor: "#FFF0F3", border: "2px solid #FFB3C1" }}
            >
              <RotateCcw
                className="w-6 h-6"
                style={{ color: "#FF6B6B" }}
              />
            </div>
            <span
              className="text-xs font-bold"
              style={{
                color: "#FF6B6B",
                fontFamily: "'Plus Jakarta Sans', sans-serif",
              }}
            >
              Restart
            </span>
          </button>

          {/* Spacer */}
          <div className="w-36" />

          {/* Replay */}
          <button
            onClick={handleReplay}
            className="flex flex-col items-center gap-2 group"
          >
            <div
              className="w-14 h-14 rounded-2xl flex items-center justify-center transition-all duration-200 group-hover:scale-110 shadow-sm"
              style={{ backgroundColor: "#EEF4FF", border: "2px solid #BDD3FF" }}
            >
              <RefreshCw
                className="w-6 h-6"
                style={{ color: "#4D96FF" }}
              />
            </div>
            <span
              className="text-xs font-bold"
              style={{
                color: "#4D96FF",
                fontFamily: "'Plus Jakarta Sans', sans-serif",
              }}
            >
              Replay
            </span>
          </button>
        </motion.div>
      </div>

      {/* Completion Overlay */}
      <AnimatePresence>
        {showCompletion && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-20 flex items-center justify-center"
            style={{ backgroundColor: "rgba(255, 255, 255, 0.97)" }}
          >
            <motion.div
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.6, type: "spring", stiffness: 200 }}
              className="flex flex-col items-center gap-6 px-8 text-center"
            >
              {/* Radial bloom */}
              <div className="relative flex items-center justify-center mb-2">
                <motion.div
                  className="absolute w-40 h-40 rounded-full"
                  style={{ backgroundColor: "rgba(109, 203, 119, 0.2)" }}
                  animate={{ scale: [1, 1.4, 1], opacity: [0.6, 0, 0.6] }}
                  transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
                />
                <motion.div
                  className="w-28 h-28 rounded-full flex items-center justify-center"
                  style={{ backgroundColor: "#6BCB77", boxShadow: "0 8px 32px rgba(109, 203, 119, 0.4)" }}
                  animate={{ scale: [1, 1.05, 1] }}
                  transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
                >
                  <span className="text-5xl">🎉</span>
                </motion.div>
              </div>

              <h2
                className="text-5xl font-black"
                style={{
                  color: "#1A1A2E",
                  fontFamily: "'Plus Jakarta Sans', sans-serif",
                }}
              >
                Bravo ! 🌟
              </h2>
              <p
                className="text-xl font-bold"
                style={{
                  color: "#555577",
                  fontFamily: "'Plus Jakarta Sans', sans-serif",
                }}
              >
                Vous avez terminé.
              </p>
              <p
                className="text-sm font-medium"
                style={{
                  color: "#AAAACC",
                  fontFamily: "'Plus Jakarta Sans', sans-serif",
                }}
              >
                {playlist.phrases.length} phrases completed! 🎊
              </p>

              <div className="flex gap-3 mt-4">
                <button
                  onClick={handleRestart}
                  className="px-7 py-3 rounded-2xl font-bold text-sm transition-all duration-200 hover:scale-105 shadow-md"
                  style={{
                    backgroundColor: "#6BCB77",
                    color: "#fff",
                    fontFamily: "'Plus Jakarta Sans', sans-serif",
                  }}
                >
                  Recommencer 🔄
                </button>
                <button
                  onClick={onBack}
                  className="px-7 py-3 rounded-2xl font-bold text-sm transition-all duration-200 hover:scale-105 shadow-sm"
                  style={{
                    backgroundColor: "#F0F0F8",
                    color: "#555577",
                    border: "2px solid #E0E0EE",
                    fontFamily: "'Plus Jakarta Sans', sans-serif",
                  }}
                >
                  Playlists
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
