const total=134020677, size=16777216;
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 if(e.request.url!==new URL('original.mp4',self.registration.scope).href)return;
 const range=e.request.headers.get('Range');
 const m=range && /^bytes=(\d*)-(\d*)$/.exec(range);
 let pos=m?(m[1]?Number(m[1]):Math.max(0,total-Number(m[2]))):0;
 const end=m&&m[1]&&m[2]?Math.min(total-1,Number(m[2])):total-1;
 if(pos>end){e.respondWith(new Response(null,{status:416,headers:{'Content-Range':'bytes */'+total}}));return}
 const headers={'Content-Type':'video/mp4','Accept-Ranges':'bytes','Content-Length':String(end-pos+1)};
 if(m)headers['Content-Range']='bytes '+pos+'-'+end+'/'+total;
 const stream=new ReadableStream({async pull(c){
 const i=Math.floor(pos/size),last=Math.min(end,(i+1)*size-1);
 const a=pos%size,b=last%size;
 const res=await fetch(new URL('part'+i+'.bin',self.registration.scope),{headers:{Range:'bytes='+a+'-'+b}});
 if(!res.ok)throw Error('Video unavailable');
 let data=new Uint8Array(await res.arrayBuffer());
 if(res.status===200)data=data.subarray(a,b+1);
 if(data.length!==last-pos+1)throw Error('Incomplete video');
 c.enqueue(data);pos=last+1;if(pos>end)c.close();
 }});
 e.respondWith(new Response(e.request.method==='HEAD'?null:stream,{status:m?206:200,headers}));
});
