// WCAG 2.x contrast check for the Euchre'd table-refresh token pairs.
// Usage: node .design-foundations/scripts/contrast.mjs   (exit 2 if any required pair fails)
const T = {
  paper:'#F7F5EF', card:'#FFFFFF', ink:'#1B1B1F', ink2:'#5E5E66', acc:'#C8432B', accInk:'#A8341F',
  yel:'#E8A33A', blu:'#1E7C7A', felt:'#1E7C7A', feltDeep:'#155A58', feltRim:'#1B1B1F', cream:'#E9D6B2',
  pink:'#EBBFB2', moss:'#4E8A4A', mar:'#D2343A', ink2old:'#6B6B73'
};
const lin = c => { c/=255; return c<=.03928? c/12.92 : ((c+.055)/1.055)**2.4 };
const L = h => { const n=parseInt(h.slice(1),16); return .2126*lin(n>>16)+.7152*lin(n>>8&255)+.0722*lin(n&255) };
const cr = (a,b) => { const [x,y]=[L(T[a]),L(T[b])].sort((p,q)=>q-p); return (x+.05)/(y+.05) };
// [fg, bg, min, role]
const pairs = [
  ['ink','paper',4.5,'body text on page'],
  ['ink2','paper',4.5,'secondary text on page (was --ink2 #6B6B73)'],
  ['ink2old','paper',4.5,'OLD --ink2 on paper (reference only)'],
  ['ink','card',4.5,'black pips / indices on card face'],
  ['acc','card',4.5,'red pips / indices on card face (index text, 29px bold = large)'],
  ['accInk','card',4.5,'red small text on card (bower label, 11px)'],
  ['card','acc',4.5,'white label on primary button'],
  ['card','ink',4.5,'white text on ink (tooltip, dtag)'],
  ['ink','yel',4.5,'ink on mustard (turn pill, trump medallion)'],
  ['paper','felt',4.5,'paper caption on felt (kitty caption, trick count on felt)'],
  ['cream','felt',3,'cream on felt: LARGE/decorative only (rim stitching, ≥19px bold)'],
  ['paper','feltDeep',4.5,'paper text on deep felt'],
  ['card','felt',3,'card edge vs felt (non-text, 3:1)'],
  ['feltRim','paper',3,'table rim vs page (non-text)'],
  ['acc','paper',3,'us-team avatar fill vs page (non-text)'],
  ['ink','paper',3,'them-team avatar fill vs page (non-text)'],
  ['yel','ink',3,'turn ring (mustard) vs ink avatar (non-text)'],
];
let fail=0;
for (const [f,b,min,role] of pairs){ const r=cr(f,b); const ok=r>=min || f==='ink2old'; if(!ok)fail++;
  console.log(`${ok?'PASS':'FAIL'}  ${r.toFixed(2).padStart(5)}:1  (min ${min})  ${f} on ${b} — ${role}`) }
process.exit(fail?2:0);
