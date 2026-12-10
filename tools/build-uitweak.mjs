// node tools/build-uitweak.mjs  ->  tools/uitweak.html (self-contained; embeds web/index.html)
import fs from 'node:fs';
const root = new URL('..', import.meta.url).pathname;
const game = fs.readFileSync(root + 'web/index.html', 'utf8');
const seedFind = c => `(()=>{for(let sd=1;sd<20000;sd++){for(const d of [0,1,2,3]){const s0=newGame({stickTheDealer:true,allowAlone:true,farmer:'swap',target:10},sd,d);if(${c}){st=s0;return}}}})();`;
const adv = `const adv=(fn,max=600)=>{let i=0;while(!fn(st)&&i++<max){st=apply(st,chooseAction(st,'expert'))}};`;
const base = `disp=pending=null;busy=false;bub={};over=false;screen='game';toastMsg='';`;
const pass = `legalActions(st).find(a=>a.t==='pass')`;
const G = {
  menu: `screen='menu';render()`,
  howto: `screen='menu';render();howTo()`,
  guest_connecting: `role='guest';screen='lobby';humans=new Set();lobby={guest:true,code:'BAKO',status:'Connecting…'};render()`,
  guest_seated: `role='guest';MY=2;humans=new Set([0,2]);names={0:'Will',2:'Maya'};screen='lobby';lobby={guest:true,code:'BAKO',seated:true,status:'Connected. Waiting for the host to start.'};render()`,
  guest_nogame: `role='guest';screen='lobby';humans=new Set();lobby={guest:true,code:'ZZZZ',status:'No game found with code ZZZZ.'};render()`,
  guest_full: `role='guest';screen='lobby';lobby={guest:true,code:'BAKO',status:'Connecting…'};netMsg='That room is full.';render()`,
  host_connecting: `role='host';humans=new Set([0]);names={0:'Will'};screen='lobby';lobby={status:'Connecting to the lobby server…'};render()`,
  host_alone: `role='host';humans=new Set([0]);names={0:'Will'};screen='lobby';lobby={code:'BAKO',status:'Waiting for players…'};render()`,
  host_fill_off: `role='host';humans=new Set([0,2]);names={0:'Will',2:'Maya'};cfg.fill=false;screen='lobby';lobby={code:'BAKO',status:'Waiting for players…'};render()`,
  host_four: `role='host';humans=new Set([0,1,2,3]);names={0:'Will',1:'Jo',2:'Maya',3:'Sam'};cfg.fill=false;screen='lobby';lobby={code:'BAKO',status:'Everyone is here.'};render()`,
  host_error: `role='host';humans=new Set([0]);screen='lobby';lobby={status:'Error: network'};render()`,
  host_long_names: `role='host';humans=new Set([0,1,2,3]);names={0:'WWWWWWWWWWWW',1:'MMMMMMMMMMMM',2:'IIIIIIIIIIII',3:'QQQQQQQQQQQQ'};cfg.fill=false;screen='lobby';lobby={code:'BAKO',status:'Everyone is here.'};render()`,
};
const P = {
  bid1_mine: seedFind(`s0.turn===0`) + base + `render()`,
  bid1_dealer_a: seedFind(`s0.dealer===1`) + base + `adv(x=>x.turn===0&&x.phase==='bid1');render()`,
  bid1_dealer_b: seedFind(`s0.dealer===2`) + base + `adv(x=>x.turn===0&&x.phase==='bid1');render()`,
  bid1_dealer_c: seedFind(`s0.dealer===3`) + base + `render()`,
  bid2_mine: seedFind(`s0.turn===0`) + base + `for(let i=0;i<4;i++){st=apply(st,${pass})}render()`,
  bid2_dealer_a: seedFind(`s0.dealer===1`) + base + `adv(x=>x.turn===0&&x.phase==='bid2');render()`,
  bid2_dealer_b: seedFind(`s0.dealer===2`) + base + `adv(x=>x.turn===0&&x.phase==='bid2');render()`,
  bid2_dealer_c: seedFind(`s0.dealer===3`) + base + `adv(x=>x.turn===0&&x.phase==='bid2');render()`,
  discard_mine: seedFind(`s0.dealer===0`) + base + `for(let i=0;i<3;i++){st=apply(st,${pass})}st=apply(st,legalActions(st).find(a=>a.t==='order'));render()`,
  farmer_hand: seedFind(`s0.turn===0&&legalActions(s0).some(a=>a.t==='farmer')`) + base + `render()`,
  play_alone: seedFind(`s0.turn===0&&legalActions(s0).some(a=>a.t==='order'&&a.alone)`) + base + `st=apply(st,legalActions(st).find(a=>a.t==='order'&&a.alone));cfg.speed=250;render();loop()`,
  play_lead: seedFind(`s0.dealer===1`) + base + `adv(x=>x.phase==='play'&&x.turn===0&&x.trick.length===0&&x.hands[0].length===5);render()`,
  play_trick3: seedFind(`s0.dealer===3`) + base + `adv(x=>x.phase==='play'&&x.turn===0&&x.trick.length===3);render()`,
  play_late: seedFind(`s0.dealer===2`) + base + `adv(x=>x.phase==='play'&&x.turn===0&&x.trick.length===1&&x.hands[0].length===2);render()`,
  scores_99: seedFind(`s0.turn===0`) + base + `st=Object.assign({},st,{scores:[9,9]});render()`,
  round_end: seedFind(`s0.turn===0`) + base + `pending=Object.assign({},st,{scores:[2,0],lastResult:{maker:0,team:0,points:2,makerTricks:3,alone:false}});render()`,
  game_over: seedFind(`s0.turn===0`) + base + `st=Object.assign({},st,{scores:[10,6]});over=true;render()`,
  toast_player_left: `humans=new Set([0,2]);names={2:'Maya'};toastMsg='Maya left — a bot is covering their seat';render()`,
  disconnect_overlay: `netMsg='The host disconnected.';render()`,
  tips_off: seedFind(`s0.turn===0`) + base + `cfg.tips=false;render()`,
};
const STATES = {};
for (const [k, js] of Object.entries(G)) STATES[k] = `cfg.tips=true;${js}`;
for (const [k, js] of Object.entries(P)) STATES[k] = `startGame('play');cfg.speed=60000;cfg.tips=${k !== 'tips_off'};${adv}${js}`;
const tpl = fs.readFileSync(root + 'tools/uitweak.src.html', 'utf8');
const j = o => JSON.stringify(o).replace(/</g, '\\u003c').split(String.fromCharCode(8232)).join('\\u2028').split(String.fromCharCode(8233)).join('\\u2029');
fs.writeFileSync(root + 'tools/uitweak.html', tpl.replace('__GAME__', () => j(game)).replace('__STATES__', () => j(STATES)));
console.log('wrote tools/uitweak.html', (fs.statSync(root + 'tools/uitweak.html').size / 1024 | 0) + 'KB');
