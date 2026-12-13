// Shared path set for the interface, including one sigil for each deck.
const CWArt = (() => {
  const paths = {
    cards:'<path d="M8 3H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h1M9 5h10a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z"/><path d="m14 9 3 4-3 4-3-4Z" fill="currentColor" stroke="none"/>',
    shield:'<path d="M12 1 3 5v6c0 5 5 10 9 12 4-2 9-7 9-12V5L12 1Zm0 3 6.5 3v4c0 3-3.5 7-6.5 9V4Z" fill="currentColor" stroke="none"/>',
    tankUp:`<g stroke="none">
      <path fill="#ffe997" d="M1 3.8 7 6v10l-4.3-4 3.1.5L2 8.7l3.8 1.1L1 6.5ZM23 3.8 17 6v10l4.3-4-3.1.5L22 8.7l-3.8 1.1L23 6.5Z"/>
      <path fill="#ce7821" d="M12 .6 20 4v7q0 7-8 12.5Q4 18 4 11V4Z"/>
      <path fill="#fff3a7" d="M12 .6 20 4l-1.6 1.6L12 3 5.6 5.6 4 4Z"/>
      <path fill="#ffce55" d="M12 2.4 19 5v6q0 6-7 11Q5 17 5 11V5Z"/>
      <path fill="#163462" d="M12 4 17.5 6v5q0 5-5.5 9.1Q6.5 16 6.5 11V6Z"/>
      <path fill="#36739b" d="M12 4v16.1Q6.5 16 6.5 11V6Z"/>
      <path fill="#fff9dc" fill-rule="evenodd" d="M12.1 6.7h2.7v5.5h1.3v2h-1.3v2.5h-2.2v-2.5H8v-2Zm.5 2.6-2.2 2.9h2.2Z"/>
    </g>`,
    bolt:'<path fill="currentColor" stroke="none" d="M14 1 3 14h7L7 24 22 9h-8l5-8Z"/>',
    moon:'<path d="M18 18A9 9 0 0 1 9 3a10 10 0 1 0 12 12 9 9 0 0 1-3 3Z" fill="currentColor" stroke="none"/><path d="m16 2 1.5 5L22 9l-4.5 1L16 15l-1.6-5L10 9l4.4-2Z" fill="currentColor" stroke="none"/>',
    leaf:'<path d="M4 19C0 7 13 5 22 2c-2 12-4 19-16 18L18 7Z" stroke="none" fill="currentColor"/><path d="M2 22 16 9"/>',
    volume:'<path d="M3 9h4l5-5v16l-5-5H3z" fill="currentColor"/><path d="M16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
    mute:'<path d="M2 9h4l5-5v16l-5-5H2z" fill="currentColor"/><path d="m16 9 6 6m0-6-6 6"/>',
    full:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>',
    exitfull:'<path d="M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6"/>',
    help:'<path d="M3 5q5-2 9 1 4-3 9-1v15q-5-2-9 1-4-3-9-1ZM12 6v14"/>',
    close:'<path d="m6 6 12 12M18 6 6 18"/>',
    tick:'<path d="m4 12 5 5L20 6" stroke-width="3"/>',
    next:'<path d="M5 12h14m-6-6 6 6-6 6"/>', down:'<path d="m6 9 6 6 6-6" stroke-width="2.5"/>',
    dice:'<rect x="3" y="3" width="18" height="18" rx="4"/><g fill="currentColor" stroke="none"><circle cx="7.5" cy="7.5" r="1.55"/><circle cx="16.5" cy="16.5" r="1.55"/><circle cx="12" cy="12" r="1.55"/><circle cx="7.5" cy="16.5" r="1.55"/><circle cx="16.5" cy="7.5" r="1.55"/></g>',
    battle:'<g stroke-width="1.3" fill="currentColor"><path d="m2 2 4 1 12 13-2 2L3 6Z"/><path d="m22 2-4 1-6 6 2 2 7-5Zm-12 12-2-2-3 4 2 2Z"/></g><path d="m14 20 6-6m-3 3 5 5M4 14l6 6m-3-3-5 5" stroke-width="2.5"/>',
    heart:'<path fill="currentColor" d="M12 21 3 12C-2 5 7-1 12 6c5-7 14-1 9 6Z"/>',
    drop:'<path d="M12 1 3 12l9 11 9-11Z" fill="currentColor"/><path d="m12 4-6 8h6Z" fill="white" opacity=".65" stroke="none"/>',
    back:'<path d="M10 5 3 12l7 7M3 12h18"/>',
    reply:'<path d="m9 4-6 6 6 6M3 10h10q8 0 8 10" stroke-width="2.2"/>',
    skull:'<path d="M7 16a8.6 8.6 0 1 1 10 0v5H7Zm3 1v4m4-4v4"/><g fill="currentColor" stroke="none"><circle cx="8.5" cy="10" r="2.2"/><circle cx="15.5" cy="10" r="2.2"/><path d="m12 12 1.5 3h-3Z"/></g>',
    replay:'<path d="M4 5v6h6M4 11a8 8 0 1 1 2 7"/>',
    flag:'<path d="M5 22V3m0 1c6-5 9 5 16 0v11c-8 5-10-5-16 0"/>',
    log:'<path d="M6 4h15v14m-3-1H3v2a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2Zm0 0V6a2 2 0 1 1 4 0v3h-3M6 4v13m3-8h6m-6 4h4"/>',
    download:'<path d="M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5"/>',
    speed:'<path d="m3 6 7 6-7 6m10-12 7 6-7 6" stroke-width="2.4"/>',
    trap:'<path d="M8 8a4 4 0 1 1 6 3.5q-2 1-2 3M12 18v1" stroke-width="2.5"/>'
  };
  const icon = (key,cl='')=>'<svg class="icon '+cl+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" aria-hidden="true">'+paths[key]+'</svg>';
  const crest = `<svg class="crest" width="54" height="56" viewBox="0 0 60 64" aria-hidden="true">
    <defs>
      <linearGradient id="gold" x2="0.15" y2="1"><stop stop-color="#fff5c3"/><stop offset=".46" stop-color="#bf863b"/><stop offset=".7" stop-color="#ffdf84"/><stop offset="1" stop-color="#886031"/></linearGradient>
      <linearGradient id="blue" x2=".75" y2="1"><stop stop-color="#bffbff"/><stop offset=".5" stop-color="#47bde3"/><stop offset="1" stop-color="#103970"/></linearGradient>
    </defs><g stroke="url(#gold)" stroke-width="2.4" fill="#162233">
    <path d="M30 4 45 16 56 13 53 35 44 50 30 60 15 50 7 35 4 13 15 16Z"/>
    <path d="M4 13 16 24 9 22 18 34 8 30M56 13 44 24 51 22 42 34 52 30"/>
    <path d="M30 3 48 30 30 57 12 30Z" fill="#583820"/><path d="M30 11 42 30 30 49 18 30Z" fill="url(#blue)"/>
    </g><path fill="#f1ffff" d="M30 15 29 30 20 30Z"/><path fill="#183f80" d="M30 46V30h10Z"/>
    <path fill="url(#gold)" d="m30 0 4 6-4 5-4-5Zm0 53 4 5-4 6-4-6Z"/></svg>`;
  const ornament='<span class="orn" aria-hidden="true"><i></i><b></b><i></i></span>';
  const corners='<i class="edge tl"></i><i class="edge tr"></i><i class="edge bl"></i><i class="edge br"></i>';
  function portrait(k) {
    const n=CWData.decks[k].art;
    return '<span class="portrait" style="--px:'+(n%2*100)+'%;--py:'+(Math.floor(n/2)*100)+'%"></span>';
  }
  function tile(n){
    // A small inset prevents atlas seams while the cards scale.
    const size=n>=160?2:4,cell=n%16;
    return '<span class="tile atlas'+Math.floor(n/16)+'" style="--tx:'+((cell%size+.026)/(size-.948)*100)+'%;--ty:'+((Math.floor(cell/size)+.026)/(size-.948)*100)+'%"></span>';
  }
  // Center the visible shape of a number instead of the font's line box.
  // Measuring once at a large size keeps rounding below one screen pixel.
  const numerals=new Map();
  const measure=document.createElement('canvas').getContext('2d');
  const font='700 512px Cambria, Georgia, serif';
  function number(value){
    if(numerals.has(value)) return numerals.get(value);
    if(!measure) return String(value);
    measure.font=font;
    measure.textAlign='left';
    const m=measure.measureText(String(value));
    const box=[-m.actualBoundingBoxLeft,-m.actualBoundingBoxAscent,
      m.actualBoundingBoxLeft+m.actualBoundingBoxRight,
      m.actualBoundingBoxAscent+m.actualBoundingBoxDescent].join(' ');
    const html=`<svg class="badge-value" viewBox="${box}" preserveAspectRatio="xMidYMid meet"><text x="0" y="0" text-rendering="geometricPrecision" style="font:${font}">${value}</text></svg>`;
    numerals.set(value,html);
    return html;
  }
  return {icon,crest,ornament,corners,portrait,tile,number};
})();
