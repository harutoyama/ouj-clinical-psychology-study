/* Render public reference material independently of the learner's notebook.
 * No learner data is read or uploaded by this module.
 */
'use strict';

const referenceAnswers = (() => {
  const status = document.getElementById('referenceStatus');
  const section = document.getElementById('referenceContent');
  const details = document.getElementById('referenceDetails');
  let request = 0;

  const text = (tag, value, className) => {
    const node = document.createElement(tag);
    node.textContent = value;
    if (className) node.className = className;
    return node;
  };

  function count(textValue) {
    const plain = Array.from(textValue.replace(/[A-Za-zＡ-Ｚａ-ｚ\r\n]/gu, '')).length;
    const alphabets = (textValue.match(/[A-Za-zＡ-Ｚａ-ｚ]+/gu) || [])
      .reduce((sum, word) => sum + Math.ceil(word.length / 2), 0);
    const raw = Array.from(textValue.replace(/[\r\n]/gu, '')).length;
    return { raw, squares: plain + alphabets };
  }

  function setStatus(value, kind) {
    status.textContent = value;
    status.className = 'reference-status ' + kind;
    section.replaceChildren();
  }

  function paragraphs(parent, value) {
    value.trim().split(/\n\s*\n/u)
      .forEach(paragraph => parent.append(text('p', paragraph)));
  }

  function list(parent, values) {
    const ul = document.createElement('ul');
    for (const value of values) ul.append(text('li', value));
    parent.append(ul);
  }

  function subsection(title) {
    const block = document.createElement('details');
    block.append(text('summary', title));
    section.append(block);
    return block;
  }

  const validString = value => typeof value === 'string' && value.trim().length > 0;
  const strings = value => Array.isArray(value) && value.every(validString);
  const safeUrl = value => {
    try {
      const parsed = new URL(value);
      return parsed.protocol === 'https:' && !parsed.username && !parsed.password ? parsed.href : null;
    } catch {
      return null;
    }
  };

  function validate(data, year, question) {
    if (!data || Number(data.year) !== Number(year) || Number(data.question) !== question ||
      !['pending', 'draft', 'verified'].includes(data.status)) throw Error('invalid record');
    if (data.status === 'pending') return;
    if (!validString(data.answer) || !Number.isInteger(data.character_count) ||
      data.character_count < 1 || !strings(data.rubric) ||
      !Array.isArray(data.sources) || !Array.isArray(data.public_answer_comparison) ||
      !data.verification || !Number.isInteger(data.verification.rounds) ||
      !strings(data.verification.notes)) throw Error('invalid record');
    for (const source of data.sources) {
      if (!validString(source.title) || !safeUrl(source.url) ||
          !validString(source.locator) || !validString(source.supports)) throw Error('invalid source');
    }
    for (const comparison of data.public_answer_comparison) {
      if (!validString(comparison.title) || !safeUrl(comparison.url) ||
          !validString(comparison.summary)) throw Error('invalid comparison');
    }
    if (data.status === 'verified' &&
        (!data.rubric.length || !data.sources.length || data.verification.rounds < 3 ||
         !data.verification.notes.length || count(data.answer).squares > 600)) {
      throw Error('verified record lacks validation');
    }
  }

  function sourceLink(parent, title, url) {
    const anchor = text('a', title + ' ↗');
    anchor.href = safeUrl(url);
    anchor.target = '_blank';
    anchor.rel = 'noopener noreferrer';
    parent.append(anchor);
  }

  function render(data) {
    if (data.status === 'pending') {
      setStatus('参考答案の準備中', 'pending');
      section.append(text('p', '大学の公式問題を開いて，自分の答案を書けます。根拠を確認した独自の参考答案は順次掲載します。'));
      return;
    }
    const verified = data.status === 'verified';
    const size = count(data.answer);
    setStatus(verified ? '根拠照合済み・独自参考答案' : '検証中・非確定の参考答案', verified ? 'verified' : 'pending');
    section.append(text('p', verified ? '独立した検証を経た学習用の答案例です。大学の公式解答・採点基準ではありません。' : 'まだ検証を終えていない答案です。正答として扱わないでください。', 'dim'));
    const score = text('p', size.raw + '字（原稿用紙換算の目安 ' + size.squares + ' / 600マス）', 'reference-count');
    if (size.squares > 600) score.classList.add('warn');
    section.append(score);
    const answer = document.createElement('div');
    answer.className = 'reference-answer';
    paragraphs(answer, data.answer);
    section.append(answer);

    const rubric = subsection('自己採点の観点（サイト独自）');
    list(rubric, data.rubric);
    const sources = subsection('参照した資料・根拠（' + data.sources.length + '件）');
    if (!data.sources.length) sources.append(text('p', '確認中です。'));
    for (const source of data.sources) {
      const card = document.createElement('article');
      card.className = 'source-card';
      sourceLink(card, source.title, source.url);
      card.append(text('p', '参照箇所：' + source.locator, 'dim'));
      card.append(text('p', source.supports));
      sources.append(card);
    }
    const comparison = subsection('公開されている有志の解答との比較');
    if (!data.public_answer_comparison.length) comparison.append(text('p', '比較に利用できる公開答案は未確認です。'));
    for (const item of data.public_answer_comparison) {
      const card = document.createElement('article');
      card.className = 'source-card';
      sourceLink(card, item.title, item.url);
      card.append(text('p', item.summary));
      comparison.append(card);
    }
    const review = subsection('検証の履歴');
    review.append(text('p', '確認ラウンド：' + data.verification.rounds + '回'));
    list(review, data.verification.notes);
  }

  async function load(year, question) {
    const token = ++request;
    details.open = false;
    setStatus('参考答案を読み込み中…', 'pending');
    try {
      const response = await fetch('./answers/' + year + '-' + question + '.json');
      if (token !== request) return;
      if (response.status === 404) {
        render({status:'pending'});
        return;
      }
      if (!response.ok) throw Error('request failed');
      const data = await response.json();
      if (token !== request) return;
      validate(data, year, question);
      render(data);
    } catch {
      if (token !== request) return;
      setStatus('参考答案を取得できません', 'pending');
      section.append(text('p', '少し時間をおいてページを読み込み直してください。'));
    }
  }
  return { load };
})();
