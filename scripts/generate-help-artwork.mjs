// Original Help medallions. Run with node scripts/generate-help-artwork.mjs.
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const paper = "#fff3ce", gold = "#ffce73", brass = "#ce8240", ink = "#182f49";
const red = "#c95743", jade = "#287574", mint = "#91d0b3";
const sky = {
  dusk: ["#303654", "#b48b94", "#765670", "#343454"],
  grove: ["#246661", "#ecd58b", "#5b8462", "#204946"],
  dawn: ["#b45443", "#ffda91", "#c37647", "#713e37"],
  bay: ["#275679", "#9ed2c9", "#397783", "#183f56"],
  berry: ["#743b5c", "#f7ac89", "#a45063", "#502e4d"]
};
const path = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
const line = (d, stroke, width = 3) => `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const rect = (x,y,w,h,fill,r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const dot = (x,y,r,fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const turn = (angle, art, x = 50, y = 50) => `<g transform="rotate(${angle} ${x} ${y})">${art}</g>`;
const spark = (x,y,size) => `<g transform="translate(${x} ${y}) scale(${size/10})">${path("M0 -10 Q1 -1 9 0 Q1 1 0 10 Q-1 1 -9 0 Q-1 -1 0 -10",paper)}</g>`;
const repeat = (n, draw) => Array.from({length:n},(_,i)=>draw(i)).join("");
const cross = (x,y,fill) => rect(x-3,y-16,6,32,fill,1) + rect(x-11,y-7,22,6,fill,1);
const bust = (x,y,r,robe) => dot(x,y,r,paper) +
  path(`M${x-1.7*r} ${y+3.3*r} q0 ${-2*r} ${1.7*r} ${-2*r} t${1.7*r} ${2*r} Z`, robe);
const scenes = {
  popular: ["dusk",
    rect(17,29,58,40,jade,12) + path("M29 64v14l15-12",jade) +
    rect(25,22,58,43,paper,13) + path("M54 63l17 13V59",paper) +
    path("M54 26l5 11 13 2-10 9 2 12-10-6-11 6 2-12-9-9 13-2Z",brass) +
    path("M54 26v19l-18-6 13-2Z",gold) + spark(23,21,6)],
  start: ["grove",
    dot(50,17,7,gold)+dot(50,17,3,ink)+dot(50,53,34,brass)+dot(50,51,34,gold)+dot(50,51,29,ink) +
    repeat(12,i=>turn(i*30,line(`M50 25v${i%3?2:5}`,paper,2),50,51)) +
    path("M68 31 58 58 32 71 42 44Z",paper) + path("M68 31 58 58 42 44Z","#f1704c") +
    path("M68 31 50 51 42 44Z",gold)+dot(50,51,4,ink)+dot(50,51,2,gold)],
  bible: ["dusk", turn(-9,
    rect(25,17,51,65,"#762e35",6)+rect(28,20,46,59,paper,4)+rect(26,16,50,58,red,5)+
    rect(25,16,10,58,"#943944",4)+rect(35,16,2,58,gold)+
    line("M27 26h6M27 63h6",gold,2)+cross(56,45,paper)+
    path("M55 74h10v14l-5-4-5 4Z",gold)) + spark(77,18,6)],
  study: ["bay",
    path("M12 34Q33 28 50 39Q65 28 88 34V77Q68 71 50 80Q31 71 12 77Z",brass)+
    path("M14 30Q32 24 50 35Q68 24 86 30V72Q65 66 50 75Q33 66 14 72Z",paper)+
    path("M50 35Q68 24 86 30V72Q65 66 50 75Z","#f2d190")+
    line("M21 41q11-2 21 3M21 50q11-2 21 3M21 59q11-2 17 2","#b78050",2.8)+
    line("M64 54 81 72",ink,10)+line("M69 59 81 72",red,7)+dot(56,43,21,ink)+dot(56,43,18,gold)+dot(56,43,15,"#bfebe0")+
    line("M48 40h17M48 47h11",jade,3)+spark(68,27,6)],
  editor: ["grove",
    line("M18 72q21-17 16-4t21 3 21 0",gold,3)+
    turn(39,rect(39,8,22,28,ink,6)+rect(37,28,26,8,brass,2)+rect(37,27,26,5,gold,2)+
      path("M39 36H61L67 51 50 83 33 51Z",paper)+path("M50 36H61L67 51 50 83Z",gold)+
      dot(50,53,5,ink)+line("M50 54V81",ink,2.5)) + spark(25,35,7)],
  plans: ["bay",
    rect(19,25,62,54,brass,6)+rect(19,22,62,54,paper,6)+rect(19,22,62,17,red,5)+rect(19,33,62,6,red)+
    line("M34 18v11M65 18v11",ink,6)+line("M34 17v10M65 17v10",gold,3.5)+
    repeat(6,i=>rect(26+i%3*11,45+Math.floor(i/3)*12,7,7,"#bf9260",1.5))+
    dot(66,63,19,jade)+line("M56 63l7 7 13-15",paper,5)],
  memory: ["berry",
    turn(-16,rect(20,23,49,53,gold,5))+turn(12,rect(30,19,47,56,red,5))+
    rect(24,29,55,49,paper,5)+path("M51 66C45 60 33 55 33 46C33 35 45 34 51 42C58 34 69 35 69 46C69 55 58 60 51 66Z",red)+
    line("M39 72H63",brass,2.5)+spark(80,23,6)],
  journal: ["dawn",turn(7,
    rect(22,17,55,67,ink,7)+rect(25,19,50,62,paper,5)+rect(22,15,55,62,jade,6)+
    rect(29,15,3,62,"#124449")+rect(63,15,5,62,ink)+rect(37,28,21,15,paper,2)+line("M42 34h11M42 38h7",brass,1.8)+
    path("M40 77h9v12l-5-4-4 4Z",red)+rect(55,48,25,14,"#be7544",4)+dot(62,55,3,gold))],
  account: ["grove",
    dot(44,48,32,ink)+dot(44,48,29,jade)+bust(44,37,11,paper)+
    dot(68,65,16,gold)+repeat(8,i=>turn(i*45,rect(64,46,8,9,gold,1),68,65))+
    dot(68,65,10,ink)+dot(68,65,5,paper)],
  privacy: ["dusk",
    path("M50 12Q67 24 83 24Q84 70 50 87Q16 70 17 24Q33 24 50 12Z",gold)+
    path("M50 18Q66 29 78 29Q77 67 50 81Q23 67 22 29Q34 29 50 18Z",ink)+
    path("M50 18Q66 29 78 29Q77 67 50 81Z","#315879")+
    line("M39 48V41a11 11 0 0 1 22 0v7",paper,5)+rect(33,45,34,23,gold,4)+dot(50,54,4,ink)+rect(48,54,4,9,ink)],
  community: ["bay",
    bust(26,42,8,gold)+bust(74,42,8,mint)+dot(50,43,14,ink)+
    path("M27 78Q27 55 50 55T73 78Z",ink)+bust(50,43,10,paper)+
    path("M50 29C46 25 39 22 39 17Q40 10 50 16Q60 10 61 17C61 22 54 25 50 29Z","#ff9877")],
  printing: ["grove",
    rect(30,15,40,30,paper,2)+line("M37 23h26M37 29h17",brass,2.5)+
    rect(15,37,70,30,ink,6)+rect(15,34,70,22,"#549f9a",5)+dot(75,44,3,gold)+
    rect(24,49,52,13,ink,4)+path("M31 54H69L73 82H27Z",paper)+
    line("M37 62h26M36 68h28M35 74h17",brass,2.5)],
  seasons: ["dusk",
    dot(50,50,32,"#faf0ce")+path("M50 18A32 32 0 0 1 82 50H50Z", "#dd8053")+
    path("M50 82A32 32 0 0 1 18 50H50Z",jade)+path("M82 50A32 32 0 0 1 50 82V50Z","#98b47a")+
    repeat(8,i=>turn(i*45,line("M63 24v5",paper,2),63,36))+dot(63,36,6,gold)+
    repeat(3,i=>turn(i*60,line("M37 54v18",paper,2.5),37,63))+
    path("M26 42Q27 23 45 25Q43 44 26 42",jade)+line("M26 42 37 33",mint,2)+
    path("M57 69L54 62L59 63L57 55L63 58L66 53L67 59L74 58L69 64L72 67L61 68L55 74Z",paper)+dot(50,50,6,ink)+dot(50,50,3,gold)],
  troubleshooting: ["dawn",
    turn(-44,rect(47,16,6,55,paper,1)+rect(42,51,16,34,jade,6)+rect(39,51,22,6,ink,2)+line("M50 62v15",mint,3))+
    turn(44,path("M43 39Q28 29 43 12V28H57V12Q72 29 57 39V78A7 7 0 1 1 43 78Z",ink)+
      path("M45 37Q30 29 43 12V27L50 31 57 27V12Q70 29 55 37V77A5 5 0 0 1 45 77Z",gold)+dot(50,76,3,ink))],
  all: ["bay",line("M15 73h70",paper,4)+repeat(3,i=>{
    const x=20+i*14, y=[26,17,30][i];
    return rect(x,y,12,71-y,[red,gold,mint][i],2)+rect(x,y+6,12,3,paper)+rect(x,61,12,3,paper);
  })+turn(-15,rect(68,21,13,50,paper,2)+rect(68,28,13,4,brass)+rect(68,60,13,4,brass),74,71)]
};

function medallion([tone, art]) {
  const [top, horizon, ridge, ground] = sky[tone];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="576" height="576">
    <defs>
      <linearGradient id="sky" x2="0" y2="1"><stop stop-color="${top}"/><stop offset=".8" stop-color="${horizon}"/></linearGradient>
      <clipPath id="rim"><circle cx="50" cy="50" r="49"/></clipPath>
    </defs>
    <g clip-path="url(#rim)">
      ${dot(50,50,50,"url(#sky)")}
      ${path("M0 55Q17 39 45 54T100 44V100H0Z",ridge)}
      ${path("M0 60Q34 73 68 59T100 62V100H0Z",ground)}
      ${spark(15,43,4)}${spark(84,32,3)}${dot(27,18,1,paper)}${dot(73,13,1,paper)}
      ${art}
    </g>
    <circle cx="50" cy="50" r="48.8" fill="none" stroke="#dba963" stroke-width="2"/>
  </svg>`;
}

const dir = new URL("../assets/help/", import.meta.url);
await mkdir(dir, {recursive:true});
for (const [name, scene] of Object.entries(scenes)) {
  await sharp(Buffer.from(medallion(scene))).resize(288).png({palette:true, colours:128, dither:0})
    .toFile(fileURLToPath(new URL(name + ".png", dir)));
}
