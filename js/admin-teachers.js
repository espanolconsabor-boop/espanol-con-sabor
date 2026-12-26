function isYouTubeVideoUrl(url) {
  if (!url) return false;
  return /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=|shorts\/|live\/))([\w-]{11})/i.test(url);
}

function isUploadedDirectVideoUrl(url) {
  if (!url) return false;
  return /\.(mp4|webm|mov|m4v|ogv)(\?|$)/i.test(url) || url.includes('/teachers/videos/');
}

function getTeacherMatchKey(name) {
  return String(name || '').trim().toLowerCase().split(/\s+/)[0] || '';
}

async function renderTeachers(content) {
  content.innerHTML = `
    <div class="admin-section">
      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:12px; margin-bottom:18px;">
        <div>
          <h2 style="color:#0E5A60; margin:0 0 4px 0; font-size:22px;">👩‍🏫 Profesores &amp; Tutoras Oficiales</h2>
          <p style="color:#64748b; margin:0; font-size:13px;">Gestiona en un solo lugar fotos, videos de About Us, biografías, calificaciones, correos y PIN de acceso al Portal de Tutoras.</p>
        </div>
        <button id="new-teacher-btn" class="admin-btn-primary">+ Agregar profesor</button>
      </div>
      <div id="teacher-form-wrapper"></div>
      <div id="teacher-list" class="admin-grid">Cargando...</div>
    </div>
  `;

  document.getElementById('new-teacher-btn').addEventListener('click', () => showTeacherForm());

  await refreshTeacherList();
}

async function refreshTeacherList() {
  const list = document.getElementById('teacher-list');
  const [teachersRes, tutorsRes, ratingsRes] = await Promise.all([
    supabaseClient.from('teachers').select('*').order('display_order'),
    supabaseClient.from('tutors').select('*').order('name'),
    supabaseClient.from('site_content').select('*').like('key', 'teacher_rating_%')
  ]);

  if (teachersRes.error && tutorsRes.error) {
    list.innerHTML = '<p>Error cargando profesores</p>';
    console.error(teachersRes.error, tutorsRes.error);
    return;
  }

  const teachersData = teachersRes.data || [];
  const tutorsData = tutorsRes.data || [];
  const ratingsMap = {};
  (ratingsRes.data || []).forEach(r => {
    ratingsMap[r.key.replace('teacher_rating_', '')] = r.value;
  });

  // Unificar registros de 'teachers' con su correspondiente en 'tutors'
  const matchedTutorIds = new Set();
  const unifiedList = teachersData.map(t => {
    const key = getTeacherMatchKey(t.name);
    const tutor = tutorsData.find(tu =>
      (tu.name || '').trim().toLowerCase() === (t.name || '').trim().toLowerCase() ||
      (key && getTeacherMatchKey(tu.name) === key)
    ) || null;
    if (tutor) matchedTutorIds.add(tutor.id);

    return {
      teacher_id: t.id,
      tutor_id: tutor ? tutor.id : null,
      name: t.name || tutor?.name || '',
      city: t.city || '',
      email: tutor?.email || '',
      access_pin: tutor?.access_pin || '1234',
      has_gcal: !!(tutor?.google_refresh_token_vault && tutor.google_refresh_token_vault.trim()),
      is_active: tutor ? tutor.is_active !== false : true,
      rating: parseFloat(tutor?.rating ?? ratingsMap[t.id] ?? t.rating ?? 5.0).toFixed(1),
      headline: tutor?.headline || '',
      bio: tutor?.bio || t.bio || '',
      photo_url: t.photo_url || tutor?.avatar_url || '',
      home_avatar_url: t.home_avatar_url || tutor?.home_avatar_url || '',
      video_url: t.video_url || tutor?.video_url || '',
      display_order: t.display_order ?? 0
    };
  });

  // Incluir cualquier tutora oficial que solo exista en 'tutors'
  tutorsData.forEach(tu => {
    if (matchedTutorIds.has(tu.id)) return;
    unifiedList.push({
      teacher_id: null,
      tutor_id: tu.id,
      name: tu.name || '',
      city: '',
      email: tu.email || '',
      access_pin: tu.access_pin || '1234',
      has_gcal: !!(tu.google_refresh_token_vault && tu.google_refresh_token_vault.trim()),
      is_active: tu.is_active !== false,
      rating: parseFloat(tu.rating ?? 5.0).toFixed(1),
      headline: tu.headline || '',
      bio: tu.bio || '',
      photo_url: tu.avatar_url || '',
      home_avatar_url: tu.home_avatar_url || '',
      video_url: tu.video_url || '',
      display_order: 99
    });
  });

  window._unifiedTeachersCache = unifiedList;

  if (!unifiedList.length) {
    list.innerHTML = '<p>No hay profesores todavía</p>';
    return;
  }

  list.innerHTML = unifiedList.map((t, idx) => {
    const hasVideo = !!(t.video_url && t.video_url.trim());
    const videoBadge = !hasVideo
      ? `<span style="font-size:11px; color:#64748b; background:#f1f5f9; padding:3px 9px; border-radius:999px;">Sin video About Us</span>`
      : isYouTubeVideoUrl(t.video_url)
        ? `<span style="font-size:11px; font-weight:700; color:#0E5A60; background:#F0FAF8; border:1px solid rgba(42,157,143,0.4); padding:3px 9px; border-radius:999px;">🎬 Video YouTube</span>`
        : `<span style="font-size:11px; font-weight:700; color:#0E5A60; background:#FFF3D6; border:1px solid #F2C94C; padding:3px 9px; border-radius:999px;">🎬 Video subido</span>`;

    const gcalBadge = t.tutor_id
      ? (t.has_gcal
        ? `<span style="font-size:11px; font-weight:700; color:#137333; background:#e6f4ea; padding:3px 9px; border-radius:999px;">✓ Google Calendar</span>`
        : `<span style="font-size:11px; font-weight:700; color:#b45309; background:#fef3c7; padding:3px 9px; border-radius:999px;">Calendar sin conectar</span>`)
      : '';

    const pinBadge = t.tutor_id
      ? `<span style="background:#FFF3D6; color:#0E5A60; padding:3px 9px; border-radius:999px; font-weight:700; font-size:11px; border:1px solid rgba(242,183,5,0.45);">🔑 PIN Portal: <strong>${t.access_pin}</strong></span>`
      : '';

    return `
      <div class="admin-card" style="display:flex; flex-direction:column; justify-content:space-between; gap:10px;">
        <div>
          <img src="${t.photo_url || 'https://placehold.co/200x200?text=Sin+foto'}" class="admin-card-img" />
          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; margin-top:8px;">
            <h3 style="margin:0;">${t.name}</h3>
            <span style="color:#0E5A60; font-weight:800; font-size:13px; white-space:nowrap;">⭐ ${t.rating}</span>
          </div>
          <p style="margin:2px 0; font-size:12.5px; color:#52606D;">${t.city ? `📍 ${t.city}` : ''}${t.city && t.email ? ' · ' : ''}${t.email || ''}</p>

          <div style="display:flex; flex-wrap:wrap; gap:6px; margin:8px 0;">
            ${pinBadge}
            ${gcalBadge}
            ${videoBadge}
          </div>

          ${t.headline ? `<p style="font-size:12px; color:#2A9D8F; font-weight:700; margin:4px 0;">${t.headline}</p>` : ''}
          <p class="admin-card-bio" style="margin-top:4px;">${t.bio || ''}</p>
        </div>

        <div class="admin-card-actions" style="margin-top:6px; padding-top:10px; border-top:1px solid #f1f5f9;">
          <button class="admin-btn-edit" data-idx="${idx}" style="flex:1;">✏️ Editar Perfil, PIN &amp; Video</button>
          ${t.teacher_id ? `<button class="admin-btn-delete" data-idx="${idx}">Borrar</button>` : ''}
        </div>
      </div>
    `;
  }).join('');

  document.querySelectorAll('.admin-btn-edit').forEach(btn =>
    btn.addEventListener('click', () => {
      const item = (window._unifiedTeachersCache || [])[parseInt(btn.dataset.idx, 10)];
      if (item) showTeacherForm(item);
    })
  );

  document.querySelectorAll('.admin-btn-delete').forEach(btn =>
    btn.addEventListener('click', async () => {
      const item = (window._unifiedTeachersCache || [])[parseInt(btn.dataset.idx, 10)];
      if (!item || !item.teacher_id) return;
      if (!confirm(`¿Borrar a ${item.name} de la lista pública de profesores?`)) return;
      await supabaseClient.from('teachers').delete().eq('id', item.teacher_id);
      await supabaseClient.from('site_content').delete().eq('key', `teacher_rating_${item.teacher_id}`);
      await refreshTeacherList();
    })
  );
}

function showTeacherForm(item = null) {
  const currentRating = item ? (item.rating || '5.0') : '5.0';
  const existingVideoUrl = (item?.video_url || '').trim();
  let clearExistingVideo = false;

  const wrapper = document.getElementById('teacher-form-wrapper');
  wrapper.innerHTML = `
    <form id="teacher-form" class="admin-form" style="max-width:720px; margin-bottom:24px;">
      <h3 style="margin:0 0 8px 0; color:#0E5A60; font-size:18px;">
        ${item ? `✏️ Editar a ${item.name}` : '➕ Agregar Nuevo Profesor'}
      </h3>

      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:12px;">
        <div>
          <label class="admin-form-label" style="margin-top:0;">Nombre Completo</label>
          <input type="text" id="t-name" placeholder="Ej: María Izquierdo" value="${item?.name || ''}" required />
        </div>
        <div>
          <label class="admin-form-label" style="margin-top:0;">Ciudad</label>
          <input type="text" id="t-city" placeholder="Ej: Medellín, Colombia" value="${item?.city || ''}" />
        </div>
      </div>

      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:12px;">
        <div>
          <label class="admin-form-label">Correo Electrónico (Notificaciones &amp; Google Cal)</label>
          <input type="email" id="t-email" placeholder="tutora@gmail.com" value="${item?.email || ''}" />
        </div>
        <div>
          <label class="admin-form-label">🔑 PIN de Acceso Portal (/tutor)</label>
          <input type="text" id="t-pin" maxlength="6" placeholder="Ej: 1234" value="${item?.access_pin || '1234'}" style="letter-spacing:2px; font-weight:700; color:#0E5A60;" />
        </div>
        <div>
          <label class="admin-form-label">⭐ Calificación (0.0 a 5.0)</label>
          <input type="number" id="t-rating" step="0.1" min="0" max="5" placeholder="5.0" value="${currentRating}" required />
        </div>
      </div>

      <!-- VIDEO DE PRESENTACIÓN PARA ABOUT US (YOUTUBE + SUBIR DESDE COMPUTADOR SIEMPRE VISIBLES) -->
      <div style="background:#FDF8EC; border:1px solid rgba(42,157,143,0.35); border-radius:14px; padding:14px; margin:8px 0;">
        <label class="admin-form-label" style="margin-top:0; color:#0E5A60; font-weight:800;">🎬 Video de Presentación (Sección About Us)</label>
        <p style="font-size:12px; color:#52606D; margin:2px 0 12px;">
          Puedes pegar un link de YouTube <strong>o</strong> subir el archivo de video directamente desde tu computador.
        </p>

        <div style="margin-bottom:10px;">
          <label class="admin-form-label" style="margin-top:0; font-size:12px; color:#0E5A60;">🔗 Opción 1: Pegar link de YouTube</label>
          <input type="url" id="t-video" placeholder="https://www.youtube.com/watch?v=... o https://youtu.be/... o YouTube Short" value="${isYouTubeVideoUrl(existingVideoUrl) ? existingVideoUrl : ''}" style="margin-bottom:4px;" />
          <span style="font-size:11px; color:#64748b; display:block;">Acepta enlaces normales de YouTube, youtu.be y YouTube Shorts.</span>
        </div>

        <div style="display:flex; align-items:center; gap:10px; margin:12px 0; color:#64748b; font-size:11px; font-weight:700; text-transform:uppercase;">
          <span style="flex:1; height:1px; background:rgba(14,90,96,0.15);"></span>
          <span>o</span>
          <span style="flex:1; height:1px; background:rgba(14,90,96,0.15);"></span>
        </div>

        <div>
          <label class="admin-form-label" style="margin-top:0; font-size:12px; color:#0E5A60;">📁 Opción 2: Subir video desde tu computador (MP4 / MOV / WebM)</label>
          <input type="file" id="t-video-file" accept="video/mp4,video/webm,video/quicktime,video/*" style="background:#FFFFFF; padding:8px; border-radius:10px; border:1px dashed #2A9D8F; width:100%; box-sizing:border-box;" />
          <span style="font-size:11px; color:#64748b; display:block; margin-top:4px;">Máx. 50 MB. Si seleccionas un archivo aquí, se sube directo a tu página y reemplaza el link de YouTube.</span>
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

      <label class="admin-form-label">Especialidad / Titular corto</label>
      <input type="text" id="t-headline" placeholder="Ej: Conversación, Cultura Colombiana &amp; Fluidez" value="${item?.headline || ''}" />

      <label class="admin-form-label">Biografía / Descripción (Home, About Us y Reservas)</label>
      <textarea id="t-bio" rows="3" placeholder="Biografía / Especialidad">${item?.bio || ''}</textarea>

      <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(240px, 1fr)); gap:14px; margin-top:6px;">
        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:12px;">
          <label class="admin-form-label" style="margin-top:0;">📷 Foto de Perfil (Reservas &amp; Portal)</label>
          <input type="file" id="t-photo" accept="image/*" style="margin-bottom:6px;" />
          <input type="url" id="t-photo-url" placeholder="O pega enlace de imagen (https://...)" value="${item?.photo_url || ''}" oninput="document.getElementById('t-photo-preview').src = this.value" />
          <div style="display:flex; align-items:center; gap:10px; margin-top:8px;">
            <img id="t-photo-preview" src="${item?.photo_url || 'https://placehold.co/96x96?text=Foto'}" style="width:48px; height:48px; border-radius:50%; object-fit:cover; border:2px solid #0E5A60;" />
            <span style="font-size:11px; color:#64748b;">Vista previa perfil</span>
          </div>
        </div>

        <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:12px;">
          <label class="admin-form-label" style="margin-top:0;">🖼️ Foto Especial para Home (Opcional)</label>
          <input type="file" id="t-home-photo" accept="image/*" style="margin-bottom:6px;" />
          <input type="url" id="t-home-photo-url" placeholder="O pega enlace para Home (https://...)" value="${item?.home_avatar_url || ''}" oninput="document.getElementById('t-home-photo-preview').src = this.value" />
          <div style="display:flex; align-items:center; gap:10px; margin-top:8px;">
            <img id="t-home-photo-preview" src="${item?.home_avatar_url || item?.photo_url || 'https://placehold.co/96x96?text=Home'}" style="width:48px; height:48px; border-radius:10px; object-fit:cover; border:2px solid #2A9D8F;" />
            <span style="font-size:11px; color:#64748b;">Si está vacío usa la foto de perfil</span>
          </div>
        </div>
      </div>

      <label class="admin-form-label">Posición en la página (0 = primero)</label>
      <input type="number" id="t-order" placeholder="Ej: 0, 1, 2..." min="0" value="${item?.display_order ?? 0}" />

      <div class="admin-form-actions">
        <button type="submit" id="t-submit-btn">${item ? 'Guardar cambios ✓' : 'Crear profesor ✓'}</button>
        <button type="button" id="cancel-form-btn">Cancelar</button>
      </div>
    </form>
  `;

  wrapper.scrollIntoView({ behavior: 'smooth', block: 'start' });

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
    const origSubmitText = submitBtn ? submitBtn.innerText : 'Guardar cambios ✓';
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerText = 'Guardando...';
    }

    try {
      const name = document.getElementById('t-name').value.trim();
      const city = document.getElementById('t-city').value.trim();
      const email = document.getElementById('t-email').value.trim();
      const accessPin = document.getElementById('t-pin').value.trim() || '1234';
      const headline = document.getElementById('t-headline').value.trim();
      const bio = document.getElementById('t-bio').value.trim();
      const order = parseInt(document.getElementById('t-order').value, 10) || 0;
      const ratingVal = parseFloat(document.getElementById('t-rating').value) || 5.0;
      const ratingStr = ratingVal.toFixed(1);
      const ytUrlVal = (document.getElementById('t-video')?.value || '').trim();
      const videoFileInput = document.getElementById('t-video-file');
      const fileInput = document.getElementById('t-photo');
      const homeFileInput = document.getElementById('t-home-photo');
      let photo_url = (document.getElementById('t-photo-url')?.value || '').trim() || item?.photo_url || null;
      let home_avatar_url = (document.getElementById('t-home-photo-url')?.value || '').trim() || null;
      let video_url = clearExistingVideo ? null : (existingVideoUrl || null);

      // Prioridad 1: archivo de video subido desde el computador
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
      } else if (ytUrlVal) {
        video_url = ytUrlVal;
      } else if (clearExistingVideo || isYouTubeVideoUrl(existingVideoUrl)) {
        video_url = null;
      }

      if (fileInput && fileInput.files[0]) {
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

      const teacherPayload = {
        name,
        city,
        bio: bio || headline,
        photo_url,
        home_avatar_url,
        video_url,
        display_order: order
      };

      // 1. Guardar en tabla 'teachers'
      let savedTeacherId = item?.teacher_id || null;
      if (savedTeacherId) {
        const { error: errRating } = await supabaseClient.from('teachers').update({ ...teacherPayload, rating: ratingVal }).eq('id', savedTeacherId);
        if (errRating) {
          await supabaseClient.from('teachers').update(teacherPayload).eq('id', savedTeacherId);
        }
      } else {
        const { data: inserted, error: errInsert } = await supabaseClient.from('teachers').insert([{ ...teacherPayload, rating: ratingVal }]).select();
        if (errInsert) {
          const { data: fallbackInserted } = await supabaseClient.from('teachers').insert([teacherPayload]).select();
          if (fallbackInserted && fallbackInserted[0]) savedTeacherId = fallbackInserted[0].id;
        } else if (inserted && inserted[0]) {
          savedTeacherId = inserted[0].id;
        }
      }

      if (savedTeacherId) {
        await supabaseClient.from('site_content').upsert([{ key: `teacher_rating_${savedTeacherId}`, value: ratingStr }], { onConflict: 'key' });
      }

      // 2. Sincronizar en tabla 'tutors' (PIN, correo, disponibilidad, portal /tutor y reservas)
      const tutorPayload = {
        name,
        rating: ratingVal,
        access_pin: accessPin,
        headline: headline || bio,
        bio: bio || headline,
        video_url,
        home_avatar_url,
        updated_at: new Date().toISOString()
      };
      if (email) tutorPayload.email = email;
      if (photo_url) tutorPayload.avatar_url = photo_url;

      if (item?.tutor_id) {
        const { error: tutErr } = await supabaseClient.from('tutors').update(tutorPayload).eq('id', item.tutor_id);
        if (tutErr) throw tutErr;
      } else {
        const firstName = name.split(/\s+/)[0];
        const { data: existingTut } = await supabaseClient.from('tutors').select('id').ilike('name', `%${firstName}%`).maybeSingle();
        if (existingTut && existingTut.id) {
          await supabaseClient.from('tutors').update(tutorPayload).eq('id', existingTut.id);
        } else if (email) {
          await supabaseClient.from('tutors').insert([{ ...tutorPayload, is_active: true }]);
        }
      }

      alert('¡Perfil de la profesora guardado y sincronizado en toda la plataforma ✓!');
      wrapper.innerHTML = '';
      await refreshTeacherList();
    } catch (err) {
      alert('Error al guardar: ' + (err.message || err));
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.innerText = origSubmitText;
      }
    }
  });
}
