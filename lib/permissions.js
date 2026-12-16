const {
  isBotAdmin,
  isSenderAdmin
} = require("./utils");
const RULES = {
  ban: {
    level: "sudo"
  },
  block: {
    level: "sudo"
  },
  broadcast: {
    level: "sudo"
  },
  cc: {
    level: "sudo"
  },
  cf: {
    level: "sudo"
  },
  channeljid: {
    level: "sudo"
  },
  chatbotadd: {
    level: "sudo"
  },
  chatbotclear: {
    level: "sudo"
  },
  chatbotlist: {
    level: "sudo"
  },
  chatbotrem: {
    level: "sudo"
  },
  chjid: {
    level: "sudo"
  },
  clear: {
    level: "sudo"
  },
  clearban: {
    level: "sudo"
  },
  cleartemp: {
    level: "sudo"
  },
  delete: {
    level: "sudo"
  },
  dump: {
    level: "sudo"
  },
  emojicmd: {
    level: "sudo"
  },
  emojicmddel: {
    level: "sudo"
  },
  emojicmdset: {
    level: "sudo"
  },
  exit: {
    level: "sudo",
    group: true
  },
  gcp: {
    level: "sudo"
  },
  getpp: {
    level: "sudo"
  },
  groups: {
    level: "sudo"
  },
  inbox: {
    level: "sudo"
  },
  join: {
    level: "sudo"
  },
  lastseen: {
    level: "sudo"
  },
  leave: {
    level: "sudo",
    group: true
  },
  listban: {
    level: "sudo"
  },
  listblocked: {
    level: "sudo"
  },
  listp: {
    level: "sudo"
  },
  mode: {
    level: "sudo"
  },
  online: {
    level: "sudo"
  },
  pair: {
    level: "open"
  },
  pair2: {
    level: "open"
  },
  pcommand: {
    level: "sudo"
  },
  pcommandclear: {
    level: "sudo"
  },
  pcommanddel: {
    level: "sudo"
  },
  pcommandlist: {
    level: "sudo"
  },
  pcommandset: {
    level: "sudo"
  },
  phrasecommand: {
    level: "sudo"
  },
  phrasecommandclear: {
    level: "sudo"
  },
  phrasecommanddel: {
    level: "sudo"
  },
  phrasecommandlist: {
    level: "sudo"
  },
  phrasecommandset: {
    level: "sudo"
  },
  ppp: {
    level: "sudo"
  },
  private: {
    level: "sudo"
  },
  public: {
    level: "sudo"
  },
  resetmenuimg: {
    level: "sudo"
  },
  restart: {
    level: "sudo"
  },
  setbotname: {
    level: "sudo"
  },
  setmenucontext: {
    level: "sudo"
  },
  setmenuimg: {
    level: "sudo"
  },
  setmenustyle: {
    level: "sudo"
  },
  setmenuvideo: {
    level: "sudo"
  },
  setownername: {
    level: "sudo"
  },
  setownernumber: {
    level: "sudo"
  },
  setpp: {
    level: "sudo"
  },
  spam: {
    level: "sudo"
  },
  stickercmd: {
    level: "sudo"
  },
  stickercmddel: {
    level: "sudo"
  },
  stickercmdlist: {
    level: "sudo"
  },
  stickercmdset: {
    level: "sudo"
  },
  temprepo: {
    level: "sudo"
  },
  unban: {
    level: "sudo"
  },
  unbanall: {
    level: "sudo"
  },
  unblock: {
    level: "sudo"
  },
  update: {
    level: "sudo"
  },
  vanguardsend: {
    level: "sudo"
  },
  vanguardspam: {
    level: "sudo"
  },
  vanguardspam2: {
    level: "sudo"
  },
  vanguardspam3: {
    level: "sudo"
  },
  vv: {
    level: "sudo"
  },
  vv2: {
    level: "sudo"
  },
  adddmban: {
    level: "sudo"
  },
  adddmsudo: {
    level: "sudo"
  },
  addgban: {
    level: "sudo"
  },
  addgsudo: {
    level: "sudo"
  },
  addignorelist: {
    level: "sudo"
  },
  addsudo: {
    level: "sudo"
  },
  cleardmban: {
    level: "sudo"
  },
  cleardmsudo: {
    level: "sudo"
  },
  cleargban: {
    level: "sudo"
  },
  cleargsudo: {
    level: "sudo"
  },
  clearignorelist: {
    level: "sudo"
  },
  clearsudo: {
    level: "sudo"
  },
  listdmban: {
    level: "sudo"
  },
  listdmsudo: {
    level: "sudo"
  },
  listgban: {
    level: "sudo"
  },
  listgsudo: {
    level: "sudo"
  },
  listignorelist: {
    level: "sudo"
  },
  listsudo: {
    level: "sudo"
  },
  remdmban: {
    level: "sudo"
  },
  remdmsudo: {
    level: "sudo"
  },
  remgban: {
    level: "sudo"
  },
  remgsudo: {
    level: "sudo"
  },
  remignorelist: {
    level: "sudo"
  },
  remsudo: {
    level: "sudo"
  },
  alwayonline: {
    level: "sudo"
  },
  anticall: {
    level: "sudo"
  },
  anticallmode: {
    level: "sudo"
  },
  anticalldms: {
    level: "sudo"
  },
  anticallgroups: {
    level: "sudo"
  },
  anticallboth: {
    level: "sudo"
  },
  anticallmsg: {
    level: "sudo"
  },
  anticallreset: {
    level: "sudo"
  },
  anticallstatus: {
    level: "sudo"
  },
  anticalltest: {
    level: "sudo"
  },
  antidelete: {
    level: "sudo"
  },
  antideletestatus: {
    level: "sudo"
  },
  antiedit: {
    level: "sudo"
  },
  autobio: {
    level: "sudo"
  },
  autoreact: {
    level: "sudo"
  },
  autoreactstatus: {
    level: "sudo"
  },
  autoread: {
    level: "sudo"
  },
  autorecord: {
    level: "sudo"
  },
  autorecordtype: {
    level: "sudo"
  },
  autosrstatus: {
    level: "sudo"
  },
  autosavestatus: {
    level: "sudo"
  },
  autotype: {
    level: "sudo"
  },
  autoviewstatus: {
    level: "sudo"
  },
  chatbot: {
    level: "sudo"
  },
  chatbotall: {
    level: "sudo"
  },
  chatbotdms: {
    level: "sudo"
  },
  chatbotgc: {
    level: "sudo"
  },
  chatbotgroup: {
    level: "sudo"
  },
  chatbotoff: {
    level: "sudo"
  },
  close: {
    level: "admin",
    group: true,
    botAdmin: true
  },
  open: {
    level: "admin",
    group: true,
    botAdmin: true
  },
  setprefix: {
    level: "sudo"
  },
  statusemoji: {
    level: "sudo"
  },
  togstatus: {
    level: "sudo"
  },
  tostatus: {
    level: "sudo"
  },
  addbadword: {
    level: "sudo"
  },
  antibadword: {
    level: "admin",
    group: true,
    botAdmin: true
  },
  antigroupmention: {
    level: "admin",
    group: true,
    botAdmin: true
  },
  antigroupstatus: {
    level: "admin",
    group: true,
    botAdmin: true
  },
  antilink: {
    level: "admin",
    group: true,
    botAdmin: true
  },
  antimedia: {
    level: "admin",
    group: true,
    botAdmin: true
  },
  antisticker: {
    level: "admin",
    group: true,
    botAdmin: true
  },
  antilinkgc: {
    level: "admin",
    group: true,
    botAdmin: true
  },
  anticontact: {
    level: "admin",
    group: true,
    botAdmin: true
  },
  antiforward: {
    level: "admin",
    group: true,
    botAdmin: true
  },
  antiviewonce: {
    level: "sudo"
  },
  resetlink: {
    level: "admin",
    group: true,
    botAdmin: true
  },
  toviewonce: {
    level: "sudo"
  },
  alive: {
    level: "open"
  },
  botstatus: {
    level: "open"
  },
  check: {
    level: "open"
  },
  device: {
    level: "open"
  },
  getsettings: {
    level: "open"
  },
  gset: {
    level: "sudo"
  },
  help: {
    level: "open"
  },
  ms: {
    level: "open"
  },
  owner: {
    level: "open"
  },
  ping: {
    level: "open"
  },
  ping2: {
    level: "open"
  },
  repo: {
    level: "open"
  },
  runtime: {
    level: "open"
  },
  speed: {
    level: "open"
  },
  status: {
    level: "open"
  },
  time: {
    level: "open"
  },
  totalmembers: {
    level: "open"
  },
  uptime: {
    level: "open"
  },
  userid: {
    level: "open"
  },
  claude: {
    level: "open"
  },
  gemini: {
    level: "open"
  },
  gpt: {
    level: "open"
  },
  grok: {
    level: "open"
  },
  liama: {
    level: "open"
  },
  meta: {
    level: "open"
  },
  story: {
    level: "open"
  },
  vangai: {
    level: "open"
  },
  active: {
    level: "admin",
    group: true,
    botAdmin: true
  },
  add: {
    level: "sudo"
  },
  admins: {
    level: "open",
    group: true
  },
  antibot: {
    level: "admin",
    group: true,
    botAdmin: true
  },
  antispam: {
    level: "admin",
    group: true,
    botAdmin: true
  },
  antitagadmin: {
    level: "admin",
    group: true,
    botAdmin: true
  },
  antitagmem: {
    level: "admin",
    group: true,
    botAdmin: true
  },
  approve: {
    level: "admin",
    group: true,
    botAdmin: true
  },
  approveall: {
    level: "admin",
    group: true,
    botAdmin: true
  },
  cancel: {
    level: "admin",
    group: true,
    botAdmin: true
  },
  cancelkick: {
    level: "admin",
    group: true,
    botAdmin: true
  },
  cancelkickinactive: {
    level: "admin",
    group: true,
    botAdmin: true
  },
  closetime: {
    level: "admin",
    group: true,
    botAdmin: true
  },
  demote: {
    level: "admin",
    group: true,
    botAdmin: true
  },
  gcgc: {
    level: "open"
  },
  gcgc2: {
    level: "open"
  },
  goodbye: {
    level: "admin",
    group: true,
    botAdmin: true
  },
  groupinfo: {
    level: "open",
    group: true
  },
  groupreset: {
    level: "admin",
    group: true,
    botAdmin: true
  },
  gstatus: {
    level: "sudo"
  },
  hidetag: {
    level: "sudo"
  },
  kick: {
    level: "admin",
    group: true,
    botAdmin: true
  },
  kickall: {
    level: "admin",
    group: true,
    botAdmin: true
  },
  kickinactive: {
    level: "admin",
    group: true,
    botAdmin: true
  },
  link: {
    level: "admin",
    group: true,
    botAdmin: true
  },
  listactive: {
    level: "admin",
    group: true,
    botAdmin: true
  },
  listinactive: {
    level: "admin",
    group: true,
    botAdmin: true
  },
  lock: {
    level: "admin",
    group: true,
    botAdmin: true
  },
  locktime: {
    level: "admin",
    group: true,
    botAdmin: true
  },
  members: {
    level: "open",
    group: true
  },
  mtag: {
    level: "sudo",
    group: true
  },
  opentime: {
    level: "admin",
    group: true,
    botAdmin: true
  },
  poll: {
    level: "sudo"
  },
  promactive: {
    level: "admin",
    group: true,
    botAdmin: true
  },
  promote: {
    level: "admin",
    group: true,
    botAdmin: true
  },
  remove: {
    level: "admin",
    group: true,
    botAdmin: true
  },
  setdesc: {
    level: "admin",
    group: true,
    botAdmin: true
  },
  setgpp: {
    level: "admin",
    group: true,
    botAdmin: true
  },
  setgroupname: {
    level: "admin",
    group: true,
    botAdmin: true
  },
  stalk: {
    level: "open"
  },
  tagall: {
    level: "sudo",
    group: true
  },
  togstatus: {
    level: "sudo"
  },
  topactive: {
    level: "admin",
    group: true,
    botAdmin: true
  },
  warn: {
    level: "admin",
    group: true,
    botAdmin: true
  },
  welcome: {
    level: "admin",
    group: true,
    botAdmin: true
  },
  analyse: {
    level: "open"
  },
  archive: {
    level: "open"
  },
  base64: {
    level: "open"
  },
  binary: {
    level: "open"
  },
  calculate: {
    level: "open"
  },
  cb: {
    level: "open"
  },
  clipboard: {
    level: "sudo"
  },
  contacts: {
    level: "sudo"
  },
  find: {
    level: "open"
  },
  genpass: {
    level: "open"
  },
  getfile: {
    level: "sudo"
  },
  gfile: {
    level: "sudo"
  },
  image: {
    level: "open"
  },
  morse: {
    level: "open"
  },
  qrcode: {
    level: "open"
  },
  sentence: {
    level: "open"
  },
  shazam: {
    level: "open"
  },
  ss: {
    level: "sudo"
  },
  steal: {
    level: "open"
  },
  sticker: {
    level: "open"
  },
  stream: {
    level: "open"
  },
  take: {
    level: "open"
  },
  toimage: {
    level: "open"
  },
  toimg: {
    level: "open"
  },
  tomp4: {
    level: "open"
  },
  tovideo: {
    level: "open"
  },
  unarchive: {
    level: "open"
  },
  upload: {
    level: "open"
  },
  vcf: {
    level: "sudo",
    group: true
  },
  audiofx: {
    level: "open"
  },
  bass: {
    level: "open"
  },
  blown: {
    level: "open"
  },
  chipmunk: {
    level: "open"
  },
  deep: {
    level: "open"
  },
  earrape: {
    level: "open"
  },
  fast: {
    level: "open"
  },
  fat: {
    level: "open"
  },
  nightcore: {
    level: "open"
  },
  reverse: {
    level: "open"
  },
  robot: {
    level: "open"
  },
  slow: {
    level: "open"
  },
  toaudio: {
    level: "open"
  },
  tts: {
    level: "open"
  },
  tts2: {
    level: "open"
  },
  tts3: {
    level: "open"
  },
  "1917": {
    level: "open"
  },
  arena: {
    level: "open"
  },
  blankpink: {
    level: "open"
  },
  devil: {
    level: "open"
  },
  fire: {
    level: "open"
  },
  glitch: {
    level: "open"
  },
  hacker: {
    level: "open"
  },
  ice: {
    level: "open"
  },
  leaves: {
    level: "open"
  },
  light: {
    level: "open"
  },
  matrix: {
    level: "open"
  },
  metallic: {
    level: "open"
  },
  neon: {
    level: "open"
  },
  purple: {
    level: "open"
  },
  sand: {
    level: "open"
  },
  snow: {
    level: "open"
  },
  thunder: {
    level: "open"
  },
  "1917style": {
    level: "open"
  },
  advancedglow: {
    level: "open"
  },
  blackpinklogo: {
    level: "open"
  },
  blackpinkstyle: {
    level: "open"
  },
  cartoonstyle: {
    level: "open"
  },
  deletingtext: {
    level: "open"
  },
  dragonball: {
    level: "open"
  },
  effectclouds: {
    level: "open"
  },
  flag3dtext: {
    level: "open"
  },
  flagtext: {
    level: "open"
  },
  galaxystyle: {
    level: "open"
  },
  glitchtext: {
    level: "open"
  },
  glowingtext: {
    level: "open"
  },
  gradienttext: {
    level: "open"
  },
  graffiti: {
    level: "open"
  },
  incandescent: {
    level: "open"
  },
  lighteffects: {
    level: "open"
  },
  luxurygold: {
    level: "open"
  },
  makingneon: {
    level: "open"
  },
  multicoloredneon: {
    level: "open"
  },
  neonglitch: {
    level: "open"
  },
  papercutstyle: {
    level: "open"
  },
  pixelglitch: {
    level: "open"
  },
  royaltext: {
    level: "open"
  },
  summerbeach: {
    level: "open"
  },
  topography: {
    level: "open"
  },
  typography: {
    level: "open"
  },
  watercolortext: {
    level: "open"
  },
  writetext: {
    level: "open"
  },
  anime: {
    level: "open"
  },
  hneko: {
    level: "open"
  },
  hwaifu: {
    level: "open"
  },
  konachan: {
    level: "open"
  },
  loli: {
    level: "open"
  },
  megumin: {
    level: "open"
  },
  milf: {
    level: "open"
  },
  neko: {
    level: "open"
  },
  random: {
    level: "open"
  },
  waifu: {
    level: "open"
  },
  app: {
    level: "open"
  },
  facebook: {
    level: "open"
  },
  hentai: {
    level: "open"
  },
  hentaidl: {
    level: "open"
  },
  ig: {
    level: "open"
  },
  instagram: {
    level: "open"
  },
  iplay: {
    level: "open"
  },
  iplay2: {
    level: "open"
  },
  mediafire: {
    level: "open"
  },
  music: {
    level: "open"
  },
  music2: {
    level: "open"
  },
  pinterest: {
    level: "open"
  },
  play: {
    level: "open"
  },
  play2: {
    level: "open"
  },
  song: {
    level: "open"
  },
  song2: {
    level: "open"
  },
  spotify: {
    level: "open"
  },
  telesticker: {
    level: "open"
  },
  tiktok: {
    level: "open"
  },
  tt: {
    level: "open"
  },
  twitter: {
    level: "open"
  },
  video: {
    level: "open"
  },
  video2: {
    level: "open"
  },
  xndl: {
    level: "open"
  },
  xnsearch: {
    level: "open"
  },
  xxdl: {
    level: "open"
  },
  xxsearch: {
    level: "open"
  },
  fetch: {
    level: "sudo"
  },
  fetch2: {
    level: "sudo"
  },
  save: {
    level: "sudo"
  },
  save2: {
    level: "sudo"
  },
  "8ball": {
    level: "open"
  },
  apk: {
    level: "open"
  },
  bible: {
    level: "open"
  },
  compliment: {
    level: "open"
  },
  dare: {
    level: "open"
  },
  didyk: {
    level: "open"
  },
  emojimix: {
    level: "open"
  },
  fact: {
    level: "open"
  },
  flirt: {
    level: "open"
  },
  goodnight: {
    level: "open"
  },
  impressive: {
    level: "open"
  },
  joke: {
    level: "open"
  },
  lyrics: {
    level: "open"
  },
  meme: {
    level: "open"
  },
  menu: {
    level: "open"
  },
  quote: {
    level: "open"
  },
  quran: {
    level: "open"
  },
  rate: {
    level: "open"
  },
  roast: {
    level: "open"
  },
  say: {
    level: "open"
  },
  ship: {
    level: "open"
  },
  tag: {
    level: "open"
  },
  translate: {
    level: "open"
  },
  truth: {
    level: "open"
  },
  wasted: {
    level: "open"
  },
  weather: {
    level: "open"
  },
  coin: {
    level: "open"
  },
  dice: {
    level: "open"
  },
  guess: {
    level: "open"
  },
  move: {
    level: "open"
  },
  quizz: {
    level: "open"
  },
  rps: {
    level: "open"
  },
  tictactoe: {
    level: "open"
  },
  balance: {
    level: "open"
  },
  daily: {
    level: "open"
  },
  farm: {
    level: "open"
  },
  ffarm: {
    level: "open"
  },
  leaderboard: {
    level: "open"
  },
  rob: {
    level: "open"
  },
  transfer: {
    level: "open"
  },
  work: {
    level: "open"
  },
  akira: {
    level: "open"
  },
  akiyama: {
    level: "open"
  },
  anna: {
    level: "open"
  },
  asuna: {
    level: "open"
  },
  ayuzawa: {
    level: "open"
  },
  boruto: {
    level: "open"
  },
  chiho: {
    level: "open"
  },
  chitoge: {
    level: "open"
  },
  deidara: {
    level: "open"
  },
  eba: {
    level: "open"
  },
  elaina: {
    level: "open"
  },
  emilia: {
    level: "open"
  },
  erza: {
    level: "open"
  },
  hestia: {
    level: "open"
  },
  hinata: {
    level: "open"
  },
  inori: {
    level: "open"
  },
  isuzu: {
    level: "open"
  },
  itachi: {
    level: "open"
  },
  itori: {
    level: "open"
  },
  kaga: {
    level: "open"
  },
  kagura: {
    level: "open"
  },
  kaori: {
    level: "open"
  },
  keneki: {
    level: "open"
  },
  kotori: {
    level: "open"
  },
  kurumi: {
    level: "open"
  },
  madara: {
    level: "open"
  },
  mikasa: {
    level: "open"
  },
  miku: {
    level: "open"
  },
  minato: {
    level: "open"
  },
  naruto: {
    level: "open"
  },
  nezuko: {
    level: "open"
  },
  sagiri: {
    level: "open"
  },
  sakura: {
    level: "open"
  },
  sasuke: {
    level: "open"
  },
  bundesliga: {
    level: "open"
  },
  cl: {
    level: "open"
  },
  epltable: {
    level: "open"
  },
  "fixtures pl": {
    level: "open"
  },
  laliga: {
    level: "open"
  },
  leagues: {
    level: "open"
  },
  ligue1: {
    level: "open"
  },
  live: {
    level: "open"
  },
  pl: {
    level: "open"
  },
  "results pl": {
    level: "open"
  },
  seriea: {
    level: "open"
  },
  "standings pl": {
    level: "open"
  },
  "topscorers pl": {
    level: "open"
  },
  bookid: {
    level: "open"
  },
  booksearch: {
    level: "open"
  },
  chemistry: {
    level: "open"
  },
  dictionary: {
    level: "open"
  },
  fruitinfo: {
    level: "open"
  },
  grammar: {
    level: "open"
  },
  maths: {
    level: "open"
  },
  physics: {
    level: "open"
  },
  randompoem: {
    level: "open"
  },
  angella: {
    level: "open"
  },
  annah: {
    level: "open"
  },
  elonmusk: {
    level: "open"
  },
  eminem: {
    level: "open"
  },
  goku: {
    level: "open"
  },
  kendrick: {
    level: "open"
  },
  mickeymouse: {
    level: "open"
  },
  nahida: {
    level: "open"
  },
  nami: {
    level: "open"
  },
  optimusprime: {
    level: "open"
  },
  arrows: {
    level: "open"
  },
  asian: {
    level: "open"
  },
  braille: {
    level: "open"
  },
  bubble: {
    level: "open"
  },
  cherokee: {
    level: "open"
  },
  circled: {
    level: "open"
  },
  circlenegative: {
    level: "open"
  },
  currency: {
    level: "open"
  },
  cyrillic: {
    level: "open"
  },
  diacritics: {
    level: "open"
  },
  dotted: {
    level: "open"
  },
  doublestruck: {
    level: "open"
  },
  doubleunderlined: {
    level: "open"
  }
};

function getRule(a) {
  return RULES[a] || {
    level: "open"
  };
}
async function checkPermission(b, {
  sock: c,
  jid: d,
  sender: e,
  fromGroup: f,
  isOwner: g,
  isSudo: h
}) {
  const i = getRule(b);
  const j = g || h;
  if (i.group && !f) {
    return {
      allowed: false,
      reason: "group",
      message: "❌ This command only works in groups."
    };
  }
  if (i.botAdmin) {
    if (!f) {
      return {
        allowed: false,
        reason: "group",
        message: "❌ This command only works in groups."
      };
    }
    let k = await isBotAdmin(c, d);
    if (!k) {
      k = await isBotAdmin(c, d, true);
    }
    if (!k) {
      return {
        allowed: false,
        reason: "botadmin",
        message: "❌ I need to be an admin in this group first."
      };
    }
  }
  if (i.level === "admin") {
    if (j) {
      return {
        allowed: true
      };
    }
    if (!f) {
      return {
        allowed: false,
        reason: "group",
        message: "❌ This command only works in groups."
      };
    }
    const l = await isSenderAdmin(c, d, e);
    if (!l) {
      return {
        allowed: false,
        reason: "admin",
        message: "❌ You need to be a group admin to use this command."
      };
    }
    return {
      allowed: true
    };
  }
  if (i.level === "sudo") {
    if (!j) {
      return {
        allowed: false,
        reason: "sudo",
        message: "❌ This command is reserved for the bot owner/sudo."
      };
    }
    return {
      allowed: true
    };
  }
  return {
    allowed: true
  };
}
module.exports = {
  checkPermission: checkPermission,
  RULES: RULES
};