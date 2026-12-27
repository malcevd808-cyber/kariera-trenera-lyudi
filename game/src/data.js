'use strict';
// ---------- player base from a table (xlsx or csv) ----------
// row: [club,name,ru,country,birthYear,dayOfYear,positions,rating,potential,height,number,loanFrom,foot,captain,skills,photoKey,id]
let DB0 = null,
  DPX = { p: {}, a: [] };
const pk = x => x[15] || x[1];
// photo key: people with the same name are told apart by birth date
const phk = x => {
  const k = pk(x);
  return DUPN.has(k) ? k + '|' + (D(x[4], 1, 1) + x[5]) : k;
};
const idOf = (x, i) => x[16] || i + 1;
function dbApply() {
  const byK = {};
  DB0.forEach((x, i) => {
    byK[x[1]] = byK[x[1]] === undefined ? i : byK[x[1]];
  });
  const ES = DB.est || {},
    out = DB0.map((x, i) => {
      x[16] = i + 1;
      x[17] = ES[i] || 0;
      return x;
    }),
    del = new Set();
  for (const id in DPX.p) {
    const q = DPX.p[id];
    let i = +id - 1;
    if (!DB0[i] || DB0[i][1] !== q.k) i = byK[q.k];
    if (i === undefined) continue;
    if (!q.r) del.add(i);
    else {
      const r = q.r.slice();
      r[16] = i + 1;
      r[15] = DB0[i][1];
      out[i] = r;
    }
  }
  DB.players = out.filter((x, i) => !del.has(i)).concat(DPX.a.map(x => x.slice()));
}
async function dbBoot() {
  DB0 = DB.players;
  {
    const c = {};
    for (const x of DB0) {
      const k = x[1];
      c[k] = (c[k] || 0) + 1;
    }
    DUPN = new Set(Object.keys(c).filter(k => c[k] > 1));
  }
  const d = await DBX.get('dpx');
  if (d && d.p) DPX = d;
  dbApply();
}
const hn = s =>
  String(s ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[^a-zа-я0-9]/g, '');
const HDR = {
  id: 'id,ид',
  n: 'имя,игрок,имяигрока,name,player,playername,longname,fullname',
  sn: 'shortname',
  ru: 'имяпорусски,русскоеимя,nameru',
  club: 'клуб,команда,club,clubname,team,teamname,squad,currentclub,currentclubname',
  nat: 'страна,гражданство,сборная,nationality,nationalityname,country,nation,countryofcitizenship',
  b: 'датарождения,деньрождения,dob,dateofbirth,birthdate,birthday,born',
  age: 'возраст,age',
  pos: 'позиция,позиции,амплуа,position,positions,playerpositions,pos,bestposition,subposition',
  pos2: 'другиепозиции,втораяпозиция,secondposition,otherpositions',
  o: 'рейтинг,общийрейтинг,overall,rating,ovr,ova',
  pt: 'потенциал,potential,pot',
  ht: 'рост,ростсм,height,heightcm,heightincm',
  no: 'номер,number,shirtnumber,jerseynumber,clubjerseynumber,kitnumber',
  ft: 'нога,foot,preferredfoot',
  lo: 'арендованиз,арендаиз,loanedfrom,onloanfrom,clubloanedfrom',
  s0: 'скорость,скоростьпрыжок,pace,pac',
  s1: 'удар,ударловля,shooting,sho',
  s2: 'пас,пасвводмяча,passing,pas',
  s3: 'техника,дриблинг,техникареакция,dribbling,dri',
  s4: 'оборона,защита,оборонаскорость,defending,def',
  s5: 'сила,физподготовка,силапозиция,physic,physical,physicality,phy',
  del: 'удалить,delete',
};
const HDC = {
  id: 'id,ид',
  n: 'название,клуб,name,club,clubname',
  ru: 'названиепорусски',
  ab: 'сокращение,abbreviation,abbr,code',
  c1: 'цвет1,color1,primarycolor',
  c2: 'цвет2,color2,secondarycolor',
  pat: 'рисунокформы,pattern',
  r: 'сила,strength,overall',
  st: 'стадион,stadium,stadiumname',
  cap: 'вместимость,capacity,stadiumseats',
};
const hmap = H => {
  const m = {};
  for (const k in H) for (const a of H[k].split(',')) m[hn(a)] = k;
  return m;
};
const PATN = {
  s: 'однотонная',
  v: 'вертикальные полосы',
  h: 'горизонтальные полосы',
  b: 'две половины',
  d: 'диагональ',
  c: 'полоса по центру',
  q: 'четверти',
};
// ---------- readers ----------
async function zipText(file, want) {
  const o = {};
  for (const f of await unzip(file, n => want.test(n))) o[f.name] = await (await f.blob()).text();
  return o;
}
async function readXlsx(file) {
  const F = await zipText(
      file,
      /^xl\/(workbook\.xml|_rels\/workbook\.xml\.rels|sharedStrings\.xml|worksheets\/[^/]+\.xml)$/i
    ),
    px = t => new DOMParser().parseFromString(t, 'application/xml'),
    T = (e, n) => [...e.getElementsByTagNameNS('*', n)];
  if (!F['xl/workbook.xml']) throw new Error('xlsx');
  const rel = {};
  if (F['xl/_rels/workbook.xml.rels'])
    for (const r of T(px(F['xl/_rels/workbook.xml.rels']), 'Relationship'))
      rel[r.getAttribute('Id')] = r.getAttribute('Target').replace(/^\/?(xl\/)?/, 'xl/');
  const ss = F['xl/sharedStrings.xml']
    ? T(px(F['xl/sharedStrings.xml']), 'si').map(s =>
        T(s, 't')
          .filter(t => t.parentNode.localName !== 'rPh')
          .map(t => t.textContent)
          .join('')
      )
    : [];
  const out = [];
  const col = r => {
    let n = 0;
    for (const c of r) {
      const v = c.charCodeAt(0);
      if (v < 65) break;
      n = n * 26 + v - 64;
    }
    return n - 1;
  };
  T(px(F['xl/workbook.xml']), 'sheet').forEach((s, i) => {
    const id =
        s.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'id') ||
        s.getAttribute('r:id'),
      x = F[rel[id]] || F[`xl/worksheets/sheet${i + 1}.xml`];
    if (!x) return;
    const rows = [];
    for (const r of T(px(x), 'row')) {
      const a = [];
      let j = 0;
      for (const c of r.children) {
        if (c.localName !== 'c') continue;
        const rf = c.getAttribute('r');
        if (rf) j = col(rf);
        const t = c.getAttribute('t');
        let v = '';
        if (t === 'inlineStr')
          v = T(c, 't')
            .map(q => q.textContent)
            .join('');
        else {
          const e = T(c, 'v')[0];
          if (e) {
            v = e.textContent;
            if (t === 's') v = ss[+v] ?? '';
            else if (t === 'e') v = '';
            else if (t !== 'str' && t !== 'b') v = +v;
          }
        }
        a[j++] = v;
      }
      rows.push(a);
    }
    out.push({ name: s.getAttribute('name'), rows });
  });
  return out;
}
function parseCsv(t) {
  t = t.replace(/^\uFEFF/, '');
  const h = t.slice(0, t.indexOf('\n') + 1 || t.length),
    d = [';', '\t', ','].map(c => [c, h.split(c).length]).sort((a, b) => b[1] - a[1])[0][0],
    R = [];
  let r = [],
    v = '',
    q = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (q) {
      if (c === '"') {
        if (t[i + 1] === '"') {
          v += '"';
          i++;
        } else q = false;
      } else v += c;
    } else if (c === '"' && v === '') q = true;
    else if (c === d) {
      r.push(v);
      v = '';
    } else if (c === '\n') {
      r.push(v.replace(/\r$/, ''));
      R.push(r);
      r = [];
      v = '';
    } else v += c;
  }
  if (v || r.length) {
    r.push(v);
    R.push(r);
  }
  return R;
}
async function readTable(file) {
  const h = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  if (h[0] === 0x50 && h[1] === 0x4b) return readXlsx(file);
  if (h[0] === 0xd0 && h[1] === 0xcf) throw new Error('xls');
  const buf = await file.arrayBuffer();
  let t;
  try {
    t = new TextDecoder('utf-8', { fatal: true }).decode(buf);
  } catch (e) {
    t = new TextDecoder('windows-1251').decode(buf);
  }
  return [{ name: file.name, rows: parseCsv(t) }];
}
// ---------- dictionaries ----------
const POSA = (() => {
  const m0 = {};
  const m = new Proxy(m0, {
    set(t, k, v) {
      t[hn(k)] = v;
      return true;
    },
  });
  for (const k of POS) {
    m[hn(k)] = k;
    m[hn(PN[k])] = k;
    m[hn(PF[k])] = k;
  }
  Object.assign(m, {
    rwb: 'RB',
    lwb: 'LB',
    rcb: 'CB',
    lcb: 'CB',
    cdm: 'DM',
    ldm: 'DM',
    rdm: 'DM',
    lcm: 'CM',
    rcm: 'CM',
    cam: 'AM',
    ram: 'AM',
    lam: 'AM',
    rm: 'RW',
    lm: 'LW',
    cf: 'ST',
    ss: 'ST',
    ls: 'ST',
    rs: 'ST',
    rf: 'RW',
    lf: 'LW',
    fw: 'ST',
    mf: 'CM',
    df: 'CB',
    вр: 'GK',
    врт: 'GK',
    вратарь: 'GK',
    gkp: 'GK',
    goalkeeper: 'GK',
    цоп: 'DM',
    оп: 'DM',
    ап: 'AM',
    фрв: 'ST',
    цн: 'ST',
    нап: 'ST',
    пп: 'RW',
    лп: 'LW',
    centreback: 'CB',
    centerback: 'CB',
    rightback: 'RB',
    leftback: 'LB',
    defensivemidfield: 'DM',
    centralmidfield: 'CM',
    attackingmidfield: 'AM',
    rightwinger: 'RW',
    leftwinger: 'LW',
    centreforward: 'ST',
    secondstriker: 'ST',
    rightmidfield: 'RW',
    leftmidfield: 'LW',
    striker: 'ST',
    defender: 'CB',
    midfield: 'CM',
    midfielder: 'CM',
    attack: 'ST',
    forward: 'ST',
  });
  return m0;
})();
const posOf = v => {
  const o = [];
  const w = POSA[hn(v)];
  if (w) return [w];
  for (const t of String(v).split(/[,;/|]+|\s+/)) {
    const k = POSA[hn(t)];
    if (k && !o.includes(k)) o.push(k);
  }
  return o.includes('GK') ? ['GK'] : o.slice(0, 3);
};
let NATA = null;
function natOf(v) {
  if (!NATA) {
    NATA = {};
    let dn = null;
    try {
      dn = new Intl.DisplayNames(['en'], { type: 'region' });
    } catch (e) {}
    for (const k in NAT) {
      if (k === 'KVX') continue;
      NATA[hn(k)] = k;
      NATA[hn(NAT[k][0])] = k;
      const f = [...NAT[k][1]].map(c => c.codePointAt(0) - 0x1f1e6);
      if (f.length === 2 && f[0] >= 0 && f[0] < 26) {
        const iso = String.fromCharCode(65 + f[0], 65 + f[1]);
        if (!NATA[iso.toLowerCase()]) NATA[iso.toLowerCase()] = k;
        if (dn && k !== 'NIR')
          try {
            NATA[hn(dn.of(iso))] = k;
          } catch (e) {}
      }
    }
    for (const [a, k] of Object.entries({
      england: 'ENG',
      scotland: 'SCO',
      wales: 'WAL',
      northernireland: 'NIR',
      koreareublic: 'KOR',
      korearepublic: 'KOR',
      southkorea: 'KOR',
      republicofkorea: 'KOR',
      korearep: 'KOR',
      chinapr: 'CHN',
      unitedstates: 'USA',
      cotedivoire: 'CIV',
      ivorycoast: 'CIV',
      republicofireland: 'IRL',
      turkey: 'TUR',
      turkiye: 'TUR',
      drcongo: 'COD',
      congodr: 'COD',
      capeverde: 'CPV',
      caboverde: 'CPV',
      capeverdeislands: 'CPV',
      bosnia: 'BIH',
      bosniaandherzegovina: 'BIH',
      czechrepublic: 'CZE',
      holland: 'NED',
      thegambia: 'GAM',
      iriran: 'IRN',
      голландия: 'NED',
      корея: 'KOR',
    }))
      if (NAT[k]) NATA[hn(a)] = k;
  }
  return NATA[hn(v)] || null;
}
const CLA = {
  racing: 'Racing Santander',
  'stade de reims': 'Reims',
  'rodez af': 'Rodez',
  'rodez aveyron': 'Rodez',
  'stade lavallois': 'Laval',
  'vitoria sc': 'Vitória Guimarães',
  'vitoria de guimaraes': 'Vitória Guimarães',
  'vitoria guimaraes sc': 'Vitória Guimarães',
  'gd estoril praia': 'Estoril',
  'estoril praia': 'Estoril',
  'estrela da amadora': 'Estrela Amadora',
  'cf estrela da amadora': 'Estrela Amadora',
  'cs maritimo': 'Marítimo',
  'academico de viseu': 'Académico Viseu',
  'avs futebol sad': 'AVS',
  'avs sad': 'AVS',
  amedspor: 'Amed',
  'amed sfk': 'Amed',
  'istanbul basaksehir': 'Başakşehir',
  'caykur rizespor': 'Rizespor',
  'fatih karagumruk': 'Karagümrük',
  'royal antwerp': 'Antwerp',
  'royal antwerp fc': 'Antwerp',
  'sporting charleroi': 'Charleroi',
  'royal charleroi': 'Charleroi',
  'kaa gent': 'Gent',
  'kv kortrijk': 'Kortrijk',
  'raal la louviere': 'La Louvière',
  'kv mechelen': 'Mechelen',
  'oud heverlee leuven': 'OH Leuven',
  leuven: 'OH Leuven',
  'st truiden': 'Sint-Truiden',
  'sint truidense': 'Sint-Truiden',
  'kvc westerlo': 'Westerlo',
  'rsc anderlecht': 'Anderlecht',
  'atletico mg': 'Atlético Mineiro',
  'atletico mineiro mg': 'Atlético Mineiro',
  'athletico pr': 'Athletico Paranaense',
  'atletico paranaense': 'Athletico Paranaense',
  'red bull bragantino': 'Bragantino',
  'rb bragantino': 'Bragantino',
  vasco: 'Vasco da Gama',
  'ec vitoria': 'Vitória',
  'vitoria ba': 'Vitória',
  'clube do remo': 'Remo',
  lafc: 'Los Angeles FC',
  'los angeles galaxy': 'LA Galaxy',
  'saint louis city': 'St. Louis City',
  'sporting kc': 'Sporting Kansas City',
  nycfc: 'New York City FC',
  'racing avellaneda': 'Racing Club',
  'racing de avellaneda': 'Racing Club',
  velez: 'Vélez Sarsfield',
  'union de santa fe': 'Unión',
  'union santa fe': 'Unión',
  'gimnasia y esgrima la plata': 'Gimnasia La Plata',
  'gimnasia y esgrima': 'Gimnasia La Plata',
  'gimnasia y esgrima mendoza': 'Gimnasia Mendoza',
  'gimnasia y esgrima de mendoza': 'Gimnasia Mendoza',
  'estudiantes de rio cuarto': 'Estudiantes Río Cuarto',
  'estudiantes rio cuarto': 'Estudiantes Río Cuarto',
  riestra: 'Deportivo Riestra',
  'fc kobenhavn': 'Copenhagen',
  kobenhavn: 'Copenhagen',
  'crvena zvezda': 'Red Star Belgrade',
  'heart of midlothian': 'Hearts',
  'agf aarhus': 'AGF',
  aarhus: 'AGF',
  'kups kuopio': 'KuPS',
  'kuopion palloseura': 'KuPS',
  'inter club d escaldes': "Inter d'Escaldes",
  'inter escaldes': "Inter d'Escaldes",
  'inter club descaldes': "Inter d'Escaldes",
  'club america': 'América',
  chivas: 'Guadalajara',
  'chivas guadalajara': 'Guadalajara',
  pumas: 'Pumas UNAM',
  'club leon': 'León',
  tigres: 'Tigres UANL',
  'man utd': 'Manchester United',
  'man united': 'Manchester United',
  'manchester utd': 'Manchester United',
  'man city': 'Manchester City',
  spurs: 'Tottenham Hotspur',
  tottenham: 'Tottenham Hotspur',
  newcastle: 'Newcastle United',
  'west ham': 'West Ham United',
  wolves: 'Wolverhampton',
  'wolverhampton wanderers': 'Wolverhampton',
  brighton: 'Brighton',
  'brighton hove albion': 'Brighton',
  'brighton and hove albion': 'Brighton',
  leeds: 'Leeds United',
  leicester: 'Leicester City',
  psg: 'Paris Saint-Germain',
  'paris sg': 'Paris Saint-Germain',
  'bayern munich': 'Bayern München',
  bayern: 'Bayern München',
  dortmund: 'Borussia Dortmund',
  bvb: 'Borussia Dortmund',
  'borussia mönchengladbach': 'Gladbach',
  'borussia monchengladbach': 'Gladbach',
  'borussia m gladbach': 'Gladbach',
  'borussia moenchengladbach': 'Gladbach',
  'hamburger sv': 'Hamburg',
  'queens park rangers': 'QPR',
  suditrol: 'Südtirol',
  'eintracht braunschweig': 'Braunschweig',
  'hertha bsc': 'Hertha Berlin',
  hertha: 'Hertha Berlin',
  'mvv maastricht': 'MVV',
  'diriyah club': 'Al-Diriyah',
  diriyah: 'Al-Diriyah',
  's bratislava': 'Slovan Bratislava',
  'union saint gilloise': 'Union SG',
  'royale union saint gilloise': 'Union SG',
  'slavia prague': 'Slavia Praha',
  'sparta prague': 'Sparta Praha',
  'olympique lyonnais': 'Lyon',
  'olympique de marseille': 'Marseille',
  'olympique marseille': 'Marseille',
  'as monaco': 'Monaco',
  'red bull salzburg': 'Salzburg',
  'rb salzburg': 'Salzburg',
  'sl benfica': 'Benfica',
  'sporting braga': 'Braga',
  'sc braga': 'Braga',
  'besiktas jk': 'Beşiktaş',
  hsv: 'Hamburg',
  '1 fc köln': 'Köln',
  'fc cologne': 'Köln',
  cologne: 'Köln',
  'nec nijmegen': 'N.E.C.',
  'az alkmaar': 'AZ',
  'deportivo alaves': 'Alavés',
  deportivo: 'Deportivo La Coruña',
  'racing de santander': 'Racing Santander',
  'stade rennais': 'Rennes',
  leverkusen: 'Bayer Leverkusen',
  'bayer 04 leverkusen': 'Bayer Leverkusen',
  frankfurt: 'Eintracht Frankfurt',
  'atletico de madrid': 'Atlético Madrid',
  atletico: 'Atlético Madrid',
  'inter milan': 'Inter',
  internazionale: 'Inter',
  juve: 'Juventus',
  'ac milan': 'Milan',
  betis: 'Real Betis',
  sociedad: 'Real Sociedad',
  'athletic bilbao': 'Athletic Club',
  celta: 'Celta Vigo',
  'psv eindhoven': 'PSV',
  'ajax amsterdam': 'Ajax',
  'al ittihad club': 'Al-Ittihad',
  sporting: 'Sporting CP',
  реал: 'Real Madrid',
  барса: 'Barcelona',
  атлетико: 'Atlético Madrid',
  бавария: 'Bayern München',
};
let CLX = null;
function clubOf(v) {
  if (!CLX) {
    CLX = { m: {}, l: [], a: {} };
    DB.clubs.forEach((x, i) => {
      const e = CDB.c[x[0]] || {};
      for (const n of [x[0], x[1], e.n, e.ru])
        if (n) {
          const k = normC(n);
          if (k && CLX.m[k] === undefined) {
            CLX.m[k] = i;
            CLX.l.push([k, i]);
          }
        }
    });
    for (const a in CLA) {
      const i = DB.clubs.findIndex(x => x[0] === CLA[a]);
      if (i >= 0) {
        const k = normN(a);
        CLX.a[k] = i;
        if (CLX.m[k] === undefined) CLX.m[k] = i;
      }
    }
  }
  const s = String(v ?? '').trim();
  if (!s) return null;
  {
    const e = CLX.a[normN(s.replace(/[._-]+/g, ' '))];
    if (e !== undefined) return e;
  }
  const k = normC(s.replace(/\b(1\.|0?4|05|1846|1899|1907|1909)\b/g, ' ')),
    d =
      CLX.m[k] ??
      CLX.m[normC(s)] ??
      CLX.m[normN(s)] ??
      CLX.m[
        normC(
          s.replace(
            /\b(1\.?|vfb|vfl|tsg|sv|spvgg|bv|ssv|bsc|ca|us|ss|cfc|bc|sbv|krc|rcd|sk|nk|gnk|fk|if|bk)\b/gi,
            ' '
          )
        )
      ];
  if (d !== undefined) return d;
  if (k.length >= 6) {
    const h = [
      ...new Set(
        CLX.l.filter(([q]) => q.length >= 6 && (k === q || k.startsWith(q) || q.startsWith(k))).map(q => q[1])
      ),
    ];
    if (h.length === 1) return h[0];
  }
  return -1;
}
const numOf = v => {
  const m = String(v ?? '')
    .replace(',', '.')
    .match(/-?\d+(\.\d+)?/);
  return m ? Math.round(+m[0]) : null;
};
function dayOf(v) {
  if (v === '' || v == null) return null;
  if (typeof v === 'number' || /^\d{5}(\.0)?$/.test(v)) {
    v = +v;
    if (v > 10000 && v < 60000) return Math.floor(v) - 25569;
    if (v > 1950 && v < 2020) return D(v, 7, 1);
    return null;
  }
  const s = String(v).trim();
  let m = s.match(/^(\d{4})[-./](\d{1,2})[-./](\d{1,2})/);
  if (m) return D(+m[1], +m[2], +m[3]);
  m = s.match(/^(\d{1,2})[-./](\d{1,2})[-./](\d{4})/);
  if (m) return +m[2] > 12 ? D(+m[3], +m[1], +m[2]) : D(+m[3], +m[2], +m[1]);
  m = s.match(/^(19|20)\d\d$/);
  if (m) return D(+s, 7, 1);
  const t = Date.parse(s);
  return isNaN(t) ? null : Math.floor(t / 864e5);
}
// ---------- import ----------
const setBorn = (r, d) => {
  const y = yr(d);
  r[4] = y;
  r[5] = d - D(y, 1, 1);
};
function headOf(rows, H, need) {
  const m = hmap(H);
  for (let i = 0; i < Math.min(rows.length, 12); i++) {
    const h = {};
    (rows[i] || []).forEach((c, j) => {
      const k = m[hn(c)];
      if (k && h[k] === undefined) h[k] = j;
    });
    if (need(h)) return { i, h };
  }
  return null;
}
function planClubs(rows, hd, R) {
  const h = hd.h;
  for (const row of rows.slice(hd.i + 1)) {
    const g = k => (h[k] === undefined ? '' : (row[h[k]] ?? '')),
      nm = String(g('n')).trim();
    if (!nm && !g('id')) continue;
    let i = numOf(g('id'));
    i = i && DB.clubs[i - 1] ? i - 1 : clubOf(nm);
    if (i == null || i < 0) {
      R.badC.add(nm);
      continue;
    }
    const x = DB.clubs[i],
      e = CDB.c[x[0]] || {},
      q = {},
      cur = {
        n: e.n || x[0],
        ru: e.ru ?? (e.n ? '' : x[1]),
        ab: e.ab || x[2],
        c1: e.c1 || x[3],
        c2: e.c2 || x[4],
        pat: e.pat || x[5],
        r: e.r || x[6],
        st: e.st || x[8],
        cap: e.cap || x[9],
      },
      hex = v =>
        /^#?[0-9a-f]{6}$/i.test(String(v).trim())
          ? '#' + String(v).trim().replace('#', '').toUpperCase()
          : null;
    const put = (k, v) => {
      if (v != null && v !== '' && String(v).toLowerCase() !== String(cur[k] ?? '').toLowerCase()) q[k] = v;
    };
    put('n', nm);
    put('ru', String(g('ru')).trim());
    put('ab', String(g('ab')).trim().toUpperCase().slice(0, 3));
    put('c1', hex(g('c1')));
    put('c2', hex(g('c2')));
    const pt = String(g('pat')).trim().toLowerCase();
    put(
      'pat',
      Object.keys(PATN).find(k => k === pt || PATN[k] === pt)
    );
    const r = numOf(g('r'));
    put('r', r ? clamp(r, 45, 95) : null);
    put('st', String(g('st')).trim());
    const cp = numOf(String(g('cap')).replace(/\s/g, ''));
    put('cap', cp > 0 && cp <= 200000 ? cp : null);
    if (Object.keys(q).length) R.clubs[x[0]] = { i, q };
  }
}
function planPlayers(rows, hd, R) {
  const h = hd.h,
    own = h.id !== undefined;
  R.own = R.own || own;
  const byId = {},
    byN = {},
    byB = {};
  DB.players.forEach((x, j) => {
    byId[x[16]] = j;
    for (const k of new Set([normN(x[1]), x[2] ? normN(x[2]) : '', normN(pk(x))]))
      if (k) (byN[k] = byN[k] || []).push(j);
    const b = D(x[4], 1, 1) + x[5];
    (byB[b] = byB[b] || []).push(j);
  });
  const tok = s =>
      s
        .split(/[\s.'-]+/)
        .map(normN)
        .filter(t => t.length > 2),
    used = new Set();
  for (const row of rows.slice(hd.i + 1)) {
    const g = k => (h[k] === undefined || row[h[k]] == null ? '' : row[h[k]]),
      nm = String(g('n') || g('sn'))
        .trim()
        .replace(/\s+/g, ' ')
        .slice(0, 34),
      id = numOf(g('id'));
    if (!nm && !id) continue;
    R.rows++;
    const b = dayOf(g('b')),
      cv = String(g('club')).trim(),
      ci = clubOf(cv);
    let j = id != null && byId[id] !== undefined ? byId[id] : undefined;
    if (j !== undefined && nm && normN(nm) !== normN(DB.players[j][1]) && byN[normN(nm)]) j = undefined;
    if (j === undefined && nm) {
      let L = (byN[normN(nm)] || []).filter(q => !used.has(q));
      if (!L.length && h.sn !== undefined && g('sn'))
        L = (byN[normN(String(g('sn')))] || []).filter(q => !used.has(q));
      if (!L.length && b != null)
        L = (byB[b] || []).filter(q => {
          const a = new Set(tok(DB.players[q][1]));
          return tok(nm).some(t => a.has(t));
        });
      if (L.length > 1 && b != null) {
        const M = L.filter(q => DB.players[q][4] === yr(b));
        if (M.length) L = M;
      }
      if (L.length > 1 && ci >= 0) L = L.filter(q => DB.players[q][0] === ci).concat(L);
      j = L[0];
    }
    const old = j !== undefined ? DB.players[j] : null,
      r = old
        ? old.slice()
        : [
            null,
            nm,
            '',
            null,
            null,
            null,
            null,
            null,
            null,
            null,
            0,
            -1,
            '',
            0,
            undefined,
            undefined,
            undefined,
          ];
    if (j !== undefined) used.add(j);
    if (old && /^(да|yes|y|1|x|х|true)$/i.test(String(g('del')).trim())) {
      R.del.push(old);
      continue;
    }
    if (nm && own && nm !== r[1].replace(/\s+/g, ' ').slice(0, 34)) {
      r[15] = pk(r);
      r[1] = nm;
      if (!g('ru')) r[2] = '';
    }
    if (g('ru'))
      r[2] =
        String(g('ru')).trim().replace(/\s+/g, ' ') === r[2].replace(/\s+/g, ' ')
          ? r[2]
          : String(g('ru')).trim().slice(0, 60);
    if (cv) {
      if (ci >= 0) {
        if (ci !== r[0]) {
          if (old) R.moves++;
          r[0] = ci;
          r[11] = -1;
          r[13] = 0;
        }
      } else {
        R.badC.add(cv);
        if (!old) {
          R.skip++;
          continue;
        }
      }
    }
    const n = g('nat') ? natOf(String(g('nat'))) : null;
    if (n) r[3] = n;
    else if (g('nat') && !old) R.badN.add(String(g('nat')));
    if (b != null && b > D(1975, 1, 1) && b < D(2013, 1, 1)) {
      if (!old || b !== D(r[4], 1, 1) + r[5]) r[17] &= ~3;
      setBorn(r, b);
    } else if (!old) {
      const a = numOf(g('age'));
      setBorn(r, D(2026, 7, 1) - Math.round(((a > 14 && a < 46 ? a : 24) + 0.4) * 365.25));
    }
    let ps = g('pos') ? posOf(g('pos')) : [];
    if (g('pos2') && ps[0] !== 'GK') {
      ps = [ps[0], ...posOf(g('pos2'))]
        .filter((x, q, A) => x && x !== 'GK' && A.indexOf(x) === q)
        .slice(0, 3);
    } else if (own && h.pos2 !== undefined && ps.length) ps = ps.slice(0, 1);
    if (ps.length) r[6] = ps.join(',');
    else if (g('pos')) R.badP.add(String(g('pos')));
    const o = numOf(g('o')),
      pt = numOf(g('pt'));
    if (o) r[7] = clamp(o, 35, 97);
    if (!old && (r[0] == null || !r[6] || !r[7])) {
      R.skip++;
      R.miss.push(nm);
      continue;
    }
    if (pt) r[8] = clamp(pt, r[7], 99);
    else if (r[8] == null)
      r[8] = clamp(r[7] + Math.max(0, Math.round((24 - (2026.5 - r[4])) * 1.2)), r[7], 95);
    if (r[8] < r[7]) r[8] = r[7];
    let ht = numOf(g('ht'));
    if (typeof g('ht') === 'number' && g('ht') < 3) ht = Math.round(g('ht') * 100);
    if (ht && ht > 145 && ht < 220) {
      if (ht !== r[9]) r[17] &= ~4;
      r[9] = ht;
    } else if (r[9] == null) r[9] = 182;
    const no = numOf(g('no'));
    if (no != null && no > 0 && no < 100) r[10] = no;
    const ft = hn(g('ft'));
    const fw = /^(л|l)/.test(ft) ? 'L' : /^(п|r)/.test(ft) ? 'R' : /^(об|both|either)/.test(ft) ? 'B' : '';
    if (fw && fw !== (r[12] || (r[6][0] === 'L' ? 'L' : 'R'))) r[12] = fw;
    const lo = String(g('lo')).trim();
    if (lo) {
      const l = clubOf(lo);
      if (l >= 0 && l !== r[0]) r[11] = l;
      else if (l < 0) R.badC.add(lo);
    } else if (own && h.lo !== undefined && cv) r[11] = -1;
    const sk = [0, 1, 2, 3, 4, 5].map(q => numOf(g('s' + q)));
    if (sk.some(v => v)) {
      const P0 = r[6].split(',')[0],
        a0 =
          r[14] ||
          mkAttrs(r[7], P0, hash(pk(r)), Math.floor((D(2026, 7, 1) - D(r[4], 1, 1) - r[5]) / 365.25)),
        a = a0.map((v, q) => (sk[q] ? clamp(sk[q], 18, 98) : v)),
        same = r[14] && a.every((v, q) => v === r[14][q]);
      if (same && old && r[7] !== old[7]) r[14] = a.map(v => clamp(v + r[7] - old[7], 18, 98));
      if (!same) {
        r[14] = a;
        if (own || !o) r[7] = clamp(calcOvr(a, P0), 35, 97);
        r[8] = Math.max(r[8], r[7]);
      }
    } else if (own && h.s0 !== undefined && r[14] && (!old || r[7] !== old[7])) r[14] = undefined;
    else if (old && r[14] && r[7] !== old[7]) r[14] = undefined;
    if (!old) {
      r[3] = r[3] || 'ENG';
      R.add.push(r);
    } else {
      const eq =
        [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].every(q => (r[q] || '') === (old[q] || '')) &&
        JSON.stringify(r[14] || 0) === JSON.stringify(old[14] || 0);
      if (eq) R.same++;
      else R.chg.push([old, r]);
    }
  }
}
async function planTable(file) {
  CLX = null;
  const S = await readTable(file),
    R = {
      rows: 0,
      same: 0,
      chg: [],
      add: [],
      del: [],
      moves: 0,
      skip: 0,
      miss: [],
      clubs: {},
      badC: new Set(),
      badN: new Set(),
      badP: new Set(),
      own: false,
      found: 0,
    };
  for (const s of S) {
    const c = headOf(s.rows, HDC, h => h.n !== undefined && h.ab !== undefined && h.c1 !== undefined);
    if (c) {
      R.found++;
      planClubs(s.rows, c, R);
      continue;
    }
    const p = headOf(
      s.rows,
      HDR,
      h =>
        (h.n !== undefined || h.sn !== undefined) &&
        (h.club !== undefined || h.o !== undefined || h.pos !== undefined)
    );
    if (p) {
      R.found++;
      planPlayers(s.rows, p, R);
    }
  }
  return R;
}
async function commitPlan(R, withNew) {
  for (const [o, r] of R.chg) {
    const id = o[16];
    if (id > 1e5) {
      const q = DPX.a.findIndex(x => x[16] === id);
      r[16] = id;
      if (q >= 0) DPX.a[q] = r;
    } else DPX.p[id] = { k: DB0[id - 1][1], r };
    delete CDB.p[pk(o)];
  }
  for (const o of R.del) {
    const id = o[16];
    if (id > 1e5) DPX.a = DPX.a.filter(x => x[16] !== id);
    else DPX.p[id] = { k: DB0[id - 1][1], r: null };
  }
  if (withNew) {
    let id = DPX.a.reduce((m, x) => Math.max(m, x[16]), 1e5);
    for (const r of R.add) {
      r[16] = ++id;
      DPX.a.push(r);
    }
  }
  for (const k in R.clubs) CDB.c[k] = { ...(CDB.c[k] || {}), ...R.clubs[k].q };
  dbApply();
  CLX = null;
  KC.clear();
  buildNames();
  await DBX.set('dpx', DPX);
  await DBX.set('cdb', CDB);
}
// carry ratings and names into the career that is being played; clubs stay as they are
function planToCareer(R) {
  if (!G) return 0;
  const ix = {};
  G.pl.forEach(p => {
    if (p && p.k) (ix[p.k] = ix[p.k] || []).push(p);
  });
  let n = 0;
  for (const [o, r] of R.chg) {
    const L = ix[pk(o)] || [],
      p = L.length > 1 ? L.find(q => q.b === D(o[4], 1, 1) + o[5]) || L[0] : L[0];
    if (!p) continue;
    const pos = r[6].split(',');
    Object.assign(p, {
      n: r[1],
      ru: r[2] || '',
      nat: r[3],
      b: D(r[4], 1, 1) + r[5],
      pos,
      ht: r[9],
      ft: r[12] || p.ft,
      e: (r[17] || 0) | (r[12] ? 0 : 16),
      no: r[10] || p.no,
    });
    if (r[7] !== o[7] || r[6] !== o[6] || r[14]) {
      p.o = p.of = r[7];
      p.at = r[14] ? r[14].slice() : mkAttrs(r[7], pos[0], hash(pk(r)), ageOf(p, G.d));
    }
    p.pt = Math.max(p.o, r[8]);
    n++;
  }
  for (const k in R.clubs) {
    const c = G.clubs.find(c => c.k0 === k),
      q = R.clubs[k].q;
    if (c) {
      for (const f of ['ab', 'c1', 'c2', 'pat', 'st', 'cap']) if (q[f]) c[f] = q[f];
      if (q.n) {
        c.n = q.n;
        c.ru = q.ru || '';
      } else if (q.ru) c.ru = q.ru;
    }
  }
  applyTheme();
  return n;
}
// a career started on an older base: refresh facts (birth date, height, foot, position, stadium), keep ratings and clubs as played
function factsToCareer() {
  if (!G || (G.dbv || 0) >= 2) return 0;
  G.dbv = 2;
  const ix = {};
  let n = 0;
  G.pl.forEach(p => {
    if (p && p.k && !p.gen) (ix[p.k] = ix[p.k] || []).push(p);
  });
  const byK = {};
  DB.players.forEach(x => {
    (byK[pk(x)] = byK[pk(x)] || []).push(x);
  });
  for (const k in ix) {
    const X = (byK[k] || []).slice(),
      e = CDB.p[k] || {};
    for (const p of ix[k]) {
      if (!X.length) break;
      const s = x =>
          (x[3] === p.nat ? 0 : 9) +
          Math.abs(x[4] - yr(p.b)) +
          (PG[x[6].split(',')[0]] === PG[p.pos[0]] ? 0 : 3),
        x = X.sort((a, b) => s(a) - s(b))[0],
        pos = x[6].split(',');
      if (X.length > 1) X.shift();
      if ((pos[0] === 'GK') !== (p.pos[0] === 'GK')) continue;
      if (!e.b) p.b = D(x[4], 1, 1) + x[5];
      if (!e.nat) p.nat = x[3];
      if (!p.ru && !e.n) p.ru = x[2];
      p.ht = x[9];
      p.ft = x[12] || p.ft;
      p.e = (x[17] || 0) | (x[12] ? 0 : 16);
      if (!e.pos) {
        if (pos[0] !== p.pos[0] && !e.at) p.at = mkAttrs(p.o, pos[0], hash(k), ageOf(p, G.d));
        p.pos = pos;
      }
      n++;
    }
  }
  DB.clubs.forEach(x => {
    const c = G.clubs.find(c => c.k0 === x[0]),
      e = CDB.c[x[0]] || {};
    if (c) {
      if (!e.st) c.st = x[8];
      if (!e.cap) c.cap = x[9];
    }
  });
  return n;
}
// ---------- export ----------
const COLS = [
  'ID',
  'Имя',
  'Имя по-русски',
  'Клуб',
  'Страна',
  'Дата рождения',
  'Позиция',
  'Другие позиции',
  'Рейтинг',
  'Потенциал',
  'Рост, см',
  'Номер',
  'Нога',
  'Арендован из',
  'Скорость / прыжок',
  'Удар / ловля',
  'Пас / ввод мяча',
  'Техника / реакция',
  'Оборона / скорость',
  'Сила / позиция',
  'Файл для фото',
  'Удалить',
];
function tableCsv() {
  const q = v => {
      v = String(v ?? '');
      return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
    },
    cl = i => {
      const x = DB.clubs[i];
      return (CDB.c[x[0]] || {}).n || x[0];
    };
  const L = [COLS.map(q).join(',')];
  for (const x of DB.players) {
    const e = CDB.p[pk(x)] || {};
    if (e.del) continue;
    const b = e.b || D(x[4], 1, 1) + x[5],
      d = dt(b),
      ps = (e.pos || x[6]).split(','),
      at = e.at || x[14] || [],
      z = n => String(n).padStart(2, '0');
    L.push(
      [
        x[16],
        e.n || x[1],
        e.n ? '' : x[2],
        cl(x[0]),
        natN(e.nat || x[3]),
        !e.b && x[17] & 1 ? '' : `${z(d.getUTCDate())}.${z(d.getUTCMonth() + 1)}.${d.getUTCFullYear()}`,
        PN[ps[0]],
        ps
          .slice(1)
          .map(p => PN[p])
          .join(', '),
        e.o || x[7],
        e.pt || x[8],
        x[17] & 4 ? '' : x[9],
        x[10] || '',
        x[12] ? FTN[x[12]] : '',
        x[11] >= 0 ? cl(x[11]) : '',
        ...[0, 1, 2, 3, 4, 5].map(i => at[i] || ''),
        pk(x) + '.png',
        '',
      ]
        .map(q)
        .join(',')
    );
  }
  return '\uFEFF' + L.join('\r\n');
}
ACT.dbSave = () => {
  const t = tableCsv(),
    n = 'baza-igrokov.csv';
  if (window.Native && Native.save) Native.save(n, 'text/csv', t);
  else {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([t], { type: 'text/csv' }));
    a.download = n;
    a.click();
  }
};
window.onSaved = ok => toast(ok ? 'Файл сохранён' : 'Файл не сохранён');
// ---------- screen ----------
const DTAB = k => [
  ['Картинки', 'rp:photos', k === 'p'],
  ['Без фото', 'rp:nophoto', k === 'n'],
  ['Кубки', 'rp:trph', k === 't'],
  ['База игроков', 'rp:data', k === 'd'],
];
let PLAN = null;
SCR.data = () => {
  const ch = Object.keys(DPX.p).length,
    ad = DPX.a.length;
  return `<div class="scr">${topT('База и картинки', DTAB('d'))}<div class="main"><div class="pan" style="width:14rem;flex:none"><div class="pd col" style="padding-top:.9rem;gap:.9rem">${[
    [DB.players.length, plural(DB.players.length, 'игрок в базе', 'игрока в базе', 'игроков в базе')],
    [ch, 'изменено из файла'],
    [ad, 'добавлено из файла'],
  ]
    .map(
      ([v, n]) =>
        `<div><b class="huge" style="font-size:1.6rem">${v}</b><br><span class="sm mut2">${n}</span></div>`
    )
    .join(
      ''
    )}${ch + ad ? '<button class="b d" data-a="dbReset">Вернуть исходную</button>' : ''}</div></div><div class="pan g"><div class="sc pd col" data-k="dt" style="padding-top:.9rem;gap:.7rem"><p>Базу можно менять таблицей: рейтинги, клубы, позиции, новые игроки. Подходят файлы Excel (.xlsx) и CSV.</p><div class="row wrap"><button class="b w pri" data-a="dbLoad">Загрузить таблицу</button><button class="b" data-a="dbSave">Сохранить базу в файл</button></div><div id="dbr"></div><p><b class="b6">Как менять.</b> Сохраните базу в файл или возьмите готовую таблицу, исправьте нужные ячейки и загрузите её обратно. Колонку ID не трогайте: по ней игра узнаёт игрока.</p><p><b class="b6">Новый игрок.</b> Добавьте строку без ID. Обязательны имя, клуб, позиция и рейтинг.</p><p><b class="b6">Чужая таблица.</b> Нужны колонки с именем и клубом. Игра понимает русские и английские заголовки: Name, Club, Position, Overall, Potential.</p><p class="mut2 sm">Перед загрузкой игра покажет, что изменится. Новая база действует в новых карьерах. В текущую можно перенести имена, рейтинги и позиции, составы клубов в ней не меняются.</p></div></div></div></div>`;
};
ACT.dbLoad = () =>
  pickF(
    0,
    async f => {
      const e = () => $('#dbr');
      if (e()) e().innerHTML = '<p class="b6">Читаю таблицу…</p>';
      await new Promise(r => setTimeout(r, 60));
      let R;
      try {
        R = await planTable(f[0]);
      } catch (x) {
        if (e())
          e().innerHTML = `<p class="bad b6">${x.message === 'xls' ? 'Это старый формат .xls. Сохраните таблицу как .xlsx или CSV.' : 'Не удалось прочитать файл. Нужна таблица .xlsx или CSV.'}</p>`;
        return;
      }
      if (!R.found) {
        if (e())
          e().innerHTML =
            '<p class="bad b6">В файле нет колонок с именем и клубом. Проверьте первую строку с заголовками.</p>';
        return;
      }
      if (e()) e().innerHTML = '';
      PLAN = R;
      const nc = Object.keys(R.clubs).length,
        ls = (s, n) =>
          s.size
            ? `<p class="sm"><b class="b6">${n}:</b> ${[...s].slice(0, 8).map(esc).join(', ')}${s.size > 8 ? ` и ещё ${s.size - 8}` : ''}</p>`
            : '';
      if (!(R.chg.length + R.add.length + R.del.length + nc)) {
        modal(
          `<h2>Изменений нет</h2><p>Прочитано строк: ${R.rows}. Всё совпадает с базой игры.</p>${ls(R.badC, 'Не узнал клубы')}<button class="b p" data-a="closeM">Понятно</button>`
        );
        return;
      }
      modal(
        `<h2>Что изменится</h2><div class="tc one"><p><span>Прочитано строк</span><b>${R.rows}</b></p><p><span>Изменятся игроки</span><b>${R.chg.length}</b></p><p><span>Из них сменят клуб</span><b>${R.moves}</b></p><p><span>Удалятся</span><b>${R.del.length}</b></p>${nc ? `<p><span>Изменятся клубы</span><b>${nc}</b></p>` : ''}</div>${R.add.length ? `<label class="row"><input type="checkbox" id="dbn" ${R.own ? 'checked' : ''}> Добавить новых игроков: ${R.add.length}</label>` : ''}${R.skip ? `<p class="sm">Пропущено строк: ${R.skip}. Не хватает клуба, позиции или рейтинга.</p>` : ''}${ls(R.badC, 'Не узнал клубы')}${ls(R.badN, 'Не узнал страны')}${ls(R.badP, 'Не узнал позиции')}<div class="row wrap" style="justify-content:flex-end"><button class="b" data-a="closeM">Отмена</button>${G ? '<button class="b" data-a="dbOk:1">И в текущую карьеру</button>' : ''}<button class="b p" data-a="dbOk:0">Для новых карьер</button></div>`
      );
    },
    '.xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
ACT.dbOk = async c => {
  const R = PLAN;
  if (!R) return;
  PLAN = null;
  const wn = $('#dbn') ? $('#dbn').checked : false;
  closeM();
  toast('Обновляю базу…');
  await new Promise(r => setTimeout(r, 60));
  await commitPlan(R, wn);
  let n = 0;
  if (+c) {
    n = planToCareer(R);
    await saveGame();
  }
  render(1);
  const e = $('#dbr');
  if (e)
    e.innerHTML = `<p class="b6 good">База обновлена: изменено ${R.chg.length}, добавлено ${wn ? R.add.length : 0}, удалено ${R.del.length}.${+c ? ` В текущей карьере обновлено: ${n}.` : ''}</p>`;
};
ACT.dbReset = () =>
  ask(
    'Вернуть исходную базу?',
    'Изменения из таблиц удалятся. Сохранённые карьеры не изменятся.',
    'Вернуть',
    async () => {
      DPX = { p: {}, a: [] };
      dbApply();
      await DBX.del('dpx');
      render();
    },
    'd'
  );
