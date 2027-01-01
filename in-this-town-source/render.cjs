// node render.cjs fps startFrame endFrame step offset
const {open}=require('./lib.cjs');const fs=require('fs');(async()=>{const[,,fps,a,b,port]=process.argv.map(Number);fs.mkdirSync('frames/f',{recursive:true});const{pg,close}=await open(1,port);const t0=Date.now();let n=0;
for(let i=a;i<b;i++){const u=await pg.evaluate(t=>frame(t,{q:.94}),i/fps);fs.writeFileSync(`frames/f/${String(i).padStart(5,'0')}.jpg`,Buffer.from(u.split(',')[1],'base64'));n++;if(n%50==0)console.log(i,((Date.now()-t0)/n).toFixed(0)+'ms')}
console.log('done',a,b);await close()})().catch(e=>{console.log('FAIL',e.message);process.exit(1)})
