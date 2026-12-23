import './style.css'
import {modes} from '../core/rules.js'

const names={play:'PLAY',multi:'MULTIPLAYER',sandbox:'SANDBOX',settings:'SETTINGS',armory:'ARMORY',character:'CHARACTER',exit:'EXIT'}
const paths={play:'M6 3L21 12 6 21Z',multi:'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8 M1 21v-3q8-10 16 0v3z M16 4a4 4 0 0 1 0 7M18 14q5 2 5 7',sandbox:'M2 7L12 2 22 7 12 12ZM2 7v11l10 5 10-5V7M12 12v11M7 5l10 5',settings:'M5 3v18M12 3v18M19 3v18M2 8h6M9 16h6M16 9h6',armory:'M2 9h14V7H9v2M16 10h7M2 9v6l5-3h1l-2 7h3l3-7h2l2 5h3l-2-6',character:'M3 12a9 9 0 0 1 18 0v6l-5 3-3-6H4v-3zM4 12h17M12 3v5',exit:'M11 3H4v18h7M9 12h13M16 6l6 6-6 6',back:'M22 12H3M11 4l-8 8 8 8',sound:'M3 9h5l6-5v16l-6-5H3zM17 8q5 4 0 8M20 5q8 7 0 14',full:'M2 9V3h7M15 3h7v6M2 15v6h7M15 21h7v-6'}
const icon=k=>`<svg viewBox="0 0 24 24" fill="${k==='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`
const paw=`<svg viewBox="0 0 72 72" fill="currentColor"><ellipse cx="11" cy="31" rx="8" ry="12" transform="rotate(-29 11 31)"/><ellipse cx="27" cy="17" rx="8.5" ry="13"/><ellipse cx="47" cy="17" rx="8.5" ry="13"/><ellipse cx="62" cy="31" rx="8" ry="12" transform="rotate(29 62 31)"/><path d="M13 53Q36 12 59 53Q67 73 39 64Q36 63 32 64Q5 73 13 53"/></svg>`
const esc=s=>String(s).replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`)
const opt=(a,value)=>a.map(([k,n])=>`<option value="${k}" ${String(value)===String(k)?'selected':''}>${esc(n)}</option>`).join('')
const button=(id,text,cls='')=>`<button data-act="${id}" class="${cls}">${text}</button>`
const field=(name,id,content)=>`<label>${name}<select id="${id}">${content}</select></label>`
const categories=['Пистолеты','Автоматы','Винтовки','Дробовики','Пулемёты','Снайперские','Энергетические']
const time=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`
const defaultServer=()=>location.protocol==='https:'?'wss://paw-front-iskra-server.onrender.com':`ws://${location.hostname}:8080`
const styleOptions={body:['Тип бойца','Лёгкий','Штурмовик','Тяжёлый','Разведчик'],uniform:['Форма','Морской','Лес','Ночной','Арктика'],helmet:['Каска','Нет','Дозор','Гранит','Оптика'],mask:['Маска','Нет','Фильтр','Шторм','Кость'],armor:['Броня','Нет','Вектор','Гарнизон','Крепость'],pack:['Рюкзак','Нет','Десант','Патруль','Сапёр'],skin:['Окрас','Искра','Янтарь','Песок','Иней']}
export function createUI(root,api){
  const s=api.settings,$=id=>root.querySelector('#'+id)
  let page,back='home',vr=false,state={},mode='tdm',map='front',difficulty=1,bots=7,notice,tab=false
  root.innerHTML='<div id="panel"></div><aside id="notice" hidden></aside>'
  const panel=$('panel'),level=()=>1+Math.floor(s.xp/500)
  function notify(text){const n=$('notice');n.textContent=text;n.hidden=false;clearTimeout(notice);notice=setTimeout(()=>n.hidden=true,3200)}
  function screen(name){
    if(name==='home'||name==='results')$('notice').hidden=true
    page=name;root.dataset.page=name;root.className=name==='game'?'playing':['home','title','armory','character'].includes(name)?'showcase':'overlay'
    const nav=`<header>${button('back',icon('back')+' Назад')}<b>PAW <em>FRONT</em></b></header>`
    const box=(title,html)=>`${nav}<section class="sheet"><h2>${title}</h2>${html}</section>`
    const primary=(id,label)=>button(id,label+' <span>›</span>','primary')
    const logo=`<div class="logo">${paw}<strong>PAW<em>FRONT</em></strong></div>`
    const maps=field('Карта','map',opt([['front','Фронтир  •  240 м'],['cove','Бухта  •  92 м']],map))
    const weapons=api.weapons.map(w=>[w.id,w.name])
    const weaponSelect=field('Оружие','weapon',opt(weapons,s.weapon))
    if(name==='home')panel.innerHTML=`<div class="home">${logo}<nav>${Object.keys(names).map(k=>button(k,icon(k)+names[k],k==='play'?'go':'')).join('')}</nav></div>
      <div class="profile"><i>${level()}</i><div><strong>${esc(s.nick)}</strong><small>${s.xp%500} / 500 XP</small><progress max="500" value="${s.xp%500}"></progress></div></div>
      <div class="quick">${vr?button('vr','Enter VR','primary'):''}${button('sound',icon('sound'),'icon')}${button('full',icon('full'),'icon')}</div>`
    if(name==='title')panel.innerHTML=`<div class="home">${logo}${primary('home','На старт')}</div>`
    if(name==='play'||name==='sandbox'||name==='multi'){
      const multi=name==='multi',sandbox=name==='sandbox'
      if(multi&&!['tdm','ffa','ctf','infection','battle'].includes(mode))mode='tdm'
      panel.innerHTML=box(names[name],`<div class="config">${sandbox?'':field('Режим','mode',opt(Object.entries(modes).filter(([k])=>k!=='sandbox'&&(!multi||!['training','waves'].includes(k))).map(([k,v])=>[k,v[0]]),mode))}
      <p id="desc">${modes[sandbox?'sandbox':mode][1]}</p>${maps}
       ${multi?`<label>Позывной<input id="nick" maxlength="16" value="${esc(s.nick)}"></label><label>Сервер <small>(wss — защищённый WebSocket)</small><input id="url" value="${defaultServer()}"></label><label>Код комнаты<input id="code" maxlength="5" placeholder="Создать новую"></label><p id="status">До 8 игроков • свободные места займут боты</p>`:
        field('Сложность','difficulty',opt([[0,'Новичок'],[1,'Боец'],[2,'Ветеран']],difficulty))+`<label id="botField">Боты<input type="number" id="bots" min="0" max="15" value="${sandbox?0:bots}"></label>`}
      ${primary('start',multi?'Подключиться':'В бой')}</div>`)
      const switchMode=()=>{mode=$('mode')?.value||mode;if($('botField'))$('botField').hidden=['training','waves'].includes(mode)&&!sandbox;if(!sandbox)$('desc').textContent=modes[mode][1]}
      if($('mode'))$('mode').onchange=switchMode;switchMode()
    }
    if(name==='pause')panel.innerHTML=box('ПАУЗА',`<p>WASD · движение &nbsp; Shift · ускорение &nbsp; Space · прыжок и лазание<br>ЛКМ · огонь &nbsp; ПКМ · прицел &nbsp; R · магазин &nbsp; 1–7 · оружие<br>E · взять / сесть &nbsp; G · выбросить &nbsp; Q · граната &nbsp; F · удар<br>C · крюк &nbsp; Tab · счёт &nbsp; F3 · физика</p>${primary('resume','Продолжить')}${state.tools?button('tools','Инструменты • B'):''}${button('settings','Настройки')}${button('leave','В главное меню')}`)
    if(name==='settings'){
      const slider=(label,k,min,max,step)=>`<label>${label}<span><input type="range" id="${k}" min="${min}" max="${max}" step="${step}" value="${s[k]}"><output>${s[k]}</output></span></label>`
      panel.innerHTML=box('SETTINGS',field('Графика','quality',opt([['auto','Auto'],['low','Low'],['medium','Medium'],['high','High']],s.quality))+slider('Чувствительность','sens',.1,3,.05)+slider('Угол обзора','fov',55,110,1)+slider('Громкость','volume',0,1,.01)+field('Лимит FPS','fps',opt([[0,'Без лимита'],...[30,60,72,90,120,144].map(n=>[n,n])],s.fps))+field('VR • виньетка','vignette',opt([[1,'Вкл.'],[0,'Выкл.']],+s.vignette))+field('VR • поворот','snap',opt([[0,'Плавный'],[15,'15°'],[30,'30°'],[45,'45°']],s.snap))+button('full',icon('full')+' Полный экран'))
      panel.querySelectorAll('input,select').forEach(el=>el.oninput=()=>{const k=el.id;s[k]=k==='quality'?el.value:k==='vignette'?!!+el.value:+el.value;if(el.nextSibling)el.nextSibling.textContent=el.value;api.save()})
    }
    if(name==='character'){
      panel.innerHTML=`${nav}<section class="sheet left"><h2>CHARACTER</h2>${Object.entries(styleOptions).map(([k,[title,...opts]])=>field(title,k,opt(opts.map((n,i)=>[i,k==='skin'&&i>=level()?`${n} • Ур. ${i+1}`:n]),s.style[k]))).join('')}</section>`
      panel.querySelectorAll('select').forEach(el=>el.onchange=()=>{if(el.id==='skin'&&+el.value>=level()){el.value=s.style.skin;return notify('Повысьте уровень, чтобы открыть эту окраску')}s.style[el.id]=+el.value;api.save()})
    }
    if(name==='armory'){
      const w=api.weapons[s.weapon]
      panel.innerHTML=`${nav}<section class="sheet left"><h2>ARMORY</h2>${weaponSelect}<p>${categories[w.id>>1]} &nbsp; / &nbsp; ${w.id+1} из 14</p>${[['Урон',w.damage*(w.pellets||1),160],['Темп',w.rpm,1300],['Магазин',w.mag,150],['Дальность',w.range,290]].map(([k,v,n])=>`<label>${k}<b>${v}</b><progress value="${v}" max="${n}"></progress></label>`).join('')}<p>Перезарядка ${w.reload} с &nbsp; • &nbsp; Запас ${w.reserve}</p><div class="row">${button('prev','‹')}${button('next','›')}</div></section>`
      $('weapon').onchange=()=>selectGun(+$('weapon').value)
    }
    if(name==='tools'){
      panel.innerHTML=box('SANDBOX',weaponSelect+button('spawn:weapon','Выдать оружие')+field('Техника','vehicle',opt(api.vehicles.map(v=>[v.type,v.name]),'jeep'))+button('spawn:vehicle','Поставить технику')+field('Бот','bot',opt([[0,'Союзник'],[1,'Враг']],1))+button('spawn:bot','Добавить бота')+field('Погода','weather',opt([['clear','Ясно'],['rain','Дождь'],['fog','Туман'],['sand','Песчаная буря']],state.weather))+`<label>Время суток<input type="range" id="hour" min="0" max="23" value="${state.hour}"></label>`+primary('resume','Вернуться'))
      $('hour').oninput=()=>api.spawn('hour',+$('hour').value);$('weather').onchange=()=>api.spawn('weather',$('weather').value)
    }
    if(name==='game')panel.innerHTML=`<canvas id="radar" width="320" height="320"></canvas><div id="zone"></div><div id="match"><div id="scores"></div><div id="objective"></div></div><div id="feed"></div><div id="damage"></div><div id="scope"></div><div id="reticle"><i></i><i></i><i></i><i></i><b>×</b></div><div id="hp"></div><div id="ammo"></div><div id="hint"></div><div id="killcam"></div><div id="table" hidden></div>`
    if(name==='results')panel.innerHTML=box(state.draw?'НИЧЬЯ':state.won?'ПОБЕДА':'ПОРАЖЕНИЕ',`<p>${state.kills} устранений • ${state.deaths} потерь &nbsp; +${state.xp} XP</p>${table()}${primary('leave','В главное меню')}`)
    if($('panel'))panel.scrollTop=0
  }
  function selectGun(n){s.weapon=(n+14)%14;api.save();screen('armory')}
  function table(){return `<table><thead><tr><th>Боец</th><th>К</th><th>С</th><th>Очки</th></tr></thead><tbody>${(state.stats||[]).map(a=>`<tr class="t${a.team}"><td>${esc(a.name)}</td><td>${a.kills}</td><td>${a.deaths}</td><td>${a.score}</td></tr>`).join('')}</tbody></table>`}
  function action(k){
    api.click?.()
    if(k==='start'){
      map=$('map').value
      if(page==='multi'){s.nick=$('nick').value.trim()||'Искра';api.save();return api.connect({url:$('url').value,code:$('code').value.trim().toUpperCase(),mode,map})}
      difficulty=+$('difficulty').value;bots=Math.max(0,Math.min(15,Math.round(+$('bots').value)))
      return api.start({mode:page==='sandbox'?'sandbox':mode,map,difficulty,bots})
    }
    if(k.startsWith('spawn:')){const kind=k.split(':')[1];api.spawn(kind,kind==='vehicle'?$(kind).value:+$(kind).value);return}
    if(k==='resume')return api.resume()
    if(k==='leave')return api.leave()
    if(k==='exit'){api.exit();return screen('title')}
    if(k==='full')return api.fullscreen()
    if(k==='sound'){s.volume=s.volume?0:.6;api.save();notify(s.volume?'Звук включён':'Звук выключен');return}
    if(k==='vr')return api.enterVR()
    if(k==='prev'||k==='next')return selectGun(s.weapon+(k==='prev'?-1:1))
    if(k==='back'){
      if(page==='pause'||page==='tools')return api.resume()
      if(page==='results'||page==='multi')return api.leave()
      return screen(page==='settings'?back:'home')
    }
    if(k==='settings')back=page;screen(k)
  }
  panel.onclick=e=>{const k=e.target.closest('button')?.dataset.act;if(k)action(k)}
  addEventListener('keydown',e=>{if(e.code==='Tab'&&page==='game'){tab=true;e.preventDefault()}})
  addEventListener('keyup',e=>{if(e.code==='Tab')tab=false})
  function hud(a){
    state=a;if(page!=='game')return
    const html=(id,t)=>{const el=$(id);if(el.lastHTML!==t){el.innerHTML=t;el.lastHTML=t}}
    html('zone',esc(a.zone)+(a.code?` • ${esc(a.code)}`:''));html('feed',a.feed.map(f=>`<div>${esc(f)}</div>`).join(''))
    html('scores',`<b>${a.score[0]}</b> <strong>${time(a.seconds)}</strong> <b>${a.score[1]}</b>`);html('objective',esc(a.objective))
    html('hp',`<small class="t${a.team}">${a.team?'АЛЫЕ':'ВОЛНА'}</small><br>✚ ${a.hp}<progress value="${a.hp}" max="${a.maxHp}"></progress>`)
    html('ammo',a.vehicle?`<small>${esc(a.vehicle)}</small><br>${a.vehicleHp}%`:`<small>${esc(a.weaponName)} &nbsp; • &nbsp; Q × ${a.grenades}</small><br>${a.ammo} <small>/ ${a.reserve}</small>`)
    html('hint',a.reload?`<progress max="1" value="${a.reload}"></progress>`:esc(a.hint));$('damage').style.opacity=a.hurt
    $('reticle').style.setProperty('--gap',`${a.spread}px`);$('reticle').lastChild.style.opacity=a.hit;$('scope').hidden=!a.scope
    $('killcam').hidden=!a.dead;if(a.dead)html('killcam',`<small>КАМЕРА ПРОТИВНИКА</small><br>${esc(a.killer)} · ${Math.ceil(a.respawn)}`)
    $('table').hidden=!tab;if(tab)html('table',table())
  }
  screen('home')
  return {screen,action,hud,notify,room({message}){if($('status'))$('status').textContent=message;else notify(message)},vr(v){vr=v;if(page==='home')screen(page)},get page(){return page}}
}
