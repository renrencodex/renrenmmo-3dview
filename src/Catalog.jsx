import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Grid3X3, Menu, Search } from './icons.jsx';
import { professionUrl } from './lib/professions.js';
import { assetRole, assetUrl, displayName, formatSize, KIND_LABELS, PACK_LABELS } from './lib/assets.js';
import { api, parameters, recent, shareUrl, useKey, useMemory, useScroll } from './lib/workspace.js';
import { usePlayback } from './usePlayback.js';
import { Copy, Studio, Thumb } from './Studio.jsx';
import ViewerStage from './ViewerStage.jsx';

const filters = { usage:'', profession:'', scope:'model', q:'', pack:'', format:'', sort:'', page:1, pageSize:30, recent:false };
const titleOf = file => file?.names?.[0] || displayName(file?.name || '');

function DocumentPreview({ asset }) {
  const [text, set] = useState(null);
  const [error, fail] = useState(false);
  const [attempt, retry] = useState(0);
  const large = asset.size > 1024*1024;
  useEffect(() => {
    if (large) return;
    const controller = new AbortController();
    fail(false);
    fetch(assetUrl(asset.path),{ signal:controller.signal }).then(res => {
      if (!res.ok) throw Error();
      return res.text();
    }).then(set).catch(() => { if (!controller.signal.aborted) fail(true); });
    return () => controller.abort();
  },[attempt,asset.path,large]);
  if (error) return <div className="status">文档读取失败<button onClick={() => retry(attempt+1)}>重试</button></div>;
  return <pre className="document-preview">{large ? '文档超过 1 MB，暂不支持在线预览。' : text === null ? '正在读取文档…' : text || '这是一份空文档。'}</pre>;
}

function ImagePreview({ asset }) {
  const [zoom, setZoom] = useState(0);
  const image = useRef(null);
  const [pan, setPan] = useState([0,0]);
  const [error, fail] = useState(false);
  const [attempt, retry] = useState(0);
  function scale(factor) {
    const fit = image.current?.clientWidth / image.current?.naturalWidth;
    setZoom(Math.max(.01, Math.min(8,(zoom || fit || 1)*factor)));
  }
  return <div className="stage">
    <div className="image-preview" onWheel={e => scale(e.deltaY > 0 ? .8 : 1.25)}
      onPointerDown={e => e.currentTarget.setPointerCapture(e.pointerId)}
      onPointerMove={e => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) setPan(([x,y]) => [x+e.movementX,y+e.movementY]);
      }}>
      <img ref={image} key={attempt} draggable="false" alt={asset.name} src={assetUrl(asset.path)} onError={() => fail(true)}
        style={{ maxHeight:zoom ? 'none' : '95%', maxWidth:zoom ? 'none' : '95%',
          transform:'translate(' + pan[0] + 'px,' + pan[1] + 'px) scale(' + (zoom || 1) + ')' }}/>
    </div>
    {error && <div className="stage-error">图片加载失败<button onClick={() => { fail(false); retry(attempt+1); }}>重试</button></div>}
    <div className="stage-tools">
      <button onClick={() => scale(.8)}>−</button><button onClick={() => { setPan([0,0]); setZoom(1); }}>原寸</button>
      <button onClick={() => scale(1.25)}>＋</button><button onClick={() => { setZoom(0); setPan([0,0]); }}>适应</button>
    </div>
  </div>;
}

function AssetInfo({ asset, config, related, game, toggle }) {
  const role = assetRole(asset,config);
  return <div className="panel-scroll">
    <h3>素材详情</h3>
    <h2>{titleOf(asset)}</h2>
    <p>{game ? '原始素材 · ' : ''}{KIND_LABELS[asset.kind]} · {formatSize(asset.size)} · {asset.extension}</p>
    {role?.value.bowTier ? <a className="primary" href={professionUrl('bow',{tier:role.value.bowTier})}>前往游侠试穿</a>
      : role && <a className="primary" href={'?equip=' + encodeURIComponent(asset.path)}>加入人物搭配</a>}
    {asset.gamePath && <div className="actions">
      <button type="button" aria-pressed={!game} onClick={() => toggle('')}>原始素材</button>
      <button type="button" aria-pressed={game} onClick={() => toggle(asset.path)}>游戏成品</button>
    </div>}
    <h3>{game ? '原始素材位置' : '文件位置'}</h3><code className="path">{asset.path}</code>
    <div className="actions"><Copy text={asset.name}>复制文件名</Copy><Copy text={asset.path}>复制路径</Copy></div>
    {asset.names?.length > 0 && <><h3>游戏名称</h3><p>{asset.names.join('、')}</p></>}
    {asset.keys?.length > 0 && <><h3>相关 ID 与节点</h3><code className="path">{asset.keys.join(' · ')}</code></>}
    {!!related.length && <><h3>关联预览</h3><div className="linked">{related.map(item =>
      <a key={item.href} href={item.href}>{item.label} ↗</a>)}</div></>}
    <h3>预览方式</h3>
    <p>{game ? '正在预览游戏成品。' : asset.previewPath && asset.previewPath !== asset.path ? '使用同名导出模型 ' + asset.previewPath :
      asset.kind === 'source' ? '未找到对应的导出模型。' : '仅供在线预览。'}</p>
  </div>;
}

function initial(saved, config) {
  const query = parameters();
  const state = { ...filters, grid:true, paths:[], path:'', ...saved };
  if (query.has('usage') || query.has('profession')) Object.assign(state,filters,{path:''});
  if (query.has('q')) Object.assign(state,filters,{ q:query.get('q'), scope:'all', path:'' });
  if (query.has('path')) Object.assign(state,filters,{ path:query.get('path'), scope:'all', q:query.get('path').split('/').at(-1) });
  for (const key of ['usage','profession']) if (query.has(key)) state[key] = query.get(key);
  if (state.profession && (!config.equipment?.classes.some(c => c.id === state.profession)
    || ['character','prop'].includes(state.usage))) {
    Object.assign(state, { profession:'', page:1, path:'' });
  }
  return state;
}

export default function Catalog({ config, summary, reload, busy }) {
  const [state, set] = useMemory('catalog',saved => initial(saved,config));
  const { usage, profession, scope, q, pack, format, sort, page, pageSize, path, paths, grid } = state;
  const [result, setResult] = useState({ items:[], total:0, related:[] });
  const [asset, select] = useState(null);
  const [reference, toggle] = useState('');
  const game = !!asset?.gamePath && reference === asset.path;
  const [loading, wait] = useState(true);
  const [error, fail] = useState('');
  const [attempt, retry] = useState(0);
  const [loop, setLoop] = useMemory('asset.loop',true);
  const playback = usePlayback('asset',loop,setLoop);
  const params = new URLSearchParams({ usage,profession,scope,q,pack,format,sort,page,pageSize,omitCollision:scope === 'model' ? '1' : '0' });
  if (state.recent) for (const path of paths) params.append('recent', path);
  const key = params.toString();
  const pages = Math.max(1,Math.ceil(result.total/pageSize));
  function update(patch) { set(s => ({ ...s,...patch })); }
  function filter(patch) {
    update({ page:1, path:'', recent:false,...patch });
  }
  function open(file) {
    select(file);
    update({ path:file.path, paths:state.recent ? paths : recent(paths,file.path) });
  }
  useEffect(() => {
    // 首个模型异步选定后，查看器才会读到链接中的 render 参数。
    if (!loading) history.replaceState(null,'','?view=assets');
  },[loading]);
  useEffect(() => {
    const request = new AbortController();
    wait(true);
    fail('');
    const timer = setTimeout(async () => {
      try {
        const fetchList = args => api('/api/assets?' + args,{ signal:request.signal });
        const result = await fetchList(key);
        if (request.signal.aborted) return;
        const last = Math.max(1,Math.ceil(result.total/pageSize));
        if (page > last) { filter({ page:last }); return; }
        let item = result.items.find(file => file.path === path);
        if (path && !item) item = (await fetchList(new URLSearchParams({ path }))).items[0];
        if (request.signal.aborted) return;
        setResult(result);
        const current = item || result.items.find(file => file.size < 64*1024*1024) || result.items[0] || null;
        select(current);
        if (current && !state.recent) update({ path:current.path, paths:recent(paths,current.path) });
        wait(false);
      } catch (e) {
        if (!request.signal.aborted) { fail(e.message); wait(false); }
      }
    },q ? 180 : 0);
    return () => { clearTimeout(timer); request.abort(); };
  },[key,attempt,summary]);
  useScroll('catalog',result.items[0]?.path || '');
  useKey(key => {
    if (document.querySelector('.timeline') || !['arrowleft','arrowright'].includes(key)) return false;
    const i = result.items.indexOf(asset) + (key === 'arrowright' ? 1 : -1);
    if (result.items[i]) open(result.items[i]);
    return true;
  });
  const heading = result.total + ' 项';
  const left = <>
    <div className="catalog-filters">
      <label className="search"><Search size={16}/><input type="search" placeholder="搜索游戏名、文件、动作或 ID" value={q}
        onChange={e => filter({ q:e.target.value })}/></label>
      <div className="chips">
        {Object.entries({ model:'模型', image:'贴图', document:'文档', all:'全部' }).map(([key,label]) =>
          <button key={key} aria-pressed={!state.recent && scope === key} onClick={() => filter({ scope:key,format:'',pack:'',usage:'',profession:'' })}>{label}</button>)}
        <button aria-pressed={state.recent} disabled={!paths.length} onClick={() => filter({ ...filters, scope:'all', recent:true })}>最近</button>
      </div>
      <div className="catalog-options">
        {['model','all'].includes(scope) && !state.recent && <div className="catalog-selects usage-selects">
          <select aria-label="素材用途" value={usage} onChange={e => filter({ usage:e.target.value, pack:'',
            profession:['character','prop'].includes(e.target.value) ? '' : profession })}>
            <option value="">用途</option><option value="equipment">全部可装备</option><option value="weapon">武器与盾牌</option>
            <option value="prop">道具</option><option value="character">人物</option><option value="clothing">服装</option>
          </select>
          {config.equipment && <select aria-label="适用职业" value={profession} onChange={e => filter({ profession:e.target.value,
            usage:['character','prop'].includes(usage) ? '' : usage })}>
            <option value="">职业</option>{config.equipment.classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>}
        </div>}
        <div className="catalog-selects">
          <select aria-label="素材分类" value={pack} onChange={e => filter({ pack:e.target.value })}>
            <option value="">分类</option>
            {summary.packs.filter(p => scope === 'model' ? p.models : scope === 'image' ? p.images : true)
              .map(p => <option key={p.name} value={p.name}>{PACK_LABELS[p.name] || p.name}</option>)}
          </select>
          <select aria-label="素材格式" value={format} onChange={e => filter({ format:e.target.value })}>
            <option value="">格式</option>{summary.formats.map(f => <option key={f.name} value={f.name}>{f.name}</option>)}
          </select>
          <select aria-label="排序" value={sort} onChange={e => filter({ sort:e.target.value })}>
            <option value="">排序</option><option value="name">名称</option><option value="size">大小 ↓</option>
          </select>
        </div>
      </div>
      <div className="result-heading"><small>{loading ? '查找中…' : heading}</small>
        <button onClick={() => filter(filters)}>重置</button>
        <button title={grid ? '切换列表' : '切换网格'} onClick={() => update({ grid:!grid })}>
          {grid ? <Menu size={15}/> : <Grid3X3 size={15}/>}</button></div>
    </div>
    <div data-scroll="catalog" className="asset-list">
      {error ? <p>{error}<button onClick={() => retry(attempt+1)}>重试</button></p> :
        <>
          {!q && !state.recent && <div className="linked related">
            {config.islePreview && <a href="?preview=iron-isle"><span>铁心洲 · 组合预览</span><small>河湾、矿场、林场与营地 ↗</small></a>}
            <a href="?preview=siege"><span>北二桥 · 攻防器械</span><small>两岸阵位与器械动作 ↗</small></a>
          </div>}
          {!!result.related.length && <div className="linked related">
            {result.related.map(item => <a key={item.href} href={item.href}><span>{item.label}</span><small>{item.group} ↗</small></a>)}
          </div>}
          <div className={grid ? 'asset-grid' : 'asset-rows'}>
            {result.items.map(file => <button key={file.path} className="asset-card" title={file.path} aria-pressed={asset?.path === file.path}
              onClick={() => open(file)}><Thumb item={file}/>
              <span><strong>{titleOf(file)}</strong><small>{file.names?.length ? file.name : file.pack + ' · ' + formatSize(file.size)}</small></span>
            </button>)}
          </div>
          {!loading && !result.total && !result.related.length && <div className="status">未找到匹配素材<button onClick={() => filter(filters)}>清除筛选</button></div>}
        </>}
    </div>
    <div className="pagination">
      <select aria-label="每页数量" value={pageSize} onChange={e => filter({ pageSize:Number(e.target.value) })}>
        {[15,30,60,90].map(n => <option key={n} value={n}>{n} 项</option>)}</select>
      <button aria-label="上一页" disabled={page <= 1 || loading} onClick={() => filter({ page:page-1 })}><ChevronLeft size={16}/></button>
      <input key={page} type="number" min="1" max={pages} defaultValue={page} aria-label="跳转页码" onKeyDown={e => {
        if (e.key === 'Enter') e.target.blur();
      }} onBlur={e => {
        const n = Math.max(1,Math.min(pages, parseInt(e.target.value) || page));
        e.target.value = n;
        if (n !== page) filter({ page:n });
      }}/>
      <span>/ {pages}</span>
      <button aria-label="下一页" disabled={page >= pages || loading} onClick={() => filter({ page:page+1 })}><ChevronRight size={16}/></button>
    </div>
  </>;
  const right = asset && <AssetInfo {...{ asset, config, game, toggle }} related={result.related.filter(item => asset.names?.includes(item.label))}/>;
  return <Studio {...{ left,right,reload,busy }} leftTitle="目录" rightTitle="详情" link={shareUrl({ view:'assets',...(asset ? { path:asset.path } : { q }) })}
    title={asset ? titleOf(asset) : '浏览素材'} subtitle={asset?.name}>
    {!asset ? <div className="status">{loading ? '正在读取目录…' : '从目录选择素材或关联预览'}</div>
      : asset.kind === 'document' ? <DocumentPreview key={asset.path} asset={asset}/>
      : asset.kind === 'image' ? <ImagePreview key={asset.path} asset={asset}/>
      : <ViewerStage mode="asset" asset={game ? {...asset, previewPath:asset.gamePath} : asset} playback={playback}
        cloud={config.cloudPreview} lite={config.litePreview} materialMaps={config.materialMaps}/>}
  </Studio>;
}
