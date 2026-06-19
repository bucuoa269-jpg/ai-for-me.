(function(){
  const data = window.AFM_DATA;
  const $ = (s, el=document) => el.querySelector(s);
  const $$ = (s, el=document) => Array.from(el.querySelectorAll(s));
  const state = { filter: '全部', query: '', citySortHot: false };
  const saved = new Set(JSON.parse(localStorage.getItem('afm_saved') || '[]'));

  function saveSaved(){ localStorage.setItem('afm_saved', JSON.stringify([...saved])); }
  function toast(msg){ const t=$('#toast'); t.textContent=msg; t.classList.add('show'); setTimeout(()=>t.classList.remove('show'), 1800); }
  function gradeClass(g){ return (g||'C').toLowerCase().slice(0,1); }
  function esc(str=''){ return String(str).replace(/[&<>"']/g, m=>({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;' }[m])); }
  function tagsHtml(tags=[]){ return tags.slice(0,5).map(t=>`<span class="tag">${esc(t)}</span>`).join(''); }
  function sourcesHtml(sources=[]){ return sources.map(s=>`<a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)} ↗</a>`).join(''); }
  function listHtml(items=[]){ return `<ul>${items.map(i=>`<li>${esc(i)}</li>`).join('')}</ul>`; }

  function renderStats(){
    const avg = Math.round(data.opportunities.reduce((a,b)=>a+b.score,0)/data.opportunities.length);
    const html = [
      ['线索', data.opportunities.length, '具体机会，不放泛平台首页'],
      ['平均机会分', avg, '仅作排序，不作收益承诺'],
      ['城市', data.cities.length, '先成都/杭州/深圳，再扩展'],
      ['深访', data.interviews.length, '长内容提纯为行动']
    ].map(([name,num,desc])=>`<div class="stat"><b>${num}</b><span>${name}</span><small>${desc}</small></div>`).join('');
    $('#stats').innerHTML = html;
  }

  function renderFilters(){
    $('#filterRow').innerHTML = data.filters.map(f=>`<button class="${f===state.filter?'active':''}" data-filter="${esc(f)}">${esc(f)}</button>`).join('');
    $$('#filterRow button').forEach(btn=>btn.addEventListener('click',()=>{ state.filter=btn.dataset.filter; renderFilters(); renderFeed(); }));
  }

  function filteredOpps(){
    let arr = [...data.opportunities];
    if(state.filter !== '全部') arr = arr.filter(o => o.type===state.filter || o.platform.includes(state.filter) || (o.tags||[]).includes(state.filter));
    const q = state.query.trim().toLowerCase();
    if(q){
      arr = arr.filter(o => [o.title,o.oneLine,o.platform,o.city,o.type,o.payer,o.deliverable,...(o.tags||[])].join(' ').toLowerCase().includes(q));
    }
    return arr.sort((a,b)=>b.score-a.score);
  }

  function renderFeed(){
    const arr = filteredOpps();
    $('#opportunityFeed').innerHTML = arr.length ? arr.map(o=>`
      <article class="lead-row" data-id="${esc(o.id)}" tabindex="0">
        <div class="score">${o.score}</div>
        <div class="lead-main">
          <h3>${esc(o.title)}</h3>
          <p>${esc(o.oneLine)}</p>
          <div class="lead-meta">
            <span class="grade ${gradeClass(o.grade)}">${esc(o.grade)}级</span>
            <span class="tag">${esc(o.type)}</span>
            <span class="tag">${esc(o.platform)}</span>
            <span class="tag">${esc(o.city)}</span>
            <span class="tag">${esc(o.freshness)}</span>
            ${tagsHtml(o.tags)}
          </div>
        </div>
        <div class="lead-action">
          <button class="bookmark ${saved.has(o.id)?'on':''}" data-save="${esc(o.id)}" aria-label="收藏">★</button>
          <span>展开 →</span>
        </div>
      </article>
    `).join('') : '<div class="city-card"><h3>没有找到线索</h3><p>换一个关键词试试，例如：PPT、成都、小红书、GEO、Dify。</p></div>';
    $$('.lead-row').forEach(row=>{
      row.addEventListener('click', e=>{ if(e.target.matches('[data-save]')) return; openDetail(row.dataset.id); });
      row.addEventListener('keydown', e=>{ if(e.key==='Enter') openDetail(row.dataset.id); });
    });
    $$('[data-save]').forEach(btn=>btn.addEventListener('click', e=>{ e.stopPropagation(); const id=btn.dataset.save; saved.has(id)?saved.delete(id):saved.add(id); saveSaved(); btn.classList.toggle('on'); toast(saved.has(id)?'已收藏这条线索':'已取消收藏'); }));
  }

  function openDetail(id){
    const o = data.opportunities.find(x=>x.id===id); if(!o) return;
    $('#detailContent').innerHTML = `
      <div class="detail-inner">
        <div class="detail-title">
          <div class="lead-meta"><span class="grade ${gradeClass(o.grade)}">${esc(o.grade)}级信源</span><span class="tag">机会分 ${o.score}</span><span class="tag">${esc(o.freshness)}</span></div>
          <h2>${esc(o.title)}</h2>
          <p class="detail-summary">${esc(o.oneLine)}</p>
        </div>
        <div class="detail-grid">
          <div class="detail-box"><h4>谁会付钱</h4><p>${esc(o.payer)}</p></div>
          <div class="detail-box"><h4>最小交付物</h4><p>${esc(o.deliverable)}</p></div>
          <div class="detail-box"><h4>适合谁</h4><p>${esc(o.fit)}</p></div>
          <div class="detail-box"><h4>第一步怎么做</h4><p>${esc(o.firstMove)}</p></div>
          <div class="detail-box"><h4>7天验证</h4><p>${esc(o.sevenDay)}</p></div>
          <div class="detail-box"><h4>停止条件</h4><p>${esc(o.failStop)}</p></div>
          <div class="detail-box"><h4>支持证据</h4>${listHtml(o.evidence)}</div>
          <div class="detail-box"><h4>反方风险</h4>${listHtml(o.risk)}</div>
        </div>
        <div class="source-list">${sourcesHtml(o.sources)}</div>
      </div>`;
    $('#detailDialog').showModal();
  }

  function renderCities(){
    const arr = [...data.cities].sort((a,b)=> state.citySortHot ? b.score-a.score : 0);
    $('#cityGrid').innerHTML = arr.map(c=>`
      <article class="city-card">
        <header><b>${esc(c.name)}</b><span class="score">${c.score}</span></header>
        <p>${esc(c.mood)}</p>
        <div class="focus-list">${c.focus.map(f=>`<span class="tag">${esc(f)}</span>`).join('')}</div>
        <p><strong>本周第一步：</strong>${esc(c.firstMove)}</p>
        ${(c.sources||[]).map(s=>`<a class="tiny-link" href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.label)} ↗</a>`).join('')}
      </article>
    `).join('');
  }

  function renderInterviews(){
    $('#interviewList').innerHTML = data.interviews.map(i=>`
      <article class="interview-card">
        <div class="interview-meta"><span class="grade ${gradeClass(i.grade)}">${esc(i.grade)}级</span><span class="tag">${esc(i.source)}</span><span class="tag">${esc(i.date)}</span></div>
        <h3>${esc(i.title)}</h3>
        <p>${esc(i.summary)}</p>
        <div class="quote"><strong>可复制：</strong>${esc(i.copyable)}<br><strong>不可复制：</strong>${esc(i.notCopy)}</div>
        <a class="tiny-link" href="${esc(i.url)}" target="_blank" rel="noopener">打开具体访谈 ↗</a>
      </article>
    `).join('');
  }

  function renderPaths(){
    $('#pathPicker').innerHTML = data.paths.map((p,idx)=>`<button class="${idx===0?'active':''}" data-path="${p.id}">${esc(p.label)}</button>`).join('');
    function show(id){
      const p = data.paths.find(x=>x.id===id) || data.paths[0];
      $$('#pathPicker button').forEach(b=>b.classList.toggle('active', b.dataset.path===p.id));
      const rec = p.recommend.map(id=>data.opportunities.find(o=>o.id===id)).filter(Boolean);
      $('#pathResult').innerHTML = `<h3>${esc(p.title)}</h3><ul>${p.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ul><div class="lead-meta" style="margin-top:16px">${rec.map(o=>`<button class="secondary-btn" data-open="${o.id}">${esc(o.title)}</button>`).join('')}</div>`;
      $$('[data-open]', $('#pathResult')).forEach(btn=>btn.addEventListener('click',()=>openDetail(btn.dataset.open)));
    }
    $$('#pathPicker button').forEach(btn=>btn.addEventListener('click',()=>show(btn.dataset.path)));
    show(data.paths[0].id);
  }

  function scanIdea(){
    const text = $('#ideaInput').value.trim();
    if(!text){ toast('先输入一个想法'); return; }
    const t = text.toLowerCase();
    let score = 60;
    const support=[], risks=[], actions=[];
    const hasCustomer = /客户|商家|店|企业|同学|社群|用户|品牌|主理人|学校|团队/.test(text);
    const hasDeliver = /交付|样片|报告|PPT|视频|海报|文案|工作流|模板|诊断|复盘/.test(text);
    const hasChannel = /小红书|抖音|闲鱼|微信|社群|线下|校园|公众号|B站|星图|蒲公英/.test(text);
    const hasMoney = /付费|收费|报价|定金|购买|成交|商单|钱|预算|客户/.test(text);
    const risky = /搬运|灰产|暴富|稳赚|躺赚|矩阵|刷量|破解版|诱导/.test(text);
    if(hasCustomer){ score+=10; support.push('你提到了潜在客户/使用场景，这是好信号。'); } else risks.push('还没有说清谁会付钱，先补客户画像。');
    if(hasDeliver){ score+=10; support.push('你提到了可交付物，可以进入样板验证。'); } else risks.push('交付物不明确，容易变成自嗨想法。');
    if(hasChannel){ score+=8; support.push('你提到了触达渠道，可以设计7天小样本测试。'); } else risks.push('渠道不明确，可能找不到第一批用户。');
    if(hasMoney){ score+=8; support.push('出现了付款/预算/成交相关词，但仍需要真实行为验证。'); } else risks.push('没有付款信号，不能直接判断为机会。');
    if(risky){ score-=25; risks.push('包含高风险词，必须先做合规和平台规则检查。'); }
    score=Math.max(15, Math.min(94, score));
    const verdict = score>=82?'做内容/人工服务验证':score>=68?'继续调查，先做样板':score>=50?'暂缓开发，补证据':'先杀死或大幅改写命题';
    actions.push('把想法改写成：对于【人群】，在【场景】中，他们遇到【问题】，愿意为【交付物】付出【时间/金钱】。');
    actions.push('做3个样板，不先开发完整产品。');
    actions.push('找10个目标用户，一对一问：你最近一次怎么解决？花了多少钱/时间？愿不愿意让我试一版？');
    actions.push('7天失败阈值：没有3个有效反馈，或没有任何人愿意给素材/付定金/预约，就先停止。');
    $('#scanResult').innerHTML = `<h3>${verdict} <span class="grade ${score>=80?'a':score>=65?'b':'d'}">${score}分</span></h3><p>这只是参考建议，不构成收益承诺。真正的证据来自来源链接、用户访谈、付款行为和复盘数据。</p><div class="scan-grid"><div class="scan-box"><h4>支持信号</h4>${listHtml(support.length?support:['目前支持信号不足。'])}</div><div class="scan-box"><h4>反方风险</h4>${listHtml(risks.length?risks:['暂未发现明显高风险，但仍需平台规则与付款验证。'])}</div><div class="scan-box"><h4>下一步</h4>${listHtml(actions)}</div><div class="scan-box"><h4>推荐查看</h4>${data.opportunities.slice(0,3).map(o=>`<p><button class="ghost-line" data-scan-open="${o.id}">${esc(o.title)}</button></p>`).join('')}</div></div>`;
    $('#scanResult').classList.add('show');
    $$('[data-scan-open]').forEach(btn=>btn.addEventListener('click',()=>openDetail(btn.dataset.scanOpen)));
  }

  function renderShortcuts(){
    const q = $('#globalSearch').value.trim().toLowerCase();
    const arr = data.opportunities.filter(o=>!q || [o.title,o.oneLine,o.platform,o.city,...o.tags].join(' ').toLowerCase().includes(q)).slice(0,8);
    $('#shortcutResults').innerHTML = arr.map(o=>`<div class="shortcut-item" data-short="${o.id}"><strong>${esc(o.title)}</strong><br><small>${esc(o.oneLine)}</small></div>`).join('');
    $$('[data-short]').forEach(x=>x.addEventListener('click',()=>{ $('#shortcutModal').classList.remove('show'); openDetail(x.dataset.short); }));
  }

  function init(){
    renderStats(); renderFilters(); renderFeed(); renderCities(); renderInterviews(); renderPaths(); renderShortcuts();
    $('#searchInput').addEventListener('input', e=>{ state.query=e.target.value; renderFeed(); });
    $('#closeDialog').addEventListener('click',()=>$('#detailDialog').close());
    $('#scanBtn').addEventListener('click', scanIdea);
    $$('.chips button').forEach(b=>b.addEventListener('click',()=>{ $('#ideaInput').value=b.dataset.template; scanIdea(); }));
    $('#citySortBtn').addEventListener('click',()=>{ state.citySortHot=!state.citySortHot; renderCities(); });
    $('#copyTemplate').addEventListener('click',()=>{ navigator.clipboard.writeText($('#submitTemplate').textContent); toast('投稿模板已复制'); });
    $('#contactBtn').addEventListener('click',()=>toast('这里预留微信/公众号二维码位置，当前不做强商业化入口'));
    $('#openShortcuts').addEventListener('click',()=>{ $('#shortcutModal').classList.add('show'); $('#globalSearch').focus(); renderShortcuts(); });
    $('#shortcutModal').addEventListener('click', e=>{ if(e.target.id==='shortcutModal') $('#shortcutModal').classList.remove('show'); });
    $('#globalSearch').addEventListener('input', renderShortcuts);
    document.addEventListener('keydown',e=>{ if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='k'){ e.preventDefault(); $('#shortcutModal').classList.add('show'); $('#globalSearch').focus(); } if(e.key==='Escape') $('#shortcutModal').classList.remove('show'); });
  }
  init();
})();
