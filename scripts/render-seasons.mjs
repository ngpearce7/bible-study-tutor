// Render the Home medallions at 3x for native and web with node scripts/render-seasons.mjs.
import sharp from "sharp";

const gold = "#ffdb90";
const cream = "#fff1cc";
const circle = (x,y,r,color) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${color}"/>`;
const path = (d,color) => `<path d="${d}" fill="${color}"/>`;
const stars = [[25,27],[44,17],[88,32],[69,20],[16,59],[96,48],[35,40],[78,43],[52,29],[32,54]]
  .map(([x,y],i) => circle(x,y,i%3 ? 0.8 : 1.4,cream)).join("");
const hills = (far,near) => path("M0 70 Q30 50 68 72 Q96 66 112 56 V112 H0Z",far)
  + path("M0 76 Q25 90 70 76 L112 65 V112 H0Z",near);
const candle = (x,y,h,color) => `<g transform="translate(${x} ${y})">`
  + circle(0,-6,11,"#ffc04d30") + path("M0 -15 Q-9 -1 0 0 Q7 -1 0 -15",gold)
  + path("M0 -8 Q-4 0 0 0 Q4 0 0 -8",cream)
  + `<rect x="-6" y="2" width="12" height="${h}" rx="2" fill="${color}"/>`
  + path("M-6 4 Q-4 -1 0 2 T6 3 V10 Q3 17 2 7 L-6 6Z",cream) + "</g>";
const cross = (x,y,scale) => `<g transform="translate(${x} ${y}) scale(${scale})">`
  + path("M-3 0H3V13H17V18H3V56H-3V18H-17V13H-3Z","#331e32") + "</g>";
const scenes = {
  advent: ["#211e4c","#9374a2",stars + hills("#534473","#322956")
    + candle(30,55,32,"#b29cdb") + candle(47,37,52,"#c3ade6")
    + candle(65,48,42,"#f6b5ba") + candle(82,59,33,"#ad96d8")
    + path("M0 82 Q27 78 56 90 Q90 78 112 85 V112 H0Z","#142e37")
    + [22,35,48,61,74,87].map(x=>`<g transform="translate(${x} 90)">` + path("M0 5 Q-13 2 -14 -7 Q-3 -6 0 5 M0 5 Q5 -6 12 -5 Q11 1 0 5","#578879") + circle(0,4,2,gold) + "</g>").join("")],
  christmas: ["#073437","#549682",stars + circle(57,32,17,"#ffdf9120")
    + path("M57 7 L60 28 L74 32 L60 35 L57 56 L54 35 L40 32 L54 28Z",cream)
    + hills("#357364","#143f40")
    + path("M25 89V67L35 61L45 67V89 M44 92V61L57 53L70 61V92 M70 90V72L80 65L90 72V90","#102e30")
    + path("M50 85V72A7 7 0 0 1 64 72V85 M32 72H37V78H32 M78 76H82V81H78",gold)
    + path("M0 77 Q53 90 112 77 V112 H0Z","#1d5045") + path("M55 83 Q77 89 40 103 L67 110 Q84 92 59 83",gold)],
  holyWeek: ["#523253","#ffb084",circle(56,56,25,"#ffcc98")
    + hills("#92526b","#592f48") + cross(26,48,0.64) + cross(86,48,0.64) + cross(56,22,1)
    + path("M0 92 Q56 55 112 92 V112 H0Z","#311d30")],
  easter: ["#4085a9","#ffe4a7",circle(72,46,19,cream) + hills("#6894a1","#386177")
    + path("M0 110V42L28 27L51 34L64 55L71 89Z","#f3d6a2")
    + path("M0 48L27 27L12 54L18 92H0 M48 34L64 55L71 89L57 82Z","#cc9d68")
    + path("M22 86V63A16 18 0 0 1 54 63V86Z","#18344b")
    + circle(73,74,17,"#b68555") + circle(77,73,16,"#ebc793")
    + path("M0 92L37 81L112 90V112H0Z","#286060") + path("M31 82L48 82L86 112H44Z",cream)]
};
for (const [name,[top,bottom,scene]] of Object.entries(scenes)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="336" height="336" viewBox="0 0 112 112">
    <defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>
    <clipPath id="frame"><circle cx="56" cy="56" r="54"/></clipPath></defs>
    ${circle(56,56,56,"#d6ae70")}<g clip-path="url(#frame)">${circle(56,56,55,"url(#sky)")}${scene}</g></svg>`;
  await sharp(Buffer.from(svg)).png({palette:true}).toFile(`assets/seasons/${name}.png`);
}
