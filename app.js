const $=id=>document.getElementById(id), canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d'),article=document.querySelector('article')
const groups=[
['person','Personal details',[['title','Card heading','અંતિમ યાત્રા'],['full','Full name','સ્વ. શારદાબેન રમણભાઈ પટેલ'],['date','Date of passing','૨૮-૧૨-૨૦૨૬'],['relation','Relationship','અમારાં પૂજ્ય માતુશ્રી']]],
['message','Announcement',[['intro','Opening line','દિલગીરી સાથે જણાવવાનું કે'],['body','Message','{relation} {name}\nતા. {date} ના રોજ અક્ષરવાસી થયાં છે.\nભગવાન તેમના દિવ્ય આત્માને શાંતિ અર્પે એ જ અમારી પ્રાર્થના.',5]]],
['pin','Funeral details',[['event','Section heading','સ્મશાન યાત્રા'],['when','Date and time','તા. ૨૮-૧૨-૨૦૨૬ ના રોજ સાંજે ૪ વાગ્યે'],['address','Departure location and route','અમારા નિવાસસ્થાનેથી, ૧૨, શાંતિ સોસાયટી,\nસેટેલાઇટ, અમદાવાદથી નીકળશે.',4]]],
['family','Family names',[['sign','Closing heading','લિ.'],['names','Names, one per line','મહેશભાઈ રમણભાઈ પટેલ\nનરેશભાઈ રમણભાઈ પટેલ\nહેતલબેન સંજયભાઈ શાહ\nતથા સમસ્ત પટેલ પરિવાર',6]]]]
for(const [i,[icon,label,rows]] of groups.entries()){
 const d=document.createElement('details');d.open=i===0
 d.innerHTML='<summary data-icon="'+icon+'">'+label+'</summary><section>'+rows.map(([id,l,v,h])=>'<label>'+l+(h?'<textarea id="'+id+'" rows="'+h+'">'+v+'</textarea>':'<input id="'+id+'" value="'+v+'">')+'</label>').join('')+(i===1?'<small>{name}, {relation} and {date} use your personal details. Keep these tags for automatic updates.</small>':'')+'</section>'
 $('form').append(d)
}
const icons={reset:'M3 11a9 9 0 1 1 2 7M3 4v7h7',print:'M6 8V3h12v5M6 17H2V8h20v9h-4M6 14h12v7H6zM18 11h1',save:'M12 3v12m-5-5 5 5 5-5M3 15v6h18v-6',upload:'M12 16V3M7 8l5-5 5 5M3 15v6h18v-6',photo:'M3 3h18v18H3zM3 18l6-6 4 4 3-3 5 5M17 8a2 2 0 1 1-4 0 2 2 0 1 1 4 0',person:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0',message:'M4 3h16v18H4zM8 8h8M8 12h8M8 16h4',pin:'M12 22S4 14 4 9a8 8 0 0 1 16 0q0 5-8 13M15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0',family:'M14 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 21a8 7 0 0 1 16 0M17 4q6 4 0 7m1 3q4 1 4 7',expand:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6'}
document.querySelectorAll('[data-icon]').forEach(e=>e.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[e.dataset.icon]+'"/></svg>'))
const themes=[
 ['Classic Gold','frame.png','#722421','#49291a','#79412d','#fff6dc','#a87730'],
 ['Silver Lily','silver.png','#293949','#293037','#405362','#ffffff','#788993'],
 ['Midnight Lotus','lotus.png','#ffda87','#fff8e5','#f9dfaa','#202742','#dbb363']
]
const formats=[['9:16',1920],['3:4',1440],['4:5',1350],['1:1',1080]]
const val=id=>$(id).value.trim()
let theme=0,format=0,brown
const frames=themes.map(([label,src],i)=>{
 const image=new Image();image.alt='';image.src=src
 const b=document.createElement('button');b.append(image,label)
 b.onclick=()=>{theme=i;draw()};$('designs').append(b)
 return image
})
formats.forEach(([label,H],i)=>{
 const b=document.createElement('button'),icon=document.createElement('i')
 icon.style.width=18*1080/H+'px';b.append(icon,label)
 b.onclick=()=>{format=i;draw()};$('sizes').append(b)
})
let ready=false,bad=false,custom=false
function block(str,center,width,height,size,bold=true,color=brown){
 if(!str)return
 let lines=[]
 for(;size>=19;size--){
  ctx.font=(bold?'bold ':'')+size+'px Gu, Georgia, serif'
  lines=[]
  for(let part of str.split('\n')){
   let line=''
   for(let word of part.trim().split(/\s+/)){
    let next=line?line+' '+word:word
    if(line&&ctx.measureText(next).width>width){lines.push(line);line=word}else line=next
   }
   if(line)lines.push(line)
  }
  if(lines.length*size*1.36<=height&&lines.every(l=>ctx.measureText(l).width<=width))break
 }
 if(size<19){bad=true;return}
 ctx.fillStyle=color;ctx.textAlign='center'
 lines.forEach((l,i)=>ctx.fillText(l,540,center+(i-(lines.length-1)/2)*size*1.36+size*.31))
}
function draw(){
 if(!ready)return
 bad=false
 const [ratio,H]=formats[format],frame=frames[theme]
 const [,,wine,ink,panel,cream,accent]=themes[theme]
 brown=ink
 if(canvas.height!==H)canvas.height=H
 canvas.style.setProperty('--ratio',1080/H)
 $('pixels').textContent='1080 × '+H+' px'
 $('info').textContent=ratio+' · 1080 × '+H
 $('link').download='Smaran-'+themes[theme][0].replace(' ','-')+'-1080x'+H+'.png'
 for(const [id,n] of [['designs',theme],['sizes',format]]){
  Array.from($(id).children).forEach((b,i)=>b.setAttribute('aria-pressed',String(n===i)))
 }
 const img=$('thumb'),s=Math.max(330/img.naturalWidth,405/img.naturalHeight)*val('zoom')/100,w=img.naturalWidth*s,h=img.naturalHeight*s
 $('percent').value=val('zoom')+'%'
 ctx.fillStyle='#eee3cd';ctx.fillRect(0,0,1080,H)
 const scale=H/1920,offset=540*(1-scale)
 ctx.save();ctx.translate(offset,0);ctx.scale(scale,scale)
 ctx.save();ctx.beginPath();ctx.rect(375,294,330,405);ctx.clip()
 ctx.drawImage(img,540-w/2+(w-330)*val('x')/200,496-h/2+(h-405)*val('y')/200,w,h);ctx.restore()
 ctx.restore()
 // Keep the portrait and flowers proportional. Extend only paper around them.
 if(!format)ctx.drawImage(frame,0,0,1080,H)
 else {
  const piece=(x,y,r,b,X,Y,R,B)=>ctx.drawImage(frame,x*frame.naturalWidth/1080,y*frame.naturalHeight/1920,(r-x)*frame.naturalWidth/1080,(b-y)*frame.naturalHeight/1920,X,Y,R-X,B-Y)
  const low=Math.round(850*scale),high=Math.round(218*scale),left=Math.round(offset+90*scale),right=1080-left
  piece(0,0,1080,218,0,0,1080,high)
  piece(0,218,28,850,0,high,28,low)
  piece(28,218,90,850,28,high,left,low)
  piece(90,218,990,850,left,high,right,low)
  piece(990,218,1052,850,right,high,1052,low)
  piece(1052,218,1080,850,1052,high,1080,low)
  piece(0,850,1080,1920,0,low,1080,H)
 }
 const fit=(str,y,width,height,size,bold=true,color=brown)=>block(str,y*scale,width,height*scale,Math.round(size*Math.sqrt(scale)),bold,color)
 fit(val('title')?'॥  '+val('title')+'  ॥':'',134,615,130,73,true,wine)
 fit(val('full'),911,948,112,54,true,wine)
 fit(val('date')?'તા. '+val('date'):'',995,890,64,39)
 ctx.fillStyle=accent;ctx.fillRect(145,1044*scale,370,2);ctx.fillRect(565,1044*scale,370,2);ctx.save();ctx.translate(540,1045*scale);ctx.rotate(Math.PI/4);ctx.fillRect(-7,-7,14,14);ctx.restore()
 fit(val('intro'),1090,925,66,38,true,wine)
 fit(val('body').replace(/\{(name|date|relation)\}/g,(_,id)=>val(id==='name'?'full':id)),1204,950,163,35)
 ctx.fillStyle=panel;ctx.beginPath();ctx.roundRect(70,1310*scale,940,237*scale,32*scale);ctx.fill()
 fit(val('event'),1356,880,62,42,true,cream)
 fit([val('when'),val('address')].filter(Boolean).join('\n'),1460,884,146,34,true,cream)
 fit(val('sign'),1594,755,63,38,true,wine)
 fit(val('names'),1723,720,196,35)
 $('warn').textContent=bad?'Text is too long. Shorten it before downloading.':''
 $('save').disabled=$('print').disabled=bad
}
$('save').disabled=$('print').disabled=true
Promise.all([...frames.map(f=>f.decode()),$('thumb').decode(),document.fonts.load('bold 40px Gu','શાંતિ'),document.fonts.load('40px Gu','શાંતિ')]).then(()=>{ready=true;draw()}).catch(()=>$('warn').textContent='Could not load artwork or fonts. Please reload.')
$('form').onsubmit=e=>e.preventDefault()
document.querySelector('aside').oninput=e=>{if(e.target.id!=='file')draw()}
$('upload').onclick=()=>$('file').click()
$('file').onchange=async e=>{
 const file=e.target.files[0];if(!file)return
 e.target.value=''
 const url=URL.createObjectURL(file),img=new Image();img.src=url
 try{
 if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error()
 await img.decode()
 const old=$('thumb');img.id='thumb';img.alt='Your portrait';old.replaceWith(img);if(custom)URL.revokeObjectURL(old.src)
 custom=true;$('move').hidden=false;$('zoom').value=100;$('x').value=$('y').value=0;$('note').textContent='Photo stays on this device.';draw()
 }catch{URL.revokeObjectURL(url);$('note').textContent='Try a valid JPG, PNG or WebP.'}
}
$('print').onclick=()=>window.print()
$('reset').onclick=()=>{if(confirm('Remove your photo and restore all sample details?')){ $('form').reset();location.reload()}}
$('expand').onclick=()=>{let large=article.classList.toggle('large');$('expand').lastChild.textContent=large?'Fit':'Enlarge';article.scrollTop=0}
$('save').onclick=()=>{
 if(!ready||bad)return
 const a=$('link'),img=$('result')
 img.onload=()=>{
 $('status').textContent='PNG · '+img.naturalWidth+' × '+img.naturalHeight+' · '+Math.round(bytes/1024)+' KB'
 }
 const url=canvas.toDataURL('image/png'),bytes=url.length*.75
 a.href=img.src=url
 document.querySelector('dialog').showModal()
 a.click()
}
