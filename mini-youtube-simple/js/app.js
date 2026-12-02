const DB_NAME = 'MiniTubeDB';
const DB_VERSION = 1;
const STORE = 'media';

function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE)) {
        db.createObjectStore(STORE, { keyPath: 'id', autoIncrement: true });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function addMedia(item) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).add(item);
    tx.oncomplete = resolve;
    tx.onerror = () => reject(tx.error);
  });
}

async function getAllMedia() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly');
    const req = tx.objectStore(STORE).getAll();
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function escapeHTML(value='') {
  return value.replace(/[&<>"']/g, c => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#039;'
  }[c]));
}

async function renderHome(filter='') {
  const all = await getAllMedia();
  const q = filter.toLowerCase().trim();
  const media = all.filter(x =>
    !q || x.title.toLowerCase().includes(q) || x.description.toLowerCase().includes(q)
  );

  const videos = media.filter(x => x.type.startsWith('video/'));
  const photos = media.filter(x => x.type.startsWith('image/'));

  const videoGrid = document.getElementById('videoGrid');
  const photoGrid = document.getElementById('photoGrid');

  if (videoGrid) {
    videoGrid.innerHTML = videos.map(v => {
      const url = URL.createObjectURL(v.blob);
      return `<article class="video-card">
        <video src="${url}" controls preload="metadata"></video>
        <div class="video-info">
          <h3>${escapeHTML(v.title || 'Tanpa judul')}</h3>
          <p>${escapeHTML(v.description || 'Tidak ada deskripsi.')}</p>
        </div>
      </article>`;
    }).join('');
    document.getElementById('videoCount').textContent = `${videos.length} video`;
    document.getElementById('videoEmpty').classList.toggle('hidden', videos.length !== 0);
  }

  if (photoGrid) {
    photoGrid.innerHTML = photos.map(p => {
      const url = URL.createObjectURL(p.blob);
      return `<article class="photo-card">
        <img src="${url}" alt="${escapeHTML(p.title || 'Foto')}">
        <div class="photo-info"><h3>${escapeHTML(p.title || 'Tanpa judul')}</h3></div>
      </article>`;
    }).join('');
    document.getElementById('photoCount').textContent = `${photos.length} foto`;
    document.getElementById('photoEmpty').classList.toggle('hidden', photos.length !== 0);
  }
}

async function initUpload() {
  const saveBtn = document.getElementById('saveBtn');
  if (!saveBtn) return;

  saveBtn.addEventListener('click', async () => {
    const title = document.getElementById('titleInput').value.trim();
    const description = document.getElementById('descriptionInput').value.trim();
    const file = document.getElementById('fileInput').files[0];
    const status = document.getElementById('uploadStatus');

    if (!file) {
      status.textContent = 'Pilih video atau foto terlebih dahulu.';
      return;
    }

    try {
      await addMedia({ title, description, type: file.type, blob: file, createdAt: Date.now() });
      status.textContent = 'Berhasil ditambahkan. Mengalihkan ke halaman utama...';
      setTimeout(() => location.href = 'index.html', 700);
    } catch (e) {
      console.error(e);
      status.textContent = 'Gagal menyimpan file di browser.';
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  renderHome();
  initUpload();

  const input = document.getElementById('searchInput');
  const btn = document.getElementById('searchBtn');
  if (input && btn) {
    btn.addEventListener('click', () => renderHome(input.value));
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') renderHome(input.value);
    });
  }
});
