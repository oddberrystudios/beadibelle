/* Offline welcome gift. No advertising, timers or external connections. */
(function(){
 'use strict';
 const B=window.B, U=B.U, Gift=B.Gift={amount:50};
 Gift.claim=()=>B.S.commit(s=>{
   if(s.welcomeGiftClaimed || !Number.isSafeInteger(s.coins+Gift.amount))return false;
   s.coins+=Gift.amount;s.welcomeGiftClaimed=true;return true;
 });
 Gift.button=()=>U.btn('Free Coins',Gift.open,'free-coins-button');
 Gift.open=()=>{
   const claimed=B.state.welcomeGiftClaimed;
   const body=U.el('div','free-coins-content');
   body.append(U.coin(Gift.amount),U.el('p','',claimed?'Your welcome gift has already been collected. You can earn more coins by completing customer orders.':'A one-time welcome gift for your boutique. No ads or purchases required.'));
   const actions=[U.btn(claimed?'Done':'Not now',U.close,'secondary')];
   if(!claimed)actions.push(U.btn('Collect 50 coins',()=>{
     if(B.state.welcomeGiftClaimed){Gift.open();return;}
     if(!Gift.claim())return;
     B.A.play('coin');U.close();B.refresh();U.toast('50 coins added to your boutique!');
     const balance=document.querySelector('.topbar .coin');if(balance){balance.classList.add('gift-received');}
   },'primary'));
   U.modal('Free Coins',body,actions).classList.add('free-coins-modal');
 };
})();
