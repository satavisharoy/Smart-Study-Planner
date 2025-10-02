// Smart Study Planner - app.js
// Stores tasks in localStorage under key 'smartStudyPlannerTasks'

const STORAGE_KEY = 'smartStudyPlannerTasks';
let tasks = [];

// --- Helpers ---
const $ = selector => document.querySelector(selector);
const formatDate = iso => {
  if(!iso) return '';
  const d = new Date(iso);
  if (isNaN(d)) return iso;
  return d.toLocaleDateString() + (iso.includes('T') ? ' ' + d.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'}) : '');
};

// Priority sort value
const priorityOrder = p => (p === 'high' ? 1 : p === 'medium' ? 2 : 3);

// --- Persistence ---
function loadTasks(){
  const raw = localStorage.getItem(STORAGE_KEY);
  tasks = raw ? JSON.parse(raw) : [];
}
function saveTasks(){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

// --- UI Rendering ---
function renderTasks(){
  const list = $('#tasks-list');
  list.innerHTML = '';

  // Filtering
  const search = $('#search').value.trim().toLowerCase();
  const subjectFilter = $('#filter-subject').value;
  const status = $('#filter-status').value;

  const filtered = tasks.filter(t => {
    if (search && !t.title.toLowerCase().includes(search)) return false;
    if (subjectFilter && t.subject !== subjectFilter) return false;
    if (status === 'pending' && t.completed) return false;
    if (status === 'completed' && !t.completed) return false;
    return true;
  });

  // sort by completion then priority then due date
  filtered.sort((a,b)=>{
    if(a.completed !== b.completed) return a.completed ? 1 : -1;
    const pa = priorityOrder(a.priority), pb = priorityOrder(b.priority);
    if(pa !== pb) return pa - pb;
    return new Date(a.dueDate || 0) - new Date(b.dueDate || 0);
  });

  if(filtered.length === 0){
    list.innerHTML = `<div class="small-muted">No tasks yet. Add one from the left.</div>`;
  } else {
    for(const t of filtered){
      const card = document.createElement('div');
      card.className = 'task-card';
      card.dataset.id = t.id;

      const left = document.createElement('div');
      left.className = 'task-left';

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.checked = !!t.completed;
      checkbox.title = 'Mark complete';
      checkbox.addEventListener('change', () => toggleComplete(t.id));

      const meta = document.createElement('div');
      meta.className = 'task-meta';
      const title = document.createElement('div');
      title.className = 'task-title';
      title.textContent = t.title + (t.completed ? ' ✓' : '');

      const sub = document.createElement('div');
      sub.className = 'small-muted';
      const due = t.dueDate ? (t.dueTime ? `${t.dueDate} ${t.dueTime}` : t.dueDate) : '';
      sub.textContent = (t.subject ? t.subject + ' • ' : '') + (t.dueDate ? formatDate(t.dueDate + (t.dueTime ? 'T' + t.dueTime : '')) : 'No due date');

      const notes = document.createElement('div');
      notes.className = 'small-muted';
      notes.textContent = t.notes ? t.notes : '';

      meta.appendChild(title);
      meta.appendChild(sub);
      if(t.notes) meta.appendChild(notes);

      left.appendChild(checkbox);
      left.appendChild(meta);

      const right = document.createElement('div');
      right.className = 'actions';

      const priorityBadge = document.createElement('span');
      priorityBadge.className = `badge ${t.priority}`;
      priorityBadge.textContent = t.priority.charAt(0).toUpperCase() + t.priority.slice(1);

      const editBtn = document.createElement('button');
      editBtn.className = 'icon-btn';
      editBtn.innerHTML = '✏️';
      editBtn.title = 'Edit';
      editBtn.addEventListener('click', () => startEditTask(t.id));

      const delBtn = document.createElement('button');
      delBtn.className = 'icon-btn';
      delBtn.innerHTML = '🗑️';
      delBtn.title = 'Delete';
      delBtn.addEventListener('click', () => deleteTask(t.id));

      right.appendChild(priorityBadge);
      right.appendChild(editBtn);
      right.appendChild(delBtn);

      card.appendChild(left);
      card.appendChild(right);

      list.appendChild(card);
    }
  }

  renderProgress();
  populateSubjectFilter();
}

function renderProgress(){
  const total = tasks.length;
  const completed = tasks.filter(t => t.completed).length;
  const pct = total === 0 ? 0 : Math.round((completed / total) * 100);
  $('#progress-bar').style.width = pct + '%';
  $('#progress-text').textContent = `${completed} of ${total} tasks completed • ${pct}%`;
}

// update subject filter options based on current tasks
function populateSubjectFilter(){
  const select = $('#filter-subject');
  const subjects = Array.from(new Set(tasks.map(t => t.subject).filter(Boolean)));
  // remove all except first option
  select.innerHTML = '<option value="">All subjects</option>';
  for(const s of subjects){
    const opt = document.createElement('option');
    opt.value = s;
    opt.textContent = s;
    select.appendChild(opt);
  }
}

// --- CRUD operations ---
function addTask(data){
  const id = Date.now().toString();
  const task = { id, title: data.title, subject: data.subject, dueDate: data.dueDate, dueTime: data.dueTime, priority: data.priority, notes: data.notes, completed: false, createdAt: new Date().toISOString() };
  tasks.push(task);
  saveTasks();
  renderTasks();
}

function startEditTask(id){
  const t = tasks.find(x => x.id === id);
  if(!t) return;
  $('#task-id').value = t.id;
  $('#title').value = t.title;
  $('#subject').value = t.subject || '';
  $('#due-date').value = t.dueDate || '';
  $('#due-time').value = t.dueTime || '';
  $('#priority').value = t.priority || 'medium';
  $('#notes').value = t.notes || '';
  $('#form-title').textContent = 'Edit Task';
  $('#save-btn').textContent = 'Update Task';
  window.scrollTo({top:0,behavior:'smooth'});
}

function updateTask(id, data){
  const idx = tasks.findIndex(x => x.id === id);
  if(idx === -1) return;
  tasks[idx] = {...tasks[idx], ...data};
  saveTasks();
  renderTasks();
  clearForm();
}

function deleteTask(id){
  if(!confirm('Delete this task?')) return;
  tasks = tasks.filter(t => t.id !== id);
  saveTasks();
  renderTasks();
}

function toggleComplete(id){
  const idx = tasks.findIndex(x => x.id === id);
  if(idx === -1) return;
  tasks[idx].completed = !tasks[idx].completed;
  saveTasks();
  renderTasks();
}

// --- Form handling ---
function clearForm(){
  $('#task-id').value = '';
  $('#title').value = '';
  $('#subject').value = '';
  $('#due-date').value = '';
  $('#due-time').value = '';
  $('#priority').value = 'medium';
  $('#notes').value = '';
  $('#form-title').textContent = 'Add a Task';
  $('#save-btn').textContent = 'Add Task';
}

function handleFormSubmit(e){
  e.preventDefault();
  const id = $('#task-id').value;
  const data = {
    title: $('#title').value.trim(),
    subject: $('#subject').value.trim(),
    dueDate: $('#due-date').value || '',
    dueTime: $('#due-time').value || '',
    priority: $('#priority').value,
    notes: $('#notes').value.trim()
  };
  if(!data.title){
    alert('Please add a task title.');
    return;
  }
  if(id){
    updateTask(id, data);
  } else {
    addTask(data);
    clearForm();
  }
}

// --- Setup events ---
function setupEventListeners(){
  $('#task-form').addEventListener('submit', handleFormSubmit);
  $('#clear-btn').addEventListener('click', clearForm);
  $('#search').addEventListener('input', renderTasks);
  $('#filter-subject').addEventListener('change', renderTasks);
  $('#filter-status').addEventListener('change', renderTasks);
  $('#clear-filters').addEventListener('click', ()=>{
    $('#search').value = '';
    $('#filter-subject').value = '';
    $('#filter-status').value = 'all';
    renderTasks();
  });
}

// --- Initialize with sample data if none (only first time) ---
function seedIfEmpty(){
  if(tasks.length === 0){
    const sample = [
      { id: Date.now().toString(), title: 'Read DBMS chapter 5', subject: 'DBMS', dueDate: getISODate(1), dueTime: '18:00', priority:'high', notes:'Focus on normalization', completed:false, createdAt:new Date().toISOString()},
      { id: (Date.now()+1).toString(), title: 'Math assignment - integrals', subject: 'Maths', dueDate: getISODate(2), dueTime: '21:00', priority:'medium', notes:'Q3 & Q4', completed:false, createdAt:new Date().toISOString()},
      { id: (Date.now()+2).toString(), title: 'Practice coding problem', subject: 'DSA', dueDate: '', dueTime: '', priority:'low', notes:'Binary search', completed:false, createdAt:new Date().toISOString()}
    ];
    tasks = sample;
    saveTasks();
  }
}
function getISODate(daysFromNow){
  const d = new Date();
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString().slice(0,10);
}

// --- Boot ---
document.addEventListener('DOMContentLoaded', ()=>{
  setupEventListeners();
  loadTasks();
  seedIfEmpty();
  renderTasks();
});
