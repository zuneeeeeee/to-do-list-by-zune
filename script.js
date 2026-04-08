import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  signOut
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import {
  getFirestore,
  collection,
  addDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  doc,
  query,
  where,
  orderBy,
  onSnapshot
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyAY3JsqwFz6D6Oo6W4CRmc6IQud3O45-WA",
  authDomain: "lowpass-a1e08.firebaseapp.com",
  projectId: "lowpass-a1e08",
  storageBucket: "lowpass-a1e08.firebasestorage.app",
  messagingSenderId: "355343451064",
  appId: "1:355343451064:web:67ca4082499a40b0af054d",
  measurementId: "G-X6FQWEPE01"
};

const app  = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db   = getFirestore(app);
const googleProvider = new GoogleAuthProvider();

// ===== State =====
let currentUser = null;
let tasks = [];
let currentFilter = 'all';
let unsubscribe = null;

// ===== Auth UI =====
let authMode = 'login';

window.switchTab = function(mode) {
  authMode = mode;
  document.getElementById('tabLogin').classList.toggle('active', mode === 'login');
  document.getElementById('tabRegister').classList.toggle('active', mode === 'register');
  document.getElementById('btnEmailAuth').textContent = mode === 'login' ? 'เข้าสู่ระบบ' : 'สมัครสมาชิก';
  hideError();
};

window.handleEmailAuth = async function() {
  const email    = document.getElementById('authEmail').value.trim();
  const password = document.getElementById('authPassword').value;
  if (!email || !password) return showError('กรุณากรอกอีเมลและรหัสผ่าน');
  try {
    if (authMode === 'login') {
      await signInWithEmailAndPassword(auth, email, password);
    } else {
      await createUserWithEmailAndPassword(auth, email, password);
    }
  } catch (e) {
    showError(friendlyError(e.code));
  }
};

window.handleGoogleLogin = async function() {
  try {
    await signInWithPopup(auth, googleProvider);
  } catch (e) {
    showError(friendlyError(e.code));
  }
};

window.handleLogout = async function() {
  if (unsubscribe) unsubscribe();
  await signOut(auth);
};

function showError(msg) {
  const el = document.getElementById('authError');
  el.textContent = msg;
  el.style.display = 'block';
}

function hideError() {
  document.getElementById('authError').style.display = 'none';
}

function friendlyError(code) {
  const map = {
    'auth/user-not-found':      'ไม่พบบัญชีนี้ กรุณาสมัครสมาชิกก่อน',
    'auth/wrong-password':      'รหัสผ่านไม่ถูกต้อง',
    'auth/email-already-in-use':'อีเมลนี้มีผู้ใช้แล้ว',
    'auth/invalid-email':       'รูปแบบอีเมลไม่ถูกต้อง',
    'auth/weak-password':       'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร',
    'auth/popup-closed-by-user':'ปิด popup ก่อนเสร็จ ลองใหม่อีกครั้ง',
    'auth/invalid-credential':  'อีเมลหรือรหัสผ่านไม่ถูกต้อง',
  };
  return map[code] || 'เกิดข้อผิดพลาด กรุณาลองใหม่';
}

// ===== Auth State =====
onAuthStateChanged(auth, user => {
  currentUser = user;
  if (user) {
    document.getElementById('authScreen').style.display = 'none';
    document.getElementById('appScreen').style.display  = 'block';
    document.getElementById('userName').textContent = user.displayName || user.email;
    if (user.photoURL) {
      const av = document.getElementById('userAvatar');
      av.src = user.photoURL;
      av.style.display = 'block';
    }
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('dateInput').value = today;
    listenTasks();
  } else {
    document.getElementById('authScreen').style.display = 'flex';
    document.getElementById('appScreen').style.display  = 'none';
    tasks = [];
    render();
  }
});

// ===== Firestore =====
function listenTasks() {
  if (unsubscribe) unsubscribe();
  const q = query(
    collection(db, 'tasks'),
    where('uid', '==', currentUser.uid),
    orderBy('created', 'desc')
  );
  unsubscribe = onSnapshot(q, snapshot => {
    tasks = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
    render();
  });
}

window.addTask = async function() {
  const text = document.getElementById('taskInput').value.trim();
  if (!text) { document.getElementById('taskInput').focus(); return; }
  const task = {
    uid:      currentUser.uid,
    text,
    subject:  document.getElementById('subjectSelect').value,
    priority: document.getElementById('prioritySelect').value,
    date:     document.getElementById('dateInput').value,
    done:     false,
    created:  new Date().toISOString()
  };
  await addDoc(collection(db, 'tasks'), task);
  document.getElementById('taskInput').value = '';
  document.getElementById('subjectSelect').value = '';
  document.getElementById('prioritySelect').value = 'medium';
  document.getElementById('dateInput').value = new Date().toISOString().split('T')[0];
};

window.toggleDone = async function(id) {
  const t = tasks.find(t => t.id === id);
  if (t) await updateDoc(doc(db, 'tasks', id), { done: !t.done });
};

window.deleteTask = async function(id) {
  await deleteDoc(doc(db, 'tasks', id));
};

window.editTask = async function(id) {
  const t = tasks.find(t => t.id === id);
  if (!t) return;
  const el = document.querySelector(`.task-text[data-id="${id}"]`);
  if (!el) return;

  // เปลี่ยนเป็น input
  const input = document.createElement('input');
  input.type = 'text';
  input.value = t.text;
  input.style.cssText = 'flex:1;background:var(--surface2);border:1px solid var(--accent);border-radius:6px;padding:4px 10px;color:var(--text);font-family:inherit;font-size:14px;outline:none;width:100%';
  el.replaceWith(input);
  input.focus();
  input.select();

  async function save() {
    const newText = input.value.trim();
    if (newText && newText !== t.text) {
      await updateDoc(doc(db, 'tasks', id), { text: newText });
    } else {
      render();
    }
  }

  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') save();
    if (e.key === 'Escape') render();
  });
  input.addEventListener('blur', save);
};

// ===== Filter =====
window.setFilter = function(f, btn) {
  currentFilter = f;
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  btn.classList.add('active');
  render();
};

function isOverdue(task) {
  if (!task.date || task.done) return false;
  const today = new Date(); today.setHours(0,0,0,0);
  const [y, m, d] = task.date.split('-');
  return new Date(y, m-1, d) < today;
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

function formatDate(d) {
  if (!d) return null;
  const [y, m, day] = d.split('-');
  return `${day}/${m}/${y}`;
}

function escHtml(s) {
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// ===== Render =====
function render() {
  const list     = document.getElementById('taskList');
  const filtered = getFiltered();

  const total  = tasks.length;
  const done   = tasks.filter(t => t.done).length;
  const urgent = tasks.filter(t => t.priority === 'high' && !t.done).length;
  document.getElementById('statAll').textContent    = total;
  document.getElementById('statDone').textContent   = done;
  document.getElementById('statUrgent').textContent = urgent;

  const pct = total ? Math.round((done / total) * 100) : 0;
  document.getElementById('progressPct').textContent  = pct + '%';
  document.getElementById('progressFill').style.width = pct + '%';

  if (!filtered.length) {
    list.innerHTML = `<div class="empty"><div class="empty-icon">📭</div><div class="empty-text">ไม่มีงานในหมวดนี้</div></div>`;
    return;
  }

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
          <div class="checkbox ${t.done ? 'checked' : ''}" onclick="toggleDone('${t.id}')"></div>
          <div class="task-content">
            <div class="task-text" data-id="${t.id}" ondblclick="editTask('${t.id}')" title="ดับเบิลคลิกเพื่อแก้ไข">${escHtml(t.text)}</div>
            <div class="task-meta">
              ${t.subject ? `<span class="tag tag-subject">${escHtml(t.subject)}</span>` : ''}
              <span class="priority-badge ${priorityClass[t.priority]}">${priorityLabel[t.priority]}</span>
              ${t.date ? `<span class="tag ${overdue && !t.done ? 'tag-overdue' : 'tag-date'}">${overdue && !t.done ? '⚠️ ' : '📅 '}${formatDate(t.date)}</span>` : ''}
            </div>
          </div>
          <button class="btn-delete" onclick="deleteTask('${t.id}')" title="ลบงาน">×</button>
        </div>`;
    });
  }
  list.innerHTML = html;
}

// Enter to add
document.getElementById('taskInput').addEventListener('keydown', e => {
  if (e.key === 'Enter') window.addTask();
});