import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";

const auth = getAuth();

// 1. เช็คสถานะการ Login
onAuthStateChanged(auth, (user) => {
  if (user) {
    document.getElementById('user-display').innerText = `งานของมึงเอง: ${user.displayName}`;
  } else {
    window.location.href = "index.html"; // ถ้าไม่ได้ Login ไล่กลับหน้าแรก
  }
});

// 2. ปุ่ม Logout
document.getElementById('logout-btn').addEventListener('click', () => {
  signOut(auth).then(() => {
    window.location.href = "index.html";
  });
});

// 3. (Optional) โค้ดเพิ่มงานเบื้องต้นแบบยังไม่ลง Database
document.getElementById('add-btn').addEventListener('click', () => {
  const task = document.getElementById('todo-input').value;
  if(task) {
    const li = document.createElement('li');
    li.innerText = task;
    document.getElementById('todo-list').appendChild(li);
    document.getElementById('todo-input').value = ""; // เคลียร์ช่องพิมพ์
  }
});