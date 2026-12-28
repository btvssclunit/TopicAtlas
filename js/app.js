(function(){
"use strict";

/* ---------- constants ---------- */
var ALL=["G1","G2","G3","HCL"];
var SNAME={G1:"G1 基础华文",G2:"G2 华文",G3:"G3 华文",HCL:"HCL 高级华文"};
var SHORT={G1:"基础华文",G2:"华文",G3:"华文",HCL:"高级华文"};
var VS="https://btvssclunit.github.io/VocabSummit/";
/* ---------- data: loaded from data/topics.json and data/content/<id>.json ---------- */
var REGIONS=[],TOPICS=[],C={},R={unitLessons:{},resources:[],vocabulary:{},vocabularySources:[],hub:{}},D={items:[]},E={thinking:[],feelings:[],traits:[],sayings:[],people:[],words:[]};
function region(id){for(var i=0;i<REGIONS.length;i++)if(REGIONS[i].id===id)return REGIONS[i];}
function topic(id){for(var i=0;i<TOPICS.length;i++)if(TOPICS[i].id===id)return TOPICS[i];}
function inRegion(t,rid){return t.region===rid||(t.also||[]).indexOf(rid)>=0;}
function getJSON(url){return fetch(url,{cache:"no-cache"}).then(function(r){if(!r.ok)throw new Error(url+" "+r.status);return r.json();});}

/* ---------- state ---------- */
var GAME="https://btvssclunit.github.io/TopicAtlas/";
var LVS=["中一","中二","中三","中四"];
var S={view:"cat",region:null,topic:null,tab:null,door:null,mine:{s:null,lv:null},gloss:false,part:null,open:{}};
// The student's course and year: kept on this device only, first taken from 我的课程 / 我的年级 in the 3D world.
function stored(k){try{var v=JSON.parse(localStorage.getItem(k)||"null");return v&&typeof v==="object"?v:{};}catch(e){return {};}}
(function(){
  var m=stored("topicatlas-mine"),g=stored("topicatlas3d.v2"),old={s1:"中一",s2:"中二",s3:"中三",s4:"中四"};
  var c=m.s||g.co,y=old[m.lv]||m.lv||g.yr;
  S.mine.s=ALL.indexOf(c)>=0?c:null;S.mine.lv=y==="all"||LVS.indexOf(y)>=0?y:null;
})();
function saveMine(){try{localStorage.setItem("topicatlas-mine",JSON.stringify(S.mine));}catch(e){}}
function course(){return S.mine.s||"G3";}
function isMine(t){return t.doors.some(function(x){return x.s===S.mine.s&&x.lv===S.mine.lv;});}
var app=document.getElementById("app");
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c];});}

/* ---------- stickers from the 3D world (world/art) ---------- */
var ART="world/art/";
var REG_ART={geren:"st-face",jiating:"st-house",xiaoyuan:"st-school",shequ:"st-hdb",guojia:"pl-merlion",shijie:"st-plane"};
var TOPIC_ART={s1u1:"st-school",s1u2:"st-food",s1u3:"pl-merlion",s1u4:"st-watch",s1u5:"pl-onenorth",s1u6:"pl-market",
 s2u1:"st-heart",s2u2:"pl-chekjawa",s2u3:"pl-gardens",s2u4:"st-shirt",s2u5:"st-hdb",s2u6:"st-plane",
 s3u1:"st-face",s3u2:"pl-eastcoast",s3u3:"pl-amk",s3u4:"st-talk",s3u5:"st-train",xwzj:"st-bag",s3u6:"pl-botanic",
 s4G11:"st-face",s4G12:"pl-faber",s4G13:"pl-civic",s4G14:"pl-littleindia",s4G15:"pl-flyer",s4G21:"st-coin",s4G22:"st-passport",s4G23:"pl-chinatown",s4G25:"st-ear",
 s4G31:"st-heart",s4G32:"pl-bianliang",s4G33:"pl-hangzhou",s4G34:"st-look",s4HCL1:"pl-chekjawa",s4HCL2:"pl-sentosa",s4HCL3:"pl-greatwall",s4HCL4:"st-train",s4HCL5:"st-watch"};
function stk(name,cls){return '<img class="stk'+(cls?' '+cls:'')+'" src="'+ART+name+'.webp" alt="" width="160" height="160">';}
function topicArt(t){return TOPIC_ART[t.id]||REG_ART[t.region];}
function scene(rid){return 'assets/scenes/'+rid+'.webp';}

function top(){
  return '<header class="bar"><a class="logo" href="#all"><img src="'+ART+'title.webp?v=8" width="1100" height="604" alt="谈天说地 话题资源"></a>'+
   '<a class="btn quiet vs" href="'+VS+'" target="_blank" rel="noopener">词山学海 ↗</a>'+
   '<a class="btn main home" href="'+GAME+'">'+stk("st-map")+'回到谈天说地</a></header>';
}
var BACK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>';
function crumbs(list,up){return '<nav class="crumbs" aria-label="位置">'+(up||'')+'<a class="btn quiet back" href="#all">'+BACK+'全部话题</a>'+(list||'')+'<span class="tag">示范版 · 内容待审</span></nav>';}
function seg(label,attr,rows,on){return '<div class="pick"><span class="lbl">'+label+'</span><div class="seg" role="group" aria-label="'+label+'">'+rows.map(function(x){return '<button data-'+attr+'="'+x[0]+'" aria-pressed="'+(x[0]===on)+'">'+x[1]+'</button>';}).join("")+'</div></div>';}
function foot(){return '<footer class="foot"><span>百德中学 母语部 华文组 制作 · 统筹：HOD/MTL Mdm Chun Kai Xin</span><span>本网站不需要登录，不收集任何个人资料。网站内容均为华文组原创，课文只列出篇名。</span></footer>';}
function countR(rid){return TOPICS.filter(function(t){return t.region===rid;}).length;}

function unitLesson(t,stream){
  var d=t.doors.filter(function(x){return x.s===stream;})[0];
  if(!d)return null;
  var i=LVS.indexOf(d.lv)*6+d.un-1,url=(R.unitLessons[stream]||[])[i];
  if(!url)return null;
  return {src:"百德中学华文资源站 · SLS",tt:d.lv+(stream==="HCL"?"高级华文":stream+"华文")+d.u+"（综合课件）",url:url,access:"sls",checked:R.checked};
}
function safeURL(url){try{var u=new URL(url);return u.protocol==="https:"?u.href:null;}catch(e){return null;}}
function mediaFor(t,stream){
  var list=R.resources.filter(function(r){return r.topics.indexOf(t.id)>=0&&safeURL(r.url);}),chosen={};
  list.forEach(function(r){
    var key=r.tt.replace(/^【(?:普华|高华快华)】/,'');
    var preferred=(stream==="G1"||stream==="G2")?r.tt.indexOf('【普华】')===0:r.tt.indexOf('【高华快华】')===0;
    if(!chosen[key]||preferred)chosen[key]=r;
  });
  return Object.keys(chosen).map(function(k){return chosen[k];}).sort(function(a,b){
    return (a.access==="public"?0:1)-(b.access==="public"?0:1)||(b.published||'').localeCompare(a.published||'');
  });
}
function vocabularyFor(t){return (R.vocabulary[t.id]||[]).filter(function(v){return v.terms&&v.terms.length;});}
function vocabularyLinks(t){
  return vocabularyFor(t).map(function(v){return R.vocabularySources.filter(function(r){return r.id===v.source;})[0];}).filter(Boolean);
}
function mediaOf(t,stream,kind){return mediaFor(t,stream).filter(function(r){return (r.kind==="lesson"||r.kind==="article"?r.kind:"practice")===kind;});}
function wordGame(stream){return {src:"词山学海",tt:SNAME[stream],url:VS+stream+"_index.html",access:"external",art:"pl-greatwall"};}
function practiceFor(t,stream){var unit=unitLesson(t,stream);return (unit?[unit]:[]).concat(mediaOf(t,stream,"practice"),[wordGame(stream)]);}
/* ---------- department practice (teacher-made tasks, guides and model texts) ---------- */
function deptFor(t,stream,tab){
  return (D.items||[]).filter(function(x){return x.topics.indexOf(t.id)>=0&&x.streams.indexOf(stream)>=0&&(x.tab||x.kind)===tab;});
}
function topicReady(t){return t.active||t.doors.some(function(d){return !!unitLesson(t,d.s);})||R.resources.some(function(r){return r.topics.indexOf(t.id)>=0;})||(D.items||[]).some(function(x){return x.topics.indexOf(t.id)>=0;});}
function list(cls,arr,tag){if(!arr||!arr.length)return '';return '<'+tag+' class="'+cls+'">'+arr.map(function(x){return '<li>'+(tag==='ol'&&cls==='steps'?'<span>'+esc(x)+'</span>':esc(x))+'</li>';}).join('')+'</'+tag+'>';}
function deptModel(m){
  if(!m||!(m.paras||[]).length)return '';
  return '<article class="model"><h4>'+esc(m.title||'范文')+'</h4><p class="by">'+esc(m.tag||'教师示范稿')+'</p>'+m.paras.map(function(p){return '<p>'+rich(p)+'</p>';}).join('')+'</article>'+
   ((m.notes||[]).length?'<div class="box"><h4>写作亮点<span class="gl">What to notice</span></h4>'+list('notes',m.notes,'ol')+'</div>':'');
}
function deptCard(x,i,all){
  var h='<span class="typ">'+esc(x.type||'')+'</span><h4 class="dept-title">'+esc(x.title||'')+'</h4>'+(x.focus?'<p class="snote">'+esc(x.focus)+'</p>':'');
  var ask='',how='';
  if(x.stimulus)ask+='<blockquote class="stimulus">'+esc(x.stimulus).replace(/\n/g,'<br>')+'</blockquote>';
  if(x.prompt)ask+='<p class="prompt">'+esc(x.prompt).replace(/\n/g,'<br>')+'</p>';
  if((x.questions||[]).length)ask+='<h4>练习题<span class="gl">Practice questions</span></h4><p class="notice">选一题，对着题目大声说一遍。</p>'+list('qs',x.questions,'ol');
  // 题目示例: break the question down first, then answer it point by point.
  if((x.breakdown||[]).length){
    how+='<h4>拆解题目<span class="gl">Break down the question</span></h4><dl class="breakdown">'+x.breakdown.map(function(b){return '<dt>'+esc(b[0])+'</dt><dd>'+esc(b[1])+'</dd>';}).join('')+'</dl>'+
      '<h4>针对题目作答<span class="gl">How to answer</span></h4>'+list('steps',x.steps,'ol')+
      ((x.points||[]).length?'<h4>可以写的内容<span class="gl">Ideas to use</span></h4>'+list('ticks',x.points,'ul'):'')+
      ((x.avoid||[]).length?'<h4>常见失误<span class="gl">Common slips</span></h4>'+list('avoid',x.avoid,'ul'):'');
  }else{
    var cols='';
    if((x.points||[]).length)cols+='<div><h4>内容要点<span class="gl">What to include</span></h4>'+list('ticks',x.points,'ul')+'</div>';
    if((x.fmt||[]).length)cols+='<div><h4>格式与语气<span class="gl">Format and tone</span></h4>'+list('ticks',x.fmt,'ul')+'</div>';
    if(cols)how+='<div class="two">'+cols+'</div>';
    if((x.steps||[]).length)how+='<h4>'+(x.kind==='guide'?'方法':'写作思路')+'<span class="gl">Plan</span></h4>'+list('steps',x.steps,'ol');
    if((x.frame||[]).length)how+='<h4>写作支架<span class="gl">Frame</span></h4>'+x.frame.map(function(f){return '<p class="frame">'+esc(f)+'</p>';}).join('');
    if((x.expr||[]).length)how+='<h4>常用表达<span class="gl">Useful expressions</span></h4>'+x.expr.map(function(f){return '<p class="frame">'+esc(f)+'</p>';}).join('');
    if((x.checks||[]).length)how+='<h4>自检<span class="gl">Check</span></h4>'+list('ticks',x.checks,'ul');
  }
  var model=deptModel(x.model);
  return '<section class="card task" id="dept-'+esc(x.id)+'">'+h+ask+(how?(ask||all.length>1?fold(x.id+'-how','看方法',how):how):'')+(model?(ask||how||all.length>1?fold(x.id+'-model','看范文',model):model):'')+
    '<p class="dept-src">华文组教学材料'+(x.year?' · '+esc(x.year):'')+'</p></section>';
}
function fold(id,label,body){return '<details class="fold" data-k="'+esc(id)+'"'+(S.open[id]?' open':'')+'><summary>'+label+'</summary><div class="fold-in">'+body+'</div></details>';}
/* ---------- expression bank (department workbook: 思考要点, feelings, qualities, sayings, people, words) ---------- */
function thinkingFor(t){return E.thinking.filter(function(x){return x.topics.indexOf(t.id)>=0;});}
function thinkingBlock(t){
  var rows=thinkingFor(t);
  if(!rows.length)return '';
  return '<div class="dept-list"><h3 class="sub">话题思考要点<span class="gl">Ideas to think about</span></h3><p class="notice">先自己想一想每个问题，再打开参考要点。说的时候要加上自己的例子。</p>'+rows.map(function(x){
    return '<section class="card think"><span class="typ">'+esc(x.cat)+'</span><h4 class="dept-title">'+esc(x.name)+'</h4>'+
      x.think.map(function(q){return q.a.length?'<details class="think-q"><summary>'+esc(q.q||'参考要点')+'</summary>'+list('ticks',q.a,'ul')+'</details>':'<p class="think-q only">'+esc(q.q)+'</p>';}).join('')+
      (x.news.length?'<h4>新闻实例<span class="gl">In the news</span></h4>'+list('ticks',x.news,'ul'):'')+
      (x.people.length?'<h4>名人例子<span class="gl">People to cite</span></h4>'+list('ticks',x.people,'ul'):'')+'</section>';
  }).join('')+'<p class="more-expr">想说得更生动？到<a href="#bank">个人 · 表达锦囊</a>找心情句子、性格词语和名人例子。</p></div>';
}
function expressionBank(){
  if(!E.feelings.length&&!E.traits.length)return '';
  var feel=E.feelings.map(function(f){return '<details class="expr-group"><summary>'+esc(f.name)+'</summary><div class="two"><div><h4>基础句<span class="gl">Simpler</span></h4>'+list('frames',f.basic,'ul')+'</div><div><h4>进阶句<span class="gl">Richer</span></h4>'+list('frames',f.rich,'ul')+'</div></div></details>';}).join('');
  var traits='<div class="trait-list">'+E.traits.map(function(x){return '<div class="trait"><b>'+esc(x.word)+'</b>'+(x.note?'<span>'+esc(x.note)+'</span>':'')+'</div>';}).join('')+'</div>';
  var says=E.sayings.map(function(x){return '<div class="saying"><b>'+esc(x.text)+'</b><span>'+esc(x.meaning)+(x.use?'（'+esc(x.use)+'）':'')+'</span></div>';}).join('');
  var people=E.people.map(function(p){return '<div class="person"><b>'+esc(p.name)+'</b><span class="role">'+esc(p.role)+'</span><p>'+esc(p.story)+'</p><div class="chips">'+p.values.map(function(v){return '<span class="chip">'+esc(v)+'</span>';}).join('')+'</div></div>';}).join('');
  var words=E.words.map(function(w){return '<details class="expr-group"><summary>'+esc(w.cat)+'（'+w.terms.length+'）</summary><div class="chips">'+w.terms.map(function(term){return '<span class="chip">'+esc(term)+'</span>';}).join('')+'</div></details>';}).join('');
  var values=E.thinking.filter(function(x){return x.cat==='价值观';}).map(function(x){return '<details class="expr-group"><summary>'+esc(x.name)+'</summary>'+x.think.map(function(q){return '<p class="think-q only">'+esc(q.q)+'</p>'+(q.a.length?list('ticks',q.a,'ul'):'');}).join('')+'</details>';}).join('');
  return '<section class="expr-bank">'+
    '<p class="lead">说话、阅读和写作都离不开这些表达。口试时用来说出感受和看法，阅读理解时用来判断人物的性格和心情，写作时用来写好心理描写，并为议论文找到例子。</p>'+
    '<section class="card"><h3>心情句子<span class="gl">Feelings</span></h3><p class="notice">先用基础句，熟练了再换成进阶句：加上动作、表情和比喻。</p>'+feel+'</section>'+
    '<section class="card"><h3>性格与品质<span class="gl">Personal qualities</span></h3><p class="notice">读人物时，看他说了什么、做了什么、怎样想，再选一个最贴切的词。</p>'+traits+'</section>'+
    (values?'<section class="card"><h3>价值观<span class="gl">Values</span></h3>'+values+'</section>':'')+
    '<section class="card"><h3>俗语<span class="gl">Sayings</span></h3><div class="saying-list">'+says+'</div></section>'+
    '<section class="card"><h3>名人例子<span class="gl">People to cite</span></h3><p class="notice">议论文和口试讨论时，用名人的事迹支持你的看法。</p><div class="person-list">'+people+'</div></section>'+
    '<section class="card"><h3>常用词语<span class="gl">Useful words</span></h3>'+words+'</section></section>';
}
function deptBlock(t,s,tab){
  var rows=deptFor(t,s,tab);
  if(!rows.length)return '';
  return '<div class="dept-list"><h3 class="sub">华文组练习与方法<span class="gl">Department practice</span></h3>'+rows.map(deptCard).join('')+'</div>';
}
function resourceCards(rows){
  return '<div class="res">'+rows.filter(function(r){return safeURL(r.url);}).map(function(r){
    var access={sls:"SLS 登录",subscription:"需订阅","may-subscribe":"可能需订阅",public:"公开资源",external:"外部资源"}[r.access]||"外部资源";
    // Our own pictures, taken inside the 3D world: one for each region. Others get a sticker.
    var img=/^assets\/scenes\/[a-z]+\.webp$/.test(r.img||'')?r.img:'';
    var form={lesson:"新闻视频 + 学习单",practice:r.tt.split("：")[0],article:"文章"}[r.kind]||'';
    var cut=/^(【[^】]+】)(.*)$/.exec(r.tt),name=cut?cut[2]:r.tt;
    return '<a class="rc" href="'+esc(safeURL(r.url))+'" target="_blank" rel="noopener noreferrer">'+
      (img?'<img class="rc-img" src="'+esc(img)+'" alt="" loading="lazy" width="480" height="270">':'<span class="rc-img plain">'+stk(r.art||(r.access==="sls"?"st-school":r.kind==="article"?"st-album":r.kind?"st-look":"st-bag"))+'</span>')+
      '<span class="rc-b"><span class="tt">'+esc(name)+' ↗</span><span class="src">'+esc(r.src)+(cut?' <span class="lvl">'+esc(cut[1])+'</span>':'')+'</span>'+
      '<span class="resource-meta">'+(form?'<span>'+esc(form)+'</span>':'')+'<span>'+access+'</span>'+(r.published?'<time datetime="'+esc(r.published)+'">'+esc(r.published)+'</time>':'')+'</span>'+
      (r.abs?'<span class="abs">'+esc(r.abs)+'</span>':'')+
      (r.audience?'<span class="ds">'+esc(r.audience.split(/[、,，]\s*/).filter(function(x){return x.indexOf('快捷')<0;}).join('、'))+'</span>':'')+'</span></a>';
  }).join('')+'</div>';
}

/* ---------- what is inside a topic ---------- */
// id, name, English hint, sticker. A kind with nothing in it is never shown.
var KINDS=[["intro","话题导读","Topic intro","st-map"],["article","文章","Articles","st-album"],["video","视频","Videos","st-look"],["oral","口试","Oral","st-talk"],["write","写作","Writing","st-menu"],["practice","课件和练习","Lessons and practice","st-task"],["vocab","词语","Vocabulary","st-bag"]];
function inside(t,c,s){
  c=c||{};var oral=(c.oral||{})[s],func=(c.func||{})[s],model=c.model&&(c.model.paras||[]).length;
  var n={intro:c.intro||(c.keywords||[]).length?1:0,article:mediaOf(t,s,"article").length,video:mediaOf(t,s,"lesson").length,
    oral:(oral&&(oral.q||[]).length?1:0)+deptFor(t,s,"oral").length+thinkingFor(t).length,
    write:(func&&func.prompt?1:0)+deptFor(t,s,"func").length+(c.compo||[]).length+deptFor(t,s,"compo").length+(model?1:0),
    practice:practiceFor(t,s).length,vocab:vocabularyFor(t).length};
  return KINDS.filter(function(k){return n[k[0]];}).map(function(k){return {id:k[0],name:k[1],en:k[2],art:k[3],n:n[k[0]]};});
}

/* ---------- topic cards ---------- */
function topicCard(t,s,unit,extra){
  var ready=topicReady(t);
  // 课件和练习 and 词语 are in every topic, so a card only shows the kinds that differ
  var has=ready&&s?inside(t,C[t.id],s).filter(function(k){return ["article","video","oral","write"].indexOf(k.id)>=0;}):[];
  var inner=stk(topicArt(t),"big")+'<span class="tc-b"><span class="cu">'+unit+'</span><span class="ct">'+t.name+'</span>'+(extra||'')+
    (has.length?'<span class="has">'+has.map(function(k){return '<span>'+stk(k.art)+k.name+' <b>'+k.n+'</b></span>';}).join('')+'</span>':'')+(ready?'':'<span class="state">建设中</span>')+'</span>';
  return ready?'<a class="tc" href="#t='+t.id+(s?'&s='+s:'')+'">'+inner+'</a>':'<div class="tc off">'+inner+'</div>';
}
function unitsOf(t){
  var g={},order=[];
  t.doors.forEach(function(x){var k=x.lv+" "+x.u;if(!g[k]){g[k]=[];order.push(k);}g[k].push(x.s);});
  return order.map(function(k){return '<span class="urow"><span class="unit">'+k+'</span>'+g[k].map(function(s){return '<span class="dot">'+s+'</span>';}).join("")+'</span>';}).join("");
}

/* ---------- all topics, in textbook order ---------- */
function catView(){
  var s=course(),y=S.mine.lv||"all",rows=[];
  TOPICS.forEach(function(t){t.doors.forEach(function(x){if(x.s===s)rows.push({lv:x.lv,un:x.un,u:x.u,t:t});});});
  rows.sort(function(a,b){return LVS.indexOf(a.lv)-LVS.indexOf(b.lv)||a.un-b.un;});
  var body=LVS.filter(function(lv){return y==="all"||y===lv;}).map(function(lv){
    var rr=rows.filter(function(x){return x.lv===lv;});
    return rr.length?'<section class="year"><h2>'+lv+'<small>'+SNAME[s]+'</small></h2><div class="grid">'+rr.map(function(x){return topicCard(x.t,s,x.u+' · '+region(x.t.region).name);}).join("")+'</div></section>':'';
  }).join("");
  var themes='<section class="year"><h2>按主题找</h2><div class="themes">'+REGIONS.map(function(r){
    return '<a class="theme" href="#r='+r.id+'"><img src="'+scene(r.id)+'" alt="" width="480" height="270" loading="lazy">'+stk(REG_ART[r.id])+'<span><b>'+r.name+'</b>'+(r.motto?'<i>'+esc(r.motto)+'</i>':'')+'<small>'+countR(r.id)+' 个话题</small></span></a>';}).join("")+'</div>'+bankLink()+'<a class="btn quiet vs2" href="'+VS+'" target="_blank" rel="noopener">词山学海 ↗</a></section>';
  app.innerHTML=top()+'<section class="hello"><div class="hello-in"><div class="hello-t"><h1>话题资源</h1><p>选课程和年级，再点一个话题。</p><span class="tag">示范版 · 内容待审</span></div>'+
    '<div class="picks">'+seg("课程","ms",ALL.map(function(x){return [x,x+'<small>'+SHORT[x]+'</small>'];}),s)+seg("年级","ml",[["all","全部年级"]].concat(LVS.map(function(x){return [x,x];})),y)+'</div></div></section>'+
    '<main class="wrap">'+body+themes+foot()+'</main>';
}
function bankLink(){return E.feelings.length||E.traits.length?'<a class="bank-link" href="#bank">'+stk("st-heart")+'<span><b>表达锦囊：心情、品格与价值观</b><small>'+["心情句子","俗语","名人例子","常用词语"].join(" · ")+'</small></span></a>':'';}

/* ---------- one theme ---------- */
function regionView(rid){
  var r=region(rid),list=TOPICS.filter(function(t){return t.region===rid;}),body="";
  var linked=TOPICS.filter(function(t){return t.region!==rid&&(t.also||[]).indexOf(rid)>=0;});
  function cards(a){return '<div class="grid">'+a.map(function(t){return topicCard(t,null,isMine(t)?'<em class="mine">我的课本</em>':'',unitsOf(t)+(t.note?'<span class="state">'+t.note+'</span>':''));}).join("")+'</div>';}
  if(r.subs)body=r.subs.map(function(sb){return '<section class="year"><h2>'+sb[1]+'</h2>'+cards(list.filter(function(t){return t.sub===sb[0];}))+'</section>';}).join("");
  else body='<section class="year">'+cards(list)+'</section>';
  if(linked.length)body+='<section class="year"><h2>也连接到这里的话题</h2>'+cards(linked)+'</section>';
  if(rid==="geren")body+='<section class="year">'+bankLink()+'</section>';
  app.innerHTML=top()+'<main class="wrap">'+crumbs()+'<section class="thead"><img class="th-pic" src="'+scene(rid)+'" alt="" width="480" height="270">'+stk(REG_ART[rid],"big")+
   '<div class="th-t"><h1>'+r.name+(r.motto?'<span class="motto-h">'+r.motto+'</span>':'')+'</h1><p>'+r.blurb+'</p></div></section>'+body+foot()+'</main>';
}
function bankView(){
  app.innerHTML=top()+'<main class="wrap">'+crumbs('<a class="btn quiet" href="#r=geren">个人</a>')+'<section class="thead">'+stk("st-heart","big")+'<div class="th-t"><h1>表达锦囊</h1><p>心情、品格与价值观</p></div></section>'+expressionBank()+foot()+'</main>';
}

/* ---------- topic ---------- */
function rich(p){return esc(p).replace(/\[\[(.+?)\|(\d+)\]\]/g,'<mark>$1<sup>$2</sup></mark>');}
function panel(t,c,s,k){
  var o=(c.oral||{})[s],f=(c.func||{})[s];
  switch(k){
  case "intro":
    return '<p class="lead">'+esc(c.intro||'')+'</p>'+
     '<div class="card"><h3>关键词<span class="gl">Key words</span></h3><div class="chips">'+(c.keywords||[]).map(function(k){return '<span class="chip">'+k+'</span>';}).join("")+'</div></div>'+resourceCards([wordGame(s)]);
  case "article":return resourceCards(mediaOf(t,s,"article"));
  case "video":return resourceCards(mediaOf(t,s,"lesson"));
  case "practice":return resourceCards(practiceFor(t,s));
  case "oral":
    return (o&&(o.q||[]).length?
     ((c.scenes||[]).length?'<h3 class="sub">情境<span class="gl">Scenes to talk about</span></h3><div class="scenes">'+c.scenes.map(function(x,i){return '<div class="card"><b>情境 '+(i+1)+'</b>'+x+'</div>';}).join("")+'</div>':'')+
     '<div class="card"><h3>会话题<span class="gl">Practice questions</span></h3><p class="notice">选一题，对着题目大声说一遍。</p><ol class="qs">'+o.q.map(function(q){return '<li>'+q+'</li>';}).join("")+'</ol></div>'+
     '<div class="two"><div class="card"><h3>好回答的特点<span class="gl">What a good answer does</span></h3><ul class="ticks">'+(c.good||[]).map(function(x){return '<li>'+x+'</li>';}).join("")+'</ul></div>'+
     '<div class="card"><h3>常用表达<span class="gl">Useful expressions</span></h3>'+(o.expr||[]).map(function(x){return '<p class="frame">'+x+'</p>';}).join("")+'</div></div>':'')+deptBlock(t,s,"oral")+thinkingBlock(t);
  case "write":return writing(t,c,s,f);
  case "vocab":
    return vocabularyFor(t).map(function(v){
      var source=R.vocabularySources.filter(function(r){return r.id===v.source;})[0];
      return '<section class="card"><h3>'+esc(source.tt)+'</h3><div class="chips">'+v.terms.map(function(term){return '<span class="chip">'+esc(term)+'</span>';}).join('')+'</div></section>';
    }).join('')+resourceCards(vocabularyLinks(t));
  }
}
function writing(t,c,s,f){
  var parts=[],func='',compo='',m=c.model;
  if(f&&f.prompt)func='<div class="card task"><span class="typ">'+f.type+'</span><p class="prompt">'+f.prompt+'</p>'+
     fold(t.id+s+'-f','看方法','<div class="two"><div><h4>内容要点<span class="gl">What to include</span></h4><ul class="ticks">'+f.points.map(function(x){return '<li>'+x+'</li>';}).join("")+'</ul></div>'+
     '<div><h4>格式与语气<span class="gl">Format and tone</span></h4><ul class="ticks">'+f.fmt.map(function(x){return '<li>'+x+'</li>';}).join("")+'</ul></div></div>')+'</div>';
  func+=deptBlock(t,s,"func");if(func)parts.push(["func","实用文","Functional writing",func]);
  if((c.compo||[]).length)compo='<p class="snote"><b>'+SNAME[s]+'：</b>'+((c.snote||{})[s]||'')+'</p>'+
     c.compo.map(function(g,i){return '<section class="card task"><span class="typ">'+g.g+'</span><h4 class="dept-title">'+g.title+'</h4><p class="prompt">'+g.prompt+'</p>'+fold(t.id+'-c'+i,'看方法','<h4>写作思路<span class="gl">Plan</span></h4><ol class="steps">'+g.steps.map(function(x){return '<li><span>'+x+'</span></li>';}).join("")+'</ol>')+'</section>';}).join("");
  compo+=deptBlock(t,s,"compo");if(compo)parts.push(["compo","作文","Composition",compo]);
  if(m&&(m.paras||[]).length)parts.push(["model","范文","Model essay",'<article class="card model"><h4>'+m.title+'</h4><p class="by">'+m.tag+'</p>'+m.paras.map(function(p){return '<p>'+rich(p)+'</p>';}).join("")+'</article>'+
     '<div class="card"><h4>写作亮点<span class="gl">What to notice</span></h4><ol class="notes">'+m.notes.map(function(x){return '<li>'+x+'</li>';}).join("")+'</ol></div>']);
  var one=parts.some(function(p){return p[0]===S.part;})?S.part:parts[0][0],many=parts.length>1;
  return (many?'<div class="jump seg" role="group" aria-label="写作">'+parts.map(function(p){return '<button data-part="'+p[0]+'" aria-pressed="'+(p[0]===one)+'">'+p[1]+'<span class="gl">'+p[2]+'</span></button>';}).join('')+'</div>':'')+
    parts.map(function(p){return '<section class="part" id="w-'+p[0]+'"'+(many&&p[0]!==one?' hidden':'')+'>'+(many?'':'<h3 class="part-h">'+p[1]+'<span class="gl">'+p[2]+'</span></h3>')+p[3]+'</section>';}).join('');
}
function topicView(id){
  var t=topic(id),c=C[id];
  if(!c&&!t.active){c={};C[id]=c;}
  if(!c){app.innerHTML=top()+'<main class="wrap">'+crumbs()+'<p>正在载入……</p></main>';
    getJSON("data/content/"+id+".json").then(function(j){C[id]=j;if(S.view==="topic"&&S.topic===id)render();})
    .catch(function(){app.innerHTML=top()+'<main class="wrap">'+crumbs()+'<p>这个话题载入失败，请检查网络后再试。</p></main>';});
    return;}
  var avail=ALL.filter(function(x){return t.doors.some(function(d){return d.s===x;});});
  var s=avail.indexOf(S.door)>=0?S.door:avail.indexOf(course())>=0?course():avail[avail.length-1];
  S.door=s;
  var d=t.doors.filter(function(y){return y.s===s;})[0],r=region(t.region),sub=r.subs&&t.sub?r.subs.filter(function(x){return x[0]===t.sub;})[0][1]:"";
  var easy=s==="G1"||s==="G2",kinds=inside(t,c,s),picked=kinds.some(function(k){return k.id===S.tab;});
  document.body.classList.toggle("glosses",S.gloss&&easy);
  var now=picked?kinds.filter(function(k){return k.id===S.tab;})[0]:kinds[0];
  function href(k){return '#t='+id+'&s='+s+(k?'&p='+k:'');}
  var tiles=kinds.map(function(k){return '<a class="tile" data-kind="'+k.id+'" href="'+href(k.id)+'"'+(k===now?' aria-current="true"':'')+'>'+stk(k.art)+'<span class="tn">'+k.name+'<span class="gl">'+k.en+'</span></span><b class="n">'+k.n+'</b></a>';}).join('');
  var hint='<button class="btn quiet toggle" data-gloss aria-pressed="'+S.gloss+'">显示英文提示 English hints</button>';
  var pick=avail.length>1?seg("课程","door",avail.map(function(x){return [x,x];}),s):'';
  app.innerHTML=top()+'<main class="wrap topic'+(picked?' picked':'')+'">'+crumbs('<a class="btn quiet" href="#r='+r.id+'">'+r.name+(sub?' · '+sub:'')+'</a>'+((t.also||[]).length?'<span class="also">也连接：'+t.also.map(function(a){return '<a href="#r='+a+'">'+region(a).name+'</a>';}).join("、")+'</span>':''),'<a class="btn quiet up" href="'+href()+'" data-up>'+BACK+t.name+'</a>')+
   '<section class="thead"><img class="th-pic" src="'+scene(t.region)+'" alt="" width="480" height="270">'+stk(topicArt(t),"big")+
   '<div class="th-t"><h1>'+t.name+'</h1><p>'+d.lv+' '+d.u+' · '+SNAME[s]+'</p></div><div class="th-p">'+pick+
   (easy?hint:'')+'</div></section>'+
   '<div class="inside"><nav class="tiles" aria-label="这个话题里有">'+tiles+'</nav>'+
   '<section class="panel" id="topic-panel" aria-labelledby="ph"><div class="ph"><h2 id="ph" tabindex="-1">'+stk(now.art)+now.name+'<span class="gl">'+now.en+'</span></h2>'+(easy?hint:'')+'</div>'+panel(t,c,s,now.id)+
   (kinds.length>1?'<nav class="next" aria-label="接着看"><h3>接着看</h3><div>'+kinds.filter(function(k){return k!==now;}).map(function(k){return '<a class="btn quiet" data-kind="'+k.id+'" href="'+href(k.id)+'">'+stk(k.art)+k.name+'</a>';}).join('')+'</div></nav>':'')+'</section></div>'+foot()+'</main>';
}

/* ---------- routing: the address always says what is open ----------
   #all   #r=geren   #bank   #t=s1u4 (the 3D world links here)   #t=s1u4&s=G2&p=oral */
var here=null,from=null,clicked=false,seenAt={};
function read(){
  var q={};location.hash.slice(1).split("&").forEach(function(x){var i=x.indexOf("=");if(i>0)q[x.slice(0,i)]=x.slice(i+1);else if(x)q[x]="1";});
  S.tab=null;S.door=null;
  if(q.t&&topic(q.t)){S.view="topic";S.topic=q.t;S.tab=q.p||null;S.door=q.s||null;}
  else if(q.r&&region(q.r)){S.view="region";S.region=q.r;}
  else S.view=q.bank?"bank":"cat";
}
function render(){
  document.body.classList.remove("glosses");
  if(S.view==="region")regionView(S.region);
  else if(S.view==="bank")bankView();
  else if(S.view==="cat")catView();
  else topicView(S.topic);
  var h=S.view==="topic"?topic(S.topic).name:S.view==="region"?region(S.region).name:S.view==="bank"?"表达锦囊":"";
  document.title=(h?h+" · ":"")+"话题资源 · 谈天说地";
}
function show(){
  var back=!clicked;from=clicked?here:null;clicked=false;here=location.hash;read();render();
  window.scrollTo(0,back?seenAt[here]||0:0);
  if(!back){var h=S.tab&&innerWidth<900?document.getElementById("ph"):app.querySelector("h1");if(h){h.setAttribute("tabindex","-1");h.focus({preventScroll:true});}}
}
// change the address without adding a step to the back button
function swap(hash){history.replaceState(null,"",hash);here=location.hash;read();render();}
if("scrollRestoration" in history)history.scrollRestoration="manual";
window.addEventListener("scroll",function(){if(here===location.hash)seenAt[here]=window.scrollY;},{passive:true});
window.addEventListener("hashchange",show);
app.addEventListener("click",function(e){
  var b=e.target.closest('a[href^="#"],[data-door],[data-ms],[data-ml],[data-gloss],[data-part]');
  if(!b)return;
  if(b.tagName==="A"){
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.button)return;
    var h=b.getAttribute("href");
    if(h===location.hash){e.preventDefault();window.scrollTo(0,0);return;}
    if(b.hasAttribute("data-up")&&from===h){e.preventDefault();history.back();return;}
    if(b.dataset.kind&&(innerWidth>=900||S.tab)){ // moving between kinds of one topic: back still leads out of the topic
      e.preventDefault();swap(h);
      var p=document.getElementById("topic-panel"),y=p.getBoundingClientRect().top+window.scrollY-16;
      if(innerWidth<900)window.scrollTo(0,0);else if(window.scrollY>y)window.scrollTo(0,y);
      document.getElementById("ph").focus({preventScroll:true});return;
    }
    clicked=true;return;
  }
  if(b.dataset.part){S.part=b.dataset.part;render();app.querySelector('[data-part="'+S.part+'"]').focus({preventScroll:true});return;}
  if(b.dataset.door){S.mine.s=b.dataset.door;saveMine();
    var c=C[S.topic]||{},keep=S.tab&&inside(topic(S.topic),c,b.dataset.door).some(function(k){return k.id===S.tab;});
    swap("#t="+S.topic+"&s="+b.dataset.door+(keep?"&p="+S.tab:""));app.querySelector('[data-door="'+b.dataset.door+'"]').focus({preventScroll:true});return;}
  if(b.dataset.ms){S.mine.s=b.dataset.ms;saveMine();render();app.querySelector('[data-ms="'+S.mine.s+'"]').focus({preventScroll:true});return;}
  if(b.dataset.ml){S.mine.lv=b.dataset.ml;saveMine();render();app.querySelector('[data-ml="'+S.mine.lv+'"]').focus({preventScroll:true});return;}
  if(b.hasAttribute("data-gloss")){S.gloss=!S.gloss;render();Array.from(app.querySelectorAll("[data-gloss]")).forEach(function(x){if(x.offsetParent)x.focus({preventScroll:true});});}
});
app.addEventListener("toggle",function(e){if(e.target.dataset&&e.target.dataset.k)S.open[e.target.dataset.k]=e.target.open;},true);
Promise.all([getJSON("data/topics.json"),getJSON("data/topic-resources.json"),getJSON("data/dept-practice.json"),getJSON("data/expression-bank.json").catch(function(){return E;})]).then(function(data){
  REGIONS=data[0].regions;TOPICS=data[0].topics;R=data[1];D=data[2];E=data[3];
  // the few topics with their own page of text: read now, so the counts on the cards are right
  return Promise.all(TOPICS.filter(function(t){return t.active;}).map(function(t){return getJSON("data/content/"+t.id+".json").then(function(j){C[t.id]=j;}).catch(function(){});}));
}).then(show)
.catch(function(){app.innerHTML='<p style="padding:24px">话题资料载入失败。若在本机测试，请用本地服务器打开（例如 python3 -m http.server），不要直接双击文件。</p>';});
})();
