/* 发布页：编辑文章块，上传图片/视频，保存到服务器 /api/posts.jpg（需要发布密钥） */
(function () {
  'use strict';
  if (!document.getElementById('pub-app')) return;

  var KEY_STORE = 'blog-publish-key';
  function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function el(tag, attrs, html) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) if (attrs[k] != null) n.setAttribute(k, attrs[k]);
    if (html != null) n.innerHTML = html;
    return n;
  }
  function apiBase() { return (window.BlogStats && window.BlogStats.apiBase != null) ? window.BlogStats.apiBase : ''; }
  function parseJSON(text) {
    var t = String(text == null ? '' : text).replace(/^\uFEFF/, '');
    try { return JSON.parse(t); } catch (e) { return null; }
  }
  function key() { try { return localStorage.getItem(KEY_STORE) || ''; } catch (e) { return ''; } }
  function setKey(v) { try { localStorage.setItem(KEY_STORE, v); } catch (e) {} }

  function build() {
    var root = document.getElementById('pub-app');
    var idIn = el('input', { type: 'text', placeholder: '文章 id（留空自动生成）', id: 'pub-id' });
    var titleIn = el('input', { type: 'text', placeholder: '标题', id: 'pub-title' });
    var dateIn = el('input', { type: 'date', id: 'pub-date' });
    var excerptIn = el('input', { type: 'text', placeholder: '摘要（列表显示）', id: 'pub-excerpt' });
    var keyIn = el('input', { type: 'password', placeholder: '发布密钥', id: 'pub-key', autocomplete: 'off' });
    keyIn.value = key();
    var blocksBox = el('div', { id: 'pub-blocks' });
    var state = { blocks: [] };
    var wrap = el('div', { class: 'glass pad' });
    wrap.appendChild(el('h2', { style: 'margin-bottom:1rem' }, '文章信息'));
    [['文章 id', idIn], ['标题', titleIn], ['日期', dateIn], ['摘要', excerptIn], ['发布密钥', keyIn]].forEach(function (p) {
      var row = el('label', { style: 'display:block;margin:.5rem 0;font-size:.85rem;color:var(--ink-soft)' });
      row.appendChild(el('span', null, p[0] + '：'));
      row.appendChild(p[1]);
      wrap.appendChild(row);
    });
    dateIn.value = new Date().toISOString().slice(0, 10);

    var addBar = el('div', { class: 'row-end', style: 'margin:1rem 0' });
    function addBtn(label, type) {
      var b = el('button', { type: 'button', class: 'btn ghost sm' }, label);
      b.addEventListener('click', function () {
        if (type === 'image' || type === 'video') {
          var file = el('input', { type: 'file', accept: type === 'image' ? 'image/*' : 'video/*' });
          file.addEventListener('change', function () {
            if (!file.files || !file.files.length) return;
            uploadFile(file.files[0], type, function (url) {
              state.blocks.push({ type: type, url: url, caption: '' });
              renderBlocks();
            });
          });
          file.click();
          return;
        }
        state.blocks.push({ type: type, text: '' });
        renderBlocks();
      });
      return b;
    }
    addBar.appendChild(addBtn('+ 段落', 'p'));
    addBar.appendChild(addBtn('+ 小标题', 'h2'));
    addBar.appendChild(addBtn('+ 引用', 'quote'));
    addBar.appendChild(addBtn('+ 代码', 'code'));
    addBar.appendChild(addBtn('+ 图片', 'image'));
    addBar.appendChild(addBtn('+ 视频', 'video'));
    wrap.appendChild(addBar);
    wrap.appendChild(blocksBox);

    function renderBlocks() {
      blocksBox.innerHTML = '';
      state.blocks.forEach(function (b, i) {
        var box = el('div', { class: 'glass pad', style: 'margin-bottom:.8rem' });
        var head = el('div', { class: 'row-end', style: 'margin-bottom:.4rem' });
        head.appendChild(el('span', { class: 'sub small', style: 'margin-right:auto' }, (b.type || 'p') + ' #' + (i + 1)));
        var up = el('button', { type: 'button', class: 'btn ghost sm' }, '↑');
        up.addEventListener('click', function () { if (i > 0) { var t = state.blocks[i - 1]; state.blocks[i - 1] = state.blocks[i]; state.blocks[i] = t; renderBlocks(); } });
        var down = el('button', { type: 'button', class: 'btn ghost sm' }, '↓');
        down.addEventListener('click', function () { if (i < state.blocks.length - 1) { var t = state.blocks[i + 1]; state.blocks[i + 1] = state.blocks[i]; state.blocks[i] = t; renderBlocks(); } });
        var del = el('button', { type: 'button', class: 'btn ghost sm danger' }, '删除');
        del.addEventListener('click', function () { state.blocks.splice(i, 1); renderBlocks(); });
        head.appendChild(up); head.appendChild(down); head.appendChild(del);
        box.appendChild(head);
        if (b.type === 'image' || b.type === 'video') {
          if (b.type === 'image') {
            var im = el('img', { src: b.url, alt: '', style: 'max-width:100%;max-height:200px;display:block;border-radius:6px;margin-bottom:.4rem' });
            box.appendChild(im);
          } else {
            var v = el('video', { src: b.url, controls: '', style: 'max-width:100%;max-height:220px;display:block;border-radius:6px;margin-bottom:.4rem' });
            box.appendChild(v);
          }
          var cap = el('input', { type: 'text', placeholder: '图注（可选）', style: 'width:100%' });
          cap.value = b.caption || '';
          cap.addEventListener('input', function () { b.caption = cap.value; });
          box.appendChild(cap);
        } else if (b.type === 'code') {
          var ta = el('textarea', { rows: '5', style: 'width:100%;font-family:monospace' });
          ta.value = b.text || '';
          ta.addEventListener('input', function () { b.text = ta.value; });
          box.appendChild(ta);
        } else {
          var ta2 = el('textarea', { rows: b.type === 'p' ? '3' : '2', style: 'width:100%' });
          ta2.value = b.text || '';
          ta2.placeholder = '支持 **粗体**、`代码`、[文字](链接)';
          ta2.addEventListener('input', function () { b.text = ta2.value; });
          box.appendChild(ta2);
        }
        blocksBox.appendChild(box);
      });
    }
    renderBlocks();

    function uploadFile(file, kind, cb) {
      var fd = new FormData();
      fd.append('file', file);
      var xhr = new XMLHttpRequest();
      xhr.open('POST', apiBase() + '/api/posts.jpg?action=upload', true);
      xhr.setRequestHeader('X-Publish-Key', keyIn.value.trim());
      xhr.onload = function () {
        var d = parseJSON(xhr.responseText);
        if (xhr.status === 200 && d && d.ok) cb(d.url, d.kind);
        else alert((d && d.error) || ('上传失败 HTTP ' + xhr.status));
      };
      xhr.onerror = function () { alert('上传失败，请检查网络'); };
      xhr.send(fd);
    }

    var saveBtn = el('button', { type: 'button', class: 'btn' }, '保存文章');
    saveBtn.addEventListener('click', function () {
      var body = {
        id: idIn.value.trim(), title: titleIn.value.trim(), date: dateIn.value,
        excerpt: excerptIn.value.trim(), blocks: state.blocks
      };
      if (!body.title) { alert('标题不能为空'); return; }
      setKey(keyIn.value.trim());
      var xhr = new XMLHttpRequest();
      xhr.open('POST', apiBase() + '/api/posts.jpg?action=save', true);
      xhr.setRequestHeader('Content-Type', 'application/json');
      xhr.setRequestHeader('X-Publish-Key', keyIn.value.trim());
      xhr.onload = function () {
        var d = parseJSON(xhr.responseText);
        if (xhr.status === 200 && d && d.ok) {
          idIn.value = d.id;
          alert('已保存：' + d.id);
        } else alert((d && d.error) || ('保存失败 HTTP ' + xhr.status));
      };
      xhr.onerror = function () { alert('保存失败，请检查网络'); };
      xhr.send(JSON.stringify(body));
    });
    var bar = el('div', { class: 'row-end', style: 'margin-top:1rem' });
    bar.appendChild(saveBtn);
    wrap.appendChild(bar);
    root.appendChild(wrap);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
})();
