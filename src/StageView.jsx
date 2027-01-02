import { LoaderCircle, ScanFace } from './icons.jsx';
import { StageTools, Timeline } from './StageTools.jsx';
import { assetUrl, displayName } from './lib/assets.js';
import { qualityLevels } from './lib/previewQuality.js';

// 本地和视频模式使用同一套操作界面，渲染端只接收有明确用途的指令。
export default function StageView({ mode, asset, poster, gameView, groundPreview, playback, state,
  command, sample, children, switchMode, remote, connecting }) {
  const { loading, animationLoading, propLoading, surfaceStatus, error, propError, groundFailed,
    canChoose, original, showPace, pace, showStride, strideDegrees, ground, quality = 'auto', autoLevel = 'high',
    showGrid, timeline, clips = [], activeClip, duration, note, finished, modelVisible, imageVisible,
    keepFrame, offline, retryable = true } = state;
  function changeClip(index) {
    playback.setPaused(false);
    command('clip',index);
  }
  return (
    <><div className="stage">
      <div className="stage-glow" />
      {children}
      {imageVisible && <div className="image-preview"><img src={assetUrl(asset.path)} alt={asset.name} /></div>}
      {!modelVisible && !imageVisible && <div className="empty-preview">
        <div className="empty-preview-icon"><ScanFace size={34} strokeWidth={1.4} /></div>
        <h2>{asset ? displayName(asset.name) : '选择一个素材'}</h2>
        <p>{asset?.previewPath ? '此资源有对应的导出模型，可在资源详情中打开。' : '该格式暂不支持浏览器内预览。'}</p>
      </div>}
      {loading && !keepFrame && (asset?.thumbnail || poster) && <div className="stage-poster" aria-hidden="true">
        <img key={asset?.thumbnail || poster} alt="" src={assetUrl(asset?.thumbnail || poster)} onError={e => { e.currentTarget.hidden = true; }}/>
      </div>}
      {loading && <div className="stage-loading"><LoaderCircle className="spin" size={18} /> {connecting ? '正在连接云端渲染器…' : '正在装载模型…'}</div>}
      {!loading && animationLoading && mode === 'character' && <div className="stage-loading"><LoaderCircle className="spin" size={18} /> 正在载入动作…</div>}
      {!loading && !animationLoading && propLoading && <div className="stage-loading"><LoaderCircle className="spin" size={18} /> 正在载入道具…</div>}
      {!loading && !animationLoading && !propLoading && surfaceStatus === 'loading' &&
        <div className="stage-loading"><LoaderCircle className="spin" size={18} /> {gameView ? '正在加载游戏材质…' : original ? '正在加载原始贴图…' : '正在加载预览贴图…'}</div>}
      {!error && !propError && surfaceStatus === 'failed' &&
        <div className="stage-error">游戏材质加载失败，已保留原材质。重新选择游戏效果可重试。</div>}
      {groundFailed && !error && !propError && <div className="stage-error">地表加载失败，已保留展台。</div>}
      {(error || propError) && <div className="stage-error">{error || propError}
        {retryable && <button onClick={() => command('retry')}>重试</button>}</div>}
      {modelVisible && <>
        {(canChoose || switchMode) && <div className="stage-precision" role="group" aria-label="贴图精度与预览方式">
          {canChoose && !offline && <>
            <button aria-pressed={!original} onClick={() => command('original',false)}>快速预览</button>
            <button aria-pressed={original} onClick={() => command('original',true)}
              title={remote ? '在云端读取原始贴图' : '按需读取原始贴图，可能需要传输数十 MB'}>原始精度</button>
          </>}
          {switchMode && <button className="stream-switch" data-transport={state.transport || undefined} onClick={switchMode}
            title={remote ? '返回浏览器渲染' : '由服务器渲染并串流画面'}>{remote ? '本地预览' : '云端预览'}</button>}
        </div>}
        {!connecting && !offline && <>
          <div className="stage-hint" data-cloud={remote || undefined}>
            {remote && (state.transport === 'WebSocket' ? '云端中继 · WebSocket' : '云端串流 · WebRTC')}
            <span>{remote && ' · '}拖动旋转 · 滚轮缩放 · 右键平移</span>
          </div>
          <StageTools command={command} reset={() => command('reset')}
            detail={mode === 'character' ? () => command('detail') : undefined}>
            {showPace && <label className="quality-picker">
              <select aria-label="怪物步频" value={pace} onChange={event => command('pace',Number(event.target.value))}>
                <option value="0">原始步频</option>
                <option value="0.6">游戏移速 60%</option>
                <option value="1">游戏移速 100%</option>
              </select>
            </label>}
            {showStride && <label className="quality-picker stride-picker">
              <select aria-label="跑步偏转" value={strideDegrees} onChange={event => command('stride',Number(event.target.value))}>
                <option value="0">原步向</option>
                <option value="45">左偏 45°</option>
                <option value="-45">右偏 45°</option>
              </select>
            </label>}
            {gameView && groundPreview && <label className="quality-picker ground-picker">
              <select aria-label="预览地表" value={ground} onChange={event => command('ground',event.target.value)}>
                <option value="">展台</option>
                <option value="grass">草地</option>
                <option value="forest">林地</option>
                <option value="dirt">泥路</option>
                <option value="wet">湿岸</option>
                <option value="stone">石板</option>
              </select>
            </label>}
            <label className="quality-picker">
              <span>画质</span>
              <select aria-label="画质" value={quality} onChange={event => command('quality',event.target.value)}>
                <option value="auto">自动 · {qualityLevels[autoLevel].label}</option>
                {Object.entries(qualityLevels).map(([key, preset]) => <option key={key} value={key}>{preset.label}</option>)}
              </select>
            </label>
            <button aria-pressed={showGrid} onClick={() => command('grid',!showGrid)}>展台网格</button>
          </StageTools>
        </>}
      </>}
    </div>
    {timeline && !offline &&
      <Timeline playback={mode === 'character' ? playback : { ...playback,
        next: clips.length > 1 ? delta => changeClip((activeClip + delta + clips.length) % clips.length) : null }}
        note={note} disabled={loading || animationLoading || !duration}
        sample={sample}
        seek={t => command('seek',t)}
        duration={duration} finished={finished}>
        {mode === 'asset' && <select aria-label="模型内置动作" value={activeClip} onChange={e => changeClip(Number(e.target.value))}>
          {clips.map(clip => <option key={clip.index} value={clip.index}>{clip.name}</option>)}
        </select>}
      </Timeline>}
    </>
  );
}
