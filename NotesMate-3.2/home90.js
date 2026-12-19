const card = document.querySelector('#workspace .desk-top');
const rays = Array.from({length:12},(_,i)=>'<path d="M0 -42 V-48" transform="rotate('+i*30+')"/>').join('');
if (card) {
  const box=document.createElement('section');
  box.className='nmDay';
  box.innerHTML=`<div><h2></h2><p></p></div>
  <svg viewBox="-56 -56 112 112" aria-hidden="true">
    <defs>
      <radialGradient id="nmOrb" cx=".33" cy=".23" r=".79">
        <stop stop-color="#fffed2"/><stop offset=".39" stop-color="#ffe977"/>
        <stop offset=".78" stop-color="#ffbf32"/><stop offset="1" stop-color="#f48023"/>
      </radialGradient>
      <radialGradient id="nmBlush"><stop stop-color="#ff7853"/><stop offset="1" stop-color="#ff8451" stop-opacity="0"/></radialGradient>
    </defs>
    <g class="nmRays" stroke="#ffcf60" stroke-width="4" stroke-linecap="round">${rays}</g>
    <circle r="34" fill="url(#nmOrb)" stroke="#ffdf88" stroke-width="1.3"/>
    <path d="M-24 -14 Q-18 -25 -6 -26" stroke="#fff" stroke-opacity=".68" stroke-linecap="round" stroke-width="3" fill="none"/>
    <g fill="url(#nmBlush)"><ellipse cx="-18" cy="8" rx="8" ry="5"/><ellipse cx="18" cy="8" rx="8" ry="5"/></g>
    <g class="nmEyes" fill="#663119"><ellipse cx="-12" rx="2.8" ry="4.5"/><ellipse cx="12" rx="2.8" ry="4.5"/>
    <g fill="white"><circle cx="-13" cy="-2" r="1"/><circle cx="11" cy="-2" r="1"/></g></g>
    <path d="M-6 8 Q0 15 6 8" fill="none" stroke="#733720" stroke-width="2.4" stroke-linecap="round"/>
  </svg>`;
  card.prepend(box);
  const greetings=[
    ['Morning','Take a slow breath. Start with one small win.','A fresh page and a little sunshine. Start at your own pace.'],
    ['Afternoon','Relax your shoulders. Take a sip of water and reset.','Give your eyes a little break. Your next task can wait a minute.'],
    ['Evening','Let the day slow down. You’ve done more than you think.','Take a quiet moment for yourself. Tomorrow is a fresh start.']
  ];
  function update(){
    const d=new Date(), h=d.getHours(), i=h>=5&&h<12?0:h>=12&&h<17?1:2;
    const key=i+'-'+d.getDate();
    if(box.dataset.key===key)return;
    box.dataset.key=key;
    box.dataset.phase=i;
    box.querySelector('h2').textContent='Good '+greetings[i][0];
    box.querySelector('p').textContent=greetings[i][1+d.getDate()%2];
  }
  update();
  setInterval(update,15000);
  document.addEventListener('visibilitychange',update);
}
