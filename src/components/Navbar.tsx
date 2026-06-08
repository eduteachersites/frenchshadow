export type NavCategory = "home" | "shadowing" | "conversations";

interface NavbarProps {
  activeCategory?: NavCategory;
  onCategoryChange?: (category: NavCategory) => void;
}

export function Navbar({ activeCategory = "home", onCategoryChange }: NavbarProps) {
  return (
    <nav className="w-full bg-[#0F1B2D] border-b border-[#C9603A] px-6 py-4">
      <div className="flex items-center justify-between">
        <button
          onClick={() => onCategoryChange?.("home")}
          className="text-2xl font-bold text-[#F5EFE0] tracking-wide hover:text-[#D4A84B] transition-colors"
          style={{ fontFamily: "'Fraunces', serif" }}
        >
          French Out Loud
        </button>
        <div className="flex gap-6 items-center">
          <button
            onClick={() => onCategoryChange?.("shadowing")}
            className="font-semibold transition-all duration-200 px-3 py-1 rounded-full text-sm"
            style={{
              fontFamily: "'Plus Jakarta Sans', sans-serif",
              color: activeCategory === "shadowing" ? "#0F1B2D" : "#F5EFE0",
              backgroundColor: activeCategory === "shadowing" ? "#D4A84B" : "transparent",
            }}
          >
            Shadowing
          </button>
          <button
            onClick={() => onCategoryChange?.("conversations")}
            className="font-semibold transition-all duration-200 px-3 py-1 rounded-full text-sm"
            style={{
              fontFamily: "'Plus Jakarta Sans', sans-serif",
              color: activeCategory === "conversations" ? "#0F1B2D" : "#F5EFE0",
              backgroundColor: activeCategory === "conversations" ? "#D4A84B" : "transparent",
            }}
          >
            Conversations
          </button>
        </div>
      </div>
    </nav>
  );
}
