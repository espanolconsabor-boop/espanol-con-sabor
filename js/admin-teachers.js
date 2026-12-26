function isYouTubeVideoUrl(url) {
  if (!url) return false;
  return /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/|live\/))([\w-]{11})/i.test(url);
}

function isUploadedDirectVideoUrl(url) {
  if (!url) return false;
  return /\.(mp4|webm|mov|m4v|ogv)(\?|$)/i.test(url) || url.includes('/teachers/videos/');
}

async function renderTeachers(content) {
  content.innerHTML = `
    <div class="admin-section">
      <button id="new-teacher-btn" class="admin-btn-primary">+ Agregar profesor</button>
      <div id="teacher-form-wrapper"></div>
      <div id="teacher-list" class="admin-grid">Cargando...</div>
    </div>
  `;

  document.getElementById('new-teacher-btn').addEventListener('click', () => showTeacherForm());

  await refreshTeacherList();
}

async function refreshTeacherList() {
  const { data, error } = await supabaseClient.from('teachers').select('*').order('display_order');
  const list = document.getElementById('teacher-list');
  if (error) { list.innerHTML = '<p>Error cargando profesores</p>'; console.error(error); return; }
  if (!data.length) { list.innerHTML = '<p>No hay profesores todavía</p>'; return; }

  // Cargar calificaciones desde site_content
  const { data: ratingsData } = await supabaseClient.from('site_content').select('*').like('key', 'teacher_rating_%');
  const ratingsMap = {};
  (ratingsData || []).forEach(r => {
    ratingsMap[r.key.replace('teacher_rating_', '')] = r.value;
  });

  list.innerHTML = data.map(t => {
    const ratingVal = ratingsMap[t.id] || t.rating || '5.0';
    const hasVideo = !!(t.video_url && t.video_url.trim());
    const videoBadge = !hasVideo
      ? `<span style="display:inline-block; font-size:11px; color:#64748b; background:#f1f5f9; padding:3px 9px; border-radius:999px; margin:4px 0 6px;">Sin video en About Us</span>`
      : isYouTubeVideoUrl(t.video_url)
        ? `<span style="display:inline-block; font-size:11px; font-weight:700; color:#0E5A60; background:#F0FAF8; border:1px solid rgba(42,157,143,0.4); padding:3px 9px; border-radius:999px; margin:4px 0 6px;">🎬 Video YouTube activo</span>`
        : `<span style="display:inline-block; font-size:11px; font-weight:700; color:#0E5A60; background:#FFF3D6; border:1px solid #F2C94C; padding:3px 9px; border-radius:999px; margin:4px 0 6px;">🎬 Video subido activo</span>`;

    return `
      <div class="admin-card">
        <img src="${t.photo_url || 'https://placehold.co/200x200?text=Sin+foto'}" class="admin-card-img" />
        <h3>${t.name}</h3>
        <p>${t.city || ''}</p>
        <p style="color:#0E5A60; font-weight:600; margin: 4px 0;">⭐ Calificación: ${ratingVal} / 5.0</p>
        <div>${videoBadge}</div>
        <p class="admin-card-bio">${t.bio || ''}</p>
        <div class="admin-card-actions">
          <button class="admin-btn-edit" data-id="${t.id}">Editar</button>
          <button class="admin-btn-delete" data-id="${t.id}">Borrar</button>
        </div>
      </div>
    `;
  }).join('');

  document.querySelectorAll('.admin-btn-edit').forEach(btn =>
    btn.addEventListener('click', async () => {
      const { data } = await supabaseClient.from('teachers').select('*').eq('id', btn.dataset.id).single();
      const { data: ratingRow } = await supabaseClient.from('site_content').select('value').eq('key', `teacher_rating_${btn.dataset.id}`).single();
      if (data) {
        data._rating = ratingRow ? ratingRow.value : (data.rating || '5.0');
      }
      showTeacherForm(data);
    })
  );

  document.querySelectorAll('.admin-btn-delete').forEach(btn =>
    btn.addEventListener('click', async () => {
      if (!confirm('¿Borrar este profesor?')) return;
      await supabaseClient.from('teachers').delete().eq('id', btn.dataset.id);
      await supabaseClient.from('site_content').delete().eq('key', `teacher_rating_${btn.dataset.id}`);
      await refreshTeacherList();
    })
  );
}

function showTeacherForm(teacher = null) {
  const currentRating = teacher ? (teacher._rating ?? teacher.rating ?? '5.0') : '5.0';
  const existingVideoUrl = (teacher?.video_url || '').trim();
  const initialMode = isUploadedDirectVideoUrl(existingVideoUrl) ? 'upload' : 'youtube';
  let videoMode = initialMode;
  let clearExistingVideo = false;

  const wrapper = document.getElementById('teacher-form-wrapper');
  wrapper.innerHTML = `
    <form id="teacher-form" class="admin-form">
      <input type="text" id="t-name" placeholder="Nombre" value="${teacher?.name || ''}" required />
      <input type="text" id="t-city" placeholder="Ciudad (ej: Bogotá, Colombia)" value="${teacher?.city || ''}" />
      <label class="admin-form-label">Calificación de tutor (0.0 a 5.0)</label>
      <input type="number" id="t-rating" step="0.1" min="0" max="5" placeholder="5.0" value="${currentRating}" required />

      <!-- VIDEO DE PRESENTACIÓN PARA ABOUT US (YOUTUBE O ARCHIVO SUBIDO) -->
      <div style="background:#FDF8EC; border:1px solid rgba(42,157,143,0.35); border-radius:14px; padding:14px; margin:6px 0;">
        <label class="admin-form-label" style="margin-top:0; color:#0E5A60; font-weight:800;">🎬 Video de Presentación (Sección About Us)</label>
        <p style="font-size:12px; color:#52606D; margin:2px 0 10px;">
          Elige si prefieres pegar un enlace de YouTube o subir un archivo de video directamente desde tu computador o celular.
        </p>

        <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:12px;">
          <button type="button" id="btn-vmode-youtube" style="flex:1; min-width:150px; padding:9px 12px; border-radius:10px; font-size:12px; font-weight:700; cursor:pointer; border:1px solid #0E5A60;">
            🔗 Link de YouTube
          </button>
          <button type="button" id="btn-vmode-upload" style="flex:1; min-width:150px; padding:9px 12px; border-radius:10px; font-size:12px; font-weight:700; cursor:pointer; border:1px solid #0E5A60;">
            📁 Subir Video (MP4 / MOV)
          </button>
        </div>

        <div id="vpanel-youtube">
          <input type="url" id="t-video" placeholder="https://www.youtube.com/watch?v=... o https://youtu.be/... o YouTube Short" value="${isYouTubeVideoUrl(existingVideoUrl) ? existingVideoUrl : ''}" style="margin-bottom:4px;" />
          <span style="font-size:11px; color:#64748b; display:block;">Acepta enlaces normales de YouTube, youtu.be y YouTube Shorts.</span>
        </div>

        <div id="vpanel-upload" style="display:none;">
          <input type="file" id="t-video-file" accept="video/mp4,video/webm,video/quicktime,video/*" />
          <span style="font-size:11px; color:#64748b; display:block; margin-top:4px;">Formatos: MP4, MOV o WebM (máx. 50 MB). Ideal: video corto de 30 a 60 segundos.</span>
        </div>

        <div id="t-video-current-box" style="${existingVideoUrl ? '' : 'display:none;'} margin-top:12px; padding-top:10px; border-top:1px solid rgba(14,90,96,0.12);">
          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
            <span style="font-size:12px; font-weight:700; color:#0E5A60;">
              ${isYouTubeVideoUrl(existingVideoUrl) ? '✓ Video actual: YouTube' : '✓ Video actual: Archivo subido'}
            </span>
            <div style="display:flex; gap:8px; align-items:center;">
              <a href="${existingVideoUrl}" target="_blank" rel="noopener noreferrer" style="font-size:11.5px; font-weight:700; color:#2A9D8F; text-decoration:underline;">Ver video ↗</a>
              <button type="button" id="btn-remove-video" style="background:#FEF2F2; color:#B91C1C; border:1px solid #FECACA; padding:4px 10px; border-radius:8px; font-size:11px; font-weight:700; cursor:pointer;">🗑️ Quitar video</button>
            </div>
          </div>
          ${isUploadedDirectVideoUrl(existingVideoUrl) ? `
            <video controls playsinline preload="metadata" style="width:100%; max-height:180px; border-radius:10px; margin-top:8px; background:#000;">
              <source src="${existingVideoUrl}" />
            </video>
          ` : ''}
        </div>
      </div>

      <textarea id="t-bio" placeholder="Biografía / Especialidad">${teacher?.bio || ''}</textarea>
      <label class="admin-form-label">Foto de Perfil (Reservas y Ficha)</label>
      <input type="file" id="t-photo" accept="image/*" />
      <label class="admin-form-label">Foto Exclusiva para Home (Opcional)</label>
      <input type="file" id="t-home-photo" accept="image/*" />
      <label class="admin-form-label">Posición en la página (0 = primero)</label>
      <input type="number" id="t-order" placeholder="Ej: 0, 1, 2..." min="0" value="${teacher?.display_order ?? 0}" />
      <div class="admin-form-actions">
        <button type="submit" id="t-submit-btn">${teacher ? 'Guardar cambios' : 'Crear profesor'}</button>
        <button type="button" id="cancel-form-btn">Cancelar</button>
      </div>
    </form>
  `;

  const btnYT = document.getElementById('btn-vmode-youtube');
  const btnUp = document.getElementById('btn-vmode-upload');
  const panelYT = document.getElementById('vpanel-youtube');
  const panelUp = document.getElementById('vpanel-upload');

  function applyVideoModeUI(mode) {
    videoMode = mode;
    const isYT = mode === 'youtube';
    panelYT.style.display = isYT ? 'block' : 'none';
    panelUp.style.display = isYT ? 'none' : 'block';

    btnYT.style.background = isYT ? '#0E5A60' : '#FFFFFF';
    btnYT.style.color = isYT ? '#FFFFFF' : '#0E5A60';
    btnYT.style.borderColor = isYT ? '#0E5A60' : '#CBD5E1';

    btnUp.style.background = !isYT ? '#0E5A60' : '#FFFFFF';
    btnUp.style.color = !isYT ? '#FFFFFF' : '#0E5A60';
    btnUp.style.borderColor = !isYT ? '#0E5A60' : '#CBD5E1';
  }

  btnYT.addEventListener('click', () => applyVideoModeUI('youtube'));
  btnUp.addEventListener('click', () => applyVideoModeUI('upload'));
  applyVideoModeUI(initialMode);

  const removeBtn = document.getElementById('btn-remove-video');
  if (removeBtn) {
    removeBtn.addEventListener('click', () => {
      clearExistingVideo = true;
      const ytInp = document.getElementById('t-video');
      const fileInp = document.getElementById('t-video-file');
      if (ytInp) ytInp.value = '';
      if (fileInp) fileInp.value = '';
      const curBox = document.getElementById('t-video-current-box');
      if (curBox) curBox.style.display = 'none';
    });
  }

  document.getElementById('cancel-form-btn').addEventListener('click', () => wrapper.innerHTML = '');

  document.getElementById('teacher-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const submitBtn = document.getElementById('t-submit-btn');
    const origSubmitText = submitBtn ? submitBtn.innerText : 'Guardar cambios';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerText = 'Guardando...';
    }

    try {
      const name = document.getElementById('t-name').value;
      const city = document.getElementById('t-city').value;
      const bio = document.getElementById('t-bio').value;
      const order = parseInt(document.getElementById('t-order').value) || 0;
      const ratingVal = parseFloat(document.getElementById('t-rating').value) || 5.0;
      const ratingStr = ratingVal.toFixed(1);
      const ytUrlVal = (document.getElementById('t-video')?.value || '').trim();
      const videoFileInput = document.getElementById('t-video-file');
      const fileInput = document.getElementById('t-photo');
      const homeFileInput = document.getElementById('t-home-photo');
      let photo_url = teacher?.photo_url || null;
      let home_avatar_url = teacher?.home_avatar_url || null;
      let video_url = clearExistingVideo ? null : (existingVideoUrl || null);

      if (videoMode === 'youtube') {
        if (ytUrlVal) {
          video_url = ytUrlVal;
        } else if (clearExistingVideo || isYouTubeVideoUrl(existingVideoUrl)) {
          video_url = null;
        }
      } else if (videoMode === 'upload') {
        if (videoFileInput && videoFileInput.files[0]) {
          const vFile = videoFileInput.files[0];
          const maxBytes = 50 * 1024 * 1024;
          if (vFile.size > maxBytes) {
            alert('El video supera los 50 MB. Comprímelo un poco o súbelo a YouTube (puede ser "No listado") y pega el enlace.');
            return;
          }
          if (submitBtn) submitBtn.innerText = 'Subiendo video... ⏳';
          const safeFileName = vFile.name.replace(/[^a-zA-Z0-9._-]/g, '_');
          const storagePath = `teachers/videos/${Date.now()}_${safeFileName}`;
          const { error: videoUploadErr } = await supabaseClient.storage
            .from('photos')
            .upload(storagePath, vFile, {
              contentType: vFile.type || 'video/mp4',
              upsert: true
            });
          if (videoUploadErr) {
            alert('Error subiendo video: ' + videoUploadErr.message);
            return;
          }
          const { data: vUrlData } = supabaseClient.storage.from('photos').getPublicUrl(storagePath);
          video_url = vUrlData.publicUrl;
        } else if (clearExistingVideo) {
          video_url = null;
        }
      }

      if (fileInput.files[0]) {
        if (submitBtn) submitBtn.innerText = 'Subiendo foto...';
        const file = fileInput.files[0];
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const fileName = `teachers/${Date.now()}_${safeName}`;
        const { error: uploadError } = await supabaseClient.storage.from('photos').upload(fileName, file);
        if (uploadError) { alert('Error subiendo foto: ' + uploadError.message); return; }
        const { data: urlData } = supabaseClient.storage.from('photos').getPublicUrl(fileName);
        photo_url = urlData.publicUrl;
      }

      if (homeFileInput && homeFileInput.files[0]) {
        if (submitBtn) submitBtn.innerText = 'Subiendo foto de Home...';
        const file = homeFileInput.files[0];
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const fileName = `teachers/home_${Date.now()}_${safeName}`;
        const { error: uploadError } = await supabaseClient.storage.from('photos').upload(fileName, file);
        if (uploadError) { alert('Error subiendo foto de Home: ' + uploadError.message); return; }
        const { data: urlData } = supabaseClient.storage.from('photos').getPublicUrl(fileName);
        home_avatar_url = urlData.publicUrl;
      }

      const payload = { name, city, bio, photo_url, home_avatar_url, video_url, display_order: order };

      if (teacher) {
        const { error: errRating } = await supabaseClient.from('teachers').update({ ...payload, rating: ratingVal }).eq('id', teacher.id);
        if (errRating) {
          await supabaseClient.from('teachers').update(payload).eq('id', teacher.id);
        }
        await supabaseClient.from('site_content').upsert([{ key: `teacher_rating_${teacher.id}`, value: ratingStr }], { onConflict: 'key' });

        try {
          const firstName = name.split(' ')[0];
          const tutorPayload = {
            name,
            rating: ratingVal,
            bio,
            headline: bio,
            video_url,
            updated_at: new Date().toISOString()
          };
          if (photo_url) tutorPayload.avatar_url = photo_url;
          if (home_avatar_url) tutorPayload.home_avatar_url = home_avatar_url;
          await supabaseClient.from('tutors').update(tutorPayload).ilike('name', `%${firstName}%`);
        } catch (tutorSyncErr) {
          console.warn('Sync to tutors error:', tutorSyncErr);
        }
      } else {
        let createdId = null;
        const { data: inserted, error: errInsert } = await supabaseClient.from('teachers').insert([{ ...payload, rating: ratingVal }]).select();
        if (errInsert) {
          const { data: fallbackInserted } = await supabaseClient.from('teachers').insert([payload]).select();
          if (fallbackInserted && fallbackInserted[0]) createdId = fallbackInserted[0].id;
        } else if (inserted && inserted[0]) {
          createdId = inserted[0].id;
        }
        if (createdId) {
          await supabaseClient.from('site_content').upsert([{ key: `teacher_rating_${createdId}`, value: ratingStr }], { onConflict: 'key' });
        }

        try {
          const firstName = name.split(' ')[0];
          const tutorPayload = {
            name,
            rating: ratingVal,
            bio,
            headline: bio,
            video_url,
            updated_at: new Date().toISOString()
          };
          if (photo_url) tutorPayload.avatar_url = photo_url;
          if (home_avatar_url) tutorPayload.home_avatar_url = home_avatar_url;
          await supabaseClient.from('tutors').update(tutorPayload).ilike('name', `%${firstName}%`);
        } catch (tutorSyncErr) {
          console.warn('Sync to tutors error:', tutorSyncErr);
        }
      }

      wrapper.innerHTML = '';
      await refreshTeacherList();
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerText = origSubmitText;
      }
    }
  });
}
