/* Public lecture catalogue and private, device-only completion markers. */
'use strict';

const lectureLibrary = (() => {
  const $ = name => document.getElementById(name);
  const key = 'ouj-study.lectures.v1';
  const allowedBooks = ['psychology', 'clinical', 'development', 'counselling'];
  const validId = id => typeof id === 'string' && /^(psychology|clinical|development|counselling)-\d{2}$/u.test(id);
  const padded = number => String(number).padStart(2, '0');
  // A verified audio digest is the release identifier for the matching lesson and audio.
  const mediaVersion = item => typeof item.audio_sha256 === 'string' && /^[0-9a-f]{64}$/u.test(item.audio_sha256)
    ? item.audio_sha256 : null;
  const versioned = (path, item) => {
    const version = mediaVersion(item);
    return version ? path + '?v=' + version : path;
  };

  const element = (tag, value, className) => {
    const node = document.createElement(tag);
    if (value !== undefined) node.textContent = value;
    if (className) node.className = className;
    return node;
  };
  const isText = value => typeof value === 'string' && value.trim().length > 0;
  const textArray = value => Array.isArray(value) && value.every(isText);
  let store = {};
  let books = [];
  let chosen = null;
  let episode = null;
  let currentPlayer = null;
  let currentPlayerId = null;
  let request = 0;

  function validateProgress(data) {
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw Error('invalid lecture data');
    const out = {};
    for (const [id, record] of Object.entries(data)) {
      if (!validId(id) || !record || typeof record.done !== 'boolean' ||
        typeof record.time !== 'number' || !Number.isFinite(record.time) || record.time < 0 ||
        record.time > 86400) throw Error('invalid lecture data');
      out[id] = { done: record.done, time: record.time };
    }
    return out;
  }

  try {
    const previous = localStorage.getItem(key);
    if (previous) store = validateProgress(JSON.parse(previous));
  } catch {}

  function save() {
    try { localStorage.setItem(key, JSON.stringify(store)); return true; }
    catch { return false; }
  }

  function currentKey() {
    return chosen && episode && chosen.id + '-' + padded(episode.episode);
  }
  function record(id) { return store[id] || {done:false,time:0}; }
  function read(keyName) { try { return localStorage.getItem(keyName); } catch { return null; } }

  function saveTime() {
    if (!currentPlayer || !currentPlayerId || !Number.isFinite(currentPlayer.currentTime)) return;
    store[currentPlayerId] = {...record(currentPlayerId), time: currentPlayer.currentTime};
    save();
  }

  function stop() {
    saveTime();
    if (currentPlayer) currentPlayer.pause();
    currentPlayer = null;
    currentPlayerId = null;
  }

  function validateManifest(data) {
    if (!Array.isArray(data.books) || data.books.length > allowedBooks.length) throw Error('bad catalogue');
    const seen = new Set();
    for (const book of data.books) {
      const episodeNumbers = new Set();
      if (!allowedBooks.includes(book.id) || seen.has(book.id) || !isText(book.title) ||
        !Number.isInteger(book.edition) || !Array.isArray(book.episodes) || book.episodes.length > 20)
        throw Error('bad catalogue');
      seen.add(book.id);
      for (const e of book.episodes) {
        if (!Number.isInteger(e.episode) || e.episode < 1 || e.episode > 20 ||
          episodeNumbers.has(e.episode) || !isText(e.title) || !isText(e.chapter)) throw Error('bad episode');
        episodeNumbers.add(e.episode);
      }
    }
    return data.books;
  }

  function refreshShelf() {
    const candidates = books.flatMap(book => book.episodes.map(item => ({book,item})))
      .filter(({book,item}) => Number.isInteger(item.priority_rank) && !record(book.id + '-' + padded(item.episode)).done)
      .sort((a,b) => a.item.priority_rank - b.item.priority_rank);
    const next = $('lectureNext');
    next.replaceChildren();
    if (candidates.length) {
      const {book,item} = candidates[0];
      const b = element('button', '優先順位 ' + item.priority_rank + '｜' + book.title + '：' + item.title, 'primary');
      b.onclick = () => { selectBook(book); selectEpisode(item); };
      const ref=readingGuide.brief('lectures',book.id+'-'+padded(item.episode));
      if(ref)b.append(element('small',ref,'next-reading'));
      next.append(element('div','次に取り組む講義','label'), b);
    }
    $('lectureShelf').replaceChildren(...books.map(book => {
      const completed = book.episodes.filter(item => record(book.id + '-' + padded(item.episode)).done).length;
      const b = element('button', book.title + '（' + book.edition + '）');
      b.append(element('small', '　' + completed + ' / ' + book.episodes.length + '回'));
      b.setAttribute('aria-pressed', String(chosen && chosen.id === book.id));
      b.onclick = () => selectBook(book);
      return b;
    }));
    if (!chosen) return;
    const total = chosen.episodes.length;
    const completed = chosen.episodes.filter(e => record(chosen.id + '-' + padded(e.episode)).done).length;
    const progress = document.createElement('progress');
    progress.value = completed;
    progress.max = Math.max(total,1);
    $('lectureProgress').replaceChildren(element('span', completed + ' / ' + total + '回 学習済み'), progress);
  }

  function refreshOptions() {
    const select = $('lectureEpisode');
    const intro = element('option', '講義を選んでください');
    intro.value = '';
    select.replaceChildren(intro, ...chosen.episodes.map(e => {
      const priority = ['A','B','C'].includes(e.priority_tier) ? '［' + e.priority_tier + '］' : '';
      const ref=readingGuide.brief('lectures',chosen.id+'-'+padded(e.episode));
      const option = element('option', '第' + e.episode + '回　' + (ref ? ref + '｜' : '') + priority + e.title +
        (record(chosen.id + '-' + padded(e.episode)).done ? '（済）' : ''));
      option.value = String(e.episode);
      return option;
    }));
    if (episode) select.value = String(episode.episode);
    select.disabled = !chosen.episodes.length;
    select.onchange = () => {
      stop();
      if (!select.value) {
        request++;
        episode = null;
        $('lectureReader').replaceChildren();
        return;
      }
      selectEpisode(chosen.episodes.find(e => String(e.episode) === select.value));
    };
  }

  function selectBook(book) {
    stop();
    request++;
    episode = null;
    chosen = book;
    $('lectureReader').replaceChildren();
    refreshShelf();
    refreshOptions();
    $('lectureStatus').textContent = book.episodes.length ? '講義を選んで学習を始めよう。' : 'この教科書の講義一覧は準備中です。';
    try { localStorage.setItem(key + '.book', book.id); } catch {}
  }

  function paragraphs(parent, body) {
    for (const p of body.trim().split(/\n\s*\n/u)) parent.append(element('p', p));
  }

  function list(parent, values) {
    const ul = document.createElement('ul');
    for (const value of values) ul.append(element('li', value));
    parent.append(ul);
  }

  function detail(parent, title) {
    const node = document.createElement('details');
    node.append(element('summary', title));
    parent.append(node);
    return node;
  }

  function validateLesson(data, book, item) {
    if (!data || data.book_id !== book.id || Number(data.episode) !== item.episode ||
      !isText(data.title) || !isText(data.chapter) || !isText(data.text) ||
      !isText(data.practice) || !isText(data.model) ||
      !textArray(data.rubric) || !Array.isArray(data.sources) ||
      (data.key_points !== undefined && !textArray(data.key_points)) ||
      (data.glossary !== undefined && (!Array.isArray(data.glossary) ||
        !data.glossary.every(entry => isText(entry.term) && isText(entry.meaning))))) throw Error('bad lesson');
    if (data.audio !== null && data.audio !== undefined &&
      (data.audio !== padded(item.episode) + '.mp3' || !isText(data.credit))) throw Error('bad audio');
    const version = mediaVersion(item);
    if (version && (data.audio_sha256 !== version || !data.audio)) throw Error('lesson version mismatch');
    return data;
  }

  function addAudio(parent, lesson, id) {
    if (!lesson.audio) {
      parent.append(element('p', '音声ファイルは準備中です。下の本文で学べます。', 'dim'));
      return;
    }
    const audio = document.createElement('audio');
    audio.preload = 'metadata';
    audio.controls = true;
    audio.src = versioned('./lectures/' + chosen.id + '/' + lesson.audio, episode);
    audio.setAttribute('aria-label', lesson.title + 'の音声');
    parent.append(audio);
    const bar = element('div', undefined, 'lesson-controls');
    const back = element('button', '15秒戻る');
    const next = element('button', '15秒進む');
    back.onclick = () => {audio.currentTime = Math.max(0, audio.currentTime - 15);};
    next.onclick = () => {if (Number.isFinite(audio.duration)) audio.currentTime = Math.min(audio.duration, audio.currentTime + 15);};
    const speed = document.createElement('select');
    speed.setAttribute('aria-label', '講義の再生速度');
    for (const value of [.8,1,1.25,1.5,2]) {
      const opt = element('option', value + '倍速');
      opt.value = String(value);
      opt.selected = value === 1;
      speed.append(opt);
    }
    speed.onchange = () => { audio.playbackRate = Number(speed.value); };
    const download = element('a', 'MP3を保存', 'btn');
    download.href = audio.src;
    download.download = id + '.mp3';
    bar.append(back, next, speed, download);
    parent.append(bar);
    currentPlayer = audio;
    currentPlayerId = id;
    audio.onloadedmetadata = () => {
      const at = record(id).time;
      if (at > 0 && at < audio.duration - 1) audio.currentTime = at;
    };
    let savedAt = 0;
    audio.ontimeupdate = () => {
      if (currentPlayer === audio && Math.abs(audio.currentTime - savedAt) >= 5) {
        saveTime();
        savedAt = audio.currentTime;
      }
    };
    audio.onpause = () => { if (currentPlayer === audio) saveTime(); };
    audio.onerror = () => { bar.append(element('p', '音声を読み込めませんでした。本文は利用できます。', 'warn')); };
  }

  function render(lesson) {
    const reader = $('lectureReader');
    reader.replaceChildren(element('div','第' + lesson.episode + '回　/　' + lesson.chapter,'eyebrow'),
      element('h3', lesson.title));
    const reading=element('div',undefined,'reading-links');
    readingGuide.render(reading,'lectures',currentKey());
    reader.append(reading);
    if (['A','B','C'].includes(episode.priority_tier)) {
      const rank = Number.isInteger(episode.priority_rank) ? '（全講義の第' + episode.priority_rank + '位）' : '';
      reader.append(element('p', '学習の優先度：' + episode.priority_tier + rank, 'dim'));
    }
    const examRefs = Array.isArray(episode.exam_refs) ? episode.exam_refs : [];
    const examLinks = element('div',undefined,'lesson-controls');
    for (const ref of examRefs) {
      const match = typeof ref === 'string' && ref.match(/^(2020|2022|2023|2024|2025|2026)-0?([1-5])$/u);
      if (!match) continue;
      const link = element('a', match[1] + '年度 問' + match[2] + ' →');
      link.href = '#exam';
      link.onclick = () => { if (typeof select === 'function') select(match[1],Number(match[2])); };
      examLinks.append(link);
    }
    if (examLinks.children.length) reader.append(element('p','関連する過去問','label'),examLinks);
    const id = currentKey();
    addAudio(reader, lesson, id);
    const body = detail(reader, '講義の本文を読む');
    body.classList.add('lecture-body');
    paragraphs(body, lesson.text);
    if (lesson.key_points?.length) {
      const points = detail(reader, '今日の要点');
      list(points, lesson.key_points);
    }
    if (lesson.glossary?.length) {
      const glossary = detail(reader, '入試に必要な用語');
      const dl = document.createElement('dl');
      for (const item of lesson.glossary) {
        const term = element('div', undefined, 'lecture-term');
        term.append(element('dt', item.term),element('dd',item.meaning));
        dl.append(term);
      }
      glossary.append(dl);
    }
    const practice = detail(reader, '600字の練習問題');
    practice.append(element('p', lesson.practice));
    const model = detail(practice, '参考答案・自己採点の観点を見る');
    paragraphs(model, lesson.model);
    list(model, lesson.rubric);
    if (isText(lesson.verification?.method)) {
      const verification = detail(reader, '教材の確認範囲');
      verification.append(element('p', '公式過去問と公開専門資料をもとに作成した非公式の学習教材です。'));
    }
    const sources = detail(reader, '講義の参考資料');
    for (const source of lesson.sources) {
      if (!source || !isText(source.title) || !isText(source.url)) continue;
      try {
        const url = new URL(source.url);
        if (url.protocol !== 'https:' || url.username || url.password) continue;
        const anchor = element('a', source.title + ' ↗');
        anchor.href = url.href;
        anchor.target = '_blank';
        anchor.rel = 'noopener noreferrer';
        const p = element('p');
        p.append(anchor);
        sources.append(p);
      } catch {}
    }
    const controls = element('div',undefined,'lesson-controls');
    const label = element('label');
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.checked = record(id).done;
    label.append(checkbox, document.createTextNode('この講義を学習済みにする'));
    controls.append(label);
    reader.append(controls);
    checkbox.onchange = () => {
      store[id] = {...record(id), done: checkbox.checked};
      if (!save()) $('lectureStatus').textContent = 'この端末に保存できません。バックアップしてください。';
      refreshShelf();
      refreshOptions();
    };
  }

  async function selectEpisode(item) {
    if (!item || !chosen) return;
    stop();
    episode = item;
    const token = ++request;
    const book = chosen;
    try { localStorage.setItem(key + '.episode', String(item.episode)); } catch {}
    refreshOptions();
    $('lectureReader').replaceChildren(element('p', '講義を読み込み中…'));
    try {
      const response = await fetch(versioned('./lectures/' + book.id + '/' + padded(item.episode) + '.json', item));
      if (token !== request) return;
      if (response.status === 404) {
        $('lectureReader').replaceChildren(element('h3', item.title), element('p','講義本文・音声は準備中です。'));
        return;
      }
      if (!response.ok) throw Error('fetch failed');
      const lesson = validateLesson(await response.json(),book,item);
      if (token !== request) return;
      render(lesson);
    } catch {
      if (token === request) $('lectureReader').replaceChildren(element('p','講義を取得できません。時間をおいて再度読み込んでください。'));
    }
  }

  async function init() {
    try {
      let response;
      try {
        response = await fetch('./lectures/manifest.json', {cache: 'no-cache'});
      } catch {
        // Retain an available browser cache on network failure; local learning notes are untouched.
        response = await fetch('./lectures/manifest.json', {cache: 'force-cache'});
      }
      if (!response.ok) throw Error();
      books = validateManifest(await response.json());
      if (!books.length) throw Error();
      const lastBook = read(key + '.book');
      const lastEpisode = Number(read(key + '.episode'));
      selectBook(books.find(b => b.id === lastBook) || books[0]);
      const resume = chosen.episodes.find(e => e.episode === lastEpisode);
      if (lastBook === chosen.id && resume) selectEpisode(resume);
    } catch {
      $('lectureStatus').textContent = '講義一覧を読み込めませんでした。ページを再読み込みしてください。';
      $('lectureShelf').replaceChildren();
    }
  }

  window.addEventListener('pagehide', saveTime);
  init();
  return {
    backup() { saveTime(); return store; },
    validateProgress,
    restore(data) {
      const next = validateProgress(data);
      stop();
      const before = store;
      store = next;
      if (!save()) { store = before; throw Error('lecture storage failed'); }
      refreshShelf();
      if (chosen) refreshOptions();
      if (chosen && episode) selectEpisode(episode);
    }
  };
})();
