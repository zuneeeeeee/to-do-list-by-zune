let tasks = JSON.parse(localStorage.getItem('studyflow_tasks') || '[]');
let currentFilter = 'all';

function save() {
  localStorage.setItem('studyflow_tasks', JSON.stringify(tasks));
}

function formatDate(d) {
  if (!d) return null;
  const [y, m, day] = d.split('-');
  return `${day}/${m}/${y}`;
}

function isOverdue(task) {
  if (!task.date || task.done) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [y, m, d] = task.date.split('-');
  const td = new Date(y, m - 1, d);
  return td < today;
}

function addTask() {
  const text = document.getElementById('taskInput').value.trim();
  if (!text) {
    document.getElementById('taskInput').focus();
    return;
  }

  const task = {
    id: Date.now(),
    text,
    subject: document.getElementById('subjectSelect').value,
    priority: document.getElementById('prioritySelect').value,
    date: document.getElementById('dateInput').value,
    done: false,
    created: new Date().toISOString(),
  };

  tasks.unshift(task);
  save();

  document.getElementById('taskInput').value = '';
  document.getElementById('subjectSelect').value = '';
  document.getElementById('prioritySelect').value = 'medium';
  document.getElementById('dateInput').value = '';

  render();
}

function toggleDone(id) {
  const t = tasks.find(t => t.id === id);
  if (t) {
    t.done = !t.done;
    save();
    render();
  }
}

function deleteTask(id) {
  tasks = tasks.filter(t => t.id !== id);
  save();
  render();
}

function setFilter(f, btn) {
  currentFilter = f;
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  render();
}

function getFiltered() {
  return tasks.filter(t => {
    if (currentFilter === 'pending') return !t.done;
    if (currentFilter === 'done')    return t.done;
    if (currentFilter === 'high')    return t.priority === 'high' && !t.done;
    if (currentFilter === 'overdue') return isOverdue(t);
    return true;
  });
}

function escHtml(s) {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function render() {
  const list = document.getElementById('taskList');
  const filtered = getFiltered();

  // Update stats
  const total  = tasks.length;
  const done   = tasks.filter(t => t.done).length;
  const urgent = tasks.filter(t => t.priority === 'high' && !t.done).length;

  document.getElementById('statAll').textContent    = total;
  document.getElementById('statDone').textContent   = done;
  document.getElementById('statUrgent').textContent = urgent;

  // Update progress bar
  const pct = total ? Math.round((done / total) * 100) : 0;
  document.getElementById('progressPct').textContent   = pct + '%';
  document.getElementById('progressFill').style.width  = pct + '%';

  // Empty state
  if (!filtered.length) {
    list.innerHTML = `
      <div class="empty">
        <div class="empty-icon">📭</div>
        <div class="empty-text">ไม่มีงานในหมวดนี้</div>
      </div>`;
    return;
  }

  // Group by subject
  const groups = {};
  filtered.forEach(t => {
    const key = t.subject || 'ทั่วไป';
    if (!groups[key]) groups[key] = [];
    groups[key].push(t);
  });

  const priorityLabel = { high: '🔴 เร่งด่วน', medium: '🔶 ปานกลาง', low: '🟢 ไม่เร่ง' };
  const priorityClass = { high: 'p-high', medium: 'p-medium', low: 'p-low' };

  let html = '';
  for (const [subject, items] of Object.entries(groups)) {
    html += `<div class="category-label">${subject}</div>`;

    items.forEach(t => {
      const overdue = isOverdue(t);
      html += `
        <div class="task-item priority-${t.priority} ${t.done ? 'done' : ''}">
          <div class="checkbox ${t.done ? 'checked' : ''}" onclick="toggleDone(${t.id})"></div>
          <div class="task-content">
            <div class="task-text">${escHtml(t.text)}</div>
            <div class="task-meta">
              ${t.subject ? `<span class="tag tag-subject">${escHtml(t.subject)}</span>` : ''}
              <span class="priority-badge ${priorityClass[t.priority]}">${priorityLabel[t.priority]}</span>
              ${t.date
                ? `<span class="tag ${overdue && !t.done ? 'tag-overdue' : 'tag-date'}">
                     ${overdue && !t.done ? '⚠️ ' : '📅 '}${formatDate(t.date)}
                   </span>`
                : ''}
            </div>
          </div>
          <button class="btn-delete" onclick="deleteTask(${t.id})" title="ลบงาน">×</button>
        </div>`;
    });
  }

  list.innerHTML = html;
}

// Enter key shortcut
document.getElementById('taskInput').addEventListener('keydown', e => {
  if (e.key === 'Enter') addTask();
});

// Default date = today
const todayStr = new Date().toISOString().split('T')[0];
document.getElementById('dateInput').value = todayStr;

render();

// Seed example tasks on first load
if (!tasks.length) {
  tasks = [
    { id: 1, text: 'ส่งรายงานวิชาเคมี เรื่องพันธะเคมี',           subject: 'เคมี',         priority: 'high',   date: todayStr, done: false, created: new Date().toISOString() },
    { id: 2, text: 'อ่านบท 3-5 วิชาคณิตศาสตร์เพื่อเตรียมสอบ', subject: 'คณิตศาสตร์', priority: 'medium', date: '',        done: false, created: new Date().toISOString() },
    { id: 3, text: 'ทำแบบฝึกหัด Grammar ชุดที่ 2',                subject: 'ภาษาอังกฤษ', priority: 'low',    date: '',        done: true,  created: new Date().toISOString() },
  ];
  save();
  render();
}