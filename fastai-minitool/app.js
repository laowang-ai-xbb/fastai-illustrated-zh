/* --- 顶部避让（官方 §3.11 getWindowInfo）：胶囊/按钮矩形 + 安全区 --- */
  (function(){
    'use strict';
    var STYLE_ID = 'xhs-window-avoid-style';
    var CSS = '#topbar{top:var(--xhs-top,0px)!important}'
            + '.appbar{top:calc(var(--xhs-top,0px) + 4px)!important}'
            + '.sidebar{padding-top:var(--xhs-top,0px)!important}'
            + '.main{padding-top:calc(70px + var(--xhs-top,0px))!important}';
    function ensureStyle(){
      if(document.getElementById(STYLE_ID)) return;
      var st = document.createElement('style');
      st.id = STYLE_ID;
      st.appendChild(document.createTextNode(CSS));
      (document.head || document.documentElement).appendChild(st);
    }
    function visibleRect(r){ return r && Number(r.width) > 0 && Number(r.height) > 0 }
    function computeTop(info){
      if(!info) return null;
      var mb = info.menuButtons || {};
      var rects = visibleRect(mb.capsule) ? [mb.capsule]
                : [mb.back, mb.me, mb.share].filter(visibleRect);
      var top = Math.max(0, Number((info.safeArea || {}).top) || 0);
      for(var i = 0; i < rects.length; i++) top = Math.max(top, Number(rects[i].bottom) || 0);
      return top > 0 ? top + 8 : 0;
    }
    function apply(info){
      var top = computeTop(info);
      if(top !== null) document.documentElement.style.setProperty('--xhs-top', Math.round(top) + 'px');
    }
    function start(){
      ensureStyle();
      var xhs = window.xhs || {}, mini = xhs.miniTool;
      var env = (xhs.launchOptions || {}).miniToolEnv || {};
      if(env.windowInfo) apply(env.windowInfo);   /* 启动快照：先保首帧 */
      if(!mini || typeof mini.getWindowInfo !== 'function') return;  /* 非容器/低版本安全降级 */
      function onRes(res){ apply(res) }
      function call(){
        try{
          /* 官方 §3.1：传 success/fail 回调时用 options 对象；同时兜底 Promise 形态 */
          var ret = mini.getWindowInfo({ success: onRes, fail: function(){} });
          if(ret && typeof ret.then === 'function') ret.then(onRes).catch(function(){});
        }catch(e){}
      }
      call();
      window.addEventListener('resize', call);
      window.addEventListener('orientationchange', call);
      document.addEventListener('visibilitychange', function(){ if(!document.hidden) call() });
      if(document.readyState === 'complete') setTimeout(call, 200);
      else window.addEventListener('load', function(){ setTimeout(call, 200) });
    }
    /* 顶部避让必须最先执行：不依赖 DOMContentLoaded，也不依赖后续任何脚本。 */
    start();
  })();
;
/* ===== 无障碍树 & 读屏支持 =====
   - window.__a11ySay(msg)：向 aria-live 区播报，读屏用户可听到；AI 代理也可读取该节点取最新状态
   - 动态状态全部同步 aria 属性：目录开关 aria-expanded、收藏 aria-pressed、自测选项 aria-pressed、
     字号/主题 aria-pressed、抽屉 focus 圈闭（Tab 不跑出目录）、测试题 fieldset 化语义 */
(function(){
  'use strict';
  function $(s,r){return (r||document).querySelector(s)}
  function $$(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))}

  /* --- live 播报器 --- */
  var live=$('#a11yLive');
  function say(msg){
    if(!live)return;
    live.textContent='';
    setTimeout(function(){live.textContent=msg},30);
  }
  window.__a11ySay=say;

  /* --- 目录抽屉：aria-expanded + focus 圈闭 + Esc 关闭 --- */
  var sidebar=$('.sidebar'),scrim=$('#scrim');
  var menuBtns=$$('[data-act="menu"]');
  function drawerOpen(){return !!(sidebar&&sidebar.classList&&sidebar.classList.contains('open'))}
  function syncMenuState(){
    menuBtns.forEach(function(b){
      b.setAttribute('aria-expanded',drawerOpen()?'true':'false');
      b.setAttribute('aria-controls','sidebarNav');
    });
    if(sidebar)sidebar.setAttribute('aria-hidden',drawerOpen()?'false':'true');
  }
  if(sidebar&&!sidebar.id){sidebar.id='sidebarNav'}
  var _origOpen=window.openDrawer,_origClose=window.closeDrawer;
  document.addEventListener('click',function(){
    /* classList 变化由原逻辑驱动，这里在下一帧同步 aria 状态 */
    setTimeout(syncMenuState,0);
  },true);
  document.addEventListener('keydown',function(e){
    if(e.key==='Escape'&&drawerOpen()){
      var c=$('.drawer-close',sidebar);if(c)c.click();
      var m=$('[data-act="menu"]');if(m)m.focus();
    }
    if(e.key==='Tab'&&drawerOpen()&&sidebar){
      /* focus trap：Tab 循环留在抽屉内 */
      var focusables=$$('button, a[href], [tabindex]:not([tabindex="-1"])',sidebar)
        .filter(function(el){return el.offsetParent!==null});
      if(!focusables.length)return;
      var first=focusables[0],last=focusables[focusables.length-1];
      if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}
      else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}
    }
  });
  setTimeout(syncMenuState,0);

  /* --- 收藏按钮：aria-pressed 同步 --- */
  var _origRenderBtns=null;
  function syncFavPressed(){
    $$('.fav-btn').forEach(function(b){
      b.setAttribute('aria-pressed',b.classList.contains('on')?'true':'false');
      if(!b.getAttribute('aria-label'))b.setAttribute('aria-label','收藏本课');
    });
  }
  var _mo=new MutationObserver(function(){syncFavPressed()});
  function watchFavs(){
    $$('.lesson-head .fav-btn').forEach(function(b){
      if(!b || !b.dataset || !b.classList) return;if(b.dataset.a11yWatch)return;b.dataset.a11yWatch='1';_mo.observe(b,{attributes:true,attributeFilter:['class']});
    });
    syncFavPressed();
  }
  setInterval(watchFavs,3000);setTimeout(watchFavs,800);

  /* --- 自测选项：为读屏补题面语境（aria-label=题干+选项） --- */
  function labelQuiz(){
    $$('.quiz').forEach(function(q){
      var qn=$('.quiz-n',q),qtxt=qn?qn.nextSibling:null;
      var stem=qtxt&&qtxt.textContent?qtxt.textContent.trim():'';
      if(!stem){var qEl=$('.quiz-q',q);stem=qEl&&qEl.textContent?qEl.textContent.replace(/^自测\s*\d+\s*/,'').trim():''}
      $$('.q-opt',q).forEach(function(o){
        o.setAttribute('aria-label',stem.slice(0,60)+'。选项 '+o.textContent.trim());
      });
    });
  }
  setTimeout(labelQuiz,800);

  /* --- 考试区：题目切换播报 --- */
  var examQ=$('#examQ');
  if(examQ){
    var _lastQ='';
    var _examObs=new MutationObserver(function(){
      var t=$('.eq-q',examQ);
      if(t&&t.textContent!==_lastQ){
        _lastQ=t.textContent;
        say(t.textContent.replace(/\s+/g,' ').slice(0,80));
      }
    });
    if(typeof examQ.observe==='function' && examQ.nodeType===1){_examObs.observe(examQ,{childList:true,subtree:true})}
  }

  /* --- 成绩/结课/金卡：出现即播报 --- */
  ['scorecard','egg','goldCard','certActions'].forEach(function(id){
    var el=document.getElementById(id);
    if(!el)return;
    var _scoreObs=new MutationObserver(function(){
      if(id==='scorecard'&&el.classList.contains('show')){
        say('成绩已出：'+($('#scoreNum')?$('#scoreNum').textContent:'')+'，'+($('.cert-beat',el)?$('.cert-beat',el).textContent:''));
      }else if(id!=='scorecard'&&!el.hidden){
        say(id==='egg'?'恭喜，结课认证已达成':id==='goldCard'?'满分金卡已达成':'证书操作按钮已出现');
      }
    });
    if(el && el.nodeType===1){_scoreObs.observe(el,{attributes:true,attributeFilter:['hidden','class']})}
  });

  /* --- 术语气泡：弹出时播报解释 --- */
  document.addEventListener('click',function(e){
    var t=e.target.closest?e.target.closest('.term-link'):null;
    if(!t)return;
    var sec=t.closest('section.lesson');
    if(!sec||!/^c\d+$/.test(sec.id||''))return;
    if(t.closest('.quiz'))return;
    setTimeout(function(){
      var pop=$('#termPop');
      if(pop&&pop.classList.contains('show'))say(pop.textContent.replace(/\s+/g,' ').slice(0,120));
    },50);
  });

  /* --- toast 同步播报 --- */
  var _toastEl=null,_lastToast='';
  setInterval(function(){
    if(!_toastEl)_toastEl=$('#toast');
    if(_toastEl&&_toastEl.textContent&&_toastEl.textContent!==_lastToast&&_toastEl.style.opacity!=='0'){
      _lastToast=_toastEl.textContent;say(_lastToast);
    }
  },600);
})();
;
(function(){
  'use strict';
  var html=document.documentElement;
  function $(s,r){return (r||document).querySelector(s)}
  function $$(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))}
  var sidebar=$('.sidebar'),scrim=$('#scrim');

  function closeDrawer(){if(sidebar)sidebar.classList.remove('open');if(scrim)scrim.classList.remove('show')}
  function openDrawer(){if(sidebar)sidebar.classList.add('open');if(scrim)scrim.classList.add('show')}

  var _tick=false;
  var _lp=null;
  function lessonPos(){
    if(_lp)return _lp;
    _lp=$$('.lesson[id]').map(function(s){return {id:s.id,top:s.offsetTop}});
    _lp.sort(function(a,b){return a.top-b.top});
    return _lp;
  }
  window.addEventListener('resize',function(){_lp=null},{passive:true});
  function onScroll(){
    if(_tick)return;_tick=true;
    requestAnimationFrame(function(){_tick=false;onScrollNow()});
  }
  function onScrollNow(){
    var h=html.scrollHeight-window.innerHeight;
    var p=h>0?Math.max(0,Math.min(100,window.scrollY/h*100)):0;
    var bar=$('#progress');if(bar)bar.style.width=p+'%';
    var pct=$('#pct');if(pct)pct.textContent=Math.round(p)+'%';
    var y=window.scrollY+150,cur='hero';
    var arr=lessonPos();
    for(var i=0;i<arr.length;i++){if(arr[i].top<=y)cur=arr[i].id;else break}
    $$('.sidebar a').forEach(function(a){a.classList.toggle('active',a.getAttribute('href')==='#'+cur)});
    var title=$('#appbarTitle');
    if(title){var lb=$('.sidebar a.active .lbl');title.textContent=lb?lb.textContent:'fast.ai 创始人教你深度学习'}
    var top=$('#toTop');if(top)top.classList.toggle('show',window.scrollY>600);
    var fab=$('#noteFab');if(fab)fab.classList.toggle('show',window.scrollY>600);
  }
  window.addEventListener('scroll',onScroll,{passive:true});

  function lessonIds(){return $$('.sidebar a[href^="#c"]').map(function(a){return a.getAttribute('href').slice(1)})}
  function currentIndex(){
    var ids=lessonIds(),act=$('.sidebar a.active');
    var id=act?act.getAttribute('href').slice(1):'hero';
    return ids.indexOf(id);
  }
  function goLesson(delta){
    var ids=lessonIds();if(!ids.length)return;
    var i=currentIndex();
    var n=i<0?(delta>0?0:ids.length-1):Math.max(0,Math.min(ids.length-1,i+delta));
    location.hash='#'+ids[n];closeDrawer();
  }

  var fsSteps=[1,1.12,1.24],fsIdx=0;
  function cycleFont(){
    fsIdx=(fsIdx+1)%fsSteps.length;
    html.style.fontSize=(16*fsSteps[fsIdx])+'px';
    var b=$('[data-act="font"]');if(b)b.textContent=fsIdx===2?'A-':'A+';
  }
  function toggleTheme(){
    var d=html.getAttribute('data-theme')==='dark'?'light':'dark';
    html.setAttribute('data-theme',d);
  }

  document.addEventListener('click',function(e){
    var t=e.target;
    while(t&&t!==document&&!t.getAttribute){t=t.parentNode}
    if(!t||t===document)return;
    var act=t.getAttribute('data-act');
    if(!act){
      var a=t.closest?t.closest('a[href^="#"]'):null;
      if(a){closeDrawer()}
      return;
    }
    if(act==='menu'){openDrawer();return}
    if(act==='favs'){openDrawer();var fl=$('#favList');if(fl)setTimeout(function(){if(fl.scrollIntoView)fl.scrollIntoView({block:'start'})},80);return}
    if(act==='close'){closeDrawer();return}
    if(act==='prev'){goLesson(-1);return}
    if(act==='next'){goLesson(1);return}
    if(act==='top'){window.scrollTo(0,0);closeDrawer();return}
    if(act==='h1fun'){
      var h1=$('#heroH1');if(!h1)return;
      var st=Number(h1.getAttribute('data-mode')||'0');
      var near='距离谷歌AI团队更近了';
      if(st===0){
        h1.setAttribute('data-mode','1');
        h1.classList.add('mode-near');
        h1.innerHTML='<span class="grad">'+near+'</span>';
      }else if(st===1){
        h1.setAttribute('data-mode','2');
        h1.classList.remove('mode-near');h1.classList.add('mode-sign');
        h1.innerHTML='<span class="h1-sign"><img src="data:image/png;base64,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y6LC4rYVXXsfOLC1fteO2oNbvZZaMEkFVhMNHjxo8uRLL71scvfuPYiUiCilpNVom8BxDL5WKp165513nn322ddeey2RSARvttaIwAsvvHB0B5rAIwgWcdiwYTfffHOXLl3OOeecwEicvA6KREJOiNLGGTH1lnYXXFOjC/bpmHVc3aqUV4Khdy4SWOZUImqTC15//pUnnkjWN/smBa5u031Aea/ROtou4VlHlEPALJoUqJQ07927eeWB7RutV0cooaL2HXuMKO00OEUVjaR8bXwEBWlt0266ccvSNxv373Btske70u9984bzzz2zpCAiYMBaFGDjCUinirKKyvbjJ0362o3/Me/jlTtWvb197TupRCN6KSLSpPr06XvlVVdccvFFvXr1JETtOBkEKJMGoWCJEDPd39atW/fczJkzZs7ctWsXERljMsMorEUkZpnz8sutlzRLGKX8/Pzzzz//1ltvPfXUU5VSy5YtyzYu+xxGIBaL5cUiLU0turCk3o01QYh81NbXOcVPIhYElTi+F0snPnnzpTnPPHagajNYUVjQpsvgin6DIVYkOpIGj5yQsEs2HUMPUy3bNn90cNtqSdUTKl3YrrLX0HadB4ouSYJmxxNmQgmJAwIhG9+/eUXd3k0hTt583eW/uON7UW0UMJikPgShgUFIWX7qmRdeevWd9Zu3kVgvWS3IDqouPbtdduklF1100bChw5RWAbeeUB3tCwZu4v79+19++eVp06YtX7485zge7kECAG/cuGHN6tWQnSQQnJiysrLbbrvtuuuuKy8vR0THcQBAwB5J6juJKz8vryC/cH9tY7qhRSgkOoy+QSSdkTmyQdYCjrEr33z5lUcfqNu1zQdQqqBdlx6VPYZCSdeEjaBY8ZLaAY99BBtJN+5cv6ymao3n7wN0nIK2nboPKeo+LE4F9UxMjoB1TTKgnQelheInD25eq8T/3jeu/8Ud3+N4fRg12EPgVVD4pojen/v+vb//W1oUoxaQbl27XnDB+VdeeeWQwYNdN8TMBIQqq9mP5Ylv3br1rrvueuONN1paWlrHt4HaQcz1EERmnjNnjrGGSFljAyibiK666qrbb789WHdjzLp167TSX6xyi5TKKypAQK++MeIzO5JGUcDaRyERZUypgoVvvfHS4/+o3raOhJDyCiu6deo7NFJSkQLHR8co30UOo2t8T3Pjnq2ftmxaalJpsBCKFVT2GVHQsb+OtEtZJRyEOD4AIIeBEchasg6bVEOt9RoKourWm6ZIqjnmAokfOF0WArdbSMAy9OzeC4ksw6WTL/3mt75x2mmnuiEHQZiBiDADG0gr/hUeobtXr149a9asIzS1Uqp3797XX3/9H//4x/r6ehYLANFo9KWXXsrUJueq6RVdcsnFiHLg4P5XXn716aefXrZs2f3339+rV88vNjipoLhArEnU1ZehGLYBWKuZOGJSWxZ//MBDD+7auEpxGsUt6NivvPeocGEHD8NpIhEfxTrCyqaFW+q3rt6z4VObbhFJULi4U6/h7Tr3gUhZi4TiNgTAQW01cWYAUQYwpTSJ1SxArLQKu2HX0cg2cPsEEZADugAJAjrdu/UubVsW31894rQRo884XYFCQc500MgUcGJ28uXxKO+5vwPx9OvX71//+lf//v211n/5y18QEYUAYMeOnVu2bBVpHQBg+/aVnpe++eZbXn/9tZaWODOIcFBGcKgw+PP0EWhXXg4Kk82NxB5yLOi7pxuXfvjIQ/ftXLlUszCFYuXdevU/Ddr08CDC1rKgQhfFj3A6zPG9W9ft3bxMEnUoVjuR0h4T2vUaIU5JijWJg5lMPx5iyAOwiCLMTvdCN5xPEkq2NO3ZV1/QuZ3GEEGakXO+AAP55BjQKUYjbIXZGkQQRuuzcsgyW2tJKeATdNFpvfTB1bZt2yFDhgQWmJlzHevmzp3b3Nx8RNvc3Xv2XHzJJdbaLKYMJ8R8PuNJRKSivEIplU4kBDinOfVfvjPFpATBjZR36jhglFveJQF5gjFidjDtUDLtNYQl3li1bs3aFel4g9KkdKSic892vYZAcbemtGIVJTI6O+wUMeimmJlCqBUIW5G0a4yT9lP19VqFjMVX33q31zdvMGApk/GgXBc2yyoN8l9//NPe/dVaO2PGjAFBEUYC3/dEUDv65GPR1mJARKUUEQV+Ue6IxOPxo+sVjG+OgJS/zMwnEe7QsYMwe+kWCqbfCiKIFl8XlHVsd8qI/La9PTccB3TIFYuCjoFQhGvjezesW7PUb9qvjFHabdNpSIc+oyRaGKc8HdeuJl/SFtCHoJkco0imyQQwiZBlx29qrtlWu2dr4+79JtmMmAi59MgTT158/rg+3SrEKhECVIiIpNOGX/9g0b33/W3jth0W8YZrpwwePMTz/FQyuXnz5i1btmzcuPGUU06ZMmVKtrDqGDu99b47Ylkz+cKj1NShYA0PmyyQrdvJ1fB80cwVS3FRCVtOttQra0jAIigB3fOMq/LadPaoII2Fhj0FBo1HEnfEj+/bumvbksaaHQICxJqsDke6DzuzAYsNEaLSQY4vM9aDGYBIhAURXPEp2dBUs7t6z5Zk7T6/pRrZUwBa0dChg3btqqqvPjDlpu/99qc/OvXU4aSkJdlctXPXB/M+fvWNt7fvPpgWjhTkXX/d9T179Lj8sss2b968d+/eVCoVOCcPP/wwsyUiEBRE3/eJKHBsPnuHikigUqy1GcBVRClVUVExaNCgHTt2bNq0KXhDcFa0VqNGjTr33PPuuefudNrD3GS9L1SCWF5WTkSc8nQiTSEI+k5o3b5/3BChS5B2wHpeIqpM0/6NW9ctSdTu166lSFHHIaPblUUWv/isi44hxwghgBI2BBZBgLQGsFaLCVtOJw7W799Wv3NbonafcJzA05piUXfQwJEXXXThRRdf1L1bt08+WXjllVfsrq696Yc/dVxXa+V5XsrzHa0Q0SKMHz/+1/fcPWLYiAkTJixZvCTI6kFmgC4MHToECa21RFS1Y+fMmTM/+eST2bNnnxAZFmFrzf4DB16eMzuVTgEEBVxwySUX/+1vf/vZz362YcOGVieDL73siicef2zXrt2/+c1vgl8/vuN/eGv9Y9VglbUpQwFJJf2WJi5iwGCEplVEljDhsKethab9m5Z/kKjbB2AgEisaObz/5TeUtu9e897sDDshQ/oOKDakgR1kJ9VkEg3Vu7fX79mWaNxFpkmh0mzzCqJDh468+pqrJ0yc2LlLF8j63aeeeuorr7z6k5/+56crPo3HE5JmANCO075jp4kTJ3z96zcPGTIEEetq67Zu2Rp87dw0juKiwq5duzY1N703973HH3/8448+bmmJ9+7du7X2ON518OCBW2655fU33mior0dCEcmMRELIGtvWi4uu4yhFiDmAvlUrLzyiSYqcsBS6vLwtCqPx0vHGoA0YAOiQKGtbwiET3797+/oVLQe3AyY5XFDSf3SfK6Y4fYfUuvkp4TQjiAJEFiGFgiDGRijZcnB77f6tDXu2pZpqEQyiEKdKivPGTZh40UUXTRg/obJ9JQggUfCFs864HjFixLvvzN2+ffu2bVtb4vGiwpKOHSu7du2mtcoSJ7G6urqmproVQCsgUFRSfOedd7740ov79+/PBq7IzAHk+dkyWL1m7Zq1azPBsA20v9XKKSos1FpJqz7YOXGygLGWLRMSswiANfaLsRdC4XAk5MZ93yaaXDACBEA6yi2p2l2bNi5p2rtHtCVX5fUe2uey6wv6n94QKq4ltE7ESSfYDzLSISVILKwwor2DqxfuW/cxmHpyicB07FA5bvz4Sy+5ePTo0UVFxQHsLsBI1GrqLwBIUADNbBOJ5Omnj45EokQkkKkVDcgHbHnZ8uVH9+/fvn3HP/7xcMbP5SOaEOGJE3yHsQpw4oSJv7rrVyOGD5fcts5a5kCo1tia6hoiArBBKadle2hDHPrEE90aJRIO5eXlxeuS6cZGFQwMR9DrFr/QvHOXtUnSmNdrcOfJV7YZMaZOF9SHY9b3XaWAmQgksFrKoSAPJKLATzbsRb+xQ/u2k6+64qKLLho2bEheXh6zQVRBziQo+mmlVTOHYO/evS+++MLMmTM3bNi4cuXKWDQPIFM+K1kiCRKtW7cuKPI6lKk75K7wCTsX5sxsq7+PFNWYMaNHjhihlA4GG7b+dWt5w4aNV1551fz581KpdIb2xbJ71+5DAsTPGLN45PyxUDhUWFR4sDbhNbc4uRKl5j2b2MmLdh804OqrC0eccVDHDig06LJvCZCMaBWgJUZEVCiUnakrQmxsA5A/efLke++9N2DIAoBSDiIqlVu4Q8vX0tIyb968p5566u0332qKN4NILJantSYVOOYZAJKZjTHLli17++23j/YjmVlrLYLMJwUIa50ZVGStDYVCnue1/i1E0loH/qq1mRlLOfEsWrQoJzxmVkr97Gc/a2xqCBJpmDUDJxUcIGjltGlTumXb3paGhpJsgwDt9OzZ65LLy0eM90Lt9hFYpQHEkZwbHLD6JOWlBRGCnueggH0HrKQtA0Ri4cAFPHy5j+EwzHj2me9+5ztKKc/zgxtYtiKMKEF0mkqlqqurX3rppSeffGLDxg3GN4f3KT8kgyO+8zGXoPWL/fv3v+GGG6qrq//rv/7r8DeLtbaqqopIKaUQicW2nuqQO3MBDauuri4TOjBg8DtKfYb9P9RYTpCI2rQpZfDiTfuLtYgVANAjf/9ITV5sCzgh60Ys8hHxPQZcDfa9ZPAZghhsVWCxhkGgsLjomNYvF8LkzqDv+wDg+X5mBlt2r/m+EeFdu/bcdttt8+bNSyQSGd16lJdBRKeccsrUqVPXrVv39NNPH85KazUAVjKN8YuLiy+77LKbbrppxIgR1tr77rvviIdcu27dpZddtuDjBfc/cD8eNWEvODpa6z59+lxzzTWe591zzz2BaB3H6du37xVXXHHFFVfkprLm+BzHOwUFhYWELE2NYeEg+NZxp6MwRBl8hXGw2gpmSsiySJYgMrK1AaYqrUBA66WRKBqJHXO+7DGJTcyMWWMXVJRWV1ffdtttt//wdmv4jTfeyOymVonZ1stx9tlnz5kzh4h+dMePWu/TIybwBv8cM2bM2rVrS0pKgrCLcvVDh0wBPPfcrFwXPhFhltanp7S09Oqrr54yZcrQoUMRcc6cOUqpHj16TJ48+fLLL+/Xr19GZwqLkUBUx7NGLIyApWVlAsTNzWEjQZsaLeiFgumKpAwxSDDROyh8EgXIwgBifR8AHcfxMWiAASw2gMmKioqPpQfwGNE4oM1EAgENR4Tlsssm79q1S2vn1ltvbbWmFAzeOURZQGDmwYMHB6rgcH9dju48TUQVFRW+74vIiuUrZj4386qrrsoZ5FZjAzMVoyLHmGp44YUX/vnPfw4kl06nR40aNXfu3EGDBkWj0SBuYOZ169bNmjXrBz/4QXFx8THUQIbUIEGPlbYVFUSSbI77xicXLICO6xwpgxWLzQ5VyfVvCuIQDApRlLaQg4CDDixQWFhojc0AZMcZwxt8XK5oPbcExph9+/YBwJw5cy688MLc68Eq55DI3DVs2LBj5GwPR34yq4AgIk8++eSjjz66atUqz/MmT56c84ta0y1b9wg64sODtGXwU9d127dvX1lZGfxKdXX17Nmzp0+fvnLlSq31d77znRN6wAJSXl4uAulEUvs+uIf3jhQ5erZxULGGJILWA0BFhNmG1p6XssIgEo1GP2P1M7uYDxt8nVspa20qlQrM74MPPug4Tmlp6U033fTOO+90794dW12BVHr37n30aXNdl4g+WfjJzTff3NDQkEv2IuDdd9+9ZMmSdDp9PCQZEUtLS6+66qqga9AR7yFCrRUAG2OEBQSSyeTbb7099bqp/fv3v+222xYvXpxOpwNASR1/zjAiIiEQFhQUiKBJJCnpBZWSWvjQKHtGOKpnnyJRhJ74LZmaAoLsVCEWYRBx3ZAcqxVRay+CmYWzicBj+Y5KqcWLF//1r3+95pprioqKDh48uH//PiIw9tD44TZt2nTr1u3o3zXGbtmybdLZZyPRvff+4Zg2MEf0POK64YYb7r333tLS0tzSt3JpJDOxDJDZrFu3/tlnn509e3ZVVVVgVHIfeDJ5AiQghvLStsiMiRZJtECJAhKdW391rCl/CGiZgcX6HluLqAOOMCKCWEFQhJFoKADLjrcFPM97/vnnFy5c+P777x8B+QZ8qWDPImJtbW1RUZGIrF27NpFIcMbXhlyxZzgcPuIEBN/c931rreu6Xtr7XAhBj+49SkpKgjnZR0iIiLRy9h84MHvO7BnPzli0aLHneUdMOQyserCrAnDweG6xsIBIRdu2SAic8tItghaAtJLj1QAICAoJIIoVk/KRFCqFAaGVgX0DwkqrWCyW2ePHcocRcdeuXbfcckvw9EcQWktKSoYNG/bee+8FGv/hhx/+5je/WVpaum7dOmv58IgJhw8fbq2tqamZNWvWa6+9lvP8cgCyiCRTyc+VNBcQ3/cdxxERdXiqABFfeeWVl1+eU1NTd4Q7ENhuUiQC3bt3v+qqqyKRSO4x8GiXIDuMoKSkNBxyW3w/Ea/XGllQw5FaJ9fCDRDIIANASJDTIIJKEQsziiMCvkVBR+v8/IIANjmeClq1cpXneUeQQYIrmUxOnTr1gw8+sNYGRSk1NTWlpaVr164VkaBlQLYIRyKRyLe+9a1XXnklFw0dfS/f9wP/6mRTV8xbNm2+85e//MN//3dr7yBwSevq6yHrOLR2ugipqKjonEmTbrrp6yNHjQyHIoFtC8xbptb+sPFxAswiKCLRUDieSvgtCcWApPSJDHdQ9uZZm0axjIolYI2StVbYd1ydnx87ngYMtufHCz4OvJojpoYFD3366ad37959y5YtY8ee8fDD/+zYsaMxZvny5Zlj28q7v++++3JnKIg/c26lUqqysvKmm27q2LHj51JBz7/wwu/vvdf3/f/45jdb+0LZNiucu2OwwxzHGTlyxA03fO28885v27Y8u0jUOuvJwYYPcrQCAGKN2bZ167NPP/Py7JcbmppQhVKJeIgtyyEByFFdlDKLRMiIxrdJAJCARxSUX6fjINZ1I9Fo7LO327Jly4wxR6f0At3tus7NN3+9sbHxRz+6IxQKKVLJZHLr1q1w+Hii1hSH3NIHibBJkybdcMMN555zruM6rUCRz54tlLnWrF4d/H/33j3Wcmv1HdwrkAoRde3a9aqrrrr66qt79uzhuE5QiIeIgYt/mFkSCJwOJKyrr3vjzdefeOyJJYsWG58FlIkVR7r3jPXr3xL05T+8rUDweIdPjmFGYOt7IAqUqwWNAFKaOAksruuiouMiISKpVGrdunWSRZbw8BjNcbRSdMstX49GY8GUMBbeuHFjhkqFh8V0ub0ZbMaOHTtOmTLl2muv7dWrV4DQnUxK8kjIMwvAbt22jRTl8vU5xyYvL++CCy6YOnXqmDFjQqEQIQlI4Atmt/wx3C0vnf502bKnp0+f8/LLNc211hJDyGlX2WHE2A5jL3A69/HyC+M2LScsUUJARQoBLFskUo4TuGYIlPZ9RIzGopgb9XEsz2/NmjWNjY1BNlUpEsbWdARjLLPEYnmWWdguX75i2rTpL7zwwlEhWLDfVbDl+/fv/8Mf/vDcc8/Ny8tr7YMfIYCj8ZkDBw4QkRVGgKAfSs7wbt68uXv37rld77ruiBEjrr766smTJ7dt27Z1UHlI1RzuhgY/2rt376xZs5568sn1a9eyaKCICVeUDR7Z64xz8oYNaC4pqoG8sC3wOQXqiH5BctxssjCzsSBWZbEOEfZSKUSKRWOfMegHEdeuXZtZTcROnTpv37bjCMAu2NGeZy677NL58z8M4OLDyQoBqwg7dOxw5RVXjhs37rbbbnvnnXfOP//8nGo+YWJAKXX7D25fs3Y122xzfoGgYiASiVx33XU//elPAxvTo0ePyy+/fOrUqX369MmFYzm9R0G/K0QBYBC2AQsNE6nU/A8/fPyxx96d+25zc4vjRg3GnPadO515XocxF2G7zvXoNBB52idElqQgCBC2EsCxU8nCwsRBWC/IIMHIFAzQ82wros/yOhYvXpxb6FNPPfUIAWRwIQEi2rhxUzqdPprRFtDK//TnP0697nrfN5MmTdq1a9f06dM3bdo0bdq0ysrKjDN+fO8zUCyrVq/KkCGy6CwCTjpn0m/u+c3AQQMBYOzYsRMnTpw4caLrugFzwnGc7NjaVrtMctgiWbHbt21/Zvr0GTNn7qiqAlSWHCzpXDZ4dNczJ0b69a2L5NXbIt9RHokDqNgBEUMgLBS0bTnB3gk4tSJifBAkJBABZgJg3xeRwoJCOM6QbBExxixZsiR45kgk3K9fv1w72qPYOhQKhbKhWZAwOIQjhUOha66+Rmt91VVXb9y40fd9RFy8ePG4ceOeffbZEcNHBAnnAIwMtIG19uDBgzl/KdAPOTSUiIYPH37PPfdMmDAhZ7cvueSSI3BVAbDMQV2oZIEZYETChvqGV+e8PP3ZZ+Z/9CEzA2rfzS/qPbD7yAltR41vLqls0apRkWESYDCoAAFtAMxxVrWcuFmHsGhHgxGwDGJJOYAc9Dm0xgPw8/LyP8PlTiQSW7duFREkLC0paVNaesQQ69ZCcF03WCzfmNYxOSK279A+HA7ffvsPg8rQ4BN839+zZ8+FF154//33X3bZZYEP3rrn87e//e2amprW3moggO7du//0pz+9+uqrQ24ooKUcI3zFrB+IJIQUwBEgYOyixYunT5v+2uw5NXW1RhO4Yae0facRY7uPPUd36tMYKtjL4CkComDOCRNmUxt8NFR8wmmvQkDKAlgLIIAKMDPAw1gPSYqKij/j7K9cuTLwZxDhlN69fd/kVuEIMSBiOBwuLy/v06f33Pfmtl4KYRk4YOBf/ud/nnnm6aDvUOtDFo/Hb7nlljWr1/zyV79sjRMQUUlJSW7jB2IoLi7+9re/ffvtt4fDYa01wmd7TRkUUZjJ5/2797z4+quPP/nEmjVrBMUqh0or2vTq23PCBSVDxicj+XUGjZuf1MhBfVeQBA+oTHjEQM6TFgAhsWUvnRbLiOg4OkikEAJbCyDhcOgz0rIrVqzItk+AAf0HMNvWjsQR1x/+8IeBAwdOnz7t/fffO1QAJ4CIp5zSe9jQ4SUlpXV1dYHvkfuEgGb7pz//afOWzffff39hYWGOJdehQ4ecC+S67pQpU+68885OHTshYWtn5jDfn3N+qlhrkVQylXz/vfdmPDntg3fn1iVagkS0kNvvgqsrLr4W2nZpwdB2J+JbQw6SEgSrhNlylqOMrRqHHCPLdOJWBSy+NWlkiwEjCDKsCN/z2dpoNPYZ+2fp0qW59Ro1alSglFv7iK1PwNixY5n5448/BsQstTfzzkGDBp177rmvv/769ddfv379+sCrCSxBsMTW2tmzZ2/btm3+/Pmu6wYv9u3bNwijzj777Lvuuqt///6OduAzObZBy2gkZDbr1696dsbs516YWbVtO4AL2tElbdtXdt25bjnG8rpdMHl/xSlJt4gFrBilhMAiGxIEAREymUxF62jyGEORTigAQRQUG6wIImW6XhBY9pXSRUWFxzvD6XQ6KKcKFEKfPn2qqw9mUyjHwOwCkWzatDmLQGAW7ncGDBiAiAMHDnz33XdvueWWd999N3Btc/5SwHm+/fbbA4cnIDq0a9cusLRjx45tnX452mdrvRvqG+pmz57z1LQnly5ZZkUsA+u8wl5Du42b1Hn4GDx4YNcvvw1WxHE9ASMGGAg5MBkiwKCz6SBz/Gmmn+8EiAThEwZONxpgQrFeStjGojE8zvZvbGysqqoKIKo2bdp07ty5dfX40TNgAzi6qqrqiOmJsVisU6dOQaBbXl4+Y8aMO++888EHHwzwpZyNvetXd025ZgpSsAElOHNvvfVWyA1Zy1orJIJsViDjjEEudQa+769YseKpp56aPfulhoYmY1C5Maoobn/qmd0nXILt+8TR2amwKNkAaBBCho1SSsQCGASx2WIdZPO5OOz6hJxeEeCWFDCIcpQTtgF1zfPF91ikuKToePpnxYoVpaWl7du3Hzx48KhRI6PRKAhQZvzuMcBMZq6qqsoVSuSuvn37Bo55jo5w7733Dhgw4Lbbbksmk4E4b/ja135w220BapPbzqGQ67q6oaFhxsyZA/sP6Ne/f35eHgZtEFAF3YMAad/+PbOenTnzmRlr16zzlfLFQrigpP+IDhMvzBs50g+XNUt+yhUQY0SlFSH7wJoxbIPRlMiQaZMWMEcZJItZnwQwfmIVRITG9wEBUAMSBYQ3NgCiFJQUFx+zVgoRx40bt3nz5ixtBhCDVI5gdofLUQJYtmzZEbZBRAYPHtwaYgtcmqlTp3bs2PGmm26qramdOGH8n//8ZzfkBgf0EC9CREQe/dejd/3qV2xseVnZuDFnTDjn7BHjxnTu3Nn6/scfzH962tOvvvpqIp1yiDAvT7fp0mPsue3PGCcVnetVfr0XcoQArQFRyCgOB43K0EowgQ6yZUE57PhzFhHoE5eXYCboJaUlCMAJfWtYGCzk5+cdT8yRSKSVj5E58QTEyIcaxx6elQzSAEcEsQMHDswZ2+BtwY/Gjh07d+7cu39999///re8vHwVtMrKTO7OIaaQn5dvrWWU/TU1L7766nNzZqOjBg0c0FBXt7NqFyNZQSzrXDZsdK8J50S7DagLFVeHVBqVJSckVnHS1yjsZKg6LF+oPOALCCA7iRyEfC8NAIiaUPusBZQ1VkQRQiQSOe5IktbbQXKzgQ+1yZBsZ9egNI+ZM2mAw4uKguz80bGSUqpbt25PTXtKZaZfHIrHs8E2AqhRI0YhIDvRYedfs7N6X82G1dTUsGrFOiJr3Fh+14E9xp/XduRp6bYdazivlkIWQIklFGs56SJbUqwEHUB2DSv+7KaFJzC5n+8E4CEznBbxCKPB+VZiwXrAhohcN3y8Ox1FEzrBzkmlUtu3bz/iBMRisYEDBx79sYdx0LIq8PBsD4iIMCcTibAb8h2VP6DPgJE32mQ6sWn7viVLIOp0HTdJVfRJuGq/Uh44ftgxbEHEFQsMSlhQWUQgZCDI6FE4zpRo/KpPQCtetdikoAEECyhESgybNIivHe267ue89zFTiQAgW7Zsqa2tPUJ4lZWVJSUlx/Qdg3Z6hwbuZNhaAeWLm1ta3n7zzWnTps177z1jQYVjdYm0GypvcUNqcNcOQ8ejDrew9gUsZsbIo5dyAAHBkiURElTBbLhMo+4s1RL/d1RQ7h2C1mcxDoV1UouvVMRa8dOAEgqFjqeCPjPPKYcxjwBB0LLdtm1bDjnIcaFOPfVUELDWHpHqCmIxEQl4SoKAgMYay7J929annnj0yZkv1u3fC2J9JxQq797j7Mn5Yy6rwQiKww40BtPekCXIbEm2DCaThEUADHrxKitaB4OPmbX+SvX/Zwogp3SFhX0TEIsUgJakso1smxB818kLhcLCAPSlJogJiLV25acr+/Tp07Vr1x49egwePLhnz55du3YtLi4OBnwdhpAL5/QPZ8O2xqbm119/7dFHH128YKEYMBS2oYLSPn27nT+5vP/oJqe4IS/PAjsQTKsPoDFGoGwr7UOcZAxmdea2PeSAcYavXAAoGWoWHp6yxUxiH1mEfQ56FUUIOFnXWLtp77qFGmw4HI6EI0cUAZy4BVerAR7BIgaMmtt/ePtPfvoTx3FyuOYRW/6w3lIAIuL5xhqzcuXK6dOeevnll2ur6xXaNDmqQ/sOo07tNPFi6NS/VudvJQhbn7hZY8iCm2sGJJBp7B2QtY+pz3OPgABf8Xj3zCxJEUOZueVyCDoCQfAJgEQDpz0fhcPab9m2fOf69fHm3VpEhMORcCgcOnwkGH7GgRIMPJ5g4AG0TuwhYCQSCRCFz8hzBe4NM3ued+DgwVkvvjhz5nPrV6+xNs3oQLg40qtv7/MuKhgy3OaVNtqwCRd7yNrEmRRLBEQQDiUSP5c6FxH6Nwwd1EajFglcxKBNHSIQkm8tauVyvFgSNtWMwl6qduOSN1miKlwSdW288UA4FALAoAPY5/saiADQpUuXqVOnlpaWBsutUR9VKn0Y3zYgttTX17/xxhszZsz4cP58z3iMDlMs1r5Xl/ETC0ePDVee0kS6WrngK3Si7NsQpRWgGLEATAGtkr/E9BsMcoJfmQCErDJBswwhVAbRELBYRzgvmY7W79r1zutVL89GMSkjGCupGDbxtEsu3/vRu0teeCIvFhVhQPxcbUOKi0suuOCC6667bvTo0aFQ6GgqQyZwy8y9ZhEQxkQq+e677zz/wgtvvf5GvLklzQKui8UVFYNHdhl3bsmg0+rZ8ZxYExATCCK7AJBGYWPBZEIaP4sP4+fuji05BwhP6Nt9LuFoBRZIESsBxaIYATEVksbCur07Z8zc/dHbJlUfNsJgCjr0PfP2PzZ377MbG/Z9/K4gFBQWZMvk1cnct1OnTg8++OCll14aUOmPCUnmUrbMIiCJluYPP5j/3Kzn33/3vf21NX4AhYQLSwcO7zhuUtuhp0l+eSOHtpBWrrLWZLkswd98uGAVfO45x4CQGdBzwjpg+ULjsDVJxDABOSjpsLSUmiRu27BlznOrln4oTXWgMFycn4+qdn9LuF1lolOnWh3RKiVNCUKdn1+AEPTqPympX3DBBUe3djiUGgvqwEUA5ODBg4s+WfjSC8+/+/77B6sPIiCoqIRKC7p1b3fG2LanjqGyzg2qpEo5gspmuMJGBDOkgUMEJCE5FiHr/5tLKwkjMHpNRVhtN61a8+orNR/ND1sm8Km8S9fzL+k37rTNs6YffPV5QEg4yGQKDR6oa3IQC4sLT/7MHbHirRV9wIUCgN27d7/33nsvvPj8Jws+aWlOCioJaSxoE23Xqf2YcWUjTg9V9mjGaLOKWNAGHRGLYF2xyIgAQZ9ubF0OLGgzexLpSwWL/4ZfyYw0ty2FvoX1C9fNeaxu9UJMeRqUW96533kXdZh0RXVeRR00tLCAUsSaKWIRmcFYX9AWFBULCp20CT4C0gkWPZlMLly4cO7cue+8886qVasEmJkJFbl5xd0Gdz5jbMHAQbpL94Na1eoQSggxpK1SgpqRAyImqEADUKvD1Cr38AUMJn0xZfUFrv8HnpOIataHQWMAAAAASUVORK5CYII=" alt=""><a target="_blank" rel="noopener">老王AI瞎bb · 小红书</a></span>';
      }else{
        h1.setAttribute('data-mode','0');
        h1.classList.remove('mode-near','mode-sign');
        h1.innerHTML='fast.ai 创始人教你<br><span class="grad">零基础深度学习</span>';
      }
      return;
    }
    if(act==='font'){cycleFont();return}
    if(act==='theme'){toggleTheme();return}
  });
  onScroll();
}());



/* ===== 断点续读 + 自测（追加到 app.js / 内联脚本末尾） ===== */
/* 全站统一课程名解析器：任何 section id → 面向用户的课名（与目录完全一致） */
window.__lessonName=function(id){
  var a=document.querySelector('.sidebar a[href="#'+id+'"] .lbl');
  if(a)return a.textContent.trim();
  /* 兜底（理论上到不了）：直接读课头 */
  var sec=document.getElementById(id);
  if(sec){
    var num=sec.querySelector('.lesson-num'),h=sec.querySelector('h2');
    if(sec.id==='examroom'){
      /* 答题界面：跟随当前考试名 */
      var et=document.getElementById('examTitle');
      if(et)return et.textContent.trim();
    }
    if(num&&h)return num.textContent.trim()+' '+h.childNodes[0].textContent.trim();
    if(h)return h.textContent.trim();
  }
  return null;
};
(function(){
  'use strict';
  var KEY='aiagent_tutorial_progress_v1';
  function $(s,r){return (r||document).querySelector(s)}
  function $$(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))}
  /* 容器 Storage 适配：等待远端时也保留本地新写入，ready 后统一合并重放。 */
  var QUIZ_TOTAL=$$('.quiz').length;
  var LAST_Q=$$('.quiz').reduce(function(m,b){return Math.max(m,Number(b.getAttribute('data-quiz'))||0)},0);
  var LEGACY_CORRECT=[1,1,1,1,2,1,1,1,1,1,1,1,1,1,1,1,1,1,1];
  var _mem={},storageReady=false,localDirty=false,pendingAnswers={},pendingReset=false;
  function normalize(o){
    var out={answers:{},pos:0,lesson:'c0',ts:0};
    if(!o||typeof o!=='object'||Array.isArray(o))return out;
    if(o.answers&&typeof o.answers==='object'&&!Array.isArray(o.answers)){
      Object.keys(o.answers).forEach(function(q){
        if(!/^(0|[1-9]\d*)$/.test(q))return;
        var v=o.answers[q],box=$('.quiz[data-quiz="'+q+'"]');
        if(box&&(v===true||v===false||v===1||v===0))out.answers[q]=(v===true||v===1);
      })
    }
    var pos=Number(o.pos),ts=Number(o.ts);
    if(isFinite(pos)&&pos>=0&&pos<=10000000)out.pos=pos;
    if(isFinite(ts)&&ts>=0&&ts<=9999999999999)out.ts=ts;
    if(typeof o.lesson==='string'&&$$('.lesson[id]').some(function(s){return s.id===o.lesson}))out.lesson=o.lesson;
    return out;
  }
  function correctFor(box,q){
    var raw=box.getAttribute('data-correct');
    var n=raw===null?LEGACY_CORRECT[q]:Number(raw);
    return Number.isInteger(n)&&n>=0&&n<$$('.q-opt',box).length?n:-1;
  }
  function read(){
    try{var r=localStorage.getItem(KEY);if(r)return normalize(JSON.parse(r))}catch(e){}
    return normalize(_mem[KEY]||{});
  }
  function replayAnswers(d){
    answers={};
    $$('.quiz').forEach(function(box){
      box.removeAttribute('data-done');
      $$('.q-opt',box).forEach(function(o){o.disabled=false;o.classList.remove('right','wrong')});
      var x=$('[data-exp]',box);if(x)x.hidden=true;
    });
    Object.keys(d.answers).forEach(function(q){
      var qn=Number(q),box=$('.quiz[data-quiz="'+q+'"]');
      if(!box)return;
      var correct=correctFor(box,qn),opts=$$('.q-opt',box);
      opts.forEach(function(o,idx){if(idx===correct)o.classList.add('right');o.disabled=true});
      box.setAttribute('data-done',d.answers[q]?'1':'0');
      var exp=$('[data-exp="'+qn+'"]',box);if(exp)exp.hidden=false;
      answers[qn]=d.answers[q];
    });
    updateScore();
    var egg=$('#egg');if(egg)egg.hidden=!d.answers[LAST_Q];
  }
  function mergeProgress(remote,local){
    var hasRemote=!!(remote&&typeof remote==='object'&&!Array.isArray(remote)&&remote.answers&&typeof remote.answers==='object'&&!Array.isArray(remote.answers));
    var r=normalize(remote),l=normalize(local),out=normalize(hasRemote?r:l);
    if(hasRemote){
      if(pendingReset)out.answers={};
      Object.keys(pendingAnswers).forEach(function(q){out.answers[q]=pendingAnswers[q]});
      if(localDirty){out.pos=l.pos;out.lesson=l.lesson;out.ts=l.ts}
    }
    return out;
  }
  function write(o,hydrating){
    state=normalize(o);_mem[KEY]=state;
    if(!storageReady&&!hydrating)localDirty=true;
    if(window.__cstore){window.__cstore.set(KEY,state)}
    else{try{localStorage.setItem(KEY,JSON.stringify(state))}catch(e){}}
  }
  function hydrateProgress(){
    if(!window.__cstore)return;
    window.__cstore.get(KEY,function(remote){
      var merged=mergeProgress(remote,state);
      replayAnswers(merged);write(merged,true);
      pendingAnswers={};pendingReset=false;localDirty=false;storageReady=true;
      showResume();
    })
  }
  var state=read(),timer=null,answers={};
  document.addEventListener('cstore-ready',hydrateProgress);
  if(window.__cstore)hydrateProgress();

  function lessonNow(){
    var y=window.scrollY+150,cur='c0';
    $$('.lesson[id]').forEach(function(s){if(s.offsetTop<=y)cur=s.id});
    return cur;
  }
  function save(){
    state.pos=window.scrollY; state.lesson=lessonNow(); state.ts=Date.now();
    write(state);
  }
  window.addEventListener('scroll',function(){
    if(timer)clearTimeout(timer);
    timer=setTimeout(save,400);
  },{passive:true});

  var bar=$('#resumeBar');
  function showResume(){
    if(!bar||!state.pos||state.pos<300)return;
    var t=$('#resumeText');
    if(t){
      var name=window.__lessonName(state.lesson||'c0');
      var time=state.ts?new Date(state.ts).toLocaleDateString('zh-CN'):'';
      t.textContent=name?('上次读到「'+name+'」 · '+time+'，要接着看吗？')
                        :('上次读到 '+time+'，要接着看吗？');
    }
    bar.classList.add('show');
  }
  setTimeout(showResume,600);

  /* 自测：答案和完成阈值均来自实际 DOM，避免不同课程共用固定题数。 */
  $$('.q-opt').forEach(function(b){
    b.addEventListener('click',function(){
      var q=Number(b.getAttribute('data-q')),i=Number(b.getAttribute('data-i'));
      var box=b.closest('.quiz');if(!box||box.getAttribute('data-done'))return;
      var correct=correctFor(box,q);if(correct<0)return;
      var opts=$$('.q-opt',box);
      opts.forEach(function(o,idx){
        if(idx===correct)o.classList.add('right');
        else if(idx===i)o.classList.add('wrong');
        o.disabled=true;
      });
      box.setAttribute('data-done',i===correct?'1':'0');
      var exp=$('[data-exp="'+q+'"]',box);if(exp)exp.hidden=false;
      answers[q]=i===correct;
      if(q===LAST_Q&&i===correct){var egg=$('#egg');if(egg)egg.hidden=false}
      if(window.__buzz)window.__buzz(i===correct?'light':'medium');
      state.answers[q]=i===correct;
      if(!storageReady)pendingAnswers[q]=i===correct;
      write(state);updateScore(true);
    });
  });
  function updateScore(live){
    var card=$('#scorecard');if(!card||!QUIZ_TOTAL)return;
    var done=Object.keys(answers).length,right=0;
    for(var k in answers){if(answers[k])right++}
    if(done<QUIZ_TOTAL){
      card.classList.remove('show');
      var ca0=$('#certActions');if(ca0)ca0.hidden=true;
      var gold0=$('#goldCard');if(gold0)gold0.hidden=true;
      return;
    }
    var firstShow=!card.classList.contains('show');
    card.classList.add('show');
    if(window.__showCertActions)window.__showCertActions(right,QUIZ_TOTAL);
    if(live&&firstShow&&right<QUIZ_TOTAL&&window.__buzz)window.__buzz('medium');
    var num=$('#scoreNum'),msg=$('#scoreMsg');
    if(num)num.textContent=right+'/'+QUIZ_TOTAL;
    if(msg){
      if(right>=Math.ceil(QUIZ_TOTAL*.9))msg.textContent='🏆 优秀！你已经掌握了深度学习的核心框架。';
      else if(right>=Math.ceil(QUIZ_TOTAL*.7))msg.textContent='👍 不错！主要概念都通了，个别点可以回看对应课程。';
      else if(right>=Math.ceil(QUIZ_TOTAL*.4))msg.textContent='📚 入门了！建议把错题对应的课程再读一遍。';
      else msg.textContent='🌱 别急，先通读一遍再来测，进步会很快。';
    }
  }
  /* 恢复已答题状态；延后一次让证书和金卡包装器完成安装。 */
  replayAnswers(state);
  setTimeout(function(){updateScore()},0);

  document.addEventListener('click',function(e){
    var t=e.target;if(!t||!t.getAttribute)return;
    var a=t.getAttribute('data-act');
    if(a==='resume-go'){
      window.scrollTo(0,state.pos||0);bar.classList.remove('show');
    }else if(a==='resume-close'){
      bar.classList.remove('show');state.pos=0;write(state);
    }else if(a==='retest'){
      $$('.quiz').forEach(function(b){b.removeAttribute('data-done');$$('.q-opt',b).forEach(function(o){o.disabled=false;o.classList.remove('right','wrong')});var x=$('[data-exp]',b);if(x)x.hidden=true});
      answers={};state.answers={};
      if(!storageReady){pendingReset=true;pendingAnswers={}}
      write(state);updateScore();
      var sc=$('#scorecard');if(sc)sc.classList.remove('show');
      var ca=$('#certActions');if(ca)ca.hidden=true;var egg=$('#egg');if(egg)egg.hidden=true;window.scrollTo(0,0);
    }
  });
}());
var NOTE_COVER_IMG='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

/* ===== 图解分享 + 证书三出口 + 记笔记（小红书容器 API，浏览器内安全降级）===== */
(function(){
  'use strict';
  function $(s){return document.querySelector(s)}
  function xhs(){return (typeof window!=='undefined'&&window.xhs&&window.xhs.miniTool)?window.xhs.miniTool:null}
  function toast(msg){
    var t=$('#toast');if(!t){t=document.createElement('div');t.id='toast';
      t.style.cssText='position:fixed;left:50%;bottom:calc(120px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);background:rgba(27,32,56,.92);color:#fff;font-size:.78rem;padding:10px 16px;border-radius:10px;z-index:999;max-width:80vw;text-align:center';
      document.body.appendChild(t)}
    t.textContent=msg;t.style.opacity='1';t.style.display='block';
    clearTimeout(t._tm);t._tm=setTimeout(function(){t.style.opacity='0'},2200)
  }
  /* 场景检测：小红书容器 vs 浏览器（全局唯一判定入口） */
  function inXHS(){return !!(xhs()&&typeof xhs().postNote==='function')}
  /* 用图所在 DOM 截图：优先 html2canvas 思路不可用（无网络），改用 SVG 序列化 */
  function serializeFig(figEl){
    var svg=figEl.querySelector('svg');if(!svg)return null;
    var cap=figEl.parentElement?figEl.parentElement.querySelector('.cap'):null;
    var clone=svg.cloneNode(true);
    var vb=(svg.getAttribute('viewBox')||'0 0 760 420').split(/\s+/).map(Number);
    var W=vb[2]||760,H=vb[3]||420;
    clone.setAttribute('width',W);clone.setAttribute('height',H);
    var bg=getComputedStyle(document.body).getPropertyValue('background-color')||'#f5f6fa';
    var capText=cap?cap.textContent.trim():'fast.ai 创始人教你深度学习';
    var svgStr=new XMLSerializer().serializeToString(clone);
    var html='<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+(H+88)+'">'+
      '<rect width="100%" height="100%" fill="'+(bg.trim()||'#fff')+'"/>'+
      '<foreignObject x="0" y="'+(H+18)+'" width="'+W+'" height="60">'+
      '<div xmlns="http://www.w3.org/1999/xhtml" style="font:700 20px/1.5 -apple-system,system-ui,sans-serif;color:#475467;text-align:center;padding:0 30px">'+capText+'</div>'+
      '</foreignObject><g>'+svgStr.replace(/<svg[^>]*>|<\/svg>/g,'')+'</g></svg>';
    return {svg:html,w:W,h:H+88}
  }
  function figToCanvas(figEl,cb){
    var info=serializeFig(figEl);
    if(!info){cb(null);return}
    var img=new Image();
    var svg64='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(info.svg);
    img.onload=function(){
      var pad=48,capH=110;
      var cv=document.createElement('canvas');
      cv.width=info.w+pad*2;cv.height=info.h+pad*2+capH;
      var ctx=cv.getContext('2d');
      ctx.fillStyle='#ffffff';ctx.fillRect(0,0,cv.width,cv.height);
      var grad=ctx.createLinearGradient(0,0,cv.width,90);
      grad.addColorStop(0,'#E8A317');grad.addColorStop(.5,'#E5484D');grad.addColorStop(1,'#F5B301');
      ctx.fillStyle=grad;ctx.fillRect(0,0,cv.width,6);
      ctx.drawImage(img,pad,pad+20,info.w,info.h);
      ctx.fillStyle='#101828';ctx.font='800 26px -apple-system,system-ui,sans-serif';
      ctx.textAlign='center';
      ctx.fillText('fast.ai 创始人教你深度学习',cv.width/2,info.h+pad+20+46);
      ctx.fillStyle='#80868b';ctx.font='600 20px -apple-system,system-ui,sans-serif';
      ctx.fillText('零基础图解 · 我正在学',cv.width/2,info.h+pad+20+78);
      cb(cv)
    };
    img.onerror=function(){cb(null)};
    img.src=svg64
  }
  function writeTemp(mini,dataUrl,cb){
    if(mini&&typeof mini.writeTempFile==='function'){
      mini.writeTempFile({data:dataUrl},function(r){cb(r&&r.filePath?r.filePath:null)})
    }else cb(null)
  }
  /* 图解分享：小红书容器内 postNote；浏览器兜底=下载 png（含精修白框） */
  function applyFigShareMode(){
    var xs=inXHS();
    document.querySelectorAll('.fig-share').forEach(function(b){
      b.classList.toggle('alt-mode',!xs);
      b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+(xs
        ?'<path d="M12 2C6.48 2 2 6.48 2 12c0 4.1 2.47 7.61 6 9.16-.08-.78-.16-1.97.03-2.82.17-.72 1.1-4.6 1.1-4.6s-.28-.56-.28-1.39c0-1.3.76-2.28 1.7-2.28.8 0 1.19.6 1.19 1.32 0 .8-.51 2.01-.78 3.13-.22.94.47 1.7 1.39 1.7 1.67 0 2.95-1.76 2.95-4.3 0-2.25-1.61-3.82-3.92-3.82-2.67 0-4.23 2-4.23 4.07 0 .8.31 1.67.7 2.14.08.09.09.18.07.27-.07.31-.24.98-.27 1.11-.04.18-.14.22-.33.13-1.25-.58-2.03-2.4-2.03-3.86 0-3.14 2.28-6.03 6.58-6.03 3.45 0 6.14 2.46 6.14 5.76 0 3.43-2.17 6.2-5.17 6.2-1.01 0-1.96-.53-2.29-1.15l-.62 2.37c-.22.87-.83 1.96-1.24 2.62.93.29 1.92.45 2.94.45 5.52 0 10-4.48 10-10S17.52 2 12 2z"/>'
        :'<path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z"/>')+'</svg>'+(xs?'分享':'存图');
      b.setAttribute('aria-label',xs?'分享这张图解':'下载这张图解');
    })
  }
  applyFigShareMode();
  document.addEventListener('cstore-ready',applyFigShareMode);
  document.addEventListener('click',function(e){
    var b=e.target.closest?e.target.closest('[data-figshare]'):null;
    if(!b)return;
    var n=Number(b.getAttribute('data-figshare'));
    var fig=document.querySelector('.diagram[data-fig="'+n+'"]');
    if(!fig)return;
    var mini=xhs();
    figToCanvas(fig,function(cv){
      if(!cv){toast('这张图暂时无法处理');return}
      var url=cv.toDataURL('image/png');
      if(mini&&typeof mini.postNote==='function'){
        writeTemp(mini,url,function(fp){
          var media=fp?{url:fp}:{url:url};
          mini.postNote({
            title:'fast.ai 创始人教你深度学习',
            content:'学到这里卡住了？这张图讲明白了「'+(fig.closest('figure').querySelector('.cap')||{textContent:''}).textContent.replace(/^图\s*[\d\-]+\s*/,'').slice(0,60)+'」。零基础图解课，一起学。',
            pageType:'photo_publish',
            mediaInfo:{image_resources:[media]}
          }).then(function(){toast('已为你打开发布页')}).catch(function(){toast('分享未完成，再试试')})
        })
      }else{
        /* 浏览器兜底：下载精修 png */
        var a=document.createElement('a');a.href=url;a.download='ai-agent-diagram-'+n+'.png';a.click();
        toast('已下载图解到本地')
      }
    })
  });
  /* 记笔记 FAB：仅小红书场景露出；浏览器隐藏（无对应能力，也不误导） */
  var fab=$('#noteFab');
  if(fab){
    if(!inXHS()){fab.style.display='none'}
    fab.addEventListener('click',function(){
      var mini=xhs();
      if(mini&&typeof mini.postNote==='function'){
        mini.postNote({
          title:'我的深度学习学习笔记',
          content:'刚学完《fast.ai 创始人教你深度学习》，记点心得：',
          pageType:'photo_publish',
          mediaInfo:{image_resources:[{url:NOTE_COVER_IMG}]}
        }).then(function(){toast('已为你打开发布页')}).catch(function(){toast('发布未完成，再试试')})
      }
    })
  }
})();


/* ===== 每课分享：小红书容器发笔记卡片（点卡片直达本课）；浏览器复制链接+推荐语 ===== */
(function(){
  'use strict';
  function $s(s){return document.querySelector(s)}
  function mini(){return (window.xhs&&window.xhs.miniTool)?window.xhs.miniTool:null}
  function inXHS(){var m=mini();return !!(m&&typeof m.postNote==='function')}
  function toast(msg){
    var t=$s('#toast');if(!t){t=document.createElement('div');t.id='toast';
      t.style.cssText='position:fixed;left:50%;bottom:calc(120px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);background:rgba(27,32,56,.92);color:#fff;font-size:.78rem;padding:10px 16px;border-radius:10px;z-index:999;max-width:80vw;text-align:center';
      document.body.appendChild(t)}
    t.textContent=msg;t.style.opacity='1';t.style.display='block';
    clearTimeout(t._tm);t._tm=setTimeout(function(){t.style.opacity='0'},2200)
  }
  function courseName(id){return (window.__lessonName&&window.__lessonName(id))||id}
  function recText(id){
    var name=courseName(id);
    return '我在学《fast.ai 创始人教你深度学习》，这篇「'+name+'」讲得特别透：图解+白话，零基础也能看懂。推荐你也看看 → '
  }
  var ICON_SHARE='<path d="M12 2C6.48 2 2 6.48 2 12c0 4.1 2.47 7.61 6 9.16-.08-.78-.16-1.97.03-2.82.17-.72 1.1-4.6 1.1-4.6s-.28-.56-.28-1.39c0-1.3.76-2.28 1.7-2.28.8 0 1.19.6 1.19 1.32 0 .8-.51 2.01-.78 3.13-.22.94.47 1.7 1.39 1.7 1.67 0 2.95-1.76 2.95-4.3 0-2.25-1.61-3.82-3.92-3.82-2.67 0-4.23 2-4.23 4.07 0 .8.31 1.67.7 2.14.08.09.09.18.07.27-.07.31-.24.98-.27 1.11-.04.18-.14.22-.33.13-1.25-.58-2.03-2.4-2.03-3.86 0-3.14 2.28-6.03 6.58-6.03 3.45 0 6.14 2.46 6.14 5.76 0 3.43-2.17 6.2-5.17 6.2-1.01 0-1.96-.53-2.29-1.15l-.62 2.37c-.22.87-.83 1.96-1.24 2.62.93.29 1.92.45 2.94.45 5.52 0 10-4.48 10-10S17.52 2 12 2z"/>';
  var ICON_LINK='<path d="M18 16.08c-.76 0-1.44.3-1.96.77L8.91 12.7c.05-.23.09-.46.09-.7s-.04-.47-.09-.7l7.05-4.11c.54.5 1.25.81 2.04.81 1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3c0 .24.04.47.09.7L8.04 9.81C7.5 9.31 6.79 9 6 9c-1.66 0-3 1.34-3 3s1.34 3 3 3c.79 0 1.5-.31 2.04-.81l7.12 4.16c-.05.21-.08.43-.08.65 0 1.61 1.31 2.92 2.92 2.92s2.92-1.31 2.92-2.92-1.31-2.92-2.92-2.92z"/>';
  function applyMode(){
    var xs=inXHS();
    document.querySelectorAll('.lsn-share').forEach(function(b){
      b.classList.toggle('xhs-mode',xs);
      b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+(xs?ICON_SHARE:ICON_LINK)+'</svg>'+(xs?'分享':'分享课程');
      b.setAttribute('aria-label',xs?'分享这一课':'复制这一课的链接和推荐语');
    })
  }
  function build(){
    document.querySelectorAll('section.lesson[id]').forEach(function(sec){
      var id=sec.id;
      if(!/^c\d+$/.test(id))return;
      var head=sec.querySelector('.lesson-head');
      if(!head||head.querySelector('.lsn-share'))return;
      /* 分享按钮放进头部操作列，排在收藏按钮下方 */
      var act=head.querySelector('.head-actions');
      if(!act){act=document.createElement('div');act.className='head-actions';head.appendChild(act)}
      var fv=head.querySelector('.fav-btn');
      if(fv)act.appendChild(fv);
      var b=document.createElement('button');
      b.type='button';b.className='lsn-share';b.setAttribute('data-lsn',id);
      act.appendChild(b);
    });
    applyMode();
  }
  /* 复制三层兜底：异步 Clipboard → textarea+execCommand → 弹出手动复制框 */
  function legacyCopy(t){
    var ta=document.createElement('textarea');
    ta.value=t;ta.setAttribute('readonly','');
    ta.style.cssText='position:fixed;top:0;left:0;font-size:16px;opacity:0;pointer-events:none';
    document.body.appendChild(ta);
    var saved=[];
    try{var sel=window.getSelection&&window.getSelection();
      for(var i=0;i<sel.rangeCount;i++)saved.push(sel.getRangeAt(i))}catch(e){}
    ta.focus();ta.select();
    var ok=false;try{ok=document.execCommand('copy')}catch(e){}
    document.body.removeChild(ta);
    try{var sel2=window.getSelection&&window.getSelection();sel2.removeAllRanges();
      saved.forEach(function(r){sel2.addRange(r)})}catch(e){}
    if(!ok)throw new Error('copy failed');
  }
  function copyText(t){
    var p;
    if(navigator.clipboard&&navigator.clipboard.writeText){
      p=navigator.clipboard.writeText(t).catch(function(){legacyCopy(t)})
    }else{
      p=new Promise(function(res,rej){try{legacyCopy(t);res()}catch(e){rej(e)}})
    }
    return p.catch(function(){manualCopy(t)})
  }
  function manualCopy(t){
    /* 终极兜底：弹层展示全文，用户长按/全选手动复制 */
    var old=$('#copyFallback');if(old)old.remove();
    var m=document.createElement('div');m.id='copyFallback';
    m.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:1000;display:flex;align-items:center;justify-content:center;padding:24px';
    var box=document.createElement('div');
    box.style.cssText='background:#fff;border-radius:16px;max-width:340px;width:100%;padding:18px;box-shadow:0 12px 40px rgba(0,0,0,.25)';
    box.innerHTML='<p style="margin:0 0 10px;font-weight:800;font-size:.85rem;color:#101828">无法自动复制，请长按全选下面的文字</p>'+
      '<textarea readonly style="width:100%;height:110px;font-size:.8rem;line-height:1.6;padding:10px;border:1px solid #D6E0EE;border-radius:10px;color:#101828"></textarea>'+
      '<button type="button" style="margin-top:12px;width:100%;border:none;background:#1a73e8;color:#fff;font-weight:800;font-size:.8rem;padding:10px;border-radius:999px">关闭</button>';
    m.appendChild(box);document.body.appendChild(m);
    var ta2=box.querySelector('textarea');ta2.value=t;
    setTimeout(function(){ta2.focus();ta2.select()},80);
    box.querySelector('button').addEventListener('click',function(){m.remove()});
    m.addEventListener('click',function(e){if(e.target===m)m.remove()});
    throw new Error('manual copy shown');
  }
  document.addEventListener('click',function(e){
    var b=e.target.closest?e.target.closest('[data-lsn]'):null;
    if(!b)return;
    var id=b.getAttribute('data-lsn');
    var m=mini();
    if(inXHS()&&m){
      m.postNote({
        title:'学深度学习 · '+courseName(id),
        content:recText(id),
        pageType:'photo_publish',
        mediaInfo:{image_resources:[{url:NOTE_COVER_IMG}]},
        miniToolSnapshotInfo:JSON.stringify({page:'lesson',lesson:id})
      }).then(function(){toast('已为你打开发布页，读者点卡片直达这一课')}).catch(function(){toast('分享未完成，再试试')})
    }else{
      var link=location.href.split('#')[0]+'#'+id;
      copyText(recText(id)+link)
        .then(function(){toast('课程链接和推荐语已复制，发给朋友即可直达这一课')})
        .catch(function(){/* 已弹出手动复制框，不再重复提示 */})
    }
  });
  /* 分享落地：?lesson=c5 直达对应课程 */
  function deepLink(){
    try{
      var q=new URLSearchParams(location.search);
      var id=q.get('lesson')||q.get('l');
      if(id&&/^c\d+$/.test(id)&&document.getElementById(id)){
        setTimeout(function(){
          var el=document.getElementById(id);
          if(el&&el.scrollIntoView)el.scrollIntoView({block:'start'});
          toast('已直达「'+courseName(id)+'」')
        },400);
      }
    }catch(e){}
  }
  build();
  deepLink();
  document.addEventListener('cstore-ready',applyMode);
})();

/* ===== 段位证书：Canvas 绘制（fast.ai 课堂风格）+ 三出口 ===== */
(function(){
  'use strict';
  function $(s){return document.querySelector(s)}
  function xhsMini(){return (window.xhs&&window.xhs.miniTool)?window.xhs.miniTool:null}
  function toast(msg){
    var t=$('#toast');if(!t){t=document.createElement('div');t.id='toast';
      t.style.cssText='position:fixed;left:50%;bottom:calc(120px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);background:rgba(27,32,56,.92);color:#fff;font-size:.78rem;padding:10px 16px;border-radius:10px;z-index:999;max-width:80vw;text-align:center';
      document.body.appendChild(t)}
    t.textContent=msg;clearTimeout(t._tm);t._tm=setTimeout(function(){t.style.opacity='0'},2400)
  }
  var GRADES=[
    {min:0, name:'深度学习入门', sub:'DL Beginner'},
    {min:8, name:'模型调参手', sub:'Model Tuner'},
    {min:11, name:'深度学习实践者', sub:'DL Practitioner'},
    {min:14, name:'fast.ai 毕业生', sub:'fast.ai Graduate'}
  ];
  function gradeOf(right){var g=GRADES[0];for(var i=0;i<GRADES.length;i++){if(right>=GRADES[i].min)g=GRADES[i]}return g}

  function drawCert(right,total,kind){
    var K=kind||'score';
    var W=900,H=1272; /* 3:4 */
    var cv=document.createElement('canvas');cv.width=W;cv.height=H;
    var ctx=cv.getContext('2d');
    /* 背景：纯净白 + 细网格 */
    ctx.fillStyle='#ffffff';ctx.fillRect(0,0,W,H);
    ctx.strokeStyle='rgba(232,163,23,.06)';ctx.lineWidth=1;
    for(var x=60;x<W;x+=60){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,H);ctx.stroke()}
    for(var y=60;y<H;y+=60){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(W,y);ctx.stroke()}
    /* 顶部 fast.ai 琥珀金条 */
    var cols=['#E8A317','#E5484D','#F5B301','#22A06B'];
    var seg=W/4;
    for(var i=0;i<4;i++){ctx.fillStyle=cols[i];ctx.fillRect(i*seg,0,seg,10)}
    /* 边框 */
    ctx.strokeStyle='#D6E0EE';ctx.lineWidth=2;ctx.strokeRect(28,28,W-56,H-56);
    /* 认证字样 */
    ctx.textAlign='center';
    ctx.fillStyle='#475467';ctx.font='700 26px -apple-system,system-ui,sans-serif';
    ctx.fillText('C E R T I F I C A T E',W/2,150);
    /* 项目名（品牌蓝渐变） */
    ctx.fillStyle='#101828';ctx.font='800 44px -apple-system,system-ui,sans-serif';
    ctx.fillText('fast.ai 图解课',W/2,235);
    var pg=ctx.createLinearGradient(160,0,W-160,0);
    pg.addColorStop(0,'#A66D05');pg.addColorStop(.5,'#E8A317');pg.addColorStop(1,'#F5B301');
    ctx.fillStyle=pg;ctx.font='800 56px -apple-system,system-ui,sans-serif';
    ctx.fillText('深度学习',W/2,305);
    /* 装饰分隔线 */
    var lg=ctx.createLinearGradient(140,0,W-140,0);
    lg.addColorStop(0,'rgba(232,163,23,0)');lg.addColorStop(.5,'#E8A317');lg.addColorStop(1,'rgba(232,163,23,0)');
    ctx.fillStyle=lg;ctx.fillRect(140,345,W-280,3);
    /* 主标题 */
    ctx.fillStyle='#101828';ctx.font='800 72px -apple-system,system-ui,sans-serif';
    ctx.fillText('我学会造了',W/2,470);
    ctx.fillStyle='#E8A317';ctx.font='800 88px -apple-system,system-ui,sans-serif';
    ctx.fillText('深度学习',W/2,580);
    /* 分数圆环（结课卡画绿色对勾章） */
    var cx=W/2,cy=790,R=110;
    if(K==='finish'){
      ctx.fillStyle='#22A06B';ctx.beginPath();ctx.arc(cx,cy,R,0,Math.PI*2);ctx.fill();
      ctx.strokeStyle='#fff';ctx.lineWidth=16;ctx.lineCap='round';ctx.lineJoin='round';
      ctx.beginPath();ctx.moveTo(cx-42,cy+8);ctx.lineTo(cx-10,cy+40);ctx.lineTo(cx+46,cy-32);ctx.stroke();
    }else{
      ctx.lineWidth=18;ctx.strokeStyle='#e8eaed';
      ctx.beginPath();ctx.arc(cx,cy,R,0,Math.PI*2);ctx.stroke();
      var pct=right/total;
      var ring=ctx.createLinearGradient(cx-R,cy-R,cx+R,cy+R);
      if(K==='gold'){ring.addColorStop(0,'#F5B301');ring.addColorStop(1,'#E5484D')}
      else{ring.addColorStop(0,'#E8A317');ring.addColorStop(1,'#22A06B')}
      ctx.strokeStyle=ring;ctx.lineCap='round';
      ctx.beginPath();ctx.arc(cx,cy,R,-Math.PI/2,-Math.PI/2+Math.PI*2*pct);ctx.stroke();
      ctx.fillStyle='#101828';ctx.font='800 64px -apple-system,system-ui,sans-serif';
      ctx.fillText(right+'/'+total,cx,cy+10);
      ctx.fillStyle='#80868b';ctx.font='600 22px -apple-system,system-ui,sans-serif';
      ctx.fillText('全书自测成绩',cx,cy+52);
    }
    /* 段位 */
    var g=K==='finish'?{name:'结课认证',sub:'Course Completed'}:gradeOf(right);
    ctx.fillStyle='#101828';ctx.font='800 46px -apple-system,system-ui,sans-serif';
    ctx.fillText(g.name,W/2,985);
    ctx.fillStyle='#80868b';ctx.font='600 24px -apple-system,system-ui,sans-serif';
    ctx.fillText(g.sub,W/2,1024);
    /* 超越感金句 pill */
    var BEAT={finish:'AI 时代，你已超越 98% 的人',score:'AI 时代，你已超越 99% 的人',gold:'AI 时代，你已超越 99.9% 的人'}[K]||'AI 时代，你已超越 99% 的人';
    ctx.font='800 27px -apple-system,system-ui,sans-serif';
    var bw=ctx.measureText(BEAT).width+96;
    var pillFill=K==='gold'?'#fff6dd':(K==='finish'?'#e6f4ea':'#e8f0fe');
    var pillLine=K==='gold'?'#f4c95d':(K==='finish'?'#ceead6':'#d2e3fc');
    var pillText=K==='gold'?'#b8860b':(K==='finish'?'#188038':'#1a73e8');
    ctx.fillStyle=pillFill;
    if(ctx.roundRect){ctx.beginPath();ctx.roundRect(W/2-bw/2,1044,bw,58,29);ctx.fill();ctx.strokeStyle=pillLine;ctx.lineWidth=2;ctx.stroke()}
    else{ctx.fillRect(W/2-bw/2,1044,bw,58);ctx.strokeStyle=pillLine;ctx.lineWidth=2;ctx.strokeRect(W/2-bw/2,1044,bw,58)}
    ctx.fillStyle=pillText;ctx.fillText(BEAT,W/2,1082);
    /* 日期 */
    var d=new Date();
    var ds=d.getFullYear()+' 年 '+(d.getMonth()+1)+' 月 '+d.getDate()+' 日';
    ctx.fillStyle='#475467';ctx.font='600 24px -apple-system,system-ui,sans-serif';
    ctx.fillText(ds,W/2,1128);
    /* 底部品牌署名条 */
    ctx.fillStyle='#f8f9fa';
    if(ctx.roundRect){
      ctx.beginPath();ctx.roundRect(70,1150,W-140,70,20);ctx.fill();
      ctx.strokeStyle='#e8eaed';ctx.lineWidth=2;ctx.stroke()
    }else{
      ctx.fillRect(70,1150,W-140,70);
      ctx.strokeStyle='#e8eaed';ctx.lineWidth=2;ctx.strokeRect(70,1150,W-140,70)
    }
    ctx.fillStyle='#ea4335';ctx.font='800 20px -apple-system,system-ui,sans-serif';
    ctx.fillText('◆',100,1186);
    ctx.fillStyle='#E8A317';ctx.fillText('◆',128,1186);
    ctx.fillStyle='#F5B301';ctx.fillText('◆',156,1186);
    ctx.fillStyle='#22A06B';ctx.fillText('◆',184,1186);
    ctx.fillStyle='#101828';ctx.font='700 24px -apple-system,system-ui,sans-serif';
    ctx.fillText('小红书 @老王AI瞎bb · GitHub @laowang-ai-xbb',W/2+25,1180);
    ctx.fillStyle='#80868b';ctx.font='600 19px -apple-system,system-ui,sans-serif';
    ctx.fillText('fast.ai 深度学习中文图解版 · 已在 GitHub 开源',W/2+25,1208);
    return cv
  }

  var lastCert={right:0,total:document.querySelectorAll('.quiz').length||19};
  function showCertActions(right,total){
    lastCert={right:right,total:total};
    var bar=$('#certActions');if(bar)bar.hidden=false;
    /* 预生成相册 filePath，使写入调用能留在 click 手势回调第一层 */
    try{precacheCertFilePath(drawCert(right,total),xhsMini())}catch(e){}
    /* 场景化：晒成绩单/评论区打卡是小红书专属能力（发笔记/评论），容器内才露出；
       非小红书场景没有"晒"的通道，只保留保存证书，避免两个按钮都只会下载图 */
    var xs=!!(xhsMini()&&typeof xhsMini().postNote==='function');
    var note=$('#caNote'),com=$('#caComment');
    if(note)note.hidden=!xs;
    if(com)com.hidden=!xs;
  }

  /* 小红书安全规范 JS-MEDIA-001：相册写入调用必须位于 click/tap 手势回调第一层。
     下面只做「画布 -> filePath」的异步预取与浏览器兜底，不含任何相册写入调用。 */
  var _certFp=null;
  function precacheCertFilePath(cv,mini){
    var url=cv.toDataURL('image/png');
    if(mini&&typeof mini.writeTempFile==='function'){
      mini.writeTempFile({data:url},function(r){_certFp=r&&r.filePath?r.filePath:url})
    }else _certFp=url
  }
  function browserSave(cv){
    var a=document.createElement('a');a.href=cv.toDataURL('image/png');a.download='ai-agent-certificate.png';a.click();
    toast('已保存证书（浏览器演示模式）')
  }
  function postCertNote(cv,mini){
    var url=cv.toDataURL('image/png');
    if(mini&&typeof mini.postNote==='function'){
      var send=function(fp){
        mini.postNote({
          title:'我学会了深度学习',
          content:'在《fast.ai 创始人教你深度学习》全书自测拿到 '+lastCert.right+'/'+lastCert.total+'，段位：深度学习入门。零基础图解课，你也来试试。',
          pageType:'photo_publish',
          mediaInfo:{image_resources:[{url:fp||url}]}
        }).then(function(){toast('已为你打开发布页')}).catch(function(){toast('发布未完成，再试试')})
      };
      if(typeof mini.writeTempFile==='function'){
        mini.writeTempFile({data:url},function(r){send(r&&r.filePath?r.filePath:null)})
      }else send(null)
    }else{
      var a=document.createElement('a');a.href=cv.toDataURL('image/png');a.download='ai-agent-certificate.png';a.click();
      toast('浏览器演示模式：已下载证书图')
    }
  }
  function commentCert(cv,mini){
    if(!(mini&&typeof mini.interactionOpenApi==='function')){
      if(!inXHS()){toast('评论区打卡在小红书 App 内可用；证书图已为你下载');
        var a=document.createElement('a');a.href=cv.toDataURL('image/png');a.download='ai-agent-certificate.png';a.click();
        return}
      toast('需要小红书 9.49+ 才能评论打卡');return}
    var url=cv.toDataURL('image/png');
    var send=function(fp){
      mini.interactionOpenApi({
        payload:{
          action:'post_comment',
          content:'我用 '+lastCert.right+'/'+lastCert.total+' 学会深度学习，你也来测测',
          media_bean: fp?[{media_type:'image',cover_image_url:fp}]:undefined,
          miniToolSnapshotInfo: JSON.stringify({page:'scorecard',score:lastCert.right})
        },
        saveToAlbum:false
      }).then(function(r){toast(r&&r.routed?'评论区见！':'未完成打卡')}).catch(function(){toast('打卡未完成，再试试')})
    };
    if(typeof mini.writeTempFile==='function'){
      mini.writeTempFile({data:url},function(r){send(r&&r.filePath?r.filePath:null)})
    }else send(null)
  }

  function bindCert(){
    var note=$('#caNote'),com=$('#caComment'),alb=$('#caAlbum');
    if(!note)return;
    var get=function(){return drawCert(lastCert.right,lastCert.total)};
    note.addEventListener('click',function(){postCertNote(get(),xhsMini())});
    com.addEventListener('click',function(){commentCert(get(),xhsMini())});
    alb.addEventListener('click',function(){
      var mini=xhsMini(),cv=get(),fp;
      if(mini&&typeof mini.saveImageToPhotosAlbum==='function'){
        fp=_certFp||cv.toDataURL('image/png');
        mini.saveImageToPhotosAlbum({filePath:fp}).then(function(){toast('已保存到相册')}).catch(function(){toast('保存失败，请重试')})
      }else browserSave(cv)
    });
  }
  bindCert();

  /* ===== 三卡分享：结课卡/成绩单/满分金卡 ===== */
  var SHARE_COPY={
    finish:{title:'我的结课认证 · 学深度学习',content:'我看完《fast.ai 创始人教你深度学习》全部课程，拿到结课认证！AI 时代，我已超越 98% 的人。零基础图解课，你也来。'},
    score:{title:'我的成绩单 · 学深度学习',content:'《fast.ai 创始人教你深度学习》全书自测成绩出炉！AI 时代，我已超越 99% 的人。你也来测测。'},
    gold:{title:'满分金卡 · 学深度学习',content:'满分 14/14！《fast.ai 创始人教你深度学习》金卡到手，AI 时代，我已超越 99.9% 的人 😎'}
  };
  function wt2(m,url,cb){
    if(m&&typeof m.writeTempFile==='function'){m.writeTempFile({data:url},function(r){cb(r&&r.filePath?r.filePath:null)})}
    else cb(null)
  }
  document.addEventListener('click',function(e){
    var b=e.target.closest?e.target.closest('[data-certshare]'):null;
    if(!b)return;
    var kind=b.getAttribute('data-certshare');
    var total=document.querySelectorAll('.quiz').length||lastCert.total;
    var p=kind==='finish'?{r:total,t:total}:{r:lastCert.right,t:lastCert.total};
    var cv=drawCert(p.r,p.t,kind);
    var m=xhsMini();
    var url=cv.toDataURL('image/png');
    if(m&&typeof m.postNote==='function'){
      wt2(m,url,function(fp){
        m.postNote({title:SHARE_COPY[kind].title,content:SHARE_COPY[kind].content,pageType:'photo_publish',
          mediaInfo:{image_resources:[{url:fp||url}]},
          miniToolSnapshotInfo:JSON.stringify({page:'scorecard',kind:kind})
        }).then(function(){toast('已为你打开发布页')}).catch(function(){toast('分享未完成，再试试')})
      })
    }else{
      /* 非小红书场景：引导保存图片；写入调用在本 click 回调第一层 */
      if(m&&typeof m.saveImageToPhotosAlbum==='function'){
        m.saveImageToPhotosAlbum({filePath:cv.toDataURL('image/png')}).then(function(){toast('已保存到相册')}).catch(function(){toast('保存失败，请重试')})
      }else browserSave(cv)
      toast('分享图已保存到本地，快去发出去吧')
    }
  });
  window.__showCertActions=showCertActions;
})();


/* ===== 小红书容器适配层：版本/Storage/振动/避让（浏览器安全降级）===== */
(function(){
  'use strict';
  var mini = (window.xhs && window.xhs.miniTool) ? window.xhs.miniTool : null;

  /* --- 版本探测（同步优先，异步回退）--- */
  function readBV(lo){
    var env = lo && lo.miniToolEnv;
    return Number(env && env.buildVersion) || 0;
  }
  function clientVersion(bv){ return Math.floor((Number(bv)||0)/1000) }
  var _ver = clientVersion(readBV(window.xhs && window.xhs.launchOptions));
  function versionReady(){ return _ver > 0 }
  if(!versionReady() && mini && typeof mini.getLaunchOptions==='function'){
    try{
      var p = mini.getLaunchOptions();
      if(p && typeof p.then==='function'){
        p.then(function(lo){ _ver=clientVersion(readBV(lo));upgradeStorage() }).catch(function(){})
      }else if(p && typeof p.then!=='function' && p){
        /* 部分实现走回调风格 */
      }
    }catch(e){}
  }
  function atLeast(v){ return versionReady() ? _ver>=v : false }

  /* --- Storage 适配：9.46+ 容器 Storage；低版本/浏览器 localStorage --- */
  var _mem = {};
  function sSet(k,v){
    try{ localStorage.setItem(k, JSON.stringify(v)) }catch(e){}
  }
  function sGet(k){
    try{ var r = localStorage.getItem(k); return r?JSON.parse(r):null }catch(e){ return null }
  }
  var CONTAINER_STORAGE=false,storageUpgrading=false;
  function upgradeStorage(){
    if(window.__cstore||storageUpgrading||!mini||!atLeast(946)||typeof mini.setStorage!=='function'||typeof mini.getStorage!=='function')return;
    storageUpgrading=true;CONTAINER_STORAGE=true;
    window.__cstore={
      get:function(k,cb){
        try{
          mini.getStorage({key:k},function(r){
            var d=null;
            if(r&&typeof r.data==='string'&&r.data){try{d=JSON.parse(r.data)}catch(e){}}
            else if(r&&r.data&&typeof r.data==='object')d=r.data;
            cb(d)
          })
        }catch(e){cb(null)}
      },
      set:function(k,v,cb){
        try{mini.setStorage({key:k,data:JSON.stringify(v)},cb||function(){})}
        catch(e){if(cb)cb(null)}
      }
    };
    /* 进度与收藏各自读取最新本地状态、合并等待期间的写入并回写，两个 key 都完成迁移。 */
    document.dispatchEvent(new CustomEvent('cstore-ready'))
  }
  upgradeStorage();

  /* --- 振动：9.50+ vibrateShort --- */
  window.__buzz = function(kind){
    if(!mini || typeof mini.vibrateShort!=='function') return;
    if(!atLeast(950)) return;
    try{ mini.vibrateShort({type: kind==='heavy'?'heavy':(kind==='light'?'light':'medium')}) }catch(e){}
  };

})();


/* ===== 高分彩蛋（全部课内自测满分金色卡）===== */
(function(){
  'use strict';
  function $(s){return document.querySelector(s)}
  function $$(s){return Array.prototype.slice.call(document.querySelectorAll(s))}
  var TOTAL=$$('.quiz').length||19;
  function goldCard(){
    var host=$('#goldCard');
    if(host)return host;
    var d=document.createElement('div');
    d.id='goldCard';d.className='cert-card gold';d.hidden=true;
    d.innerHTML='<div class="cert-top" aria-hidden="true"></div><div class="cert-body">'+
      '<div class="cert-star" aria-hidden="true">F</div>'+
      '<div class="cert-kicker">PERFECT SCORE · 满分荣耀</div>'+
      '<h3>满分！你已经摸到深度学习的门了 🎓</h3>'+
      '<p class="cert-name">fast.ai 创始人教你深度学习</p>'+
      '<p>'+TOTAL+' 题全对。这份图解课的所有要点，你已经一个不落地收进了脑子里。</p>'+
      '<div class="cert-beat">🏆 AI 时代，你已超越 99.9% 的人</div><br><button type="button" class="cert-share" data-certshare="gold">📤 分享满分卡</button>'+
      '<div class="cert-seal">满分 · 金卡</div></div>';
    var anchor=$('#certActions');
    if(anchor&&anchor.parentElement){anchor.parentElement.insertBefore(d,anchor.nextSibling)}
    else{document.querySelector('.main').appendChild(d)}
    return d
  }
  window.__showGold=function(right,total){
    if(right>=total){
      var c=goldCard();c.hidden=false;
      if(window.__buzz)window.__buzz('heavy');
    }else{
      var c=$('#goldCard');if(c)c.hidden=true;
    }
  };
  var _orig=window.__showCertActions;
  window.__showCertActions=function(right,total){
    if(_orig)_orig(right,total);
    window.__showGold(right,total)
  };
})();


/* ===== 按课收藏 ===== */
(function(){
  'use strict';
  function $(s){return document.querySelector(s)}
  function $$(s){return Array.prototype.slice.call(document.querySelectorAll(s))}
  var KEY='aiagent_tutorial_favs_v1';
  var _mem={},favStorageReady=false,pendingFavs={};
  function normalizeFavs(o){
    var out={};
    if(!o||typeof o!=='object'||Array.isArray(o))return out;
    Object.keys(o).forEach(function(id){
      var sec=/^c\d+$/.test(id)?document.getElementById(id):null;
      if(sec&&sec.classList.contains('lesson')&&typeof o[id]==='string')out[id]=o[id].slice(0,200);
    });
    return out;
  }
  function read(){
    try{var r=localStorage.getItem(KEY);if(r)return normalizeFavs(JSON.parse(r))}catch(e){}
    return normalizeFavs(_mem[KEY]||{});
  }
  function write(o,hydrating){
    favs=normalizeFavs(o);_mem[KEY]=favs;
    if(window.__cstore){window.__cstore.set(KEY,favs)}
    else{try{localStorage.setItem(KEY,JSON.stringify(favs))}catch(e){}}
  }
  function mergeFavs(remote,local){
    var hasRemote=!!(remote&&typeof remote==='object'&&!Array.isArray(remote));
    var out=normalizeFavs(hasRemote?remote:local);
    Object.keys(pendingFavs).forEach(function(id){
      if(pendingFavs[id]===null)delete out[id];else out[id]=pendingFavs[id];
    });
    return out;
  }
  function hydrateFavs(){
    if(!window.__cstore)return;
    window.__cstore.get(KEY,function(remote){
      var merged=mergeFavs(remote,favs);
      write(merged,true);pendingFavs={};favStorageReady=true;
      renderBtns();renderList();
    })
  }
  var favs=read();
  document.addEventListener('cstore-ready',hydrateFavs);
  if(window.__cstore)hydrateFavs();

  function lessonOf(sec){return sec.closest('.lesson')}
  function labelOf(sec){
    var num=sec.querySelector('.lesson-num');
    var h=sec.querySelector('h2');
    return (num?num.textContent.trim():'')+' '+(h?h.childNodes[0].textContent.trim().slice(0,18):'')
  }
  function renderBtns(){
    $$('.lesson[id]').forEach(function(sec){
      if(!/^c\d+$/.test(sec.id))return;
      var head=sec.querySelector('.lesson-head');
      if(!head)return;
      var id=sec.id;
      var b=head.querySelector('.fav-btn');
      var on=!!favs[id];
      if(!b){
        b=document.createElement('button');
        b.type='button';b.dataset.lid=id;
        b.setAttribute('aria-label','收藏本课');
        b.addEventListener('click',function(){
          if(favs[id]){delete favs[id]}else{favs[id]=labelOf(sec)}
          if(!favStorageReady)pendingFavs[id]=favs[id]||null;
          write(favs);renderBtns();renderList();
          if(window.__buzz)window.__buzz(favs[id]?'medium':'light');
        });
        /* 收藏按钮放进头部操作列（收藏在上，分享在下） */
        var act=head.querySelector('.head-actions');
        if(!act){act=document.createElement('div');act.className='head-actions';head.appendChild(act)}
        act.insertBefore(b,act.firstChild);
      }
      var wanted='fav-btn'+(on?' on':'');
      if(b.className!==wanted){b.className=wanted}
      var htmlFv='<span class="fv">'+(on?'♥':'♡')+'</span>'+(on?'已收藏':'收藏');
      if(b.innerHTML!==htmlFv){b.innerHTML=htmlFv}
    })
  }
  function sortedFavIds(){
    return Object.keys(favs).sort(function(a,b){return parseInt(a.slice(1),10)-parseInt(b.slice(1),10)});
  }
  function appendFavLinks(host,ids){
    ids.forEach(function(id){
      var a=document.createElement('a');
      a.href='#'+id;a.textContent=favs[id]||id;host.appendChild(a);
    })
  }
  function renderList(){
    var ids=sortedFavIds(),host=$('#favList');
    if(host){
      host.textContent='';
      var h=document.createElement('h5');h.textContent='我的收藏'+(ids.length?'（'+ids.length+'）':'');host.appendChild(h);
      if(!ids.length){
        var empty=document.createElement('a');empty.style.color='var(--faint)';
        empty.textContent='还没有收藏，学习时点「♡ 收藏」把课存进来';host.appendChild(empty);
      }else appendFavLinks(host,ids);
    }
    /* 首页收藏面板（章节测试前）同步；持久化标题只作为纯文本进入 DOM。 */
    var panel=$('#favPanelList'),title=$('#favPanelTitle');
    if(panel){
      panel.textContent='';
      if(title){
        title.textContent='⭐ 我的收藏'+(ids.length?'（'+ids.length+'）':'');
        if(window.__lessonName){
          var hint=document.createElement('span');
          hint.style.cssText='font-weight:700;font-size:.68rem;color:var(--faint)';
          hint.textContent=' 点击直达课程';title.appendChild(hint);
        }
      }
      if(!ids.length){
        var blank=document.createElement('span');blank.className='fav-empty';
        blank.textContent='还没有收藏。在学习中点课程标题旁的「♡ 收藏」，就能把课存到这里。';panel.appendChild(blank);
      }else appendFavLinks(panel,ids);
    }
  }
  document.addEventListener('click',function(e){
    var a=e.target.closest?e.target.closest('#favList a'):null;
    if(a){var sb=$('.sidebar');if(sb)sb.classList.remove('open')}
  });
  function init(){
    var sb=$('.sidebar nav');
    if(sb&&!$('#favList')){
      var d=document.createElement('div');d.className='fav-list';d.id='favList';
      /* 收藏列表放目录标题正下方（原在侧栏最底部） */
      sb.parentElement.insertBefore(d,sb);
    }
    renderBtns();renderList();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);
  else init();
  window.addEventListener('load',function(){if(!$('#favList'))init()});
})();


/* ===== 互动模拟器 ×3（判定规则全部来自原文）===== */
(function(){
  'use strict';
  function $(s){return document.querySelector(s)}
  function $$(s){return Array.prototype.slice.call(document.querySelectorAll(s))}
  function buzz(k){if(window.__buzz)window.__buzz(k)}

  /* --- 模拟器 1：模型 vs 代码（原文 §1：确定的归代码，模糊的归模型）--- */
  var S1=[
    {t:'算一笔订单的总金额', ok:'code', why:'金额必须分毫不差，代码算 100 万次都一样'},
    {t:'理解用户想干什么', ok:'model', why:'人类意图是模糊的，正是模型擅长的'},
    {t:'从工单里提取关键信息', ok:'model', why:'文本千变万化，需要模型的理解力'},
    {t:'校验密码格式是否合规', ok:'code', why:'规则写死，代码检查是确定的'},
    {t:'把钱从 A 账户转到 B 账户', ok:'code', why:'动钱的副作用必须由代码精确执行，不能让模型自由发挥'},
    {t:'判断客服留言的语气是否焦急', ok:'model', why:'语气判断是语义理解，没有唯一正确答案'}
  ];
  function initS1(){
    var host=$('#sim1Items');if(!host)return;
    var pool=S1.map(function(x,i){return x});
    var order=pool.map(function(x,i){return i});
    order.sort(function(){return Math.random()-.5});
    host.innerHTML='';
    order.forEach(function(idx){
      var it=S1[idx];
      var b=document.createElement('button');
      b.type='button';b.className='sim-item';b.textContent=it.t;
      b.addEventListener('click',function(){
        if(b.disabled)return;
        var pick=(this===null)?'':'';
        b.disabled=true;
        var to=$('#sim1'+(it.ok==='code'?'Code':'Model'));
        if(to)to.appendChild(b);
        /* 判定：点它时就已经分筐——这里改为点任务后弹两个选择 */
      });
      var wrap=document.createElement('div');
      b.addEventListener('click',function handler(e){});
      host.appendChild(b);
    });
    /* 改为点任务后选筐 */
    $$('#sim1Items .sim-item').forEach(function(b,i){
      b.addEventListener('click',function(){
        if(b.disabled)return;
        var idx=Number(b.getAttribute('data-i'));
        var it=S1[idx];
        var pick=prompt2(it.ok);
        function prompt2(){return null}
        /* 简化：按钮自带两个小按钮 */
      });
    });
    /* 简化交互：每个任务点开后出现「代码」「模型」二选一 */
    host.innerHTML='';
    order.forEach(function(idx){
      var it=S1[idx];
      var row=document.createElement('div');
      row.style.cssText='display:flex;flex-wrap:wrap;align-items:center;gap:8px';
      var b=document.createElement('button');
      b.type='button';b.className='sim-item';b.textContent=it.t;b.setAttribute('data-i',idx);
      var bc=document.createElement('button');
      bc.type='button';bc.className='sim-item';bc.textContent='→ 代码';
      var bm=document.createElement('button');
      bm.type='button';bm.className='sim-item';bm.textContent='→ 模型';
      bc.style.display='none';bm.style.display='none';
      b.addEventListener('click',function(){bc.style.display='';bm.style.display=''});
      function answer(which){
        if(bc.disabled)return;
        bc.disabled=true;bm.disabled=true;b.disabled=true;
        var ok=which===it.ok;
        var target=which==='code'?bc:bm;
        target.classList.add(ok?'right':'wrong');
        var note=$('#sim1Note');
        if(note)note.innerHTML=(ok?'✅ ':'❌ ')+it.t+'：'+it.why+(ok?'':'<br>原文原则：确定的事交给代码，模糊的事交给模型。');
        buzz(ok?'light':'medium');
      }
      bc.addEventListener('click',function(){answer('code')});
      bm.addEventListener('click',function(){answer('model')});
      row.appendChild(b);row.appendChild(bc);row.appendChild(bm);
      host.appendChild(row);
    })
  }

  /* --- 模拟器 2：扇出并行（原文 §5：独立步骤并行跑）--- */
  function initS2(){
    var seq=$('#sim2Seq'),par=$('#sim2Par');
    if(!seq)return;
    var bars=['#sim2A','#sim2B','#sim2C'].map(function(x){return $(x)});
    function reset(){bars.forEach(function(b){b.style.transition='none';b.style.width='0'});void document.body.offsetWidth;bars.forEach(function(b){b.style.transition='width .5s'})}
    function runSequential(){
      reset();
      bars.forEach(function(b,i){setTimeout(function(){b.style.width='100%'},i*1000)});
      var n=$('#sim2Note');
      if(n)n.innerHTML='⏱ 串行：3 秒。每个查询等上一个做完才开始——慢。';
    }
    function runParallel(){
      reset();
      bars.forEach(function(b){setTimeout(function(){b.style.width='100%'},50)});
      var n=$('#sim2Note');
      if(n)n.innerHTML='⚡ 扇出并行：1 秒。三个独立查询同时跑——快 3 倍，结果不变。';
    }
    seq.addEventListener('click',function(){runSequential();buzz('light')});
    par.addEventListener('click',function(){runParallel();buzz('light')});
  }

  /* --- 模拟器 3：循环预算（原文 §6：预算/上限/可衡量目标）--- */
  function initS3(){
    var go=$('#sim3Go'),brake=$('#sim3Brake');
    if(!go)return;
    var n=0,cost=0,tm=null,braked=false;
    function paint(){
      var nn=$('#sim3N'),cc=$('#sim3Cost');
      if(nn)nn.textContent=n;
      if(cc){cc.textContent='¥'+cost.toFixed(2);cc.classList.toggle('ok',braked)}
    }
    function tick(){
      if(braked)return;
      n++;cost+=3.5;paint();
      tm=setTimeout(tick,700);
      var note=$('#sim3Note');
      if(note&&n>=8)note.innerHTML='🔥 还在烧钱！没装刹车的循环不会自己停。点「装上预算刹车」救它。';
    }
    go.addEventListener('click',function(){
      if(tm)clearTimeout(tm);
      n=0;cost=0;braked=false;paint();
      var b=$('#sim3Brake');if(b)b.disabled=false;
      tm=setTimeout(tick,700);
      var note=$('#sim3Note');
      if(note)note.innerHTML='循环跑起来了，每轮 ¥3.50……它不会自己停，因为没人给它设上限。';
      buzz('medium')
    });
    brake.addEventListener('click',function(){
      braked=true;if(tm)clearTimeout(tm);paint();
      var b=$('#sim3Brake');if(b)b.disabled=true;
      var note=$('#sim3Note');
      if(note)note.innerHTML='🛑 已停：成本上限 ¥20 触发，第 '+(Math.ceil(20/3.5))+' 轮刹车。原文：每个循环都要有预算、最大迭代次数和可客观检查的成功条件。';
      buzz('light')
    });
    brake.disabled=true;
  }

  function init(){initS1();initS2();initS3()}
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);
  else init();
})();

/* ===== 术语链接交互：点击 → 泡泡显示术语卡解释 ===== */
(function(){
  'use strict';
  var TERMS={"深度学习":{"en":"Deep Learning","df":"让电脑从例子里学会本事的方法。"},"fast.ai":{"en":"fast.ai","df":"免费教深度学习、出品 fastai 软件库的机构。"},"迁移学习":{"en":"Transfer Learning","df":"借预训练模型的能力，只微调自己任务的部分。"},"预训练模型":{"en":"Pretrained Model","df":"已在海量数据训好、可复用的模型。"},"DataLoaders":{"en":"DataLoaders","df":"把数据分批打包送进模型的搬运工。"},"微调":{"en":"Fine-tuning","df":"在大模型基础上用自己的数据做小幅调整。"},"数据增强":{"en":"Data Augmentation","df":"训练时随机变换图片，防止死记硬背。"},"混淆矩阵":{"en":"Confusion Matrix","df":"看清谁被认成谁的一张表。"},"top losses":{"en":"Top Losses","df":"损失最大的样本，通常错得最离谱。"},"损失函数":{"en":"Loss Function","df":"给模型错误打分的尺子。"},"均方误差":{"en":"MSE","df":"猜的值与真值差的平方的平均。"},"梯度":{"en":"Gradient","df":"参数该往哪个方向调的方向指示。"},"梯度下降":{"en":"Gradient Descent","df":"朝损失变小的方向反复微调参数。"},"学习率":{"en":"Learning Rate","df":"每次调参数迈的步子大小。"},"反向传播":{"en":"Backpropagation","df":"高效计算每层梯度的算法。"},"ReLU":{"en":"Rectified Linear Unit","df":"负数变0、正数不变的简单激活函数。"},"激活函数":{"en":"Activation","df":"给网络加入非线性的函数。"},"拟合":{"en":"Fitting","df":"调参数让函数曲线贴合数据。"},"过拟合":{"en":"Overfitting","df":"死记训练数据，遇到新数据就拉胯。"},"欠拟合":{"en":"Underfitting","df":"模型太简单，连训练数据都学不好。"},"权重衰减":{"en":"Weight Decay","df":"惩罚过大参数、防止过拟合的手段。"},"正则化":{"en":"Regularization","df":"防止过拟合、提升泛化的方法。"},"校验集":{"en":"Validation Set","df":"调参时用来检验效果的一小部分数据。"},"测试集":{"en":"Test Set","df":"最终评估用的、从没见过的数据。"},"张量":{"en":"Tensor","df":"可有多维的数字表，数据通用格式。"},"矩阵乘法":{"en":"Matrix Multiplication","df":"一次算完一大批乘加的核心运算。"},"广播":{"en":"Broadcasting","df":"小张量自动对齐大张量做运算。"},"归一化":{"en":"Normalization","df":"把各列数值调到相近范围。"},"众数":{"en":"Mode","df":"一列里出现次数最多的值。"},"隐藏层":{"en":"Hidden Layer","df":"输入输出之间的中间层。"},"参数 / 权重":{"en":"Parameters / Weights","df":"模型里可被训练调整的数字。"},"决策树":{"en":"Decision Tree","df":"用一连串是/否问题判断的树形流程图。"},"随机森林":{"en":"Random Forest","df":"很多棵不同决策树一起投票。"},"bagging":{"en":"Bagging","df":"多模型各自看部分数据再综合的方法。"},"特征重要性":{"en":"Feature Importance","df":"衡量每列对预测贡献多大的指标。"},"基尼":{"en":"Gini","df":"衡量决策树某次切分好坏的指标。"},"协作过滤":{"en":"Collaborative Filtering","df":"用相似用户的喜好做推荐。"},"潜因子":{"en":"Latent Factors","df":"隐藏的、描述用户口味/电影特点的数字。"},"Embedding":{"en":"Embedding","df":"按编号查表得到一个数字向量。"},"点积":{"en":"Dot Product","df":"向量对应相乘求和，衡量方向是否一致。"},"偏差":{"en":"Bias","df":"加给用户/物品的调整值，如有人爱打高分。"},"PCA":{"en":"Principal Component Analysis","df":"把高维数据压到低维以便可视化。"},"卷积":{"en":"Convolution","df":"用小滤镜扫过图片提取特征。"},"滤镜 / 卷积核":{"en":"Filter / Kernel","df":"在图片上滑动找边缘的小数字格子。"},"池化":{"en":"Pooling","df":"缩小特征图、减少计算量。"},"Dropout":{"en":"Dropout","df":"随机丢弃神经元防过拟合。"},"CNN":{"en":"Convolutional Neural Network","df":"用卷积处理图像的神经网络。"},"NLP":{"en":"Natural Language Processing","df":"让电脑处理理解人类语言。"},"词嵌入":{"en":"Word Embedding","df":"把词变成意思相近则相近的向量。"},"Transformer":{"en":"Transformer","df":"现代 NLP 主流架构，如 BERT。"},"Hugging Face":{"en":"Hugging Face","df":"提供大量预训练模型和工具的平台。"},"Gradio":{"en":"Gradio","df":"几行代码为模型做网页界面的工具。"},"HF Spaces":{"en":"Hugging Face Spaces","df":"免费托管 AI 网页应用的地方。"},"部署":{"en":"Deployment","df":"把模型放到网上让别人能用。"},"数据偏见":{"en":"Data Bias","df":"数据里的不公平被模型学走放大。"},"数据伦理":{"en":"Data Ethics","df":"思考 AI 该不该做、对谁好的学问。"},"数据最小化":{"en":"Data Minimization","df":"只收集真正需要的数据。"},"自上而下":{"en":"Top-down","df":"先做完整东西再挖原理的学习法。"}};
  var pop=null, cur=null;
  function ensurePop(){
    if(pop)return pop;
    pop=document.createElement('div');pop.className='term-pop';pop.id='termPop';
    document.body.appendChild(pop);return pop;
  }
  function closePop(){
    if(pop){pop.classList.remove('show');cur=null}
    document.removeEventListener('click',onDoc,false);
  }
  function onDoc(e){
    var tg=e.target;
    if(cur&&(cur.contains(tg)||(pop&&pop.contains(tg))))return;
    closePop();
  }
  document.addEventListener('click',function(e){
    var t=e.target.closest?e.target.closest('.term-link'):null;
    if(!t)return;
    /* 仅课程正文（课节内、非试题区）弹出解释；术语速查表与测试题不加此能力 */
    var sec=t.closest('section.lesson');
    if(!sec||!/^c\d+$/.test(sec.id||''))return;
    if(t.closest('.quiz'))return;
    e.preventDefault();
    var term=t.getAttribute('data-term');
    var d=TERMS[term];
    if(!d)return;
    if(cur===t){closePop();return}
    closePop();
    cur=t;
    var p=ensurePop();
    p.innerHTML='<div class="tp-nm">'+term+(d.en?'<span class="en">'+d.en+'</span>':'')+'</div>'+
      '<div class="tp-df"><b>'+d.df+'</b></div>'+
      '<a href="#gloss">查看完整术语速查表 →</a>';
    var r=t.getBoundingClientRect();
    p.classList.add('show');
    var pw=p.offsetWidth, ph=p.offsetHeight;
    var left=Math.max(10,Math.min(window.innerWidth-pw-10,r.left+r.width/2-pw/2));
    var top=r.top-ph-10;
    if(top<70)top=r.bottom+10;
    p.style.left=left+'px';
    p.style.top=top+'px';
    setTimeout(function(){document.addEventListener('click',onDoc)},0);
  });
  window.addEventListener('scroll',function(){if(cur)closePop()},{passive:true});
})();


var QUIZ_BANK={"board1":{"chapters":[0,1,2,3,4],"items":[{"q":"fast.ai 这门课最反对下面哪种说法？","o":["零基础也能跟着学","必须先学完大学数学才能开始","免费资源就能训练模型","先做出东西再懂原理也行"],"a":1,"e":"✓ 课程反复强调：高中数学就够，用到什么教什么，不必先学完大学数学。","s":"课程自测"},{"q":"为什么只用几十张照片也能训出可用的图像分类器？","o":["因为电脑会变魔术","因为图片会自动变多到几百万张","因为用了迁移学习，借了预训练模型的基本功","因为不需要数据"],"a":2,"e":"✓ 迁移学习把大模型已学会的看图能力搬过来，你只需少量数据做微调。","s":"课程自测"},{"q":"下面哪个是「数据增强」的作用？","o":["随机裁剪翻转，防止模型死记硬背","把图片压缩得更小","删除所有坏图","把模型发布到网上"],"a":0,"e":"✓ 数据增强在训练时随机变换图片，让模型更健壮、不死记。","s":"课程自测"},{"q":"训练完模型，发现某类动物总被认错，课程建议第一步做什么？","o":["立刻换一个更复杂的模型","增加一百倍数据","放弃这个项目","去看错得最离谱的图片和混淆矩阵，先查数据"],"a":3,"e":"✓ 先看错误、查数据（坏图/错标签），数据问题常比模型问题更值得先修。","s":"课程自测"},{"q":"一个训练好的模型文件里，主要存了什么？","o":["只有图片","架构和调好的参数（权重）","电脑的操作系统","一堆网页"],"a":1,"e":"✓ 模型 = 架构 + 参数；参数（权重）就是训练学到的知识。","s":"课程自测"},{"q":"fast.ai 课程的核心教学理念是？","o":["自上而下，先做完整的东西再挖原理","自下而上，先学公式","只讲理论不做项目","只教数学"],"a":0,"e":"原文：We go \"top down\": start with complete useful solutions to real world problems, and gradually work down to the basic foundations。","s":"Teaching philosophy"},{"q":"课程说学这门课需要什么数学基础？","o":["必须学完大学数学","完全不需要数学","必须会微积分","高中数学就够，用到再教"],"a":3,"e":"原文：You don't need any university math either — we'll teach you the calculus and linear algebra you need during the course。","s":"Is this course for me"},{"q":"下面哪个不是课程要打破的「 myths（误区）」？","o":["需要大量数学","需要会写程序","需要大量数据","需要昂贵电脑"],"a":1,"e":"原文破除的三条：Lots of math / Lots of data / Lots of expensive computers；但有一年编程经验是先修要求。","s":"Myths"},{"q":"第 1 课能在几分钟内训出可用模型，主要靠什么？","o":["迁移学习（预训练模型微调）","从零训练大模型","买了一台超算","手动写规则"],"a":0,"e":"原文：transfer learning — 借已在大数据上训好的模型，只微调最后部分。","s":"Lesson 1"},{"q":"DataLoaders 的作用是什么？","o":["存模型的参数","画图表","发布网页","把数据分批打包送进模型"],"a":3,"e":"原文：DataLoaders 负责组织数据、分批、并行加载。","s":"Lesson 1"},{"q":"迁移学习里通常替换或微调模型的哪部分？","o":["最前面的输入层","最后的输出/分类层","所有层都从零训","只改文件名"],"a":1,"e":"原文：换掉最后的输出层，用自己的数据微调。","s":"Lesson 1 / 8"},{"q":"ImageNet 数据集在课程里常被用来做什么？","o":["做天气预报","存文字","训练预训练模型","当数据库"],"a":2,"e":"原文：预训练模型常在 ImageNet（约 140 万张图）上训练。","s":"Lesson 8"},{"q":"fastai 的课程视频总时长（Part 1）大约是怎样的？","o":["1 节课 10 分钟","100 节课","没有视频","9 节课、每节约 90 分钟"],"a":3,"e":"原文：There are 9 lessons, and each lesson is around 90 minutes long。","s":"Welcome"},{"q":"课程配套的教材《Deep Learning for Coders》如何获取？","o":["只能买纸质书","可免费在线读 notebook 版","完全不公开","只有视频"],"a":1,"e":"原文：the book is freely available online，全书以 Jupyter Notebook 形式公开。","s":"Welcome"},{"q":"训练模型前对图片做 RandomResizedCrop + aug_transforms 的主要目的是？","o":["让图片文件变小","删除坏图","即时变换增加多样性，防止模型死记硬背","给图片加水印"],"a":2,"e":"原文：resize + aug_transforms 一起用，数据即时变换不复制，增强泛化。","s":"Lesson 2"},{"q":"课程用哪个工具批量搜图、并强调比 Bing 更适合？","o":["ggd","Word","Excel","Photoshop"],"a":0,"e":"原文：Why use ggd rather than bing for searching and downloading images?","s":"Lesson 2"},{"q":"混淆矩阵主要能告诉你什么？","o":["模型的运行速度","哪两类最容易被互相认错","电脑的温度","图片的分辨率"],"a":1,"e":"原文：Confusion matrix shows where the model gets wrong the most。","s":"Lesson 2"},{"q":"plot_top_losses 找出的图片有什么特点？","o":["文件最大的","最早创建的","模型最自信却猜得最错的","颜色最鲜艳的"],"a":2,"e":"原文：plot_top_losses 给出 loss 最高的图，常是自信而错的样本。","s":"Lesson 2"},{"q":"Gradio 在课程里的角色是？","o":["几行代码为模型做网页界面","训练模型","清洗数据","存参数"],"a":0,"e":"原文：A Gradio + Hugging Face tutorial；用 Gradio 做界面。","s":"Lesson 2"}]},"board2":{"chapters":[5,6,7,8,9],"items":[{"q":"关于梯度，下面哪种说法正确？","o":["必须自己手推微积分公式","梯度越大模型越好","PyTorch 会自动算梯度，我们直接用","梯度和参数无关"],"a":2,"e":"✓ 框架会自动求导（autograd），使用者不必自己推公式。","s":"课程自测"},{"q":"GPU 为什么特别适合训练神经网络？","o":["因为它擅长并行做海量矩阵乘法","因为它更便宜","因为它屏幕更大","因为它不用电"],"a":0,"e":"✓ GPU 有海量核心，能同时做大量乘加运算，正好是矩阵乘法的形状。","s":"课程自测"},{"q":"课程建议「从零手写模型」的主要目的是什么？","o":["以后都手写，不用框架","让模型更快","省电","理解框架背后的原理，调参不瞎蒙"],"a":3,"e":"✓ 手写一遍是为了搞懂原理；实际干活仍然用 fastai 等框架。","s":"课程自测"},{"q":"按 fast.ai 的经验法则，处理 Excel 那样的表格数据优先用什么？","o":["一定要用深度学习","只能用神经网络","先用随机森林","不能用计算机"],"a":2,"e":"✓ 表格数据上随机森林往往更好用、更快，还能给出特征重要性。","s":"课程自测"},{"q":"Embedding 本质上是什么？","o":["在一张数字表里按编号查一行向量","一种复杂的加密","一种图片格式","一种数据库语言"],"a":0,"e":"✓ Embedding 就是查表：每个对象对应表里的一行数字向量。","s":"课程自测"},{"q":"一个训练好的模型文件里主要存着什么？","o":["只有架构","只有数据","架构 + 参数（权重）","只有代码"],"a":2,"e":"原文：What's in the model — 存架构和参数两样东西。","s":"Lesson 3"},{"q":"损失函数（loss）的作用是什么？","o":["衡量模型猜得多离谱，训练要把降它","给电脑加速","存图片","画界面"],"a":0,"e":"原文：Loss 衡量性能，梯度下降要最小化它。","s":"Lesson 3"},{"q":"关于梯度，课程强调的重要事实是？","o":["必须手写微积分推导","梯度永远为正","梯度和参数无关","PyTorch 会自动算梯度（autograd）"],"a":3,"e":"原文：Does pytorch do derivative or calc slope/gradient for us? — 是的，自动。","s":"Lesson 3"},{"q":"学习率太大最可能发生什么？","o":["训练飞快收敛","步子太大来回震荡、到不了最低点","模型自动变准","显存变大"],"a":1,"e":"原文：What would happen if your learning rate is too big? — 震荡/发散。","s":"Lesson 3"},{"q":"ReLU（修正线性函数）的大白话描述是？","o":["负数变0、正数不变的简单函数","一种复杂的曲线","一种 optimizer","一种图片格式"],"a":0,"e":"原文：rectified linear function；简单到能靠叠加造出极复杂函数。","s":"Lesson 3"},{"q":"课程用「两个圆圈拼出猫头鹰」想说明什么？","o":["画动物很难","圆的面积公式","猫头鹰很罕见","简单函数叠加能表达复杂东西"],"a":3,"e":"原文：2 circles to an owl — 把基础思想缝在一起的精妙总结。","s":"Lesson 3"},{"q":"张量（Tensor）的本质是什么？","o":["一种图片","可有多维的数字表","一种网页","一种模型"],"a":1,"e":"原文：Tensor 是 PyTorch 要求的数据格式，多维数组。","s":"Lesson 5"},{"q":"广播（broadcasting）解决什么问题？","o":["让图片更清晰","加快下载","小矩阵自动对齐大矩阵做运算，免写循环","压缩文件"],"a":2,"e":"原文：Broadcasting — 矩阵和向量相乘的便利机制，代码短、底层C优化。","s":"Lesson 5"},{"q":"归一化（normalization）为什么重要？","o":["让每列数值范围接近，避免某列带偏模型","让图片变好看","删除重复数据","增加数据量"],"a":0,"e":"原文：Why make every data column the same range — 防大值列主导。","s":"Lesson 5"},{"q":"决策树最讨人喜欢的一点是？","o":["必须归一化","只能处理图片","训练很慢","几乎不需要预处理（虚拟变量/log/归一化都不用）"],"a":3,"e":"原文：decision tree frees you from dummy variables, taking log, outliers, long tail。","s":"Lesson 6"},{"q":"随机森林（random forest）的本质是？","o":["一棵很深的树","一种神经网络","很多棵不同的决策树投票/平均","一种图片增强"],"a":2,"e":"原文：bagging 很多决策树 = random forest。","s":"Lesson 6"},{"q":"特征重要性（feature importance）能告诉你什么？","o":["每列数据对预测有多重要","树的高度","图片的尺寸","学习率大小"],"a":0,"e":"原文：feature-important（Jeremy 最爱）能显示哪些列重要。","s":"Lesson 6"},{"q":"按 fast.ai 经验法则，图像类任务通常优先用什么？","o":["随机森林","决策树","线性回归","深度学习模型"],"a":3,"e":"原文：computer vision problem uses deep learning models, random forest for tabular。","s":"Lesson 6"},{"q":"协作过滤（collaborative filtering）的核心思想是？","o":["只看图片颜色","物以类聚：相似用户喜欢的东西互相推荐","按文件大小排序","随机推荐"],"a":1,"e":"原文：if A and B like the same things and A likes more, B likely likes those too。","s":"Lesson 7"}]},"board3":{"chapters":[10,11,12,13],"items":[{"q":"CNN 的第一层卷积通常学到的是什么？","o":["完整的猫脸","电影推荐","文字含义","边缘、线条这类简单图案"],"a":3,"e":"✓ 浅层学简单的边缘和线条，越深才组合出复杂物体。","s":"课程自测"},{"q":"电脑处理文字的第一步通常是什么？","o":["直接读懂文字意思","把文字转成数字（分词、编号、词嵌入）","把文字打印出来","把文字变图片"],"a":1,"e":"✓ 电脑只认数字，先要把文字转成向量表示。","s":"课程自测"},{"q":"一个招聘 AI 学会了歧视女性，最可能的原因是什么？","o":["AI 天生重男轻女","电脑配置太低","训练数据里的历史记录本身有偏见","代码写错了颜色"],"a":2,"e":"✓ AI 复现了数据里的偏见；数据有问题，输出就有问题。","s":"课程自测"},{"q":"本教程反复强调的三条心法中，不包括下面哪条？","o":["必须先造出自己的芯片","先跑通再搞懂","先看数据再改模型","迁移学习是默认起点"],"a":0,"e":"✓ 三条心法是：自上而下、错误分析优先、迁移学习起步；和造芯片无关。","s":"课程自测"},{"q":"Embedding（嵌入）本质上是什么？","o":["一种加密","在表里按编号查一行向量","一种图片格式","一种数据库"],"a":1,"e":"原文：embeddings = look up something in an array。","s":"Lesson 7 / 8"},{"q":"两个向量做点积（dot product）在协同过滤里表示什么？","o":["文件大小","图片亮度","用户口味和电影特点有多匹配","训练时间"],"a":2,"e":"原文：点积/矩阵乘法算用户-latent factors 与电影-latent factors 的匹配度。","s":"Lesson 7"},{"q":"权重衰减（weight decay）主要用于解决什么问题？","o":["欠拟合","显存不足","下载慢","过拟合"],"a":3,"e":"原文：weight decay 帮助解决 overfitting。","s":"Lesson 7"},{"q":"PCA 在课程里被用来做什么？","o":["训练模型","把高维 Embedding 压到2-3维以便可视化","存图片","加速下载"],"a":1,"e":"原文：shrink 50 latent factors into 3 with pca，再画二维图。","s":"Lesson 8"},{"q":"卷积（convolution）里滤镜/filter 的作用是？","o":["压缩文件","存文本","在图上滑动，提取边缘等特征","画柱状图"],"a":2,"e":"原文：A filter 检测水平和垂直边缘；filter/kernel 大小如 3x3。","s":"Lesson 8"},{"q":"CNN 里越深的层通常学到什么？","o":["越复杂的整体概念","越简单的边缘","随机的东西","只学颜色"],"a":0,"e":"原文：从边缘→形状→部件→整体，层层抽象。","s":"Lesson 8"},{"q":"dropout 技术的主要作用是？","o":["提高分辨率","加快推理","随机丢弃神经元防过拟合","增加数据"],"a":2,"e":"原文：dropout — 防止过拟合，可理解为对激活值做数据增强。","s":"Lesson 8"},{"q":"NLP 里把词变成向量的技术叫什么？","o":["词嵌入 / Embedding","卷积","池化","增强"],"a":0,"e":"原文：apply embedding matrix into NLP model；word embeddings。","s":"Lesson 8"},{"q":"现代 NLP 的主流架构是什么？","o":["决策树","随机森林","K-means","Transformer"],"a":3,"e":"原文：Transformers 库、transformers models（BERT 等）。","s":"Lesson 4"},{"q":"Hugging Face Transformers 库在课程里用于？","o":["训练显卡驱动","调用预训练 NLP 模型做分类、相似度等","管理数据库","做表格"],"a":1,"e":"原文：用 transformers 库做 document classification、phrase similarity。","s":"Lesson 4"},{"q":"课程 Bonus 课（数据伦理）强调 AI 会怎样？","o":["忠实复制并放大数据里的偏见","自动保证公平","拒绝所有数据","只处理数字"],"a":0,"e":"原文：data ethics — 数据里的偏见会被模型学到并放大。","s":"Lesson 8a"},{"q":"课程里给出的「三件最重要心法」不包括哪条？","o":["先跑通再搞懂","先看数据再改模型","迁移学习是默认起点","必须先自己造芯片"],"a":3,"e":"原文：top-down、error analysis、transfer learning 三大思想。","s":"Wrap-up"}]},"board4":{"chapters":[],"items":[{"q":"fast.ai 课程的核心教学理念是？","o":["自上而下，先做完整的东西再挖原理","自下而上，先学公式","只讲理论不做项目","只教数学"],"a":0,"e":"原文：We go \"top down\": start with complete useful solutions to real world problems, and gradually work down to the basic foundations。","s":"Teaching philosophy"},{"q":"课程说学这门课需要什么数学基础？","o":["必须学完大学数学","完全不需要数学","必须会微积分","高中数学就够，用到再教"],"a":3,"e":"原文：You don't need any university math either — we'll teach you the calculus and linear algebra you need during the course。","s":"Is this course for me"},{"q":"下面哪个不是课程要打破的「 myths（误区）」？","o":["需要大量数学","需要会写程序","需要大量数据","需要昂贵电脑"],"a":1,"e":"原文破除的三条：Lots of math / Lots of data / Lots of expensive computers；但有一年编程经验是先修要求。","s":"Myths"},{"q":"第 1 课能在几分钟内训出可用模型，主要靠什么？","o":["迁移学习（预训练模型微调）","从零训练大模型","买了一台超算","手动写规则"],"a":0,"e":"原文：transfer learning — 借已在大数据上训好的模型，只微调最后部分。","s":"Lesson 1"},{"q":"DataLoaders 的作用是什么？","o":["存模型的参数","画图表","发布网页","把数据分批打包送进模型"],"a":3,"e":"原文：DataLoaders 负责组织数据、分批、并行加载。","s":"Lesson 1"},{"q":"一个训练好的模型文件里主要存着什么？","o":["只有架构","只有数据","架构 + 参数（权重）","只有代码"],"a":2,"e":"原文：What's in the model — 存架构和参数两样东西。","s":"Lesson 3"},{"q":"损失函数（loss）的作用是什么？","o":["衡量模型猜得多离谱，训练要把降它","给电脑加速","存图片","画界面"],"a":0,"e":"原文：Loss 衡量性能，梯度下降要最小化它。","s":"Lesson 3"},{"q":"关于梯度，课程强调的重要事实是？","o":["必须手写微积分推导","梯度永远为正","梯度和参数无关","PyTorch 会自动算梯度（autograd）"],"a":3,"e":"原文：Does pytorch do derivative or calc slope/gradient for us? — 是的，自动。","s":"Lesson 3"},{"q":"学习率太大最可能发生什么？","o":["训练飞快收敛","步子太大来回震荡、到不了最低点","模型自动变准","显存变大"],"a":1,"e":"原文：What would happen if your learning rate is too big? — 震荡/发散。","s":"Lesson 3"},{"q":"ReLU（修正线性函数）的大白话描述是？","o":["负数变0、正数不变的简单函数","一种复杂的曲线","一种 optimizer","一种图片格式"],"a":0,"e":"原文：rectified linear function；简单到能靠叠加造出极复杂函数。","s":"Lesson 3"},{"q":"课程用「两个圆圈拼出猫头鹰」想说明什么？","o":["画动物很难","圆的面积公式","猫头鹰很罕见","简单函数叠加能表达复杂东西"],"a":3,"e":"原文：2 circles to an owl — 把基础思想缝在一起的精妙总结。","s":"Lesson 3"},{"q":"Embedding（嵌入）本质上是什么？","o":["一种加密","在表里按编号查一行向量","一种图片格式","一种数据库"],"a":1,"e":"原文：embeddings = look up something in an array。","s":"Lesson 7 / 8"},{"q":"两个向量做点积（dot product）在协同过滤里表示什么？","o":["文件大小","图片亮度","用户口味和电影特点有多匹配","训练时间"],"a":2,"e":"原文：点积/矩阵乘法算用户-latent factors 与电影-latent factors 的匹配度。","s":"Lesson 7"},{"q":"权重衰减（weight decay）主要用于解决什么问题？","o":["欠拟合","显存不足","下载慢","过拟合"],"a":3,"e":"原文：weight decay 帮助解决 overfitting。","s":"Lesson 7"},{"q":"PCA 在课程里被用来做什么？","o":["训练模型","把高维 Embedding 压到2-3维以便可视化","存图片","加速下载"],"a":1,"e":"原文：shrink 50 latent factors into 3 with pca，再画二维图。","s":"Lesson 8"},{"q":"卷积（convolution）里滤镜/filter 的作用是？","o":["压缩文件","存文本","在图上滑动，提取边缘等特征","画柱状图"],"a":2,"e":"原文：A filter 检测水平和垂直边缘；filter/kernel 大小如 3x3。","s":"Lesson 8"},{"q":"CNN 里越深的层通常学到什么？","o":["越复杂的整体概念","越简单的边缘","随机的东西","只学颜色"],"a":0,"e":"原文：从边缘→形状→部件→整体，层层抽象。","s":"Lesson 8"}]}};

/* ===== 章节测 / 全书测引擎 ===== */
(function(){
  'use strict';
  function $(s){return document.querySelector(s)}
  function $$(s){return Array.prototype.slice.call(document.querySelectorAll(s))}
  function shuffle(a){for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t}return a}
  var EXAMS={
    b1:{name:'入门 · 先建立直觉',bank:'board1',n:5},
    b2:{name:'核心 · 两种控制系统',bank:'board2',n:5},
    b3:{name:'大脑 · 知识与记忆',bank:'board3',n:5},
    b4:{name:'可靠 · 怎么保证质量',bank:'board4',n:5},
    b5:{name:'落地 · 从想法到产品',bank:'board5',n:5},
    final:{name:'全书综合测试',bank:'all',n:20}
  };
  var cur=null,answers=[],idx=0;
  function pick(bankName,n){
    var pool=[];
    if(bankName==='all'){
      Object.keys(QUIZ_BANK).forEach(function(k){pool=pool.concat(QUIZ_BANK[k].items)});
    }else pool=QUIZ_BANK[bankName].items.slice();
    return shuffle(pool.slice()).slice(0,n)
  }
  function start(key){
    var cfg=EXAMS[key];if(!cfg)return;
    cur={key:key,cfg:cfg,qs:pick(cfg.bank,cfg.n)};
    answers=[];idx=0;
    $('#examTitle').textContent=cfg.name;
    $('#examroom').hidden=false;
    $('#examResult').innerHTML='';
    render();
    var room=$('#examroom');if(room&&room.scrollIntoView){try{room.scrollIntoView({behavior:'smooth',block:'start'})}catch(e){}}
  }
  function render(){
    var q=cur.qs[idx];
    $('#examProg').textContent='第 '+(idx+1)+' 题 / 共 '+cur.qs.length+' 题';
    var h='<div class="eq"><div class="eq-q">Q'+(idx+1)+'. '+q.q+'</div><div class="eq-opts">';
    for(var i=0;i<q.o.length;i++){
      var cls=answers[idx]===undefined?'':(i===q.a?' right':(i===answers[idx]?' wrong':''));
      h+='<button type="button" data-eo="'+i+'"'+(answers[idx]!==undefined?' disabled':'')+' class="'+cls+'">'+String.fromCharCode(65+i)+'. '+q.o[i]+'</button>'
    }
    h+='</div>';
    if(answers[idx]!==undefined){
      h+='<div class="eq-exp">'+(answers[idx]===q.a?'✅ 答对了。':'❌ 正确答案：'+String.fromCharCode(65+q.a)+'. '+q.o[q.a])+' '+q.e+'</div>';
      h+='<div class="exam-src">出处：'+q.s+'</div>';
      if(idx===cur.qs.length-1)h+='<button type="button" id="examSubmit2" style="margin-top:12px;width:100%;border:none;border-radius:10px;background:var(--brand);color:#fff;font-weight:800;padding:12px;cursor:pointer">交卷看分</button>';
      else h+='<button type="button" id="examNext2" style="margin-top:12px;width:100%;border:1.5px solid var(--brand);background:var(--brand-soft);color:var(--brand);font-weight:800;padding:11px;border-radius:10px;cursor:pointer">下一题</button>';
    }
    h+='</div>';
    $('#examQ').innerHTML=h;
    $('#examPrev').hidden=idx===0;
    $('#examNext').hidden=true;
    $('#examSubmit').hidden=true;
    /* 交卷后题目区整体锁定：隐藏导航与选项，避免 prev 复活题目与结果并存 */
    $$('#examQ [data-eo]').forEach(function(b){
      b.addEventListener('click',function(){
        if(answers[idx]!==undefined)return;
        var i=Number(b.getAttribute('data-eo'));
        answers[idx]=i;
        if(window.__buzz)window.__buzz(i===q.a?'light':'medium');
        render();
      })
    });
    var nx=$('#examNext2');
    if(nx)nx.addEventListener('click',function(){if(idx<cur.qs.length-1){idx++;render()}});
    var sb=$('#examSubmit2');
    if(sb)sb.addEventListener('click',finish);
  }
  function lockExam(){
    $('#examQ').innerHTML='';
    $('#examPrev').hidden=true;
    $('#examNext').hidden=true;
    $('#examSubmit').hidden=true;
  }
  function finish(){
    lockExam();
    var right=0;
    cur.qs.forEach(function(q,i){if(answers[i]===q.a)right++});
    var total=cur.qs.length;
    var pct=Math.round(right/total*100);
    var msg;
    if(pct===100)msg='🏆 满分！你已经摸到深度学习的门了 🎓';
    else if(pct>=80)msg='🎉 优秀！这个板块你已经吃透了。';
    else if(pct>=60)msg='👍 及格！错题解析回原文看看。';
    else msg='🌱 别急，回对应课程再读一遍，测试随时再来。';
    $('#examResult').innerHTML='<div class="final-line">'+right+' / '+total+'（'+pct+' 分）</div><div style="text-align:center;font-size:.86rem">'+msg+'</div>';
    if(window.__buzz)window.__buzz(right/total>=0.8?'light':'medium');
    if(cur.key==='final'){
      if(window.__showCertActions)window.__showCertActions(right,total);
    }
    var note=$('#examResult');
    if(note)note.innerHTML+='<p style="text-align:center;font-size:.7rem;color:var(--faint);margin-top:10px">每题都标注了原文出处，可回对应课程复查。</p>'
  }
  document.addEventListener('click',function(e){
    var b=e.target.closest?e.target.closest('[data-examstart]'):null;
    if(b){start(b.getAttribute('data-examstart'));return}
    if(e.target.id==='examPrev'&&idx>0){idx--;render()}
    if(e.target.id==='examNext'&&idx<cur.qs.length-1){idx++;render()}
    if(e.target.id==='examSubmit')finish();
  })
})();
