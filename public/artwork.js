export const characters = {
  bars: { name: 'Снежный барс', role: 'Хранитель гор' },
  aidana: { name: 'Айдана', role: 'Изобретательница' },
  arman: { name: 'Арман', role: 'Исследователь' },
  berkut: { name: 'Беркут', role: 'Степной орёл' },
  robot: { name: 'Робот Дос', role: 'Умный помощник' },
  fox: { name: 'Лисичка Корсак', role: 'Следопыт' },
};

export const scenery = {
  valley: { name: 'Горная долина', sky: '#7ec8e3', ground: '#4e9a62' },
  lake: { name: 'Горное озеро', sky: '#5ca4d6', ground: '#2a8b9d' },
  baikonur: { name: 'Космодром', sky: '#24295c', ground: '#6d5c52' },
  moon: { name: 'Лунная станция', sky: '#111633', ground: '#7c7b96' },
  steppe: { name: 'Весенняя степь', sky: '#86d2f0', ground: '#78b856' },
  yurt: { name: 'Юрта у реки', sky: '#9ad8ee', ground: '#69ad5b' },
  lab: { name: 'Робо-лаборатория', sky: '#dce8f8', ground: '#94a3b8' },
  park: { name: 'Умный парк', sky: '#8ad4f5', ground: '#59a867' },
};

export function sceneSvg(id) {
  let art = '';
  let skyTop = '#7ec8e3';
  let skyBottom = '#dff3fb';

  if (id === 'valley') {
    skyTop = '#5bb5df';
    skyBottom = '#d9f2fc';
    const trees = [32, 74, 120, 360, 410, 448].map((x, i) => {
      const h = 48 + (i % 3) * 14;
      const y = 248 + (i % 2) * 8;
      return `<rect x="${x - 3}" y="${y - 10}" width="6" height="16" fill="#5b4031"/>
        <polygon points="${x},${y - h} ${x - 20},${y - 8} ${x + 20},${y - 8}" fill="${i % 2 ? '#23684a' : '#2e7d5a'}"/>
        <polygon points="${x},${y - h - 10} ${x - 14},${y - h + 18} ${x + 14},${y - h + 18}" fill="${i % 2 ? '#2f825e' : '#3a966d'}"/>`;
    }).join('');
    art = `
      <circle cx="388" cy="68" r="28" fill="#ffe58f"/>
      <path d="M40 84q14-20 34-8q14-24 38-6q24-4 28 14H40Z" fill="#ffffff" opacity=".85"/>
      <path d="M180 62q12-16 28-6q10-18 28-4q18-4 22 10H180Z" fill="#ffffff" opacity=".75"/>
      <polygon points="0,235 88,108 175,235" fill="#6b8ba4"/>
      <polygon points="88,108 61,148 80,142 96,154 115,148" fill="#f7fbff"/>
      <polygon points="118,235 232,76 346,235" fill="#577894"/>
      <polygon points="232,76 196,128 219,121 236,136 254,122 268,128" fill="#ffffff"/>
      <polygon points="278,235 385,102 480,235" fill="#6b8ba4"/>
      <polygon points="385,102 355,142 377,136 393,148 414,140" fill="#f7fbff"/>
      <path d="M0 232q120-26 245 0t235-10v138H0Z" fill="#57a367"/>
      <path d="M0 278q140-28 280 0t200-14v96H0Z" fill="#468e56"/>
      <path d="M210 232q28 42-15 74t-45 54h66q22-34 50-60t-16-68Z" fill="#77c7e8" opacity=".85"/>
      ${trees}
      <circle cx="88" cy="312" r="4" fill="#ffd95a"/><circle cx="105" cy="325" r="4" fill="#ff8585"/>
      <circle cx="348" cy="308" r="4" fill="#ffd95a"/><circle cx="390" cy="328" r="4" fill="#fff4b8"/>`;
  } else if (id === 'lake') {
    skyTop = '#4495d1';
    skyBottom = '#cbe9f9';
    art = `
      <circle cx="104" cy="72" r="26" fill="#ffea9c"/>
      <polygon points="0,210 95,94 195,210" fill="#5a7791"/>
      <polygon points="95,94 67,131 90,125 106,137 123,130" fill="#ffffff"/>
      <polygon points="145,210 268,82 395,210" fill="#4c6985"/>
      <polygon points="268,82 231,126 258,119 274,132 293,121 305,126" fill="#ffffff"/>
      <polygon points="325,210 422,106 480,210" fill="#5e7c96"/>
      <path d="M0 206h480v104H0Z" fill="#2d94ab"/>
      <path d="M90 236h110M240 256h145M60 278h160" stroke="#9be4f5" stroke-width="3" stroke-linecap="round" opacity=".55"/>
      <path d="M0 296q120-26 240-6t240 8v62H0Z" fill="#4f995f"/>
      <path d="M350 288l22-18h54l-18 22Z" fill="#9a6c49"/>
      <path d="M352 288h58v8h-58Z" fill="#784f33"/>`;
  } else if (id === 'baikonur') {
    skyTop = '#192252';
    skyBottom = '#e88b68';
    const stars = Array.from({ length: 24 }, (_, i) => {
      const x = (i * 97 + 23) % 480;
      const y = (i * 53 + 12) % 140;
      return `<circle cx="${x}" cy="${y}" r="${i % 4 === 0 ? 2 : 1.2}" fill="#fff6cf" opacity=".85"/>`;
    }).join('');
    art = `
      ${stars}
      <path d="M0 245q130-18 250 4t230-6v117H0Z" fill="#7c6354"/>
      <rect x="0" y="278" width="480" height="82" fill="#595663"/>
      <rect x="195" y="254" width="106" height="28" rx="4" fill="#43414d"/>
      <rect x="218" y="130" width="12" height="126" fill="#6f7a8f"/>
      <path d="M218 150h30M218 182h26M218 214h28" stroke="#8e9bb3" stroke-width="4"/>
      <rect x="242" y="142" width="24" height="106" rx="10" fill="#eef3f9"/>
      <polygon points="254,104 242,144 266,144" fill="#e5534b"/>
      <polygon points="242,226 228,252 242,248" fill="#e5534b"/>
      <polygon points="266,226 280,252 266,248" fill="#e5534b"/>
      <circle cx="254" cy="168" r="6" fill="#47a4de" stroke="#2c3e50" stroke-width="2"/>
      <path d="M244 248q10 26 20 0Z" fill="#ffb84d"/>`;
  } else if (id === 'moon') {
    skyTop = '#0c102b';
    skyBottom = '#242c5c';
    const stars = Array.from({ length: 34 }, (_, i) => {
      const x = (i * 109 + 19) % 480;
      const y = (i * 67 + 14) % 210;
      return `<circle cx="${x}" cy="${y}" r="${i % 5 === 0 ? 2.4 : 1.2}" fill="#ffffff" opacity=".9"/>`;
    }).join('');
    art = `
      ${stars}
      <circle cx="386" cy="76" r="32" fill="#3a86ff"/>
      <path d="M366 64q14-12 28-4q8 14-6 24q-18 6-22-20Z" fill="#52b788"/>
      <path d="M394 82q10-4 14 8q-8 10-16 4Z" fill="#52b788"/>
      <path d="M0 242q110-28 240 2t240-10v126H0Z" fill="#8b8ba8"/>
      <ellipse cx="92" cy="296" rx="38" ry="10" fill="#676784"/>
      <ellipse cx="386" cy="316" rx="48" ry="12" fill="#676784"/>
      <path d="M168 244a48 44 0 0 1 96 0Z" fill="#d9e8ff" opacity=".9"/>
      <rect x="162" y="242" width="108" height="14" rx="4" fill="#4b556b"/>
      <rect x="206" y="220" width="20" height="24" rx="3" fill="#ffcf56"/>`;
  } else if (id === 'steppe') {
    skyTop = '#6dc7ee';
    skyBottom = '#e4f5fc';
    const tulips = [42, 78, 128, 174, 294, 344, 396, 442].map((x, i) => {
      const y = 278 + (i % 3) * 20;
      const color = i % 2 === 0 ? '#e63946' : '#ffb703';
      return `<path d="M${x} ${y + 16}v-14" stroke="#2d7a47" stroke-width="2.5"/>
        <path d="M${x - 6} ${y}q6 10 12 0l-3-7-3 4-3-4Z" fill="${color}"/>`;
    }).join('');
    art = `
      <circle cx="395" cy="70" r="30" fill="#ffe169"/>
      <path d="M56 76q14-18 32-8q14-20 34-4q20-2 24 12H56Z" fill="#ffffff" opacity=".88"/>
      <path d="M210 52q4-7 10-3q6-4 10 3" fill="none" stroke="#3c4856" stroke-width="2" stroke-linecap="round"/>
      <path d="M240 66q4-7 10-3q6-4 10 3" fill="none" stroke="#3c4856" stroke-width="2" stroke-linecap="round"/>
      <path d="M0 220q120-34 240-10t240-6v156H0Z" fill="#89c459"/>
      <path d="M0 264q150-24 290 2t190-10v104H0Z" fill="#6fb045"/>
      ${tulips}`;
  } else if (id === 'yurt') {
    skyTop = '#74c6eb';
    skyBottom = '#e6f6fc';
    art = `
      <circle cx="88" cy="68" r="26" fill="#ffe169"/>
      <path d="M0 218q130-26 260-4t220-12v158H0Z" fill="#77b857"/>
      <path d="M0 292q160-20 260 12t220-8v64H0Z" fill="#4ea8de"/>
      <path d="M0 292q160-20 260 12t220-8" fill="none" stroke="#a9def9" stroke-width="4" opacity=".6"/>
      <path d="M168 232v-54q72-52 144 0v54Z" fill="#f7f4eb" stroke="#cbbba0" stroke-width="3"/>
      <path d="M168 182h144" stroke="#d64045" stroke-width="6"/>
      <path d="M214 146q26-14 52 0" fill="none" stroke="#9e2a2b" stroke-width="4"/>
      <rect x="224" y="186" width="32" height="46" rx="3" fill="#8c583a" stroke="#d64045" stroke-width="3"/>
      <path d="M240 186v46" stroke="#613b25" stroke-width="2"/>`;
  } else if (id === 'lab') {
    skyTop = '#dce8f8';
    skyBottom = '#eff5fc';
    art = `
      <rect x="34" y="34" width="210" height="130" rx="10" fill="#a2d2ff" stroke="#5c7699" stroke-width="6"/>
      <path d="M56 144l46-46 38 28 52-52 40 34v36H56Z" fill="#72efdd" opacity=".45"/>
      <rect x="278" y="42" width="166" height="96" rx="8" fill="#1e293b" stroke="#475569" stroke-width="5"/>
      <path d="M298 68h58M298 86h94M298 104h72" stroke="#38bdf8" stroke-width="5" stroke-linecap="round"/>
      <circle cx="408" cy="102" r="16" fill="none" stroke="#a78bfa" stroke-width="4"/>
      <rect x="0" y="246" width="480" height="114" fill="#cbd5e1"/>
      <path d="M0 282h480M0 322h480M120 246l-40 114M360 246l40 114" stroke="#94a3b8" stroke-width="2"/>
      <rect x="312" y="192" width="110" height="58" rx="6" fill="#64748b"/>
      <rect x="332" y="166" width="46" height="26" rx="4" fill="#38bdf8"/>`;
  } else {
    skyTop = '#6ec6f0';
    skyBottom = '#e4f5fc';
    art = `
      <circle cx="386" cy="68" r="26" fill="#ffe169"/>
      <rect x="42" y="140" width="46" height="106" rx="4" fill="#b8c9de"/>
      <rect x="104" y="114" width="54" height="132" rx="4" fill="#9fb5d1"/>
      <rect x="320" y="130" width="60" height="116" rx="4" fill="#b8c9de"/>
      <path d="M222 246l12-104h12l12 104Z" fill="#e2e8f0" stroke="#94a3b8" stroke-width="2"/>
      <circle cx="240" cy="128" r="20" fill="#ffd166" stroke="#e09f3e" stroke-width="3"/>
      <path d="M0 242h480v118H0Z" fill="#5eb26c"/>
      <path d="M165 360l55-118h40l55 118Z" fill="#e5dcc5"/>
      <circle cx="72" cy="224" r="24" fill="#388e58"/><rect x="68" y="236" width="8" height="22" fill="#6b4b35"/>
      <circle cx="412" cy="226" r="26" fill="#388e58"/><rect x="408" y="238" width="8" height="22" fill="#6b4b35"/>`;
  }

  const gradId = `sky-${id}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 360" preserveAspectRatio="xMidYMid slice">
    <defs><linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="${skyTop}"/><stop offset="100%" stop-color="${skyBottom}"/></linearGradient></defs>
    <rect width="480" height="360" fill="url(#${gradId})"/>
    ${art}
  </svg>`;
}

export function characterSvg(id, active = false) {
  const jump = active ? -5 : 0;
  const sparkle = active
    ? `<path d="M68 14l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z" fill="#ffd166"/>`
    : '';
  let body = '';

  if (id === 'bars') {
    body = `
      <path d="M56 64q18-16 18-30q0-8-8-4q-6 14-16 24Z" fill="#dce3ea" stroke="#334155" stroke-width="2.2"/>
      <path d="M32 62q-10 14 0 20h18q10-6 0-20Z" fill="#e5ebf1" stroke="#334155" stroke-width="2.2"/>
      <path d="M34 54h14v22H34Z" fill="#3b82f6"/>
      <path d="M26 58l-10 ${active ? -10 : 8}M56 58l10 ${active ? -12 : 8}" stroke="#dce3ea" stroke-width="7" stroke-linecap="round"/>
      <circle cx="24" cy="30" r="8" fill="#dce3ea" stroke="#334155" stroke-width="2.2"/>
      <circle cx="56" cy="30" r="8" fill="#dce3ea" stroke="#334155" stroke-width="2.2"/>
      <ellipse cx="40" cy="40" rx="20" ry="18" fill="#eef2f6" stroke="#334155" stroke-width="2.2"/>
      <ellipse cx="40" cy="45" rx="11" ry="8" fill="#ffffff"/>
      <circle cx="30" cy="32" r="2.2" fill="#64748b"/><circle cx="50" cy="32" r="2.2" fill="#64748b"/><circle cx="40" cy="27" r="2" fill="#64748b"/>
      ${active
        ? `<rect x="24" y="34" width="14" height="8" rx="3" fill="#0f172a"/><rect x="42" y="34" width="14" height="8" rx="3" fill="#0f172a"/><path d="M38 37h4" stroke="#0f172a" stroke-width="2"/>`
        : `<circle cx="32" cy="38" r="3.4" fill="#1e293b"/><circle cx="48" cy="38" r="3.4" fill="#1e293b"/><circle cx="33" cy="37" r="1.1" fill="#ffffff"/><circle cx="49" cy="37" r="1.1" fill="#ffffff"/>`}
      <polygon points="37,43 43,43 40,46" fill="#f472b6"/>
      <path d="M36 49q4 4 8 0" fill="none" stroke="#334155" stroke-width="1.8" stroke-linecap="round"/>`;
  } else if (id === 'aidana') {
    body = `
      <rect x="26" y="52" width="28" height="24" rx="7" fill="#0ea5e9" stroke="#1e293b" stroke-width="2.2"/>
      <path d="M24 56l-10 ${active ? -14 : 10}M56 56l10 ${active ? -16 : 10}" stroke="#38bdf8" stroke-width="7" stroke-linecap="round"/>
      <rect x="31" y="74" width="7" height="10" rx="3" fill="#334155"/>
      <rect x="42" y="74" width="7" height="10" rx="3" fill="#334155"/>
      <circle cx="21" cy="36" r="8" fill="#1e293b"/>
      <circle cx="59" cy="36" r="8" fill="#1e293b"/>
      <circle cx="40" cy="36" r="17" fill="#fcd5b5" stroke="#1e293b" stroke-width="2.2"/>
      <path d="M23 32q17-16 34 0q-6-16-17-16t-17 16Z" fill="#1e293b"/>
      <circle cx="34" cy="37" r="3" fill="#1e293b"/><circle cx="46" cy="37" r="3" fill="#1e293b"/>
      <circle cx="35" cy="36" r="1" fill="#ffffff"/><circle cx="47" cy="36" r="1" fill="#ffffff"/>
      <path d="M35 44q5 4 10 0" fill="none" stroke="#be123c" stroke-width="2" stroke-linecap="round"/>
      ${active ? `<rect x="54" y="34" width="14" height="10" rx="2" fill="#7dd3fc" stroke="#0284c7" stroke-width="1.8"/>` : ''}`;
  } else if (id === 'arman') {
    body = `
      <rect x="25" y="50" width="30" height="26" rx="8" fill="#f8fafc" stroke="#334155" stroke-width="2.2"/>
      <rect x="33" y="57" width="14" height="9" rx="2" fill="#38bdf8"/>
      <path d="M25 56l-10 ${active ? -12 : 10}M55 56l10 ${active ? -12 : 10}" stroke="#e2e8f0" stroke-width="7" stroke-linecap="round"/>
      <rect x="30" y="74" width="8" height="10" rx="3" fill="#f97316"/>
      <rect x="42" y="74" width="8" height="10" rx="3" fill="#f97316"/>
      <circle cx="40" cy="35" r="19" fill="#f8fafc" stroke="#334155" stroke-width="2.2"/>
      <circle cx="40" cy="35" r="15" fill="${active ? '#38bdf8' : '#fcd5b5'}" opacity="${active ? '.88' : '1'}"/>
      ${active
        ? `<path d="M31 31q8-6 16 0" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round"/>`
        : `<path d="M26 28q14-10 28 0q-6-10-14-10t-14 10Z" fill="#292524"/>
           <circle cx="34" cy="36" r="2.8" fill="#1e293b"/><circle cx="46" cy="36" r="2.8" fill="#1e293b"/>
           <circle cx="35" cy="35" r="1" fill="#ffffff"/><circle cx="47" cy="35" r="1" fill="#ffffff"/>
           <path d="M36 42q4 4 8 0" fill="none" stroke="#334155" stroke-width="1.8" stroke-linecap="round"/>`}`;
  } else if (id === 'berkut') {
    body = `
      <path d="${active ? 'M26 52L4 34l10 22zM54 52l22-18-10 22z' : 'M26 52l-10 18 10 2zM54 52l10 18-10 2z'}" fill="#78350f" stroke="#451a03" stroke-width="2"/>
      <ellipse cx="40" cy="60" rx="14" ry="17" fill="#92400e" stroke="#451a03" stroke-width="2.2"/>
      <ellipse cx="40" cy="62" rx="8" ry="11" fill="#fde68a"/>
      <path d="M34 77v7M46 77v7" stroke="#f59e0b" stroke-width="3" stroke-linecap="round"/>
      <circle cx="40" cy="34" r="16" fill="#78350f" stroke="#451a03" stroke-width="2.2"/>
      <path d="M27 32q13-12 26 0" fill="#fef3c7"/>
      <circle cx="33" cy="34" r="3" fill="#1e293b"/><circle cx="47" cy="34" r="3" fill="#1e293b"/>
      <circle cx="34" cy="33" r="1" fill="#ffffff"/><circle cx="48" cy="33" r="1" fill="#ffffff"/>
      <polygon points="36,38 44,38 40,46" fill="#f59e0b" stroke="#451a03" stroke-width="1.5"/>`;
  } else if (id === 'robot') {
    body = `
      <path d="M40 20V9" stroke="#334155" stroke-width="3"/>
      <circle cx="40" cy="8" r="4.5" fill="${active ? '#facc15' : '#38bdf8'}" stroke="#334155" stroke-width="1.8"/>
      <rect x="23" y="53" width="34" height="24" rx="7" fill="#38bdf8" stroke="#1e293b" stroke-width="2.2"/>
      <circle cx="40" cy="65" r="5" fill="${active ? '#facc15' : '#e0f2fe'}"/>
      <path d="M22 57l-10 ${active ? -12 : 8}M58 57l10 ${active ? -12 : 8}" stroke="#64748b" stroke-width="6" stroke-linecap="round"/>
      <rect x="29" y="77" width="8" height="8" rx="2" fill="#475569"/>
      <rect x="43" y="77" width="8" height="8" rx="2" fill="#475569"/>
      <rect x="16" y="20" width="48" height="34" rx="10" fill="#7dd3fc" stroke="#1e293b" stroke-width="2.2"/>
      <rect x="22" y="26" width="36" height="22" rx="6" fill="#0f172a"/>
      ${active
        ? `<text x="30" y="40" font-size="11" fill="#facc15">★</text><text x="43" y="40" font-size="11" fill="#facc15">★</text>`
        : `<circle cx="32" cy="36" r="3" fill="#38bdf8"/><circle cx="48" cy="36" r="3" fill="#38bdf8"/>`}
      <path d="M34 43q6 4 12 0" fill="none" stroke="#38bdf8" stroke-width="2" stroke-linecap="round"/>`;
  } else {
    body = `
      <path d="M54 64q18-16 20-6q-2 12-20 16Z" fill="#f97316" stroke="#431407" stroke-width="2.2"/>
      <ellipse cx="40" cy="64" rx="13" ry="15" fill="#fb923c" stroke="#431407" stroke-width="2.2"/>
      <path d="M28 54h24v6H28Z" fill="#e11d48"/>
      <path d="M27 58l-9 ${active ? -10 : 8}M53 58l9 ${active ? -10 : 8}" stroke="#fb923c" stroke-width="6" stroke-linecap="round"/>
      <polygon points="20,34 19,12 36,24" fill="#fb923c" stroke="#431407" stroke-width="2.2"/>
      <polygon points="60,34 61,12 44,24" fill="#fb923c" stroke="#431407" stroke-width="2.2"/>
      <ellipse cx="40" cy="38" rx="19" ry="16" fill="#fb923c" stroke="#431407" stroke-width="2.2"/>
      <path d="M24 41q8-4 16 1 8-5 16-1-3 12-16 12t-16-12Z" fill="#fff7ed"/>
      <circle cx="32" cy="36" r="3" fill="#1e293b"/><circle cx="48" cy="36" r="3" fill="#1e293b"/>
      <circle cx="33" cy="35" r="1" fill="#ffffff"/><circle cx="49" cy="35" r="1" fill="#ffffff"/>
      <circle cx="40" cy="43" r="2.6" fill="#1e293b"/>
      <path d="M36 47q4 3 8 0" fill="none" stroke="#431407" stroke-width="1.8" stroke-linecap="round"/>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="86" viewBox="0 0 80 86">
    <g transform="translate(0 ${jump})">
      ${body}
      ${sparkle}
    </g>
  </svg>`;
}

export function overlaySvg(format) {
  if (format === 'game') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 360" preserveAspectRatio="none">
      <line x1="40" y1="312" x2="430" y2="312" stroke="#ffffff" stroke-width="4" stroke-dasharray="10 6" opacity=".65"/>
      <rect x="135" y="274" width="16" height="38" rx="4" fill="#ef476f" stroke="#ffffff" stroke-width="2"/>
      <rect x="225" y="274" width="16" height="38" rx="4" fill="#ef476f" stroke="#ffffff" stroke-width="2"/>
      <rect x="315" y="274" width="16" height="38" rx="4" fill="#ef476f" stroke="#ffffff" stroke-width="2"/>
      <text x="406" y="232" font-size="22">🏁</text>
    </svg>`;
  }
  if (format === 'quest') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 360" preserveAspectRatio="none">
      <path d="M74 286 Q145 215 205 270 T340 245" fill="none" stroke="#ffe680" stroke-width="4" stroke-dasharray="8 8" opacity=".9"/>
      <circle cx="145" cy="248" r="12" fill="#7049ee" stroke="#ffe680" stroke-width="2.5"/>
      <text x="145" y="253" text-anchor="middle" fill="#fff" font-size="12" font-weight="800">1</text>
      <circle cx="225" cy="272" r="12" fill="#7049ee" stroke="#ffe680" stroke-width="2.5"/>
      <text x="225" y="277" text-anchor="middle" fill="#fff" font-size="12" font-weight="800">2</text>
      <circle cx="305" cy="248" r="12" fill="#7049ee" stroke="#ffe680" stroke-width="2.5"/>
      <text x="305" y="253" text-anchor="middle" fill="#fff" font-size="12" font-weight="800">3</text>
    </svg>`;
  }
  if (format === 'cartoon') {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 360" preserveAspectRatio="none">
      <rect x="0" y="0" width="480" height="20" fill="#18122b" opacity=".82"/>
      <rect x="0" y="340" width="480" height="20" fill="#18122b" opacity=".82"/>
      <path d="M18 6h14v8H18zm32 0h14v8H50zm32 0h14v8H82zm32 0h14v8h-14zm260 0h14v8h-14zm32 0h14v8h-14zm32 0h14v8h-14z" fill="#fff" opacity=".45"/>
      <path d="M18 346h14v8H18zm32 0h14v8H50zm32 0h14v8H82zm32 0h14v8h-14zm260 0h14v8h-14zm32 0h14v8h-14zm32 0h14v8h-14z" fill="#fff" opacity=".45"/>
    </svg>`;
  }
  return '';
}

export const loginBadges = {
  bars: { name: 'Барс', nameKz: 'Барыс', emoji: '🐆' },
  aidana: { name: 'Айдана', nameKz: 'Айдана', emoji: '👧' },
  arman: { name: 'Арман', nameKz: 'Арман', emoji: '🧑‍🚀' },
  berkut: { name: 'Беркут', nameKz: 'Бүркіт', emoji: '🦅' },
  robot: { name: 'Робот Дос', nameKz: 'Дос роботы', emoji: '🤖' },
  fox: { name: 'Лисичка', nameKz: 'Түлкі', emoji: '🦊' },
  rocket: { name: 'Ракета', nameKz: 'Зымыран', emoji: '🚀' },
  crystal: { name: 'Кристалл', nameKz: 'Кристалл', emoji: '💎' },
  star: { name: 'Звезда', nameKz: 'Жұлдыз', emoji: '⭐' },
  planet: { name: 'Планета', nameKz: 'Ғаламшар', emoji: '🪐' },
  yurt: { name: 'Юрта', nameKz: 'Киіз үй', emoji: '⛺' },
  tulip: { name: 'Тюльпан', nameKz: 'Қызғалдақ', emoji: '🌷' },
  mountain: { name: 'Горы', nameKz: 'Таулар', emoji: '🏔️' },
  laptop: { name: 'Ноутбук', nameKz: 'Ноутбук', emoji: '💻' },
  gamepad: { name: 'Геймпад', nameKz: 'Геймпад', emoji: '🎮' },
  lightning: { name: 'Молния', nameKz: 'Найзағай', emoji: '⚡' },
  compass: { name: 'Компас', nameKz: 'Тұсбағдар', emoji: '🧭' },
  key: { name: 'Ключ', nameKz: 'Кілт', emoji: '🗝️' },
  crown: { name: 'Корона', nameKz: 'Тәж', emoji: '👑' },
  sun: { name: 'Солнце', nameKz: 'Күн', emoji: '☀️' },
  shield: { name: 'Щит', nameKz: 'Қалқан', emoji: '🛡️' },
  book: { name: 'Книга', nameKz: 'Кітап', emoji: '📘' },
  apple: { name: 'Яблоко', nameKz: 'Алма', emoji: '🍎' },
  medal: { name: 'Медаль', nameKz: 'Медаль', emoji: '🏅' },
  comet: { name: 'Комета', nameKz: 'Комета', emoji: '☄️' },
  owl: { name: 'Сова', nameKz: 'Үкі', emoji: '🦉' },
  tiger: { name: 'Тигрёнок', nameKz: 'Жолбарыс', emoji: '🐯' },
  lion: { name: 'Львёнок', nameKz: 'Арыстан', emoji: '🦁' },
  dolphin: { name: 'Дельфин', nameKz: 'Дельфин', emoji: '🐬' },
  butterfly: { name: 'Бабочка', nameKz: 'Көбелек', emoji: '🦋' },
  rainbow: { name: 'Радуга', nameKz: 'Кемпірқосақ', emoji: '🌈' },
  balloon: { name: 'Шар', nameKz: 'Шар', emoji: '🎈' },
  camera: { name: 'Камера', nameKz: 'Камера', emoji: '🎬' },
  trophy: { name: 'Кубок', nameKz: 'Кубок', emoji: '🏆' },
  magnet: { name: 'Магнит', nameKz: 'Магнит', emoji: '🧲' },
  bell: { name: 'Звонок', nameKz: 'Қоңырау', emoji: '🔔' },
};

export function badgeSvg(id) {
  if (characters[id]) return characterSvg(id, false);
  if (id === 'rocket') {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="86" viewBox="0 0 80 86">
      <path d="M40 10c14 14 18 32 16 48H24c-2-16 2-34 16-48Z" fill="#eef3f9" stroke="#1e293b" stroke-width="2.4"/>
      <path d="M40 10c7 7 11 15 13 23H27c2-8 6-16 13-23Z" fill="#ef4444"/>
      <polygon points="24,44 12,60 24,58" fill="#ef4444" stroke="#1e293b" stroke-width="2"/>
      <polygon points="56,44 68,60 56,58" fill="#ef4444" stroke="#1e293b" stroke-width="2"/>
      <circle cx="40" cy="40" r="8" fill="#38bdf8" stroke="#1e293b" stroke-width="2.2"/>
      <path d="M32 58q8 20 16 0Z" fill="#f59e0b"/>
    </svg>`;
  }
  if (id === 'crystal') {
    return `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="86" viewBox="0 0 80 86">
      <polygon points="40,10 64,34 40,76 16,34" fill="#38bdf8" stroke="#1e293b" stroke-width="2.4"/>
      <polygon points="40,10 52,34 40,76 28,34" fill="#7dd3fc"/>
      <polygon points="16,34 64,34 40,24" fill="#bae6fd" opacity=".7"/>
    </svg>`;
  }
  const emoji = loginBadges[id]?.emoji || '✦';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="80" height="86" viewBox="0 0 80 86">
    <circle cx="40" cy="43" r="32" fill="#f3edff" stroke="#7049ee" stroke-width="2.4"/>
    <text x="40" y="55" text-anchor="middle" font-size="36">${emoji}</text>
  </svg>`;
}
