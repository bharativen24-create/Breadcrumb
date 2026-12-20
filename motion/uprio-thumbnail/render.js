// Renders one of the motion versions to PNG frames, ready for ffmpeg.
// From the repo root:  python3 -m http.server 8770
// then:  node motion/uprio-thumbnail/render.js v4-quiz-to-flashcard 60 /tmp/frames
// then:  ffmpeg -framerate 60 -i /tmp/frames/f%04d.png -c:v libx264 -pix_fmt yuv420p -crf 20 -movflags +faststart out.mp4
const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const [ver='v4-quiz-to-flashcard',fpsArg='60',dir='frames']=process.argv.slice(2);const fps=+fpsArg;
fs.mkdirSync(dir,{recursive:true});
const b=await chromium.launch();const p=await b.newPage({viewport:{width:1300,height:880}});
await p.goto(`http://localhost:8770/motion/uprio-thumbnail/${ver}/motion.html`);await p.evaluate(()=>window.ready);
const len=await p.evaluate(()=>window.OUT?window.OUT():(typeof DUR!=='undefined'?DUR:7));
const N=Math.round(len*fps);
for(let i=0;i<N;i++){await p.evaluate(t=>render(t),i/fps);await p.screenshot({path:`${dir}/f${String(i).padStart(4,'0')}.png`});}
await b.close();console.log(`${N} frames, ${len.toFixed(2)}s`)})();
