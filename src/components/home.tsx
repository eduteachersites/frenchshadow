import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Navbar, NavCategory } from "@/components/Navbar";
import { PlaylistBrowser } from "@/components/PlaylistBrowser";
import { PlayerScreen } from "@/components/PlayerScreen";
import { playlists, Playlist } from "@/data/playlists";

function Home() {
  const [category, setCategory] = useState<NavCategory>("home");
  const [selectedPlaylist, setSelectedPlaylist] = useState<Playlist | null>(null);

  function handleCategoryChange(cat: NavCategory) {
    setCategory(cat);
    setSelectedPlaylist(null);
  }

  const categoryConfig: Record<
    NavCategory,
    { folderIds?: string[]; heading: string; subtitle: string }
  > = {
    home: {
      folderIds: undefined,
      heading: "Playlists 🎵",
      subtitle:
        "Choose a playlist and start practising your French! Listen carefully, then repeat. ✨",
    },
    shadowing: {
      folderIds: ["french-for-french-teachers", "multi-category-french"],
      heading: "Shadowing 🎙️",
      subtitle:
        "Listen to each phrase, then repeat it aloud. Pure audio immersion — no text needed.",
    },
    conversations: {
      folderIds: ["conversations"],
      heading: "French Conversations 💬",
      subtitle:
        "Beginner French conversations with dual speakers. Listen first, then practice with pauses.",
    },
  };

  const config = categoryConfig[category];

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: "#FFFFFF" }}>
      <Navbar activeCategory={category} onCategoryChange={handleCategoryChange} />
      <div className="flex-1 flex flex-col">
        <AnimatePresence mode="wait">
          {!selectedPlaylist ? (
            <motion.div
              key={`browser-${category}`}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.35, ease: "easeInOut" }}
            >
              <div className="p-6">
                <PlaylistBrowser
                  playlists={playlists}
                  onSelect={(p) => setSelectedPlaylist(p)}
                  folderIds={config.folderIds}
                  heading={config.heading}
                  subtitle={config.subtitle}
                />
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="player"
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              transition={{ duration: 0.35, ease: "easeInOut" }}
            >
              <div className="p-6">
                <PlayerScreen
                  playlist={selectedPlaylist}
                  onBack={() => setSelectedPlaylist(null)}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default Home;
