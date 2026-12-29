(() => {
  const STORAGE_KEY = 'b48a010-daily-calendar-events-v1';
  const categoryStyles = {
    '上課': { color: '#6489db', bg: '#edf3ff' },
    '作業': { color: '#e5a14f', bg: '#fff5e9' },
    '生活': { color: '#58ae89', bg: '#eaf7f1' }
  };
  const form = document.querySelector('#event-form');
  const formDate = document.querySelector('#event-date');
  const selectedDate = document.querySelector('#selected-date');
  const list = document.querySelector('#event-list');
  const count = document.querySelector('#event-count');
  const selectedLabel = document.querySelector('#selected-date-label');
  const todayDisplay = document.querySelector('#today-display');
  const statTotal = document.querySelector('#stat-total');
  const statCompleted = document.querySelector('#stat-completed');
  const statPending = document.querySelector('#stat-pending');
  const progressLabel = document.querySelector('#progress-label');
  const progressTrack = document.querySelector('#progress-track');
  const progressFill = document.querySelector('#progress-fill');
  const clearDayButton = document.querySelector('#clear-day');
  let events = loadEvents();

  function localDateString(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function formatDate(value, options) {
    const [year, month, day] = value.split('-').map(Number);
    return new Intl.DateTimeFormat('zh-TW', options).format(new Date(year, month - 1, day));
  }

  function loadEvents() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
      return Array.isArray(saved) ? saved.filter(item => item && typeof item.id === 'string' && typeof item.date === 'string' && typeof item.time === 'string' && typeof item.title === 'string') : [];
    } catch (error) {
      return [];
    }
  }

  function saveEvents() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(events));
    } catch (error) {
      window.alert('目前無法儲存行程，請確認瀏覽器允許使用本機儲存空間。');
    }
  }

  function render() {
    const date = selectedDate.value;
    const dayEvents = events.filter(event => event.date === date).sort((a, b) => a.time.localeCompare(b.time));
    const todayEvents = events.filter(event => event.date === today);
    const completedCount = todayEvents.filter(event => event.completed).length;
    const pendingCount = todayEvents.length - completedCount;
    const progress = todayEvents.length ? Math.round(completedCount / todayEvents.length * 100) : 0;
    statTotal.textContent = todayEvents.length;
    statCompleted.textContent = completedCount;
    statPending.textContent = pendingCount;
    progressLabel.textContent = `${progress}%`;
    progressTrack.setAttribute('aria-valuenow', String(progress));
    progressFill.style.width = `${progress}%`;
    selectedLabel.textContent = formatDate(date, { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' });
    count.textContent = `${dayEvents.length} 項行程`;
    list.replaceChildren();

    if (!dayEvents.length) {
      const empty = document.createElement('div');
      empty.className = 'empty-state';
      empty.innerHTML = '<span class="empty-icon" aria-hidden="true">☼</span><strong>這天還沒有安排行程</strong><span>新增一項行程，開始規劃你的日常吧。</span>';
      list.append(empty);
      return;
    }

    dayEvents.forEach(event => {
      const style = categoryStyles[event.category] || categoryStyles['生活'];
      const row = document.createElement('article');
      row.className = `event-item${event.completed ? ' completed' : ''}`;
      row.style.setProperty('--event-color', style.color);
      row.style.setProperty('--event-bg', style.bg);

      const time = document.createElement('time');
      time.className = 'event-time';
      time.textContent = event.time;
      const rail = document.createElement('span');
      rail.className = 'event-rail';
      rail.setAttribute('aria-hidden', 'true');
      const main = document.createElement('div');
      main.className = 'event-main';
      const title = document.createElement('p');
      title.className = 'event-title';
      title.textContent = event.title;
      const meta = document.createElement('div');
      meta.className = 'event-meta';
      const tag = document.createElement('span');
      tag.className = 'event-tag';
      tag.textContent = event.category || '生活';
      meta.append(tag);
      if (event.completed) {
        const status = document.createElement('span');
        status.textContent = '已完成';
        meta.append(status);
      }
      main.append(title, meta);

      const actions = document.createElement('div');
      actions.className = 'event-actions';
      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'icon-button';
      toggle.textContent = event.completed ? '↶' : '✓';
      toggle.setAttribute('aria-label', event.completed ? `取消完成：${event.title}` : `標記完成：${event.title}`);
      toggle.title = event.completed ? '取消完成' : '標記完成';
      toggle.addEventListener('click', () => {
        events = events.map(item => item.id === event.id ? { ...item, completed: !item.completed } : item);
        saveEvents();
        render();
      });
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'icon-button delete';
      remove.textContent = '×';
      remove.setAttribute('aria-label', `刪除：${event.title}`);
      remove.title = '刪除行程';
      remove.addEventListener('click', () => {
        events = events.filter(item => item.id !== event.id);
        saveEvents();
        render();
      });
      actions.append(toggle, remove);
      row.append(time, rail, main, actions);
      list.append(row);
    });
  }

  const today = localDateString();
  todayDisplay.textContent = formatDate(today, { month: 'long', day: 'numeric', weekday: 'short' });
  formDate.value = today;
  selectedDate.value = today;
  selectedDate.addEventListener('change', render);
  formDate.addEventListener('change', () => { selectedDate.value = formDate.value; render(); });
  clearDayButton.addEventListener('click', () => {
    const date = today;
    const dayEvents = events.filter(item => item.date === date);
    if (!dayEvents.length) {
      window.alert('這一天目前沒有行程。');
      return;
    }
    const readableDate = '今天';
    if (!window.confirm(`確定要清空 ${readableDate} 的 ${dayEvents.length} 項行程嗎？此操作無法復原。`)) return;
    events = events.filter(item => item.date !== date);
    saveEvents();
    render();
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(form);
    const title = String(data.get('title') || '').trim();
    if (!title) return;
    events.push({
      id: globalThis.crypto?.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`,
      date: String(data.get('date')),
      time: String(data.get('time')),
      title,
      category: String(data.get('category') || '生活'),
      completed: false
    });
    events.sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
    saveEvents();
    selectedDate.value = String(data.get('date'));
    form.reset();
    formDate.value = selectedDate.value;
    document.querySelector('#event-time').value = '09:00';
    document.querySelector('#event-title').focus();
    render();
  });

  render();
})();
