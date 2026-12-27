// Обложки рисуем один раз при переходе и при изменении размера.
(() => {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const g = canvas.getContext('2d');
  const theme = document.querySelector('meta[name=theme-color]');
  let cover;
  function paint() {
    if (!cover) return;
    const style = getComputedStyle(cover);
    const color = key => style.getPropertyValue('--' + key).trim();
    const [sky, light, edge, mid, ink] = ['sky','light','edge','mid','base'].map(color);
    const id = cover.parentNode.id;
    const W = canvas.width = Math.round(cover.clientWidth / (innerWidth > 700 ? 4 : 3));
    const H = canvas.height = Math.round(cover.clientHeight / (innerWidth > 700 ? 4 : 3));
    const y = H - 1, cx = Math.round(W * .79);
    let seed = 41;
    const random = n => Math.floor(n * ((seed = (seed * 16807) % 2147483647) / 2147483647));
    const block = (x, y, w, h, c) => {
      g.fillStyle = c;
      g.fillRect(Math.round(x), Math.round(y), w, h);
    };
    const dot = (x, y, c) => block(x, y, 1, 1, c);
    const fade = g.createLinearGradient(0, 0, 0, H);
    fade.addColorStop(0,sky); fade.addColorStop(.85,light);
    block(0,0,W,H,fade);
    for(let i=0;i<W;i++) {
      for(let j=0;j<20;j++) if((i+j)%2 && j < random(19)) dot(i,j,mid+'38');
    }
    const radius = Math.round(H * .38);
    const cy = Math.round(.55*H);
    for(let j=-radius;j<=radius;j++) {
      const d = Math.round(Math.sqrt(radius*radius-j*j));
      if(j>2 && j%5===0) continue;
      block(cx-d,cy+j,d*2,1,light);
      for(let x=1;x<6;x+=2) if((x+j)%2) {
        dot(cx+d+x,cy+j,light+'bb'); dot(cx-d-x,cy+j,light+'bb');
      }
    }
    for(let i=0;i<W/8;i++){
      const x=random(W), z=random(H*.84);
      if(id==='content' || id==='synth'){
        dot(x,z,light);
        if(i%4===0) {
          block(x-1,z,3,1,light);block(x,z-2,1,5,light);
        }
      } else {
        const c = light+'85';
        block(x,z,7+random(25),1,c);block(x+4,z-1,4+random(12),1,c);
        block(x-5,z+2,random(12),1,c);
      }
    }
    function city(level, c, lit){
      for(let x=-3; x<W;){
        const w=5+random(12), h=random(level)+3;
        block(x,y-h,w,h+1,c);
        if(random(3)===0) {
          block(x+2,y-h-2,w-4,2,c);
          block(x+3,y-h-5,1,4,c);
        }
        for(let i=x+2;i<x+w-1;i+=3)for(let j=y-h+2;j<y-3;j+=3)
          if(random(6)===0)block(i,j,1+random(2),1,lit);
        x+=w+random(3);
      }
    }
    if(id==='about') {
      // Закат, горные хребты, еловый лес
      [edge,mid,ink].forEach((c,n)=>{
        for(let x=0;x<W;x++){
          const peak=Math.cos(x*.054+n)+Math.sin(x*.115-n)*.45+Math.sin(x*.36)*.12;
          const h=Math.round((16-6*n)+(n===2?2:6)*peak)+random(2);
          block(x,H-h,1,h,c);
          if(n===2 && random(5)===0) {
            const size=3+random(9);
            for(let j=0;j<size;j++){
              const r=Math.floor(j*.28);
              block(x-r,H-h-size+1+j,2*r+1,1,ink);
            }
          }
        }
      });
    } else if(id==='projects'){
      // Стройка с башенными кранами
      city(16,edge,light); city(11,mid,edge);
      for(const x of [Math.round(W*.58), W-15]){
        const z=y-29;
        block(x,z,1,28,ink);block(x+3,z,1,28,ink);
        for(let j=0;j<25;j++)dot(x+Math.abs(j%6-3),z+j,ink);
        block(x-25,z,35,2,ink);block(x+6,z+2,4,3,ink);
        block(x-18,z,1,10,ink);block(x-19,z+10,3,2,ink);
        block(x-1,z-4,6,5,ink);block(x,z-3,3,2,light);
        block(x+1,z-8,2,5,ink);
        for(let j=0;j<20;j++)dot(x-18+j,z-Math.floor(j*.4),ink);
      }
      city(5,ink,mid);
    } else if(id==='contacts'){
      city(12,edge,light);city(7,mid,edge);
      const step=Math.max(68,Math.floor(W/3));
      for(let x=9;x<W+step;x+=step) {
        const z=y-25;
        block(x,z-3,2,30,ink);
        for(let j of [0,5]){
          block(x-5,z+j,12,1,ink);
          for(let offset of [-4,-2,3,5])block(x+offset,z+j-2,1,2,ink);
          for(let i=0;i<step;i++)dot(x+i-4,z+j-1+Math.sin(i/step*Math.PI)*9,ink);
        }
        for(let i=0;i<3;i++){
          const t=13+6*i;
          const a=z+Math.round(Math.sin((t+4)/step*Math.PI)*9)-3;
          block(x+t,a,3,2,ink);dot(x+t+2,a-1,ink);
        }
      }
    } else if(id==='synth'){
      for(let x=0;x<W;x+=5){
        const h=Math.round(3+random(4)+14*Math.pow(Math.sin(x*.054),4));
        for(let j=0;j<h;j+=3)block(x,y-j,4,2,mid);
        const b=Math.round(h*.45);
        block(x,y-b,4,b,ink);
      }
    } else {
      city(15,mid,edge);city(8,ink,edge);
      // Обсерватория
      const x=Math.floor(W*.6);
      for(let j=0;j<11;j++) {
        const r=Math.round(Math.sqrt(100-j*j));
        block(x-r,y-11-j,r*2,1,ink);
      }
      block(x-11,y-11,22,12,ink);
      for(let i=0;i<10;i++)block(x+i,y-19-i,4,2,ink);
      for(let i=-8;i<=8;i+=4)block(x+i,y-9,2,3,light);
    }
    block(0,y-1,W,2,ink);
  }
  const observer = new ResizeObserver(paint);
  window.Covers = {show(id){
    observer.disconnect();
    cover=id && document.querySelector('#'+id+' .cover');
    if(cover) {
      cover.prepend(canvas);
      theme.content=getComputedStyle(cover).getPropertyValue('--base').trim();
      observer.observe(cover);
    } else {
      canvas.remove();
      theme.content='rgb('+Scene.pal.top.map(Math.round).join(',')+')';
    }
  }};
})();
