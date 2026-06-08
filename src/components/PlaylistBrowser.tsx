import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { BookOpen, ChevronRight, ChevronLeft, Mic, FolderOpen } from "lucide-react";
import { Playlist, PlaylistFolder, playlistFolders } from "@/data/playlists";

interface PlaylistBrowserProps {
  playlists: Playlist[];
  onSelect: (playlist: Playlist) => void;
  /** If provided, only show folders matching these IDs */
  folderIds?: string[];
  /** Optional heading override */
  heading?: string;
  /** Optional subtitle override */
  subtitle?: string;
}

const difficultyColors: Record<string, string> = {
  Débutant: "bg-green-100 text-green-700 border-2 border-green-300",
  Intermédiaire: "bg-yellow-100 text-yellow-700 border-2 border-yellow-300",
  Avancé: "bg-pink-100 text-pink-700 border-2 border-pink-300",
};

export function PlaylistBrowser({ onSelect, folderIds, heading, subtitle }: PlaylistBrowserProps) {
  const [openFolder, setOpenFolder] = useState<PlaylistFolder | null>(null);

  const visibleFolders = folderIds
    ? playlistFolders.filter((f) => folderIds.includes(f.id))
    : playlistFolders;

  return (
    <div
      className="min-h-screen w-full relative overflow-hidden"
      style={{ backgroundColor: "#FFFFFF" }}
    >
      {/* Fun colourful dots background */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <div className="absolute top-8 left-8 w-16 h-16 rounded-full opacity-20" style={{ backgroundColor: "#FF6B6B" }} />
        <div className="absolute top-24 right-12 w-10 h-10 rounded-full opacity-25" style={{ backgroundColor: "#FFD93D" }} />
        <div className="absolute top-40 left-1/3 w-8 h-8 rounded-full opacity-20" style={{ backgroundColor: "#6BCB77" }} />
        <div className="absolute bottom-32 right-8 w-14 h-14 rounded-full opacity-20" style={{ backgroundColor: "#4D96FF" }} />
        <div className="absolute bottom-16 left-16 w-12 h-12 rounded-full opacity-20" style={{ backgroundColor: "#FF6BCD" }} />
        <div className="absolute top-60 right-1/4 w-6 h-6 rounded-full opacity-25" style={{ backgroundColor: "#FF9F43" }} />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-6 py-12">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="mb-10"
        >
          <div className="flex items-center gap-3 mb-4">
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center shadow-md"
              style={{ backgroundColor: "#FF6B6B" }}
            >
              <Mic className="w-6 h-6 text-white" />
            </div>
            <span
              className="text-sm font-bold tracking-widest uppercase"
              style={{
                color: "#FF6B6B",
                fontFamily: "'Plus Jakarta Sans', sans-serif",
              }}
            >
              🇫🇷 Shadowing Practice
            </span>
          </div>
          <h1
            className="text-5xl font-black leading-tight mb-3"
            style={{
              color: "#1A1A2E",
              fontFamily: "'Fraunces', serif",
            }}
          >
            {heading ?? "Playlists 🎵"}
          </h1>
          <p
            className="text-base leading-relaxed font-medium"
            style={{
              color: "#555577",
              fontFamily: "'Plus Jakarta Sans', sans-serif",
            }}
          >
            {subtitle ?? "Choose a playlist and start practising your French! Listen carefully, then repeat. ✨"}
          </p>
        </motion.div>

        {/* Folder / Playlist view */}
        <AnimatePresence mode="wait">
          {!openFolder ? (
            <motion.div
              key="categories"
              initial={{ opacity: 0, x: 0 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -30 }}
              transition={{ duration: 0.35 }}
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {visibleFolders.map((folder, index) => (
                <motion.button
                  key={folder.id}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: 0.2 + index * 0.1 }}
                  whileHover={{ scale: 1.02, y: -2 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setOpenFolder(folder)}
                  className="text-left rounded-3xl overflow-hidden group transition-all duration-300 h-full flex flex-col"
                  style={{
                    border: "3px solid #E8E8F0",
                    boxShadow: "0 6px 24px rgba(0,0,0,0.08), 0 2px 8px rgba(0,0,0,0.05)",
                  }}
                >
                  {/* Thumbnail */}
                  <div className="relative w-full bg-gray-100 overflow-hidden" style={{ aspectRatio: "16/9" }}>
                    <img
                      src={folder.thumbnail}
                      alt={folder.name}
                      className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-105"
                    />
                    <div
                      className="absolute inset-0"
                      style={{
                        background:
                          "linear-gradient(to bottom, rgba(0,0,0,0) 40%, rgba(0,0,0,0.45) 100%)",
                      }}
                    />
                    <div className="absolute bottom-3 left-4 flex items-center gap-2">
                      <FolderOpen className="w-4 h-4 text-white opacity-90" />
                      <span
                        className="text-xs font-bold text-white opacity-90 uppercase tracking-widest"
                        style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                      >
                        {folder.playlists.length} {folder.id === "conversations" ? "conversation" : "playlist"}{folder.playlists.length !== 1 ? "s" : ""}
                      </span>
                    </div>
                  </div>

                  {/* Folder info */}
                  <div
                    className="flex items-center justify-between gap-4 px-6 py-5"
                    style={{ backgroundColor: "#FFFFFF" }}
                  >
                    <div>
                      <h2
                        className="text-xl font-black leading-tight"
                        style={{
                          color: "#1A1A2E",
                          fontFamily: "'Plus Jakarta Sans', sans-serif",
                        }}
                      >
                        {folder.name}
                      </h2>
                      <p
                        className="text-sm font-medium mt-1"
                        style={{
                          color: "#777799",
                          fontFamily: "'Plus Jakarta Sans', sans-serif",
                        }}
                      >
                        Tap to browse playlists
                      </p>
                    </div>
                    <div
                      className="flex-shrink-0 w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-300 group-hover:scale-110 shadow-md"
                      style={{ backgroundColor: "#FFD93D" }}
                    >
                      <ChevronRight className="w-6 h-6" style={{ color: "#1A1A2E" }} />
                    </div>
                  </div>
                </motion.button>
              ))}

              {/* Footer note */}
              <motion.p
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.6, delay: 0.6 }}
                className="text-center text-sm mt-10 font-medium"
                style={{
                  color: "#AAAACC",
                  fontFamily: "'Plus Jakarta Sans', sans-serif",
                }}
              >
                🌟 More playlists coming soon!
              </motion.p>
            </motion.div>
          ) : (
            <motion.div
              key="playlist-list"
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 30 }}
              transition={{ duration: 0.35 }}
            >
              {/* Back to folders */}
              <button
                onClick={() => setOpenFolder(null)}
                className="flex items-center gap-2 mb-6 group"
              >
                <div
                  className="w-9 h-9 rounded-2xl flex items-center justify-center transition-all duration-200 group-hover:scale-110 shadow-sm"
                  style={{ backgroundColor: "#F0F0F8", border: "2px solid #E0E0EE" }}
                >
                  <ChevronLeft className="w-4 h-4" style={{ color: "#555577" }} />
                </div>
                <span
                  className="text-sm font-bold"
                  style={{
                    color: "#777799",
                    fontFamily: "'Plus Jakarta Sans', sans-serif",
                  }}
                >
                  All Folders
                </span>
              </button>

              {/* Folder header with mini thumbnail */}
              <div className="flex items-center gap-3 mb-6">
                <div
                  className="w-10 h-10 rounded-xl overflow-hidden flex-shrink-0"
                  style={{ border: "2px solid #E8E8F0" }}
                >
                  <img
                    src={openFolder.thumbnail}
                    alt={openFolder.name}
                    className="w-full h-full object-contain"
                  />
                </div>
                <h2
                  className="text-2xl font-black leading-tight"
                  style={{
                    color: "#1A1A2E",
                    fontFamily: "'Plus Jakarta Sans', sans-serif",
                  }}
                >
                  {openFolder.name}
                </h2>
              </div>

              {/* Playlist items - 3 column grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {openFolder.playlists.map((playlist, index) => (
                  <motion.button
                    key={playlist.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: index * 0.08 }}
                    whileHover={{ scale: 1.02, y: -2 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => onSelect(playlist)}
                    className="text-left rounded-3xl p-6 group transition-all duration-300 h-full flex flex-col"
                    style={{
                      backgroundColor: "#FFFFFF",
                      border: "3px solid #E8E8F0",
                      boxShadow: "0 6px 24px rgba(0,0,0,0.08), 0 2px 8px rgba(0,0,0,0.05)",
                    }}
                  >
                    <div className="flex items-start justify-between gap-4 flex-1 flex-col">
                      <div className="w-full">
                        <div className="flex items-center gap-3 mb-3">
                          <span
                            className={`text-xs font-bold px-3 py-1 rounded-full ${difficultyColors[playlist.difficulty]}`}
                            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
                          >
                            {playlist.difficulty}
                          </span>
                        </div>
                        <h3
                          className="text-lg font-black mb-2 leading-tight"
                          style={{
                            color: "#1A1A2E",
                            fontFamily: "'Plus Jakarta Sans', sans-serif",
                          }}
                        >
                          {playlist.title}
                        </h3>
                        <p
                          className="text-sm leading-relaxed mb-4 font-medium"
                          style={{
                            color: "#777799",
                            fontFamily: "'Plus Jakarta Sans', sans-serif",
                          }}
                        >
                          {playlist.description}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 w-full">
                        <BookOpen className="w-4 h-4 flex-shrink-0" style={{ color: "#4D96FF" }} />
                        <span
                          className="text-sm font-bold"
                          style={{
                            color: "#4D96FF",
                            fontFamily: "'Plus Jakarta Sans', sans-serif",
                          }}
                        >
                          {playlist.phraseCount} phrases
                        </span>
                      </div>
                    </div>
                    <div
                      className="flex-shrink-0 w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-300 group-hover:scale-110 shadow-md self-end mt-4"
                      style={{ backgroundColor: "#FFD93D" }}
                    >
                      <ChevronRight className="w-6 h-6" style={{ color: "#1A1A2E" }} />
                    </div>
                  </motion.button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
