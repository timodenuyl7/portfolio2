const CARNIVAL_COLORS = ["#ff4733", "#ffda63", "#2ec4b6", "#ff9f1c", "#52d681"];

function carnivalGarlandMarkup(xStart, yTop, xEnd, flagCount = 9) {
  const span = xEnd - xStart;
  const step = span / flagCount;
  const flags = Array.from({ length: flagCount }, (_, idx) => {
    const fx1 = xStart + idx * step;
    const fx2 = fx1 + step;
    const fxMid = (fx1 + fx2) / 2;
    const sag = Math.sin(((idx + 0.5) / flagCount) * Math.PI) * 5;
    const yBase = yTop + sag;
    const color = CARNIVAL_COLORS[idx % CARNIVAL_COLORS.length];
    return `<polygon points="${fx1.toFixed(1)},${yBase.toFixed(1)} ${fx2.toFixed(1)},${yBase.toFixed(1)} ${fxMid.toFixed(1)},${(yBase + 8).toFixed(1)}" fill="${color}" stroke="#1c120d" stroke-width="0.5" />`;
  }).join("");

  return `
    <g class="carnival-garland">
      <path d="M${xStart} ${yTop} Q${(xStart + xEnd) / 2} ${yTop + 8} ${xEnd} ${yTop}" fill="none" stroke="#fff7d9" stroke-width="1.2" />
      ${flags}
    </g>
  `;
}

function carnivalHatMarkup(cx, topY, scale = 1) {
  return `
    <g transform="translate(${cx}, ${topY}) scale(${scale})">
      <!-- Drie-kleuren carnavalssteek / feestmuts met pompons -->
      <path d="M-11 2 L-4 -9 L0 -2 L4 -10 L11 2 Z" fill="#2ec4b6" stroke="#181210" stroke-width="1" />
      <path d="M-6 2 L0 -11 L6 2 Z" fill="#ff4733" stroke="#181210" stroke-width="1" />
      <rect x="-12" y="0" width="24" height="4.2" rx="2" fill="#ffda63" stroke="#181210" stroke-width="0.9" />
      <circle cx="-5" cy="-9" r="2.1" fill="#ffda63" />
      <circle cx="0" cy="-12" r="2.3" fill="#fff7e6" />
      <circle cx="5.5" cy="-9.5" r="2.1" fill="#ff9f1c" />
    </g>
  `;
}

function carnivalConfettiMarkup(width = 280, height = 100) {
  const dots = [
    [0.12, 0.18], [0.24, 0.11], [0.42, 0.14], [0.68, 0.12], [0.85, 0.2],
    [0.18, 0.48], [0.78, 0.44], [0.91, 0.62], [0.08, 0.68]
  ];
  return dots.map(([rx, ry], idx) => {
    const x = Math.round(width * rx);
    const y = Math.round(height * ry);
    const color = CARNIVAL_COLORS[idx % CARNIVAL_COLORS.length];
    return idx % 2 === 0
      ? `<circle cx="${x}" cy="${y}" r="2.4" fill="${color}" opacity="0.92" />`
      : `<rect x="${x}" y="${y}" width="4.2" height="2.4" rx="0.8" transform="rotate(${idx * 25} ${x} ${y})" fill="${color}" opacity="0.92" />`;
  }).join("");
}

export function renderMainBeerGlassSvg(glassTier = "grolsch", carnivalActive = false) {
  const carnivalSashAndConfetti = carnivalActive ? `
    <!-- Carnavals-confetti & vlaggetjes om het glas -->
    <g class="carnival-glass-decor">
      <path d="M26 32 Q110 10 194 32" fill="none" stroke="#fff7dc" stroke-width="1.6" />
      ${carnivalGarlandMarkup(28, 28, 192, 8)}
      <!-- Feestsjerp om het glas -->
      <path d="M58 186 Q110 198 162 186 L158 197 Q110 209 62 197 Z" fill="#2ec4b6" stroke="#ffda63" stroke-width="1.4" />
      <path d="M72 191 Q110 201 148 191 L145 198 Q110 208 75 198 Z" fill="#ff4733" />
      <!-- Lampegat carnavalssteekje op de schuimkraag -->
      <g transform="translate(148, 42) rotate(14) scale(1.75)">
        <path d="M-11 2 L-4 -9 L0 -2 L4 -10 L11 2 Z" fill="#2ec4b6" stroke="#181210" stroke-width="0.9" />
        <path d="M-6 2 L0 -11 L6 2 Z" fill="#ff4733" stroke="#181210" stroke-width="0.9" />
        <rect x="-12" y="0" width="24" height="4" rx="2" fill="#ffda63" stroke="#181210" stroke-width="0.8" />
        <circle cx="0" cy="-12" r="2.1" fill="#fff7e6" />
      </g>
      ${carnivalConfettiMarkup(220, 260)}
    </g>
  ` : "";

  if (glassTier === "prio") {
    return `
      <svg class="beer-glass-svg is-prio ${carnivalActive ? "is-carnival-glass" : ""}" viewBox="0 0 220 280" width="220" height="280" aria-hidden="true">
        <defs>
          <linearGradient id="prio-beer-fill" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#ffe778" />
            <stop offset="45%" stop-color="#f4b728" />
            <stop offset="100%" stop-color="#c97912" />
          </linearGradient>
          <linearGradient id="prio-glass-sheen" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="rgba(255,250,238,0.44)" />
            <stop offset="18%" stop-color="rgba(255,250,238,0.12)" />
            <stop offset="82%" stop-color="rgba(255,250,238,0.06)" />
            <stop offset="100%" stop-color="rgba(255,250,238,0.34)" />
          </linearGradient>
          <radialGradient id="prio-crest-backing" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="rgba(255,248,225,0.48)" />
            <stop offset="70%" stop-color="rgba(255,230,150,0.22)" />
            <stop offset="100%" stop-color="rgba(255,220,130,0)" />
          </radialGradient>
        </defs>

        <ellipse cx="110" cy="252" rx="76" ry="15" fill="#181110" stroke="${carnivalActive ? "#2ec4b6" : "#f4c655"}" stroke-width="2" />
        <ellipse cx="110" cy="252" rx="64" ry="10.5" fill="none" stroke="${carnivalActive ? "#ffda63" : "#e84f3b"}" stroke-width="1.4" stroke-dasharray="4 3" />

        <path d="M62 246 C66 235 90 232 97 224 L123 224 C130 232 154 235 158 246 C140 251 80 251 62 246 Z" fill="#efe4d2" fill-opacity="0.34" stroke="#fff6e5" stroke-opacity="0.72" stroke-width="1.8" />
        <path d="M92 184 C96 196 97 212 95 225 L125 225 C123 212 124 196 128 184 Z" fill="#efe4d2" fill-opacity="0.28" stroke="#fff6e5" stroke-opacity="0.65" stroke-width="1.7" />
        <rect x="103" y="191" width="6" height="28" rx="3" fill="#ffffff" fill-opacity="0.36" />

        <path d="M54 44 C40 88 26 116 32 146 C38 170 64 185 92 188 L128 188 C156 185 182 170 188 146 C194 116 180 88 166 44 Z" fill="#1e1614" fill-opacity="0.28" />

        <path d="M46 72 C36 102 29 124 35 147 C41 168 68 181 94 184 L126 184 C152 181 179 168 185 147 C191 124 184 102 174 72 Z" fill="url(#prio-beer-fill)" />
        <path d="M138 72 L174 72 C184 102 191 124 185 147 C179 168 152 181 126 184 L122 184 C146 172 161 138 138 72 Z" fill="#a85c0b" fill-opacity="0.22" />

        <g fill="#fff8de" fill-opacity="0.7">
          <circle class="bubble b1" cx="76" cy="158" r="2.4" />
          <circle class="bubble b2" cx="98" cy="166" r="2" />
          <circle class="bubble b3" cx="132" cy="162" r="2.6" />
          <circle class="bubble b4" cx="150" cy="142" r="1.9" />
          <circle class="bubble b5" cx="88" cy="126" r="2.2" />
          <circle class="bubble b6" cx="122" cy="116" r="2.3" />
        </g>

        <circle cx="110" cy="129" r="50" fill="url(#prio-crest-backing)" />
        <image href="./assets/astarte-crest.png" x="59" y="78" width="102" height="102" preserveAspectRatio="xMidYMid meet" opacity="0.94" />

        <path d="M48 64 C48 52 60 44 74 47 C84 36 102 35 112 42 C123 34 142 36 150 47 C163 44 172 53 172 64 L173 74 C156 80 140 72 126 77 C114 81 101 73 88 78 C73 82 59 74 46 74 Z" fill="#fff9ec" />
        <ellipse cx="94" cy="54" rx="16" ry="5" fill="#ffffff" fill-opacity="0.72" />

        <path d="M54 44 C40 88 26 116 32 146 C38 170 64 185 92 188 L128 188 C156 185 182 170 188 146 C194 116 180 88 166 44 Z" fill="url(#prio-glass-sheen)" stroke="#fff7e6" stroke-opacity="0.74" stroke-width="2.2" stroke-linejoin="round" />
        <path d="M56 62 C44 96 36 122 44 150" fill="none" stroke="#ffffff" stroke-opacity="0.44" stroke-width="4" stroke-linecap="round" />
        <ellipse cx="110" cy="44" rx="56" ry="6.2" fill="none" stroke="#fff9ee" stroke-opacity="0.68" stroke-width="1.8" />
        ${carnivalSashAndConfetti}
      </svg>
    `;
  }

  return `
    <svg class="beer-glass-svg is-grolsch ${carnivalActive ? "is-carnival-glass" : ""}" viewBox="0 0 220 280" width="220" height="280" aria-hidden="true">
      <defs>
        <linearGradient id="astarte-beer-fill" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#ffe568" />
          <stop offset="48%" stop-color="#f2b522" />
          <stop offset="100%" stop-color="#c97a11" />
        </linearGradient>
        <linearGradient id="astarte-glass-sheen" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="rgba(255,248,233,0.44)" />
          <stop offset="20%" stop-color="rgba(255,248,233,0.08)" />
          <stop offset="80%" stop-color="rgba(255,248,233,0.04)" />
          <stop offset="100%" stop-color="rgba(255,248,233,0.3)" />
        </linearGradient>
        <radialGradient id="astarte-coaster-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="rgba(232,79,59,0.34)" />
          <stop offset="65%" stop-color="rgba(214,166,76,0.12)" />
          <stop offset="100%" stop-color="rgba(13,11,10,0)" />
        </radialGradient>
      </defs>

      <ellipse cx="110" cy="252" rx="88" ry="18" fill="url(#astarte-coaster-glow)" />
      <ellipse cx="110" cy="250" rx="66" ry="12" fill="#181110" stroke="${carnivalActive ? "#2ec4b6" : "#d6a64c"}" stroke-width="2" />

      <path d="M68 220 L152 220 L147 244 C144 249 76 249 73 244 Z" fill="#efe4d2" fill-opacity="0.34" stroke="#fff6e5" stroke-opacity="0.7" stroke-width="1.8" />
      <path d="M77 223 L143 223 L140 237 L80 237 Z" fill="#d6a64c" fill-opacity="0.24" />

      <path d="M40 44 L180 44 C174 102 162 160 152 221 L68 221 C58 160 46 102 40 44 Z" fill="#1b1412" fill-opacity="0.32" />

      <path d="M44 76 L176 76 C170 124 160 172 150 218 L70 218 C60 172 50 124 44 76 Z" fill="url(#astarte-beer-fill)" />
      <path d="M134 76 L176 76 C170 124 160 172 150 218 L124 218 C134 172 138 124 134 76 Z" fill="#9c560a" fill-opacity="0.24" />

      <g fill="#fff6d4" fill-opacity="0.72">
        <circle class="bubble b1" cx="84" cy="200" r="2.5" />
        <circle class="bubble b2" cx="102" cy="184" r="2" />
        <circle class="bubble b3" cx="128" cy="202" r="2.7" />
        <circle class="bubble b4" cx="138" cy="164" r="1.9" />
        <circle class="bubble b5" cx="95" cy="152" r="2.2" />
        <circle class="bubble b6" cx="118" cy="134" r="2.4" />
      </g>

      <image href="./assets/groupie-a.png" x="80" y="96" width="60" height="64" preserveAspectRatio="xMidYMid meet" />

      <g>
        <path d="M40 68 C40 53 54 43 68 47 C79 34 100 32 112 40 C123 31 144 33 153 45 C166 42 180 53 180 68 L177 80 C162 84 146 77 132 81 C118 85 104 77 90 81 C74 85 58 77 43 80 Z" fill="#fff9ec" />
        <ellipse cx="94" cy="52" rx="18" ry="5.5" fill="#ffffff" fill-opacity="0.75" />
      </g>

      <path d="M40 44 L180 44 C174 102 162 160 152 221 L68 221 C58 160 46 102 40 44 Z" fill="url(#astarte-glass-sheen)" stroke="#fff7e6" stroke-opacity="0.7" stroke-width="2.2" stroke-linejoin="round" />
      <path d="M52 62 C57 114 66 164 73 213" fill="none" stroke="#ffffff" stroke-opacity="0.42" stroke-width="4" stroke-linecap="round" />
      <ellipse cx="110" cy="44" rx="70" ry="6.2" fill="none" stroke="#fff8ea" stroke-opacity="0.65" stroke-width="1.8" />
      ${carnivalSashAndConfetti}
    </svg>
  `;
}

export function renderGroupieSpriteSvg(tier = "base", seed = 0, carnivalActive = false) {
  const hasShoes = tier === "shoes" || tier === "tray" || tier === "whip";
  const hasTray = tier === "tray" || tier === "whip";
  const isWhipped = tier === "whip";
  const skinColors = ["#eab991", "#dca279", "#f0c5a1"];
  const hairColors = ["#2b1e1a", "#513325", "#1c1716"];
  const skin = skinColors[seed % skinColors.length];
  const hair = hairColors[seed % hairColors.length];

  return `
    <svg class="sprite-svg sprite-groupie ${hasShoes ? "has-shoes" : ""} ${hasTray ? "has-tray" : ""} ${isWhipped ? "has-whip" : ""}" viewBox="0 0 88 96" width="60" height="66" aria-hidden="true">
      <ellipse cx="42" cy="90" rx="22" ry="5" fill="#080606" fill-opacity="0.5" />

      ${hasShoes ? `
        <g stroke="${isWhipped ? "#ffe57a" : "#f4c655"}" stroke-width="2" stroke-linecap="round" opacity="0.88">
          <line x1="5" y1="68" x2="17" y2="68" />
          <line x1="2" y1="76" x2="15" y2="76" />
          <line x1="8" y1="84" x2="18" y2="84" />
        </g>
      ` : ""}

      <rect class="leg-left" x="28" y="64" width="9" height="19" rx="3" fill="#272b27" />
      <rect class="leg-right" x="43" y="64" width="9" height="19" rx="3" fill="#272b27" />

      ${hasShoes ? `
        <path d="M25 81 L40 81 C42 81 42 88 38 88 L25 88 C23 88 23 81 25 81 Z" fill="#f4c655" stroke="#8e1916" stroke-width="1.3" />
        <path d="M41 81 L57 81 C59 81 59 88 55 88 L41 88 C39 88 39 81 41 81 Z" fill="#f4c655" stroke="#8e1916" stroke-width="1.3" />
        <line x1="26" y1="85.5" x2="38" y2="85.5" stroke="#e84f3b" stroke-width="1.8" />
        <line x1="42" y1="85.5" x2="55" y2="85.5" stroke="#e84f3b" stroke-width="1.8" />
      ` : `
        <rect x="27" y="80" width="11" height="6" rx="2.5" fill="#151211" />
        <rect x="42" y="80" width="11" height="6" rx="2.5" fill="#151211" />
      `}

      <rect x="22" y="34" width="36" height="34" rx="7" fill="${carnivalActive ? "#1f1522" : "#111312"}" stroke="${carnivalActive ? "#ffda63" : isWhipped ? "#f4c655" : "#2d2624"}" stroke-width="1.2" />
      <rect x="16" y="40" width="8" height="18" rx="3" fill="#111312" />
      <rect x="56" y="40" width="8" height="18" rx="3" fill="#111312" />
      ${carnivalActive ? `<path d="M23 36 L57 49 L57 55 L23 42 Z" fill="#2ec4b6" opacity="0.88" />` : ""}

      <circle cx="33" cy="44" r="3.2" fill="#e7493a" />
      <circle cx="38" cy="44" r="3.2" fill="#e7493a" />
      <polygon points="30,45 41,45 35.5,52" fill="#e7493a" />
      <polygon points="48,39 49.5,43 53.5,43 50.2,45.5 51.5,49.5 48,47 44.5,49.5 45.8,45.5 42.5,43 46.5,43" fill="#e7493a" />

      <circle cx="40" cy="24" r="12" fill="${skin}" />
      <ellipse cx="40" cy="16" rx="13" ry="6.5" fill="${hair}" />
      ${carnivalActive ? carnivalHatMarkup(40, 12, 1.05) : ""}
      <circle cx="36" cy="24" r="1.5" fill="#2e201b" />
      <circle cx="44" cy="24" r="1.5" fill="#2e201b" />
      <path d="M37 29 Q40 31.5 43 29" fill="none" stroke="#8a443c" stroke-width="1.5" stroke-linecap="round" />

      <circle cx="20" cy="57" r="3.4" fill="${skin}" />
      <circle cx="60" cy="57" r="3.4" fill="${skin}" />

      ${hasTray ? `
        <g transform="translate(47, 45)">
          <path d="M17 14 C12 8 2 10 3 19 C4 26 17 34 17 34 C17 34 30 26 31 19 C32 10 22 8 17 14 Z" fill="#151517" stroke="${carnivalActive ? "#ffda63" : "#e21f18"}" stroke-width="2" />
          <rect x="8" y="4" width="6" height="12" rx="1.5" fill="#eab334" stroke="#fff8ea" stroke-width="0.9" />
          <rect x="7.5" y="2" width="7" height="3.2" rx="1.5" fill="#fff8ea" />
          <rect x="14.5" y="1" width="6" height="12" rx="1.5" fill="#ffd44d" stroke="#fff8ea" stroke-width="0.9" />
          <rect x="14" y="-1" width="7" height="3.2" rx="1.5" fill="#fff8ea" />
          <rect x="21" y="5" width="6" height="12" rx="1.5" fill="#eab334" stroke="#fff8ea" stroke-width="0.9" />
          <rect x="20.5" y="3" width="7" height="3.2" rx="1.5" fill="#fff8ea" />
        </g>
      ` : `
        <g transform="translate(10, 41)">
          <rect x="0" y="3" width="6.5" height="13" rx="1.5" fill="#eab334" stroke="#fff8ea" stroke-width="0.9" />
          <rect x="-0.5" y="1" width="7.5" height="3.2" rx="1.4" fill="#fff8ea" />
        </g>
        <g transform="translate(61, 41)">
          <rect x="0" y="3" width="6.5" height="13" rx="1.5" fill="#eab334" stroke="#fff8ea" stroke-width="0.9" />
          <rect x="-0.5" y="1" width="7.5" height="3.2" rx="1.4" fill="#fff8ea" />
        </g>
      `}
    </svg>
  `;
}

export function renderWhipLidSvg(carnivalActive = false) {
  return `
    <svg class="sprite-svg sprite-whip-lid" viewBox="0 0 96 90" width="72" height="64" aria-hidden="true">
      <ellipse cx="42" cy="84" rx="22" ry="4.5" fill="#080606" fill-opacity="0.55" />
      <rect x="29" y="61" width="8.5" height="19" rx="3" fill="#232623" />
      <rect x="44" y="61" width="8.5" height="19" rx="3" fill="#232623" />

      <rect x="24" y="34" width="34" height="31" rx="6" fill="#111312" stroke="#f4c655" stroke-width="1.1" />
      <rect x="25" y="43" width="32" height="11" fill="${carnivalActive ? "#2ec4b6" : "#d94037"}" />
      <polygon points="35,34 47,34 41,42" fill="#f3eddf" />
      <polygon points="39.5,35 42.5,35 41.8,44 40.2,44" fill="#d94037" />

      <rect x="17" y="38" width="7" height="16" rx="3" fill="#111312" />
      <circle cx="20.5" cy="55" r="3" fill="#eab991" />

      <path d="M57 41 L69 27 L73 31 L60 45 Z" fill="#111312" />
      <circle cx="70" cy="28" r="3.2" fill="#eab991" />
      <path d="M71 26 C84 14 91 25 82 36 C74 45 86 52 93 44" fill="none" stroke="#c86e2b" stroke-width="2.6" stroke-linecap="round" />
      <polygon points="90,41 95,43 92,47" fill="#ffe37a" />
      <path d="M84 15 L88 10 M91 20 L95 19" stroke="#ffe37a" stroke-width="1.8" stroke-linecap="round" />

      <circle cx="41" cy="23" r="11.5" fill="#eab991" />
      <ellipse cx="41" cy="15.5" rx="12.5" ry="6" fill="#2b1e1a" />
      ${carnivalActive ? carnivalHatMarkup(41, 11, 1) : ""}
      <circle cx="37" cy="23" r="1.5" fill="#2b1d17" />
      <circle cx="45" cy="23" r="1.5" fill="#2b1d17" />
      <path d="M36 28 Q41 31 46 28" fill="none" stroke="#8e1916" stroke-width="1.8" stroke-linecap="round" />
    </svg>
  `;
}

export function renderLidSpriteSvg(thirstLevel = 0, seed = 0, compact = false, carnivalActive = false) {
  const skinColors = ["#eab991", "#dca279", "#f0c5a1"];
  const hairColors = ["#2b1e1a", "#4e3322", "#1e1a18"];
  const skin = skinColors[seed % skinColors.length];
  const hair = hairColors[seed % hairColors.length];
  const size = compact ? 38 : 54;
  const height = compact ? 44 : 62;
  const auraColor = carnivalActive ? "#2ec4b6" : thirstLevel >= 3 ? "#f4c655" : thirstLevel >= 2 ? "#e84f3b" : "none";

  return `
    <svg class="sprite-svg sprite-lid thirst-${thirstLevel}" viewBox="0 0 76 88" width="${size}" height="${height}" aria-hidden="true">
      <ellipse cx="38" cy="83" rx="20" ry="4.5" fill="#080606" fill-opacity="0.5" />
      ${auraColor !== "none" ? `<circle cx="38" cy="44" r="30" fill="${auraColor}" fill-opacity="0.14" />` : ""}

      <rect x="26" y="61" width="8.5" height="19" rx="3" fill="#232623" />
      <rect x="41.5" y="61" width="8.5" height="19" rx="3" fill="#232623" />

      <rect x="21" y="34" width="34" height="31" rx="6" fill="#111312" />
      <rect x="22" y="43" width="32" height="11" fill="${carnivalActive ? CARNIVAL_COLORS[seed % CARNIVAL_COLORS.length] : "#d94037"}" />
      <polygon points="32,34 44,34 38,42" fill="#f3eddf" />
      <polygon points="36.5,35 39.5,35 38.8,44 37.2,44" fill="#d94037" />

      <rect x="15" y="38" width="7" height="17" rx="3" fill="#111312" />
      <circle cx="18.5" cy="56" r="3" fill="${skin}" />

      <path d="M54 41 L64 29 L68 33 L57 46 Z" fill="#111312" />
      <circle cx="65" cy="30" r="3.2" fill="${skin}" />
      <rect x="61" y="13" width="9" height="15" rx="2" fill="#eab334" stroke="#fff5e4" stroke-width="1" />
      <rect x="60" y="10.5" width="11" height="4" rx="1.8" fill="#fff8ea" />

      <circle cx="38" cy="23" r="11.5" fill="${skin}" />
      <ellipse cx="38" cy="15.5" rx="12.5" ry="6" fill="${hair}" />
      ${carnivalActive ? carnivalHatMarkup(38, 12, 0.98) : ""}
      <circle cx="34" cy="23" r="1.5" fill="#2b1d17" />
      <circle cx="42" cy="23" r="1.5" fill="#2b1d17" />
      ${thirstLevel >= 1
        ? `<circle cx="38" cy="28" r="2.8" fill="#8e1916" />`
        : `<line x1="35.5" y1="28" x2="40.5" y2="28" stroke="#8e1916" stroke-width="1.5" stroke-linecap="round" />`
      }
    </svg>
  `;
}

export function renderBeerFlowBackdropSvg() {
  return `
    <svg class="beer-flow-svg beer-wave-back" viewBox="0 0 1600 520" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="bg-beer-deep" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ffd55a" stop-opacity="0.72" />
          <stop offset="45%" stop-color="#eba11c" stop-opacity="0.82" />
          <stop offset="100%" stop-color="#9e4c07" stop-opacity="0.92" />
        </linearGradient>
      </defs>
      <path
        d="M0 105 C140 68 260 142 400 105 C540 68 660 142 800 105 C940 68 1060 142 1200 105 C1340 68 1460 142 1600 105 L1600 520 L0 520 Z"
        fill="url(#bg-beer-deep)"
      />
    </svg>
    <svg class="beer-flow-svg beer-wave-front" viewBox="0 0 1600 520" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="bg-beer-bright" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ffe785" stop-opacity="0.65" />
          <stop offset="55%" stop-color="#f2b22a" stop-opacity="0.78" />
          <stop offset="100%" stop-color="#c96b0c" stop-opacity="0.9" />
        </linearGradient>
      </defs>
      <path
        d="M0 138 C140 176 260 100 400 138 C540 176 660 100 800 138 C940 176 1060 100 1200 138 C1340 176 1460 100 1600 138 L1600 520 L0 520 Z"
        fill="url(#bg-beer-bright)"
      />
      <path
        d="M0 138 C140 176 260 100 400 138 C540 176 660 100 800 138 C940 176 1060 100 1200 138 C1340 176 1460 100 1600 138"
        fill="none"
        stroke="#fff6d9"
        stroke-opacity="0.76"
        stroke-width="6"
      />
    </svg>
    <svg class="beer-flow-bubbles" viewBox="0 0 800 520" preserveAspectRatio="none" aria-hidden="true">
      <g fill="#fff8de" fill-opacity="0.56">
        <circle class="bg-bubble bb1" cx="95" cy="430" r="5" />
        <circle class="bg-bubble bb2" cx="190" cy="470" r="3.5" />
        <circle class="bg-bubble bb3" cx="310" cy="410" r="6" />
        <circle class="bg-bubble bb4" cx="465" cy="460" r="4" />
        <circle class="bg-bubble bb5" cx="590" cy="425" r="5.5" />
        <circle class="bg-bubble bb6" cx="715" cy="480" r="3.5" />
        <circle class="bg-bubble bb2" cx="255" cy="360" r="4.2" />
        <circle class="bg-bubble bb4" cx="530" cy="375" r="4.8" />
      </g>
    </svg>
  `;
}

export function renderBouwvalTapSvg(tapCount = 1, activePour = false, carnivalActive = false) {
  const count = Math.min(3, Math.max(1, Number(tapCount) || 1));
  const tapPositions =
    count === 1 ? [130] : count === 2 ? [94, 166] : [74, 130, 186];
  const barWidth = count === 1 ? 110 : count === 2 ? 156 : 194;
  const barX = 130 - barWidth / 2;

  const tapsMarkup = tapPositions.map((tx, idx) => `
    <g class="tap-spout" transform="translate(${tx}, 44)">
      <rect x="-9" y="0" width="18" height="26" rx="4" fill="#161416" stroke="#d6a64c" stroke-width="1.4" />
      <rect x="-6" y="4" width="12" height="18" rx="2" fill="${carnivalActive ? CARNIVAL_COLORS[idx % CARNIVAL_COLORS.length] : "#d92b24"}" />
      <path d="M0 -18 L-3 4 L3 4 Z" fill="#161416" stroke="#e84f3b" stroke-width="1.3" />
      <circle cx="0" cy="-20" r="5" fill="${carnivalActive ? "#2ec4b6" : "#e84f3b"}" stroke="#f4c655" stroke-width="1.4" />
      <path d="M-4.5 26 L4.5 26 L3 36 L-3 36 Z" fill="#d6a64c" />
      ${activePour ? `
        <rect class="pour-stream delay-${idx}" x="-2.8" y="36" width="5.6" height="44" rx="2.5" fill="#ffd85c" fill-opacity="0.94" />
        <circle class="tap-splash delay-${idx}" cx="-6" cy="73" r="2.2" fill="#fff7d6" />
        <circle class="tap-splash delay-${idx}" cx="6" cy="72" r="2" fill="#ffd85c" />
      ` : ""}
      <path d="M-13 68 L13 68 L10 96 L-10 96 Z" fill="#211816" fill-opacity="0.7" stroke="#f7eedc" stroke-opacity="0.65" stroke-width="1.4" />
      <path d="M-11 75 L11 75 L9 94 L-9 94 Z" fill="#f4b72e" />
      <ellipse cx="0" cy="75" rx="11.5" ry="3.4" fill="#fff8ea" />
    </g>
  `).join("");

  return `
    <svg class="bouwval-tap-svg" viewBox="0 0 260 170" width="260" height="170" aria-hidden="true">
      <rect x="20" y="138" width="220" height="18" rx="5" fill="#321815" stroke="${carnivalActive ? "#2ec4b6" : "#f4c655"}" stroke-width="1.5" />
      <rect x="34" y="134" width="192" height="6" rx="2" fill="#141112" stroke="#6c5d56" stroke-width="1" />

      <rect x="108" y="66" width="44" height="72" rx="6" fill="#121012" stroke="${carnivalActive ? "#ffda63" : "#e84f3b"}" stroke-width="1.8" />
      <polygon points="108,74 152,96 152,114 108,92" fill="${carnivalActive ? "#2ec4b6" : "#9a1b17"}" />
      <polygon points="108,104 152,126 152,136 108,118" fill="${carnivalActive ? "#ff9f1c" : "#e84f3b"}" />

      <rect x="${barX}" y="42" width="${barWidth}" height="24" rx="8" fill="#161315" stroke="#f4c655" stroke-width="1.8" />
      <rect x="${barX + 6}" y="46" width="${barWidth - 12}" height="7" rx="3" fill="${carnivalActive ? "#2ec4b6" : "#b8211b"}" />

      ${tapsMarkup}

      ${carnivalActive ? carnivalGarlandMarkup(22, 16, 238, 10) : ""}
      ${carnivalActive ? carnivalConfettiMarkup(260, 160) : ""}

      <rect x="115" y="114" width="30" height="16" rx="3" fill="#181210" stroke="#f4c655" stroke-width="1" />
      <text x="130" y="125" text-anchor="middle" font-size="8.5" font-weight="800" fill="#f4c655" font-family="system-ui, sans-serif">${count} TAP${count > 1 ? "S" : ""}</text>
    </svg>
  `;
}

export function renderSoosCartoonSvg(active = false, carnivalActive = false) {
  const windowFill = active ? "#ffe373" : "#6e5546";
  const doorGlow = active ? "#ffd24a" : "#4a382e";
  return `
    <svg class="soos-cartoon-svg" viewBox="0 0 280 112" width="280" height="92" aria-hidden="true">
      <polygon points="18,32 34,12 246,12 262,32" fill="#231f22" stroke="#141112" stroke-width="1.5" />
      <circle cx="70" cy="21" r="6" fill="#e8dfd2" stroke="#231f22" stroke-width="1.5" />
      <circle cx="70" cy="21" r="3" fill="#4f433c" />
      <circle cx="210" cy="21" r="6" fill="#e8dfd2" stroke="#231f22" stroke-width="1.5" />
      <circle cx="210" cy="21" r="3" fill="#4f433c" />
      <rect x="122" y="6" width="36" height="26" rx="2" fill="#f7f0e5" stroke="#231f22" stroke-width="1.5" />
      <polygon points="118,8 140,1 162,8" fill="#2a2427" />
      <rect x="131" y="12" width="18" height="14" rx="1.5" fill="${windowFill}" stroke="#3b312c" stroke-width="1.2" />

      <rect x="16" y="31" width="248" height="70" rx="2" fill="#faf3e8" stroke="${carnivalActive ? "#ff9f1c" : "#cfc3b2"}" stroke-width="1.5" />
      <rect x="14" y="30" width="252" height="5" rx="1" fill="#e8dfd0" stroke="#9e907e" stroke-width="1" />
      <rect x="112" y="34" width="56" height="67" fill="#fffaf2" stroke="#ded3c3" stroke-width="1.2" />
      <rect x="16" y="65" width="248" height="3.5" fill="#e4dacb" />

      <rect x="30" y="40" width="20" height="21" rx="1.5" fill="${windowFill}" stroke="#57483e" stroke-width="1.3" />
      <rect x="69" y="40" width="20" height="21" rx="1.5" fill="${windowFill}" stroke="#57483e" stroke-width="1.3" />
      <rect x="130" y="39" width="20" height="23" rx="1.5" fill="${windowFill}" stroke="#57483e" stroke-width="1.3" />
      <rect x="191" y="40" width="20" height="21" rx="1.5" fill="${windowFill}" stroke="#57483e" stroke-width="1.3" />
      <rect x="230" y="40" width="20" height="21" rx="1.5" fill="${windowFill}" stroke="#57483e" stroke-width="1.3" />

      <rect x="119" y="57" width="42" height="8" rx="1" fill="none" stroke="#2c2627" stroke-width="1.6" />
      <line x1="126" y1="57" x2="126" y2="65" stroke="#2c2627" stroke-width="1.2" />
      <line x1="133" y1="57" x2="133" y2="65" stroke="#2c2627" stroke-width="1.2" />
      <line x1="140" y1="57" x2="140" y2="65" stroke="#2c2627" stroke-width="1.2" />
      <line x1="147" y1="57" x2="147" y2="65" stroke="#2c2627" stroke-width="1.2" />
      <line x1="154" y1="57" x2="154" y2="65" stroke="#2c2627" stroke-width="1.2" />

      <path d="M30 96 L30 79 A10 8 0 0 1 50 79 L50 96 Z" fill="${windowFill}" stroke="#57483e" stroke-width="1.3" />
      <path d="M69 96 L69 79 A10 8 0 0 1 89 79 L89 96 Z" fill="${windowFill}" stroke="#57483e" stroke-width="1.3" />
      <path d="M126 101 L126 78 A14 11 0 0 1 154 78 L154 101 Z" fill="${doorGlow}" stroke="#362a25" stroke-width="1.5" />
      <path d="M191 96 L191 79 A10 8 0 0 1 211 79 L211 96 Z" fill="${windowFill}" stroke="#57483e" stroke-width="1.3" />
      <path d="M230 96 L230 79 A10 8 0 0 1 250 79 L250 96 Z" fill="${windowFill}" stroke="#57483e" stroke-width="1.3" />

      ${active ? `
        <g>
          <circle cx="105" cy="87" r="4.5" fill="#eab991" />
          <rect x="100" y="92" width="10" height="10" rx="2" fill="#151314" />
          <rect x="110" y="83" width="5" height="8" rx="1" fill="#ffd85c" stroke="#fff" stroke-width="0.6" />
          <circle cx="175" cy="87" r="4.5" fill="#dca279" />
          <rect x="170" y="92" width="10" height="10" rx="2" fill="#d92b24" />
          <rect x="165" y="83" width="5" height="8" rx="1" fill="#ffd85c" stroke="#fff" stroke-width="0.6" />
        </g>
      ` : ""}

      <line x1="12" y1="98" x2="268" y2="98" stroke="#181414" stroke-width="2" />
      <line x1="12" y1="104" x2="268" y2="104" stroke="#181414" stroke-width="2" />
      <path d="M24 94 v11 M38 94 v11 M52 94 v11 M66 94 v11 M80 94 v11 M94 94 v11 M186 94 v11 M200 94 v11 M214 94 v11 M228 94 v11 M242 94 v11 M256 94 v11" stroke="#181414" stroke-width="1.5" />

      ${carnivalActive ? `
        ${carnivalGarlandMarkup(16, 33, 264, 11)}
        <rect x="115" y="66" width="50" height="10" rx="2" fill="#2ec4b6" stroke="#ffda63" stroke-width="1" />
        <text x="140" y="73.2" text-anchor="middle" font-size="6.4" font-weight="900" fill="#fff9e8" font-family="system-ui, sans-serif">ALAAF!</text>
        ${carnivalConfettiMarkup(280, 108)}
      ` : ""}
    </svg>
  `;
}

export function renderPeppersCartoonSvg(active = false, carnivalActive = false) {
  const glowFill = active || carnivalActive ? "#fff1bc" : "#cfc6b4";
  return `
    <svg class="peppers-cartoon-svg" viewBox="0 0 280 112" width="280" height="92" aria-hidden="true">
      <polygon points="24,25 48,7 232,7 256,25" fill="#2e2a29" stroke="#181515" stroke-width="1.4" />
      <rect x="18" y="15" width="12" height="45" fill="#594731" stroke="#2c2219" stroke-width="1.2" />
      <rect x="250" y="18" width="12" height="42" fill="#594731" stroke="#2c2219" stroke-width="1.2" />
      <rect x="26" y="23" width="228" height="4.5" rx="1" fill="#ece5da" stroke="#3c342e" stroke-width="1" />

      <rect x="24" y="27" width="232" height="34" fill="#a8864e" stroke="#614b27" stroke-width="1.3" />
      <line x1="25" y1="35" x2="255" y2="35" stroke="#85693a" stroke-width="0.7" opacity="0.55" />
      <line x1="25" y1="45" x2="255" y2="45" stroke="#85693a" stroke-width="0.7" opacity="0.55" />

      <rect x="34" y="31" width="90" height="23" fill="${glowFill}" stroke="#191616" stroke-width="2" />
      <line x1="64" y1="31" x2="64" y2="54" stroke="#191616" stroke-width="1.8" />
      <line x1="94" y1="31" x2="94" y2="54" stroke="#191616" stroke-width="1.8" />
      <path d="M36 53 L41 42 L45 48 L48 37 L53 47 L60 45 L62 53 Z" fill="#181515" />
      <path d="M96 53 L101 44 L106 39 L109 47 L115 36 L119 46 L122 53 Z" fill="#181515" />
      <path d="M65 53 Q79 44 93 53 Z" fill="#181515" />
      <rect x="36" y="54" width="26" height="4" fill="#2c241e" />
      <rect x="66" y="54" width="26" height="4" fill="#2c241e" />
      <rect x="96" y="54" width="26" height="4" fill="#2c241e" />
      <circle cx="42" cy="54" r="2" fill="#e9dff2" /><circle cx="52" cy="54" r="2" fill="#70b35e" />
      <circle cx="74" cy="54" r="2" fill="#e9dff2" /><circle cx="84" cy="54" r="2" fill="#70b35e" />
      <circle cx="104" cy="54" r="2" fill="#e9dff2" /><circle cx="114" cy="54" r="2" fill="#70b35e" />

      <rect x="192" y="33" width="52" height="21" fill="${glowFill}" stroke="#191616" stroke-width="2" />
      <line x1="218" y1="33" x2="218" y2="54" stroke="#191616" stroke-width="1.8" />
      <path d="M194 53 L199 45 L205 39 L210 47 L216 44 L217 53 Z" fill="#181515" />
      <path d="M219 53 L224 46 L229 38 L234 45 L242 43 L243 53 Z" fill="#181515" />
      <rect x="194" y="54" width="48" height="4" fill="#2c241e" />
      <circle cx="204" cy="54" r="2" fill="#e9dff2" /><circle cx="222" cy="54" r="2" fill="#70b35e" /><circle cx="236" cy="54" r="2" fill="#e9dff2" />

      <ellipse cx="158" cy="46" rx="24" ry="15" fill="#d92b24" stroke="#fff6e6" stroke-width="1.2" />
      <text x="158" y="39" text-anchor="middle" font-size="6.2" font-weight="800" fill="#fff8ea" font-family="system-ui, sans-serif">Café</text>
      <rect x="131" y="40.5" width="54" height="10.5" rx="2" fill="#2c88a3" stroke="#fff8ea" stroke-width="0.8" />
      <text x="158" y="48.2" text-anchor="middle" font-size="7.4" font-weight="900" fill="#ffffff" font-family="system-ui, sans-serif">PEPPERS</text>
      <rect x="122" y="41.5" width="12" height="8" rx="1.2" fill="#2c88a3" stroke="#fff8ea" stroke-width="0.6" />
      <text x="128" y="47.2" text-anchor="middle" font-size="4.4" font-weight="800" fill="#ffffff" font-family="system-ui, sans-serif">SGT</text>

      <rect x="18" y="60" width="244" height="46" rx="2" fill="#921a1c" stroke="#420b0b" stroke-width="1.4" />
      <rect x="18" y="60" width="244" height="10" fill="#1b1414" />
      <g fill="#1b1414" stroke="#d9b36c" stroke-width="0.7">
        <rect x="26" y="61.5" width="32" height="7" rx="1" />
        <rect x="70" y="61.5" width="36" height="7" rx="1" />
        <rect x="118" y="61.5" width="34" height="7" rx="1" />
        <rect x="164" y="61.5" width="32" height="7" rx="1" />
        <rect x="208" y="61.5" width="34" height="7" rx="1" />
      </g>
      <g fill="#fff4d8" font-size="4.6" font-weight="800" text-anchor="middle" font-family="system-ui, sans-serif">
        <text x="42" y="66.7">PUB</text>
        <text x="88" y="66.7">TAPPERIJ</text>
        <text x="135" y="66.7">KROEG</text>
        <text x="180" y="66.7">CAFE</text>
        <text x="225" y="66.7">BAR</text>
      </g>

      <rect x="64" y="72" width="54" height="34" fill="#171313" stroke="#361818" stroke-width="1" />
      <rect x="188" y="72" width="44" height="34" fill="#171313" stroke="#361818" stroke-width="1" />
      <g fill="${active ? "#f2c65a" : "#3a322d"}" opacity="0.78">
        <rect x="69" y="75" width="8" height="6" /><rect x="80" y="75" width="8" height="6" /><rect x="94" y="75" width="8" height="6" /><rect x="105" y="75" width="8" height="6" />
        <rect x="69" y="83" width="8" height="6" /><rect x="80" y="83" width="8" height="6" /><rect x="94" y="83" width="8" height="6" /><rect x="105" y="83" width="8" height="6" />
        <rect x="193" y="75" width="8" height="6" /><rect x="204" y="75" width="8" height="6" /><rect x="218" y="75" width="8" height="6" />
        <rect x="193" y="83" width="8" height="6" /><rect x="204" y="83" width="8" height="6" /><rect x="218" y="83" width="8" height="6" />
      </g>

      <rect x="26" y="72" width="32" height="30" rx="1" fill="#211818" stroke="#d9b36c" stroke-width="1.2" />
      <text x="42" y="96" text-anchor="middle" font-size="8.5" font-weight="900" fill="#fff7e2" font-family="system-ui, sans-serif">EIN</text>

      <rect x="124" y="73" width="30" height="29" rx="1" fill="#211818" stroke="#d9b36c" stroke-width="1.2" />
      <text x="139" y="96" text-anchor="middle" font-size="8.2" font-weight="900" fill="#fff7e2" font-family="system-ui, sans-serif">DHO</text>

      <rect x="159" y="73" width="24" height="29" rx="1" fill="#211818" stroke="#d9b36c" stroke-width="1.2" />
      <text x="171" y="96" text-anchor="middle" font-size="8" font-weight="900" fill="#fff7e2" font-family="system-ui, sans-serif">VEN</text>

      ${carnivalActive ? `
        ${carnivalGarlandMarkup(22, 26, 258, 10)}
        ${carnivalConfettiMarkup(280, 108)}
      ` : ""}
    </svg>
  `;
}

export function renderDispuutshuisSvg(carnivalActive = false) {
  return `
    <svg viewBox="0 0 260 96" width="260" height="84" aria-hidden="true">
      <rect x="14" y="24" width="96" height="62" rx="3" fill="#2c1110" stroke="${carnivalActive ? "#2ec4b6" : "#f4c655"}" stroke-width="1.5" />
      <polygon points="10,25 62,4 114,25" fill="${carnivalActive ? "#ff7b1c" : "#d92b24"}" stroke="#f4c655" stroke-width="1.4" />
      <rect x="24" y="34" width="16" height="20" rx="2" fill="#ffd95c" />
      <rect x="52" y="34" width="16" height="20" rx="2" fill="#ffd95c" />
      <rect x="80" y="34" width="16" height="20" rx="2" fill="#ffd95c" />
      <rect x="52" y="60" width="20" height="26" rx="2" fill="#140c0c" stroke="#e84f3b" stroke-width="1.2" />
      <g class="foet-runner f1" transform="translate(132, 36)">
        <circle cx="12" cy="10" r="7" fill="#eab991" />
        ${carnivalActive ? carnivalHatMarkup(12, 3, 0.7) : ""}
        <rect x="4" y="18" width="16" height="22" rx="4" fill="#171516" stroke="#e84f3b" stroke-width="1" />
        <rect x="16" y="18" width="16" height="12" rx="2" fill="#b8211b" stroke="#f4c655" stroke-width="1" />
        <rect x="18" y="13" width="4" height="6" fill="#ffd85c" />
        <rect x="24" y="13" width="4" height="6" fill="#ffd85c" />
      </g>
      <g class="foet-runner f2" transform="translate(192, 36)">
        <circle cx="12" cy="10" r="7" fill="#dca279" />
        ${carnivalActive ? carnivalHatMarkup(12, 3, 0.7) : ""}
        <rect x="4" y="18" width="16" height="22" rx="4" fill="#171516" stroke="#e84f3b" stroke-width="1" />
        <rect x="16" y="18" width="16" height="12" rx="2" fill="#d6a64c" stroke="#fff5e1" stroke-width="1" />
        <rect x="18" y="13" width="4" height="6" fill="#ffd85c" />
        <rect x="24" y="13" width="4" height="6" fill="#ffd85c" />
      </g>
      ${carnivalActive ? `
        ${carnivalGarlandMarkup(12, 24, 112, 6)}
        ${carnivalConfettiMarkup(260, 92)}
      ` : ""}
    </svg>
  `;
}

export function renderStratumSvg(carnivalActive = false) {
  return `
    <svg viewBox="0 0 280 90" width="280" height="82" aria-hidden="true">
      <rect x="8" y="24" width="54" height="58" rx="3" fill="#4f1210" stroke="#f4c655" stroke-width="1.3" />
      <polygon points="8,24 35,8 62,24" fill="${carnivalActive ? "#2ec4b6" : "#c9231d"}" />
      <rect x="16" y="34" width="14" height="16" rx="2" fill="#ffe16a" />
      <rect x="38" y="34" width="14" height="16" rx="2" fill="#ffe16a" />
      <rect x="24" y="58" width="20" height="24" fill="#140c0c" stroke="#ff6b4a" />

      <rect x="68" y="14" width="66" height="68" rx="3" fill="#211214" stroke="${carnivalActive ? "#2ec4b6" : "#e84f3b"}" stroke-width="1.5" />
      <rect x="76" y="22" width="50" height="12" rx="2" fill="${carnivalActive ? "#ff8c1a" : "#d92b24"}" />
      <text x="101" y="31" text-anchor="middle" font-size="7.2" font-weight="800" fill="#fff6d9" font-family="system-ui, sans-serif">${carnivalActive ? "LAMPEGAT" : "STRATUM"}</text>
      <rect x="78" y="40" width="18" height="16" rx="2" fill="#ffd95c" />
      <rect x="106" y="40" width="18" height="16" rx="2" fill="#ffd95c" />
      <rect x="90" y="60" width="22" height="22" fill="#ffe16a" fill-opacity="0.88" />

      <rect x="140" y="22" width="62" height="60" rx="3" fill="#701715" stroke="#f4c655" stroke-width="1.3" />
      <rect x="148" y="32" width="16" height="18" rx="2" fill="#ffe16a" />
      <rect x="176" y="32" width="16" height="18" rx="2" fill="#ffe16a" />
      <rect x="160" y="58" width="22" height="24" fill="#160c0c" />

      <rect x="208" y="16" width="64" height="66" rx="3" fill="#2d1112" stroke="#ff6b4a" stroke-width="1.4" />
      <rect x="218" y="28" width="18" height="18" rx="2" fill="#ffd95c" />
      <rect x="244" y="28" width="18" height="18" rx="2" fill="#ffd95c" />
      <rect x="228" y="56" width="24" height="26" fill="#ff744d" fill-opacity="0.7" />
      ${carnivalActive ? `
        ${carnivalGarlandMarkup(12, 12, 268, 12)}
        ${carnivalConfettiMarkup(280, 88)}
      ` : ""}
    </svg>
  `;
}

export function renderBierfabriekSvg(carnivalActive = false) {
  return `
    <svg viewBox="0 0 280 94" width="280" height="84" aria-hidden="true">
      <rect x="34" y="8" width="14" height="32" rx="2" fill="${carnivalActive ? "#2ec4b6" : "#8e1916"}" stroke="#f4c655" stroke-width="1.3" />
      <rect x="60" y="12" width="14" height="28" rx="2" fill="${carnivalActive ? "#ff8c1a" : "#8e1916"}" stroke="#f4c655" stroke-width="1.3" />
      <circle cx="41" cy="5" r="5" fill="#fff4d6" fill-opacity="0.7" />
      <circle cx="67" cy="8" r="4.5" fill="#fff4d6" fill-opacity="0.65" />

      <rect x="18" y="36" width="142" height="50" rx="5" fill="#251011" stroke="${carnivalActive ? "#ffda63" : "#e84f3b"}" stroke-width="1.6" />
      <rect x="166" y="28" width="38" height="58" rx="14" fill="#e59b1a" stroke="#fff6d9" stroke-width="1.4" />
      <rect x="212" y="28" width="38" height="58" rx="14" fill="#f4b728" stroke="#fff6d9" stroke-width="1.4" />
      <path d="M166 44 L204 44" stroke="${carnivalActive ? "#2ec4b6" : "#9b1a16"}" stroke-width="3" />
      <path d="M212 44 L250 44" stroke="${carnivalActive ? "#ff4733" : "#9b1a16"}" stroke-width="3" />

      <rect x="30" y="48" width="118" height="22" rx="4" fill="${carnivalActive ? "#ff6f1a" : "#b8211b"}" stroke="#ffd45a" stroke-width="1.2" />
      <text x="89" y="62.5" text-anchor="middle" font-size="9" font-weight="800" fill="#fff8e1" font-family="system-ui, sans-serif">${carnivalActive ? "CARNAVAL BROUWERIJ" : "ASTARTE BROUWERIJ"}</text>
      <path d="M160 66 L262 66" stroke="#ffd85c" stroke-width="5" stroke-linecap="round" />
      ${carnivalActive ? `
        ${carnivalGarlandMarkup(22, 34, 248, 10)}
        ${carnivalConfettiMarkup(280, 90)}
      ` : ""}
    </svg>
  `;
}

export function renderBrandIconSvg(brandId) {
  if (brandId === "grolsch") {
    return `
      <svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true">
        <rect x="4" y="4" width="56" height="56" rx="10" fill="#132c19" stroke="#f4c655" stroke-width="1.6" />
        <rect x="25" y="10" width="14" height="9" rx="2" fill="#e5efe5" />
        <path d="M26 19 L38 19 L43 30 L43 54 L21 54 L21 30 Z" fill="#24783a" stroke="#9fe2aa" stroke-width="1.2" />
        <rect x="23" y="33" width="18" height="12" rx="2" fill="#fff7e2" />
        <circle cx="32" cy="39" r="4" fill="#d92b24" />
        <path d="M25 14 C21 15 21 23 25 24 M39 14 C43 15 43 23 39 24" fill="none" stroke="#cfd8dc" stroke-width="1.5" />
      </svg>`;
  }
  if (brandId === "hertogJan") {
    return `
      <svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true">
        <rect x="4" y="4" width="56" height="56" rx="10" fill="#2d180e" stroke="#f4c655" stroke-width="1.6" />
        <path d="M26 11 L38 11 L40 20 L45 27 L45 53 L19 53 L19 27 L24 20 Z" fill="#6b3d22" stroke="#d6a64c" stroke-width="1.4" />
        <rect x="21" y="31" width="22" height="14" rx="2" fill="#f3e6cb" />
        <text x="32" y="41" text-anchor="middle" font-size="8.5" font-weight="900" fill="#4f2712" font-family="system-ui, sans-serif">HJ</text>
      </svg>`;
  }
  return `
    <svg viewBox="0 0 64 64" width="44" height="44" aria-hidden="true">
      <rect x="4" y="4" width="56" height="56" rx="10" fill="#2b1212" stroke="#f4c655" stroke-width="1.6" />
      <path d="M18 18 L46 18 C44 31 38 38 35 40 L35 50 L43 53 L21 53 L29 50 L29 40 C26 38 20 31 18 18 Z" fill="#f2b522" stroke="#fff6e5" stroke-width="1.4" />
      <path d="M18 18 C18 12 25 10 32 12 C39 10 46 12 46 18 Z" fill="#fff9ec" />
      <polygon points="27,13 32,6 37,13" fill="#e2231a" />
      <circle cx="32" cy="30" r="5" fill="#fff8ea" />
    </svg>`;
}

export function renderBeerBrandsSvg(state, carnivalActive = false) {
  const grolschOwned = (state.counts?.grolsch ?? 0) > 0;
  const hjOwned = (state.counts?.hertogJan ?? 0) > 0;
  const chouffeOwned = (state.counts?.laChouffe ?? 0) > 0;
  return `
    <svg viewBox="0 0 280 86" width="280" height="78" aria-hidden="true">
      <g opacity="${grolschOwned ? 1 : 0.35}" transform="translate(18, 6)">
        <rect x="6" y="4" width="64" height="68" rx="8" fill="#132c19" stroke="${carnivalActive ? "#2ec4b6" : grolschOwned ? "#f4c655" : "#6c5d56"}" stroke-width="1.4" />
        <rect x="33" y="10" width="10" height="8" rx="2" fill="#eef4ee" />
        <path d="M32 18 L44 18 L47 26 L47 54 L29 54 L29 26 Z" fill="#24783a" stroke="#9fe2aa" stroke-width="1" />
        <rect x="30" y="31" width="16" height="9" rx="1.5" fill="#fff7e2" />
        ${carnivalActive ? carnivalHatMarkup(38, 8, 0.72) : ""}
        <text x="38" y="66" text-anchor="middle" font-size="7.5" font-weight="800" fill="#fff6de" font-family="system-ui, sans-serif">GROLSCH</text>
      </g>
      <g opacity="${hjOwned ? 1 : 0.35}" transform="translate(102, 6)">
        <rect x="6" y="4" width="64" height="68" rx="8" fill="#2d180e" stroke="${carnivalActive ? "#ffda63" : hjOwned ? "#f4c655" : "#6c5d56"}" stroke-width="1.4" />
        <path d="M33 11 L43 11 L45 18 L49 25 L49 54 L27 54 L27 25 L31 18 Z" fill="#734224" stroke="#d6a64c" stroke-width="1.2" />
        <rect x="29" y="29" width="18" height="11" rx="1.5" fill="#f3e6cb" />
        ${carnivalActive ? carnivalHatMarkup(38, 9, 0.72) : ""}
        <text x="38" y="37" text-anchor="middle" font-size="7" font-weight="900" fill="#4f2712" font-family="system-ui, sans-serif">HJ</text>
        <text x="38" y="66" text-anchor="middle" font-size="7.5" font-weight="800" fill="#fff6de" font-family="system-ui, sans-serif">HERTOG JAN</text>
      </g>
      <g opacity="${chouffeOwned ? 1 : 0.35}" transform="translate(186, 6)">
        <rect x="6" y="4" width="64" height="68" rx="8" fill="#2b1212" stroke="${carnivalActive ? "#ff4733" : chouffeOwned ? "#f4c655" : "#6c5d56"}" stroke-width="1.4" />
        <path d="M27 20 L49 20 C47 32 42 37 40 39 L40 49 L46 53 L30 53 L36 49 L36 39 C34 37 29 32 27 20 Z" fill="#f2b522" stroke="#fff6e5" stroke-width="1.2" />
        <path d="M27 20 C28 15 34 14 38 16 C42 14 48 15 49 20 Z" fill="#fff9ec" />
        <polygon points="34,15 38,9 42,15" fill="#e2231a" />
        ${carnivalActive ? carnivalHatMarkup(38, 10, 0.72) : ""}
        <text x="38" y="66" text-anchor="middle" font-size="7.2" font-weight="800" fill="#fff6de" font-family="system-ui, sans-serif">LA CHOUFFE</text>
      </g>
      ${carnivalActive ? carnivalGarlandMarkup(16, 4, 264, 12) : ""}
    </svg>
  `;
}

export function renderGoldenKegSvg() {
  return `
    <svg class="golden-keg-svg" viewBox="0 0 72 80" width="62" height="68" aria-hidden="true">
      <defs>
        <linearGradient id="golden-keg-metal" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#fff4b0" />
          <stop offset="45%" stop-color="#ffd23d" />
          <stop offset="100%" stop-color="#b86b08" />
        </linearGradient>
      </defs>
      <circle cx="36" cy="40" r="32" fill="rgba(255, 224, 90, 0.25)" />
      <rect x="16" y="14" width="40" height="54" rx="10" fill="url(#golden-keg-metal)" stroke="#fff8de" stroke-width="2" />
      <rect x="13" y="22" width="46" height="5" rx="2.5" fill="#d99018" stroke="#fff6d4" stroke-width="1" />
      <rect x="14" y="34" width="44" height="14" fill="#a81b17" stroke="#ffd85c" stroke-width="1.2" />
      <rect x="13" y="54" width="46" height="5" rx="2.5" fill="#d99018" stroke="#fff6d4" stroke-width="1" />
      <text x="36" y="44" text-anchor="middle" font-size="9" font-weight="900" fill="#ffe785" font-family="system-ui, sans-serif">'VO</text>
      <ellipse cx="36" cy="14" rx="16" ry="3.5" fill="#fff7da" />
      <path d="M56 12 L60 7 M62 18 L66 17" stroke="#fff7d4" stroke-width="2" stroke-linecap="round" />
    </svg>
  `;
}

export function renderUnitIconSvg(generatorId, state, carnivalActive = false) {
  if (generatorId === "groupie") {
    const tier = state.upgrades?.groupie_whip
      ? "whip"
      : state.upgrades?.groupie_tray
      ? "tray"
      : state.upgrades?.groupie_shoes
      ? "shoes"
      : "base";
    return renderGroupieSpriteSvg(tier, 0, carnivalActive);
  }
  if (generatorId === "lid") {
    const thirst = state.upgrades?.lid_thirst_3 ? 3 : state.upgrades?.lid_thirst_2 ? 2 : state.upgrades?.lid_thirst_1 ? 1 : 0;
    return renderLidSpriteSvg(thirst, 1, false, carnivalActive);
  }
  if (generatorId === "bouwvalTap") {
    const tapCount = state.upgrades?.tap_3 ? 3 : state.upgrades?.tap_2 ? 2 : 1;
    return renderBouwvalTapSvg(tapCount, false, carnivalActive);
  }
  if (generatorId === "dispuutshuis") return renderDispuutshuisSvg(carnivalActive);
  if (generatorId === "soos") return renderSoosCartoonSvg(true, carnivalActive);
  if (generatorId === "peppers") return renderPeppersCartoonSvg(true, carnivalActive);
  if (generatorId === "stratum") return renderStratumSvg(carnivalActive);
  if (generatorId === "bierfabriek") return renderBierfabriekSvg(carnivalActive);
  if (generatorId === "grolsch" || generatorId === "hertogJan" || generatorId === "laChouffe") {
    return renderBrandIconSvg(generatorId);
  }
  return "";
}

export function renderUpgradeIconSvg(upgradeId) {
  switch (upgradeId) {
    case "groupie_shoes":
      return `
        <svg viewBox="0 0 48 48" width="38" height="38" aria-hidden="true">
          <rect x="4" y="4" width="40" height="40" rx="8" fill="#261412" stroke="#d6a64c" stroke-width="1.5" />
          <path d="M10 29 L19 19 L25 22 L38 25 C40 26 40 33 36 33 L11 33 C9 33 8 30 10 29 Z" fill="#f4c655" stroke="#8e1916" stroke-width="1.6" />
          <line x1="12" y1="30" x2="35" y2="30" stroke="#e84f3b" stroke-width="2" />
          <line x1="8" y1="18" x2="15" y2="18" stroke="#f4c655" stroke-width="2" stroke-linecap="round" />
        </svg>`;
    case "groupie_tray":
      return `
        <svg viewBox="0 0 48 48" width="38" height="38" aria-hidden="true">
          <rect x="4" y="4" width="40" height="40" rx="8" fill="#1e1111" stroke="#e84f3b" stroke-width="1.5" />
          <path d="M24 21 C19 14 9 16 10 26 C11 33 24 40 24 40 C24 40 37 33 38 26 C39 16 29 14 24 21 Z" fill="#151517" stroke="#e21f18" stroke-width="2.2" />
          <rect x="16" y="10" width="6" height="12" rx="1.5" fill="#f4b728" stroke="#fff7e6" stroke-width="1" />
          <rect x="26" y="10" width="6" height="12" rx="1.5" fill="#f4b728" stroke="#fff7e6" stroke-width="1" />
          <rect x="15.5" y="8" width="7" height="3" rx="1.5" fill="#fff8ea" />
          <rect x="25.5" y="8" width="7" height="3" rx="1.5" fill="#fff8ea" />
        </svg>`;
    case "groupie_whip":
      return `
        <svg viewBox="0 0 48 48" width="38" height="38" aria-hidden="true">
          <rect x="4" y="4" width="40" height="40" rx="8" fill="#2a1110" stroke="#f4c655" stroke-width="1.5" />
          <path d="M12 36 L22 26" stroke="#8b4513" stroke-width="3.2" stroke-linecap="round" />
          <path d="M21 26 C30 14 38 18 33 28 C29 35 37 38 40 30" fill="none" stroke="#d98736" stroke-width="2.4" stroke-linecap="round" />
          <path d="M35 12 L38 8 M40 16 L44 15" stroke="#ffe37a" stroke-width="2" stroke-linecap="round" />
        </svg>`;
    case "lid_thirst_1":
    case "lid_thirst_2":
    case "lid_thirst_3": {
      const level = upgradeId.endsWith("3") ? 3 : upgradeId.endsWith("2") ? 2 : 1;
      return `
        <svg viewBox="0 0 48 48" width="38" height="38" aria-hidden="true">
          <rect x="4" y="4" width="40" height="40" rx="8" fill="#231211" stroke="#e84f3b" stroke-width="1.5" />
          <path d="M16 14 L32 14 L29 36 L19 36 Z" fill="#eab334" stroke="#fff5e4" stroke-width="1.4" />
          <rect x="15" y="10" width="18" height="6" rx="3" fill="#fff8ea" />
          <text x="24" y="41" text-anchor="middle" font-size="8" font-weight="800" fill="#f4c655" font-family="system-ui, sans-serif">x${level + 1}</text>
        </svg>`;
    }
    case "tap_2":
    case "tap_3": {
      const taps = upgradeId === "tap_3" ? 3 : 2;
      return `
        <svg viewBox="0 0 48 48" width="38" height="38" aria-hidden="true">
          <rect x="4" y="4" width="40" height="40" rx="8" fill="#141112" stroke="#d6a64c" stroke-width="1.5" />
          <rect x="10" y="16" width="28" height="7" rx="3" fill="#8e1916" stroke="#d6a64c" stroke-width="1.2" />
          ${taps === 2
            ? `<rect x="15" y="12" width="5" height="17" rx="2" fill="#e84f3b" /><rect x="28" y="12" width="5" height="17" rx="2" fill="#e84f3b" />`
            : `<rect x="12" y="12" width="4.5" height="17" rx="2" fill="#e84f3b" /><rect x="21.7" y="12" width="4.5" height="17" rx="2" fill="#e84f3b" /><rect x="31.5" y="12" width="4.5" height="17" rx="2" fill="#e84f3b" />`
          }
          <text x="24" y="40" text-anchor="middle" font-size="8.5" font-weight="800" fill="#f4c655" font-family="system-ui, sans-serif">${taps} TAPS</text>
        </svg>`;
    }
    case "glass_prio":
      return `
        <svg viewBox="0 0 48 48" width="38" height="38" aria-hidden="true">
          <rect x="4" y="4" width="40" height="40" rx="8" fill="#231412" stroke="#f4c655" stroke-width="1.5" />
          <path d="M14 11 C11 19 10 24 14 28 C17 31 20 32 22 33 L22 39 L16 41 L32 41 L26 39 L26 33 C28 32 31 31 34 28 C38 24 37 19 34 11 Z" fill="#f2b522" stroke="#fff6e5" stroke-width="1.4" />
          <path d="M14 11 L34 11 L35 16 L13 16 Z" fill="#fff8ea" />
        </svg>`;
    case "dispuutshuis_foeten":
      return `
        <svg viewBox="0 0 48 48" width="38" height="38" aria-hidden="true">
          <rect x="4" y="4" width="40" height="40" rx="8" fill="#3a1110" stroke="#f4c655" stroke-width="1.5" />
          <polygon points="10,24 24,12 38,24" fill="#e84f3b" />
          <rect x="13" y="24" width="22" height="14" fill="#171211" stroke="#f4c655" stroke-width="1" />
          <rect x="19" y="28" width="10" height="10" fill="#ffd85c" />
        </svg>`;
    case "soos_tappers":
      return `
        <svg viewBox="0 0 48 48" width="38" height="38" aria-hidden="true">
          <rect x="4" y="4" width="40" height="40" rx="8" fill="#3a1110" stroke="#f4c655" stroke-width="1.5" />
          <polygon points="8,18 12,11 36,11 40,18" fill="#231f22" />
          <rect x="9" y="18" width="30" height="20" rx="2" fill="#faf3e8" />
          <rect x="13" y="21" width="5" height="6" fill="#ffd85c" />
          <rect x="21.5" y="21" width="5" height="6" fill="#ffd85c" />
          <rect x="30" y="21" width="5" height="6" fill="#ffd85c" />
          <rect x="21" y="30" width="6" height="8" fill="#d92b24" />
        </svg>`;
    case "peppers_kroeg":
      return `
        <svg viewBox="0 0 48 48" width="38" height="38" aria-hidden="true">
          <rect x="4" y="4" width="40" height="40" rx="8" fill="#381010" stroke="#f4c655" stroke-width="1.5" />
          <rect x="9" y="10" width="30" height="14" fill="#a8864e" />
          <rect x="9" y="24" width="30" height="15" fill="#921a1c" />
          <ellipse cx="24" cy="18" rx="10" ry="6" fill="#d92b24" />
          <rect x="11" y="15" width="26" height="5.5" rx="1.5" fill="#2c88a3" />
          <text x="24" y="19.3" text-anchor="middle" font-size="4.4" font-weight="900" fill="#ffffff" font-family="system-ui, sans-serif">PEPPERS</text>
        </svg>`;
    case "stratum_kroegentocht":
      return `
        <svg viewBox="0 0 48 48" width="38" height="38" aria-hidden="true">
          <rect x="4" y="4" width="40" height="40" rx="8" fill="#4f1210" stroke="#f4c655" stroke-width="1.5" />
          <rect x="9" y="16" width="12" height="22" fill="#e84f3b" />
          <rect x="23" y="12" width="16" height="26" fill="#ffd85c" />
        </svg>`;
    case "bierfabriek_ketels":
      return `
        <svg viewBox="0 0 48 48" width="38" height="38" aria-hidden="true">
          <rect x="4" y="4" width="40" height="40" rx="8" fill="#361211" stroke="#f4c655" stroke-width="1.5" />
          <rect x="11" y="14" width="11" height="22" rx="4" fill="#f4b728" stroke="#fff6e5" stroke-width="1" />
          <rect x="26" y="14" width="11" height="22" rx="4" fill="#f4b728" stroke="#fff6e5" stroke-width="1" />
        </svg>`;
    case "grolsch_beugel":
      return renderBrandIconSvg("grolsch");
    case "hertog_jan_vat":
      return renderBrandIconSvg("hertogJan");
    case "la_chouffe_kabouter":
      return renderBrandIconSvg("laChouffe");
    default:
      return "";
  }
}
