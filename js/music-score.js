/* Original procedural arrangements, 40 bars per theme. No external audio. */
(function(){'use strict';const B=window.B;
const themes=[
 ['Morning at the Boutique',76,0,[0,5,9,7,0,5,2,7],[4,7,9,7,4,2,0,null],[0,2,4,7,9,7,4,null]],
 ['Little Treasures',84,2,[0,5,7,0,9,5,2,7],[0,4,7,null,4,7,9,7],[2,4,7,9,7,4,2,null]],
 ['A Dream in Pearls',68,0,[0,9,5,7,4,9,2,7],[7,null,4,2,0,null,2,4],[9,7,4,null,2,4,7,null]],
 ['The Bead Garden',88,5,[0,5,0,7,9,5,2,7],[0,4,null,7,9,7,4,2],[4,7,9,12,9,7,4,null]],
 ['Wrapped with Love',72,2,[0,4,5,7,9,2,5,7],[4,7,12,null,9,7,4,null],[0,2,4,7,null,4,2,null]],
 ['Sweet Memories',74,0,[0,5,9,7,4,5,2,7],[7,4,2,null,0,4,7,null],[9,7,4,2,4,null,7,null]]
];
const degrees={0:[0,4,7],2:[2,5,9],4:[4,7,11],5:[5,9,12],7:[7,11,14],9:[9,12,16]};
B.musicScores=themes.map(([name,bpm,key,progression,a,b],index)=>{
 const events=[];for(let bar=0;bar<40;bar++){
  const section=Math.floor(bar/8),phrase=bar%8,root=progression[(phrase+(section===2?4:0))%8],chord=degrees[root],base=bar*8;
  // Five sections: introduction, development, contrasting middle, reprise, cadence.
  const motif=section===2||section===3?b:a;
  for(let i=0;i<8;i++){
   const notes=[];let n=motif[(i+(phrase%2?2:0))%8];
   if(n!==null && !(section===0&&phrase===0&&i>3) && !(section===4&&phrase===7&&i>3)){
    // Resolve phrase accents to a chord tone; retain passing notes on weak beats.
    if(i===0||i===4)n=chord.reduce((x,y)=>Math.abs(y-n)<Math.abs(x-n)?y:x);
    if(section===3&&phrase%4===2&&i===2)n+=12;
    notes.push({n:60+key+n,d:i===6?1.8:1.32,v:.058,voice:index===1||index===3?'pluck':'bell'});
   }
   if(i===0||i===4)notes.push({n:43+key+root+(i===4?7:0),d:3.65,v:.046,voice:'warm'});
   if(i===0)chord.slice(0,3).forEach((n,j)=>notes.push({n:48+key+n,d:7.4,v:.022,voice:'pad',offset:j*.045}));
   if((section===1||section===3||section===4)&&i%2===1&&phrase!==7)notes.push({n:60+key+chord[(i+phrase)%3],d:.75,v:.019,voice:'pluck'});
   events[base+i]=notes;
  }
 }
 return {name,bpm,events,seconds:events.length*30/bpm};
});})();
