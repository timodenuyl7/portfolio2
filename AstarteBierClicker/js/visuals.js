export function renderMainBeerGlassSvg(glassTier = "grolsch") {
  if (glassTier === "prio") {
    return `
      <svg class="beer-glass-svg is-prio" viewBox="0 0 220 280" width="220" height="280" aria-hidden="true">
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

        <!-- Onderzetter & reflectie -->
        <ellipse cx="110" cy="252" rx="76" ry="15" fill="#181110" stroke="#f4c655" stroke-width="2" />
        <ellipse cx="110" cy="252" rx="64" ry="10.5" fill="none" stroke="#e84f3b" stroke-width="1.4" stroke-dasharray="4 3" />

        <!-- Brede glazen voet & korte dikke steel (Prio kelkglas silhouet) -->
        <path d="M62 246 C66 235 90 232 97 224 L123 224 C130 232 154 235 158 246 C140 251 80 251 62 246 Z" fill="#efe4d2" fill-opacity="0.34" stroke="#fff6e5" stroke-opacity="0.72" stroke-width="1.8" />
        <path d="M92 184 C96 196 97 212 95 225 L125 225 C123 212 124 196 128 184 Z" fill="#efe4d2" fill-opacity="0.28" stroke="#fff6e5" stroke-opacity="0.65" stroke-width="1.7" />
        <rect x="103" y="191" width="6" height="28" rx="3" fill="#ffffff" fill-opacity="0.36" />

        <!-- Kelk / tulp kom -->
        <path d="M54 44 C40 88 26 116 32 146 C38 170 64 185 92 188 L128 188 C156 185 182 170 188 146 C194 116 180 88 166 44 Z" fill="#1e1614" fill-opacity="0.28" />

        <!-- Gouden speciaalbier vulling binnen de kelk -->
        <path d="M46 72 C36 102 29 124 35 147 C41 168 68 181 94 184 L126 184 C152 181 179 168 185 147 C191 124 184 102 174 72 Z" fill="url(#prio-beer-fill)" />
        <path d="M138 72 L174 72 C184 102 191 124 185 147 C179 168 152 181 126 184 L122 184 C146 172 161 138 138 72 Z" fill="#a85c0b" fill-opacity="0.22" />

        <!-- Koolzuurbelletjes -->
        <g fill="#fff8de" fill-opacity="0.7">
          <circle class="bubble b1" cx="76" cy="158" r="2.4" />
          <circle class="bubble b2" cx="98" cy="166" r="2" />
          <circle class="bubble b3" cx="132" cy="162" r="2.6" />
          <circle class="bubble b4" cx="150" cy="142" r="1.9" />
          <circle class="bubble b5" cx="88" cy="126" r="2.2" />
          <circle class="bubble b6" cx="122" cy="116" r="2.3" />
        </g>

        <!-- Astarte godinnen-logo ("Nil Nobis Absurdum Ergo Bibamus") -->
        <circle cx="110" cy="129" r="50" fill="url(#prio-crest-backing)" />
        <image href="./assets/astarte-crest.png" x="59" y="78" width="102" height="102" preserveAspectRatio="xMidYMid meet" opacity="0.94" />

        <!-- Schuimkraag in de tulpkelk -->
        <path d="M48 64 C48 52 60 44 74 47 C84 36 102 35 112 42 C123 34 142 36 150 47 C163 44 172 53 172 64 L173 74 C156 80 140 72 126 77 C114 81 101 73 88 78 C73 82 59 74 46 74 Z" fill="#fff9ec" />
        <ellipse cx="94" cy="54" rx="16" ry="5" fill="#ffffff" fill-opacity="0.72" />

        <!-- Kristalglans & kelkrand -->
        <path d="M54 44 C40 88 26 116 32 146 C38 170 64 185 92 188 L128 188 C156 185 182 170 188 146 C194 116 180 88 166 44 Z" fill="url(#prio-glass-sheen)" stroke="#fff7e6" stroke-opacity="0.74" stroke-width="2.2" stroke-linejoin="round" />
        <path d="M56 62 C44 96 36 122 44 150" fill="none" stroke="#ffffff" stroke-opacity="0.44" stroke-width="4" stroke-linecap="round" />
        <ellipse cx="110" cy="44" rx="56" ry="6.2" fill="none" stroke="#fff9ee" stroke-opacity="0.68" stroke-width="1.8" />
      </svg>
    `;
  }

  return `
    <svg class="beer-glass-svg is-grolsch" viewBox="0 0 220 280" width="220" height="280" aria-hidden="true">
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

      <!-- Onderzetter -->
      <ellipse cx="110" cy="252" rx="88" ry="18" fill="url(#astarte-coaster-glow)" />
      <ellipse cx="110" cy="250" rx="66" ry="12" fill="#181110" stroke="#d6a64c" stroke-width="2" />

      <!-- Dikke Grolsch-pilsglas bodem -->
      <path d="M68 220 L152 220 L147 244 C144 249 76 249 73 244 Z" fill="#efe4d2" fill-opacity="0.34" stroke="#fff6e5" stroke-opacity="0.7" stroke-width="1.8" />
      <path d="M77 223 L143 223 L140 237 L80 237 Z" fill="#d6a64c" fill-opacity="0.24" />

      <!-- Slank uitlopend Grolsch standaard-pilsglas -->
      <path d="M40 44 L180 44 C174 102 162 160 152 221 L68 221 C58 160 46 102 40 44 Z" fill="#1b1412" fill-opacity="0.32" />

      <!-- Gouden pils -->
      <path d="M44 76 L176 76 C170 124 160 172 150 218 L70 218 C60 172 50 124 44 76 Z" fill="url(#astarte-beer-fill)" />
      <path d="M134 76 L176 76 C170 124 160 172 150 218 L124 218 C134 172 138 124 134 76 Z" fill="#9c560a" fill-opacity="0.24" />

      <!-- Koolzuurbelletjes -->
      <g fill="#fff6d4" fill-opacity="0.72">
        <circle class="bubble b1" cx="84" cy="200" r="2.5" />
        <circle class="bubble b2" cx="102" cy="184" r="2" />
        <circle class="bubble b3" cx="128" cy="202" r="2.7" />
        <circle class="bubble b4" cx="138" cy="164" r="1.9" />
        <circle class="bubble b5" cx="95" cy="152" r="2.2" />
        <circle class="bubble b6" cx="118" cy="134" r="2.4" />
      </g>

      <!-- Groupieblousje A-logo op het Grolsch glas -->
      <image href="./assets/groupie-a.png" x="80" y="96" width="60" height="64" preserveAspectRatio="xMidYMid meet" />

      <!-- Schuimkraag bovenaan zoals Grolsch foto -->
      <g>
        <path d="M40 68 C40 53 54 43 68 47 C79 34 100 32 112 40 C123 31 144 33 153 45 C166 42 180 53 180 68 L177 80 C162 84 146 77 132 81 C118 85 104 77 90 81 C74 85 58 77 43 80 Z" fill="#fff9ec" />
        <ellipse cx="94" cy="52" rx="18" ry="5.5" fill="#ffffff" fill-opacity="0.75" />
      </g>

      <!-- Glas glans en rand -->
      <path d="M40 44 L180 44 C174 102 162 160 152 221 L68 221 C58 160 46 102 40 44 Z" fill="url(#astarte-glass-sheen)" stroke="#fff7e6" stroke-opacity="0.7" stroke-width="2.2" stroke-linejoin="round" />
      <path d="M52 62 C57 114 66 164 73 213" fill="none" stroke="#ffffff" stroke-opacity="0.42" stroke-width="4" stroke-linecap="round" />
      <ellipse cx="110" cy="44" rx="70" ry="6.2" fill="none" stroke="#fff8ea" stroke-opacity="0.65" stroke-width="1.8" />
    </svg>
  `;
}

export function renderGroupieSpriteSvg(tier = "base", seed = 0) {
  const isRobot = tier === "robot";
  const hasShoes = tier === "shoes";
  const skinColors = ["#eab991", "#dca279", "#f0c5a1"];
  const hairColors = ["#2b1e1a", "#513325", "#1c1716"];
  const skin = skinColors[seed % skinColors.length];
  const hair = hairColors[seed % hairColors.length];

  const legFill = isRobot ? "#6b7780" : "#272b27";
  const bodyFill = isRobot ? "#8e9aa2" : "#111312";
  const bodyStroke = isRobot ? "#cbd4da" : "#2d2624";
  const armFill = isRobot ? "#7f8b94" : "#111312";

  return `
    <svg class="sprite-svg sprite-groupie ${isRobot ? "is-robot" : ""} ${hasShoes ? "has-shoes" : ""}" viewBox="0 0 84 96" width="58" height="66" aria-hidden="true">
      <!-- Schaduw -->
      <ellipse cx="42" cy="90" rx="22" ry="5" fill="#080606" fill-opacity="0.5" />

      ${hasShoes ? `
        <!-- Snelheidsstrepen voor hardloopschoenen -->
        <g stroke="#f4c655" stroke-width="2" stroke-linecap="round" opacity="0.85">
          <line x1="6" y1="68" x2="18" y2="68" />
          <line x1="3" y1="76" x2="16" y2="76" />
          <line x1="9" y1="84" x2="19" y2="84" />
        </g>
      ` : ""}

      <!-- Benen -->
      <rect class="leg-left" x="28" y="64" width="9" height="19" rx="3" fill="${legFill}" />
      <rect class="leg-right" x="43" y="64" width="9" height="19" rx="3" fill="${legFill}" />

      ${hasShoes ? `
        <!-- Gouden hardloopschoenen -->
        <path d="M25 81 L40 81 C42 81 42 88 38 88 L25 88 C23 88 23 81 25 81 Z" fill="#f4c655" stroke="#8e1916" stroke-width="1.3" />
        <path d="M41 81 L57 81 C59 81 59 88 55 88 L41 88 C39 88 39 81 41 81 Z" fill="#f4c655" stroke="#8e1916" stroke-width="1.3" />
        <line x1="26" y1="85.5" x2="38" y2="85.5" stroke="#e84f3b" stroke-width="1.8" />
        <line x1="42" y1="85.5" x2="55" y2="85.5" stroke="#e84f3b" stroke-width="1.8" />
      ` : `
        <rect x="27" y="80" width="11" height="6" rx="2.5" fill="${isRobot ? "#495157" : "#151211"}" />
        <rect x="42" y="80" width="11" height="6" rx="2.5" fill="${isRobot ? "#495157" : "#151211"}" />
      `}

      <!-- Romp (Groupie jasje of Robot pantser) -->
      <rect x="22" y="34" width="36" height="34" rx="7" fill="${bodyFill}" stroke="${bodyStroke}" stroke-width="1.2" />
      <rect x="16" y="40" width="8" height="18" rx="3" fill="${armFill}" />
      <rect x="56" y="40" width="8" height="18" rx="3" fill="${armFill}" />

      ${isRobot ? `
        <!-- Robot borstpaneel & Astarte kern -->
        <rect x="27" y="40" width="26" height="18" rx="4" fill="#2b3136" stroke="#d6a64c" stroke-width="1" />
        <circle cx="36" cy="48" r="2.8" fill="#e84f3b" />
        <circle cx="44" cy="48" r="2.8" fill="#f4c655" />
        <rect x="31" y="61" width="18" height="3" rx="1.5" fill="#d6a64c" />
      ` : `
        <!-- Zwart Groupie jasje met Astarte hart/ster borstteken -->
        <circle cx="33" cy="44" r="3.2" fill="#e7493a" />
        <circle cx="38" cy="44" r="3.2" fill="#e7493a" />
        <polygon points="30,45 41,45 35.5,52" fill="#e7493a" />
        <polygon points="48,39 49.5,43 53.5,43 50.2,45.5 51.5,49.5 48,47 44.5,49.5 45.8,45.5 42.5,43 46.5,43" fill="#e7493a" />
      `}

      <!-- Hoofd -->
      ${isRobot ? `
        <line x1="40" y1="7" x2="40" y2="14" stroke="#cbd4da" stroke-width="2" />
        <circle cx="40" cy="6" r="2.8" fill="#e84f3b" />
        <rect x="27" y="13" width="26" height="22" rx="7" fill="#9ca7af" stroke="#dce3e8" stroke-width="1.2" />
        <rect x="30" y="19" width="20" height="7" rx="3.5" fill="#171211" />
        <rect x="32" y="21" width="16" height="3" rx="1.5" fill="#e84f3b" />
        <circle cx="35" cy="22.5" r="1.2" fill="#f4c655" />
        <circle cx="45" cy="22.5" r="1.2" fill="#f4c655" />
      ` : `
        <circle cx="40" cy="24" r="12" fill="${skin}" />
        <ellipse cx="40" cy="16" rx="13" ry="6.5" fill="${hair}" />
        <circle cx="36" cy="24" r="1.5" fill="#2e201b" />
        <circle cx="44" cy="24" r="1.5" fill="#2e201b" />
        <path d="M37 29 Q40 31.5 43 29" fill="none" stroke="#8a443c" stroke-width="1.5" stroke-linecap="round" />
      `}

      <!-- Handen -->
      <circle cx="20" cy="57" r="3.4" fill="${isRobot ? "#cbd4da" : skin}" />
      <circle cx="60" cy="57" r="3.4" fill="${isRobot ? "#cbd4da" : skin}" />

      <!-- Iconisch zwart-rood hartjesbierblad met gouden pilsjes -->
      <g transform="translate(46, 46)">
        <path d="M16 14 C11 8 2 10 3 18 C4 25 16 32 16 32 C16 32 28 25 29 18 C30 10 21 8 16 14 Z" fill="#151517" stroke="#d90000" stroke-width="2" />
        <!-- Twee pilsjes op blad -->
        <rect x="9" y="5" width="6" height="12" rx="1.5" fill="#eab334" stroke="#fff8ea" stroke-width="0.9" />
        <rect x="8.5" y="3" width="7" height="3.2" rx="1.5" fill="#fff8ea" />
        <rect x="17" y="6" width="6" height="12" rx="1.5" fill="#eab334" stroke="#fff8ea" stroke-width="0.9" />
        <rect x="16.5" y="4" width="7" height="3.2" rx="1.5" fill="#fff8ea" />
      </g>
    </svg>
  `;
}

export function renderLidSpriteSvg(thirstLevel = 0, seed = 0, compact = false) {
  const skinColors = ["#eab991", "#dca279", "#f0c5a1"];
  const hairColors = ["#2b1e1a", "#4e3322", "#1e1a18"];
  const skin = skinColors[seed % skinColors.length];
  const hair = hairColors[seed % hairColors.length];
  const size = compact ? 38 : 54;
  const height = compact ? 44 : 62;
  const auraColor = thirstLevel >= 3 ? "#f4c655" : thirstLevel >= 2 ? "#e84f3b" : "none";

  return `
    <svg class="sprite-svg sprite-lid thirst-${thirstLevel}" viewBox="0 0 76 88" width="${size}" height="${height}" aria-hidden="true">
      <ellipse cx="38" cy="83" rx="20" ry="4.5" fill="#080606" fill-opacity="0.5" />
      ${auraColor !== "none" ? `<circle cx="38" cy="44" r="30" fill="${auraColor}" fill-opacity="0.1" />` : ""}

      <!-- Benen -->
      <rect x="26" y="61" width="8.5" height="19" rx="3" fill="#232623" />
      <rect x="41.5" y="61" width="8.5" height="19" rx="3" fill="#232623" />

      <!-- Zwart pak met rode cummerbund en wit overhemd -->
      <rect x="21" y="34" width="34" height="31" rx="6" fill="#111312" />
      <rect x="22" y="43" width="32" height="11" fill="#d94037" />
      <polygon points="32,34 44,34 38,42" fill="#f3eddf" />
      <polygon points="36.5,35 39.5,35 38.8,44 37.2,44" fill="#d94037" />

      <!-- Linkerarm -->
      <rect x="15" y="38" width="7" height="17" rx="3" fill="#111312" />
      <circle cx="18.5" cy="56" r="3" fill="${skin}" />

      <!-- Rechterarm opgeheven met glas -->
      <path d="M54 41 L64 29 L68 33 L57 46 Z" fill="#111312" />
      <circle cx="65" cy="30" r="3.2" fill="${skin}" />
      <rect x="61" y="13" width="9" height="15" rx="2" fill="#eab334" stroke="#fff5e4" stroke-width="1" />
      <rect x="60" y="10.5" width="11" height="4" rx="1.8" fill="#fff8ea" />

      <!-- Hoofd -->
      <circle cx="38" cy="23" r="11.5" fill="${skin}" />
      <ellipse cx="38" cy="15.5" rx="12.5" ry="6" fill="${hair}" />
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

export function renderBouwvalTapSvg(tapCount = 1, activePour = false) {
  const count = Math.min(3, Math.max(1, Number(tapCount) || 1));
  const tapPositions =
    count === 1 ? [130] : count === 2 ? [94, 166] : [74, 130, 186];
  const barWidth = count === 1 ? 110 : count === 2 ? 156 : 194;
  const barX = 130 - barWidth / 2;

  const tapsMarkup = tapPositions.map((tx, idx) => `
    <g class="tap-spout" transform="translate(${tx}, 44)">
      <!-- Kraankop zwart & rood -->
      <rect x="-9" y="0" width="18" height="26" rx="4" fill="#161416" stroke="#d6a64c" stroke-width="1.4" />
      <rect x="-6" y="4" width="12" height="18" rx="2" fill="#d92b24" />
      <!-- Hendel -->
      <path d="M0 -18 L-3 4 L3 4 Z" fill="#161416" stroke="#e84f3b" stroke-width="1.3" />
      <circle cx="0" cy="-20" r="5" fill="#e84f3b" stroke="#f4c655" stroke-width="1.4" />
      <!-- Tapmond -->
      <path d="M-4.5 26 L4.5 26 L3 36 L-3 36 Z" fill="#d6a64c" />
      ${activePour ? `
        <!-- Gouden bierstraal & spetters -->
        <rect class="pour-stream delay-${idx}" x="-2.8" y="36" width="5.6" height="44" rx="2.5" fill="#ffd85c" fill-opacity="0.94" />
        <circle class="tap-splash delay-${idx}" cx="-6" cy="73" r="2.2" fill="#fff7d6" />
        <circle class="tap-splash delay-${idx}" cx="6" cy="72" r="2" fill="#ffd85c" />
      ` : ""}
      <!-- Glas onder de kraan -->
      <path d="M-13 68 L13 68 L10 96 L-10 96 Z" fill="#211816" fill-opacity="0.7" stroke="#f7eedc" stroke-opacity="0.65" stroke-width="1.4" />
      <path d="M-11 75 L11 75 L9 94 L-9 94 Z" fill="#f4b72e" />
      <ellipse cx="0" cy="75" rx="11.5" ry="3.4" fill="#fff8ea" />
    </g>
  `).join("");

  return `
    <svg class="bouwval-tap-svg" viewBox="0 0 260 170" width="260" height="170" aria-hidden="true">
      <!-- Barblad & lekplaat -->
      <rect x="20" y="138" width="220" height="18" rx="5" fill="#321815" stroke="#f4c655" stroke-width="1.5" />
      <rect x="34" y="134" width="192" height="6" rx="2" fill="#141112" stroke="#6c5d56" stroke-width="1" />

      <!-- Middenzuil (zwart-rood Astarte Bouwval) -->
      <rect x="108" y="66" width="44" height="72" rx="6" fill="#121012" stroke="#e84f3b" stroke-width="1.8" />
      <polygon points="108,74 152,96 152,114 108,92" fill="#9a1b17" />
      <polygon points="108,104 152,126 152,136 108,118" fill="#e84f3b" />

      <!-- Bovenbrug voor 1, 2 of 3 taps -->
      <rect x="${barX}" y="42" width="${barWidth}" height="24" rx="8" fill="#161315" stroke="#f4c655" stroke-width="1.8" />
      <rect x="${barX + 6}" y="46" width="${barWidth - 12}" height="7" rx="3" fill="#b8211b" />

      <!-- Tapkranen -->
      ${tapsMarkup}

      <!-- Bouwval Schildje -->
      <rect x="115" y="114" width="30" height="16" rx="3" fill="#181210" stroke="#f4c655" stroke-width="1" />
      <text x="130" y="125" text-anchor="middle" font-size="8.5" font-weight="800" fill="#f4c655" font-family="system-ui, sans-serif">${count} TAP${count > 1 ? "S" : ""}</text>
    </svg>
  `;
}

export function renderSoosCartoonSvg(active = false) {
  const windowFill = active ? "#ffe373" : "#6e5546";
  const doorGlow = active ? "#ffd24a" : "#4a382e";
  return `
    <svg class="soos-cartoon-svg" viewBox="0 0 280 112" width="280" height="92" aria-hidden="true">
      <!-- Donker mansardedak + middenkapel + ronde dakramen -->
      <polygon points="18,32 34,12 246,12 262,32" fill="#231f22" stroke="#141112" stroke-width="1.5" />
      <circle cx="70" cy="21" r="6" fill="#e8dfd2" stroke="#231f22" stroke-width="1.5" />
      <circle cx="70" cy="21" r="3" fill="#4f433c" />
      <circle cx="210" cy="21" r="6" fill="#e8dfd2" stroke="#231f22" stroke-width="1.5" />
      <circle cx="210" cy="21" r="3" fill="#4f433c" />
      <rect x="122" y="6" width="36" height="26" rx="2" fill="#f7f0e5" stroke="#231f22" stroke-width="1.5" />
      <polygon points="118,8 140,1 162,8" fill="#2a2427" />
      <rect x="131" y="12" width="18" height="14" rx="1.5" fill="${windowFill}" stroke="#3b312c" stroke-width="1.2" />

      <!-- Witte monumentale voorgevel -->
      <rect x="16" y="31" width="248" height="70" rx="2" fill="#faf3e8" stroke="#cfc3b2" stroke-width="1.5" />
      <!-- Kroonlijst en middenrisaliet -->
      <rect x="14" y="30" width="252" height="5" rx="1" fill="#e8dfd0" stroke="#9e907e" stroke-width="1" />
      <rect x="112" y="34" width="56" height="67" fill="#fffaf2" stroke="#ded3c3" stroke-width="1.2" />
      <rect x="16" y="65" width="248" height="3.5" fill="#e4dacb" />

      <!-- 5 Bovenramen -->
      <rect x="30" y="40" width="20" height="21" rx="1.5" fill="${windowFill}" stroke="#57483e" stroke-width="1.3" />
      <rect x="69" y="40" width="20" height="21" rx="1.5" fill="${windowFill}" stroke="#57483e" stroke-width="1.3" />
      <rect x="130" y="39" width="20" height="23" rx="1.5" fill="${windowFill}" stroke="#57483e" stroke-width="1.3" />
      <rect x="191" y="40" width="20" height="21" rx="1.5" fill="${windowFill}" stroke="#57483e" stroke-width="1.3" />
      <rect x="230" y="40" width="20" height="21" rx="1.5" fill="${windowFill}" stroke="#57483e" stroke-width="1.3" />

      <!-- Smeedijzeren balkonnetje midden -->
      <rect x="119" y="57" width="42" height="8" rx="1" fill="none" stroke="#2c2627" stroke-width="1.6" />
      <line x1="126" y1="57" x2="126" y2="65" stroke="#2c2627" stroke-width="1.2" />
      <line x1="133" y1="57" x2="133" y2="65" stroke="#2c2627" stroke-width="1.2" />
      <line x1="140" y1="57" x2="140" y2="65" stroke="#2c2627" stroke-width="1.2" />
      <line x1="147" y1="57" x2="147" y2="65" stroke="#2c2627" stroke-width="1.2" />
      <line x1="154" y1="57" x2="154" y2="65" stroke="#2c2627" stroke-width="1.2" />

      <!-- 4 Boogramen begane grond + ronde voordeur -->
      <path d="M30 96 L30 79 A10 8 0 0 1 50 79 L50 96 Z" fill="${windowFill}" stroke="#57483e" stroke-width="1.3" />
      <path d="M69 96 L69 79 A10 8 0 0 1 89 79 L89 96 Z" fill="${windowFill}" stroke="#57483e" stroke-width="1.3" />
      <path d="M126 101 L126 78 A14 11 0 0 1 154 78 L154 101 Z" fill="${doorGlow}" stroke="#362a25" stroke-width="1.5" />
      <path d="M191 96 L191 79 A10 8 0 0 1 211 79 L211 96 Z" fill="${windowFill}" stroke="#57483e" stroke-width="1.3" />
      <path d="M230 96 L230 79 A10 8 0 0 1 250 79 L250 96 Z" fill="${windowFill}" stroke="#57483e" stroke-width="1.3" />

      ${active ? `
        <!-- Tappers juichend met pils voor de Soos -->
        <g>
          <circle cx="105" cy="87" r="4.5" fill="#eab991" />
          <rect x="100" y="92" width="10" height="10" rx="2" fill="#151314" />
          <rect x="110" y="83" width="5" height="8" rx="1" fill="#ffd85c" stroke="#fff" stroke-width="0.6" />
          <circle cx="175" cy="87" r="4.5" fill="#dca279" />
          <rect x="170" y="92" width="10" height="10" rx="2" fill="#d92b24" />
          <rect x="165" y="83" width="5" height="8" rx="1" fill="#ffd85c" stroke="#fff" stroke-width="0.6" />
        </g>
      ` : ""}

      <!-- Zwart smeedijzeren hekwerk & boombakjes -->
      <line x1="12" y1="98" x2="268" y2="98" stroke="#181414" stroke-width="2" />
      <line x1="12" y1="104" x2="268" y2="104" stroke="#181414" stroke-width="2" />
      <path d="M24 94 v11 M38 94 v11 M52 94 v11 M66 94 v11 M80 94 v11 M94 94 v11 M186 94 v11 M200 94 v11 M214 94 v11 M228 94 v11 M242 94 v11 M256 94 v11" stroke="#181414" stroke-width="1.5" />
    </svg>
  `;
}

export function renderDispuutshuisSvg() {
  return `
    <svg viewBox="0 0 260 96" width="260" height="84" aria-hidden="true">
      <!-- Dispuutshuis met bierhalende foeten -->
      <rect x="14" y="24" width="96" height="62" rx="3" fill="#2c1110" stroke="#f4c655" stroke-width="1.5" />
      <polygon points="10,25 62,4 114,25" fill="#d92b24" stroke="#f4c655" stroke-width="1.4" />
      <rect x="24" y="34" width="16" height="20" rx="2" fill="#ffd95c" />
      <rect x="52" y="34" width="16" height="20" rx="2" fill="#ffd95c" />
      <rect x="80" y="34" width="16" height="20" rx="2" fill="#ffd95c" />
      <rect x="52" y="60" width="20" height="26" rx="2" fill="#140c0c" stroke="#e84f3b" stroke-width="1.2" />
      <!-- Bierhalende foeten met kratten -->
      <g class="foet-runner f1" transform="translate(132, 36)">
        <circle cx="12" cy="10" r="7" fill="#eab991" />
        <rect x="4" y="18" width="16" height="22" rx="4" fill="#171516" stroke="#e84f3b" stroke-width="1" />
        <rect x="16" y="18" width="16" height="12" rx="2" fill="#b8211b" stroke="#f4c655" stroke-width="1" />
        <rect x="18" y="13" width="4" height="6" fill="#ffd85c" />
        <rect x="24" y="13" width="4" height="6" fill="#ffd85c" />
      </g>
      <g class="foet-runner f2" transform="translate(192, 36)">
        <circle cx="12" cy="10" r="7" fill="#dca279" />
        <rect x="4" y="18" width="16" height="22" rx="4" fill="#171516" stroke="#e84f3b" stroke-width="1" />
        <rect x="16" y="18" width="16" height="12" rx="2" fill="#d6a64c" stroke="#fff5e1" stroke-width="1" />
        <rect x="18" y="13" width="4" height="6" fill="#ffd85c" />
        <rect x="24" y="13" width="4" height="6" fill="#ffd85c" />
      </g>
    </svg>
  `;
}

export function renderStratumSvg() {
  return `
    <svg viewBox="0 0 280 90" width="280" height="82" aria-hidden="true">
      <!-- Rij feestelijke Stratumseind panden -->
      <rect x="8" y="24" width="54" height="58" rx="3" fill="#4f1210" stroke="#f4c655" stroke-width="1.3" />
      <polygon points="8,24 35,8 62,24" fill="#c9231d" />
      <rect x="16" y="34" width="14" height="16" rx="2" fill="#ffe16a" />
      <rect x="38" y="34" width="14" height="16" rx="2" fill="#ffe16a" />
      <rect x="24" y="58" width="20" height="24" fill="#140c0c" stroke="#ff6b4a" />

      <rect x="68" y="14" width="66" height="68" rx="3" fill="#211214" stroke="#e84f3b" stroke-width="1.5" />
      <rect x="76" y="22" width="50" height="12" rx="2" fill="#d92b24" />
      <text x="101" y="31" text-anchor="middle" font-size="7.5" font-weight="800" fill="#fff6d9" font-family="system-ui, sans-serif">STRATUM</text>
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
    </svg>
  `;
}

export function renderBierfabriekSvg() {
  return `
    <svg viewBox="0 0 280 94" width="280" height="84" aria-hidden="true">
      <!-- Schoorstenen met gouden schuimstoom -->
      <rect x="34" y="8" width="14" height="32" rx="2" fill="#8e1916" stroke="#f4c655" stroke-width="1.3" />
      <rect x="60" y="12" width="14" height="28" rx="2" fill="#8e1916" stroke="#f4c655" stroke-width="1.3" />
      <circle cx="41" cy="5" r="5" fill="#fff4d6" fill-opacity="0.7" />
      <circle cx="67" cy="8" r="4.5" fill="#fff4d6" fill-opacity="0.65" />

      <!-- Fabriekshal & koperen/gouden brouwketels -->
      <rect x="18" y="36" width="142" height="50" rx="5" fill="#251011" stroke="#e84f3b" stroke-width="1.6" />
      <rect x="166" y="28" width="38" height="58" rx="14" fill="#e59b1a" stroke="#fff6d9" stroke-width="1.4" />
      <rect x="212" y="28" width="38" height="58" rx="14" fill="#f4b728" stroke="#fff6d9" stroke-width="1.4" />
      <path d="M166 44 L204 44" stroke="#9b1a16" stroke-width="3" />
      <path d="M212 44 L250 44" stroke="#9b1a16" stroke-width="3" />

      <!-- Astarte fabrieksschild & buis -->
      <rect x="30" y="48" width="118" height="22" rx="4" fill="#b8211b" stroke="#ffd45a" stroke-width="1.2" />
      <text x="89" y="62.5" text-anchor="middle" font-size="9" font-weight="800" fill="#fff8e1" font-family="system-ui, sans-serif">ASTARTE BROUWERIJ</text>
      <path d="M160 66 L262 66" stroke="#ffd85c" stroke-width="5" stroke-linecap="round" />
    </svg>
  `;
}

export function renderUnitIconSvg(generatorId, state) {
  if (generatorId === "groupie") {
    const tier = state.upgrades?.groupie_robot ? "robot" : state.upgrades?.groupie_shoes ? "shoes" : "base";
    return renderGroupieSpriteSvg(tier, 0);
  }
  if (generatorId === "lid") {
    const thirst = state.upgrades?.lid_thirst_3 ? 3 : state.upgrades?.lid_thirst_2 ? 2 : state.upgrades?.lid_thirst_1 ? 1 : 0;
    return renderLidSpriteSvg(thirst, 1, false);
  }
  if (generatorId === "bouwvalTap") {
    const tapCount = state.upgrades?.tap_3 ? 3 : state.upgrades?.tap_2 ? 2 : 1;
    return renderBouwvalTapSvg(tapCount, false);
  }
  if (generatorId === "dispuutshuis") {
    return renderDispuutshuisSvg();
  }
  if (generatorId === "soos") {
    return renderSoosCartoonSvg(true);
  }
  if (generatorId === "stratum") {
    return renderStratumSvg();
  }
  if (generatorId === "bierfabriek") {
    return renderBierfabriekSvg();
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
    case "groupie_robot":
      return `
        <svg viewBox="0 0 48 48" width="38" height="38" aria-hidden="true">
          <rect x="4" y="4" width="40" height="40" rx="8" fill="#181c20" stroke="#e84f3b" stroke-width="1.5" />
          <line x1="24" y1="9" x2="24" y2="14" stroke="#cbd4da" stroke-width="2" />
          <circle cx="24" cy="8" r="2.5" fill="#e84f3b" />
          <rect x="13" y="14" width="22" height="20" rx="6" fill="#9ca7af" stroke="#eef2f5" stroke-width="1.2" />
          <rect x="16" y="20" width="16" height="6" rx="3" fill="#14100f" />
          <rect x="18" y="21.5" width="12" height="3" rx="1.5" fill="#e84f3b" />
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
    default:
      return "";
  }
}
