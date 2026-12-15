export const pets=['Gấu nâu','Thỏ hồng','Gấu trúc','Mèo cam','Ếch xanh','Koala','Cún con','Heo hồng']
export function pet(n){
 if(!Number.isInteger(n)||!pets[n])n=0;
 let [bg,c,accent]=[['f9e5d5','c58a60','91543e'],['f6dbe4','fff9ed','ef9aae'],['d8ede7','fffdf6','443941'],['fae7cb','f3ae61','bd663c'],['e2f0cc','99ca77','659151'],['dce7fa','adbaca','fff3e6'],['f6e3bd','fff3d8','b67344'],['ede2f8','ffb3bc','ea8196']][n].map(x=>'#'+x)
 let oval=(x,y,a,b,f,angle=0)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+a+'" ry="'+b+'" fill="'+f+'" transform="rotate('+angle+' '+x+' '+y+')"/>',ink='#432d32',art=oval(32,32,32,32,bg)
 for(let d of [-1,1]){
 let x=32+16*d
 art+=n===1?oval(32+10*d,18,7,16,c,d*12)+oval(32+10*d,17,3,10,accent,d*12):n===3?'<path fill="'+c+'" d="M'+(32+d*21)+' 34l0 -22 -'+(d===1?'14':'0')+' 10Z"/>'.replace(' -0 10',' 14 10'):n===6?oval(x,34,10,17,accent,-d*20):oval(x,22,n===5?12:9,n===5?12:9,n===2?accent:c)+(n===2||n===4?'':oval(x,22,n===5?8:5,n===5?8:5,accent))
 }
 art+=oval(32,37,n===6?19:22,19,c)
 if(n===3)art+='<path stroke="'+accent+'" stroke-width="3" stroke-linecap="round" d="M26 21l1 4M32 20v6M38 21l-1 4"/>'
 for(let d of [-1,1]){
 let x=32+10*d,y=n===4?25:35
 if(n===2)art+=oval(x,y,6,7,accent,-d*30)
 if(n===4)art+=oval(x,y,8,8,c)+oval(x,y,6,6,'white')
 art+=oval(x,y,2.7,3.4,n===2?'#201823':ink)+oval(x-.7,y-1,1,1,'white')+oval(32+14*d,41,4,2.4,'#f58e92')
 }
 if(n===7)art+=oval(32,42,10,7,accent)+oval(28,42,1.5,2.3,ink)+oval(36,42,1.5,2.3,ink)
 else if(n===4)art+='<path d="M24 38q8 9 16 0" stroke="'+ink+'" stroke-width="2" fill="none" stroke-linecap="round"/>'
 else art+=oval(32,43,9,7,'#fff4e2')+oval(32,39,n===5?4:3,n===5?5:2,n===1?accent:ink)+'<path d="M32 41v2q-2 4-5 1m5-1q2 4 5 1" stroke="'+ink+'" stroke-width="1.6" stroke-linecap="round" fill="none"/>'
 return '<svg class="petIcon" viewBox="0 0 64 64" aria-label="'+pets[n]+'">'+art+'<circle cx="32" cy="32" r="29.7" fill="none" stroke="white" stroke-dasharray="2 3" stroke-width="1.4"/></svg>'
}
