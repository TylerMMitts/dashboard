/** Static illustration of Milo outside his empty shop. Not the game: the real scene is build step 4. */
export function ShopSketch() {
  return (
    <svg
      viewBox="0 0 400 230"
      className="w-full"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      role="img"
      aria-label="Sketch of Milo, a stick figure, standing outside a small empty paper shop"
    >
      {/* ground */}
      <path d="M22 158 190 74l188 82-176 66z" strokeWidth="1.3" opacity=".45" />
      <path d="M64 178l84-44M98 192l22-12M318 182l-44-20" strokeWidth="1.1" opacity=".35" />

      {/* shop: left wall, right wall, roof */}
      <path d="M118 92l.6 56 69 30 .4-57z" fill="var(--color-sheet)" />
      <path d="M188 121l-.4 57 74-35-.4-54z" fill="var(--color-sheet)" />
      <path d="M106 92 176 46l99 40-87 43z" fill="var(--color-sheet)" />
      <path d="M124 92l66-41M141 100l67-42M159 108l68-43M175 116l70-44" strokeWidth="1" opacity=".5" />
      {/* door and window */}
      <path d="M205 170l-.2-37 20-10 .2 38z" />
      <path d="M221 146l.4.2" strokeWidth="4" />
      <path d="M237 119l15-7.200.2 18-15 7zM244.500 115.500l.1 18M237 128.500l15-7.500" strokeWidth="1.5" />
      {/* blank sign: "OPEN" is the first thing Milo buys */}
      <path d="M134 114l34 15 .1 15-34-15z" strokeWidth="1.6" />

      {/* sticky note on the ground, the only color */}
      <path d="M330 161l16-6 13 7-16 7z" fill="var(--color-sticky)" strokeWidth="1.6" />

      {/* Milo */}
      <g className="milo-idle">
        <path d="M291 140c8-1 13 5 12 12s-6 12-13 11-12-6-11-13 5-10 12-10z" fill="var(--color-sheet)" />
        <path d="M288 150v2.500M296 149.500v2.500M287.500 157c3 2.500 6 2.300 8.500-.5" strokeWidth="1.8" />
        <path d="M291 163l.5 25M291 170l-11 10M291.500 170l12 7M291.500 188l-8 17M291.500 188l9 16" />
      </g>
    </svg>
  )
}
