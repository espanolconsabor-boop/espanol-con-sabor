const CONTENT_FIELDS = [
  { key: 'founder_name', label: 'Nombre del fundador / directora', type: 'text' },
  { key: 'founder_title', label: 'Cargo y ubicación (ej: Founder & Lead Instructor · Bogotá, Colombia)', type: 'text' },
  { key: 'founder_badge_1', label: 'Fundador — Etiqueta 1 (ej: 🎓 MA Linguistics, Univ. de Antioquia)', type: 'text' },
  { key: 'founder_badge_2', label: 'Fundador — Etiqueta 2 (ej: 📜 DELE Certified Examiner)', type: 'text' },
  { key: 'founder_badge_3', label: 'Fundador — Etiqueta 3 (ej: ⭐ 10+ Years Teaching)', type: 'text' },
  { key: 'founder_quote', label: 'Cita destacada', type: 'textarea' },
  { key: 'founder_bio', label: 'Biografía completa', type: 'textarea' },
  { key: 'founder_photo_url', label: 'Foto del fundador', type: 'image' },
  { key: 'hero_title_line1', label: 'Hero — Título línea 1', type: 'text' },
  { key: 'hero_title_line2', label: 'Hero — Título línea 2 (en cursiva)', type: 'text' },
  { key: 'hero_subtitle', label: 'Hero — Subtítulo', type: 'textarea' },
  { key: 'hero_image_url', label: 'Foto de Portada (Home) — Reemplaza el cafetal', type: 'image' },
  { key: 'section_sub_home_teachers', label: 'Home — Subtítulo Sección Profesores ("Learn directly with expert native tutors...")', type: 'textarea' },
  { key: 'terms_pdf_url', label: 'Términos y Condiciones (Subir archivo PDF para el pie de página)', type: 'file' },
  { key: 'stat_1_number', label: 'Estadística 1 — Número (ej: 500+)', type: 'text' },
  { key: 'stat_1_label', label: 'Estadística 1 — Etiqueta (ej: Students)', type: 'text' },
  { key: 'stat_2_number', label: 'Estadística 2 — Número (ej: 4.9★)', type: 'text' },
  { key: 'stat_2_label', label: 'Estadística 2 — Etiqueta (ej: Rating)', type: 'text' },
  { key: 'stat_3_number', label: 'Estadística 3 — Número (ej: 12+)', type: 'text' },
  { key: 'stat_3_label', label: 'Estadística 3 — Etiqueta (ej: Countries)', type: 'text' },
  { key: 'plan_andina_price', label: 'Plan Andina — Precio por clase (ej: $17)', type: 'text' },
  { key: 'plan_andina_period', label: 'Plan Andina — Periodo de cobro (ej: /month o /lesson)', type: 'text' },
  { key: 'plan_andina_note', label: 'Plan Andina — Detalle', type: 'text' },
  { key: 'plan_andina_booking_url', label: 'Plan Andina — Link de suscripción / reserva', type: 'text' },
  { key: 'plan_cafetera_price', label: 'Plan Cafetera — Precio por clase (ej: $16)', type: 'text' },
  { key: 'plan_cafetera_period', label: 'Plan Cafetera — Periodo de cobro (ej: /month o /lesson)', type: 'text' },
  { key: 'plan_cafetera_note', label: 'Plan Cafetera — Detalle', type: 'text' },
  { key: 'plan_cafetera_booking_url', label: 'Plan Cafetera — Link de suscripción / reserva', type: 'text' },
  { key: 'plan_caribena_price', label: 'Plan Caribeña — Precio por clase (ej: $15)', type: 'text' },
  { key: 'plan_caribena_period', label: 'Plan Caribeña — Periodo de cobro (ej: /month o /lesson)', type: 'text' },
  { key: 'plan_caribena_note', label: 'Plan Caribeña — Detalle', type: 'text' },
  { key: 'plan_caribena_booking_url', label: 'Plan Caribeña — Link de suscripción / reserva', type: 'text' },
  { key: 'booking_trial_url', label: 'Link de reserva — Clase de prueba ($15 Trial)', type: 'text' },
  { key: 'booking_general_url', label: 'Link de reserva general (Botón flotante "Book a Class")', type: 'text' },
  { key: 'section_title_steps', label: 'Título — Sección "3 pasos"', type: 'text' },
  { key: 'section_title_testimonials', label: 'Título — Sección testimonios', type: 'text' },
  { key: 'section_title_pillars', label: 'Título — Sección pilares', type: 'text' },
  { key: 'section_title_teachers', label: 'Título — Sección profesores', type: 'text' },
  { key: 'section_title_book_steps', label: 'Título — Sección "Ready in 3 steps"', type: 'text' },
  { key: 'section_title_faq', label: 'Título — Sección FAQ', type: 'text' },
  { key: 'footer_tagline', label: 'Footer — Frase debajo del logo', type: 'text' },
  { key: 'footer_credits', label: 'Footer — Frase de créditos (ej: Made with ❤️ in Medellín, Colombia)', type: 'text' },
  { key: 'footer_email', label: 'Footer — Correo de contacto', type: 'text' },
  { key: 'footer_whatsapp', label: 'Footer — WhatsApp (ej: +57 310 000 0000)', type: 'text' },
  { key: 'social_instagram_url', label: 'Link de Instagram', type: 'text' },
  { key: 'social_tiktok_enabled', label: 'TikTok — Mostrar en el pie de página (Encendido / Apagado)', type: 'toggle' },
  { key: 'social_tiktok_url', label: 'Link de TikTok', type: 'text' },
  { key: 'plan_andina_features', label: 'Plan Andina — Beneficios (uno por línea)', type: 'textarea' },
  { key: 'plan_cafetera_features', label: 'Plan Cafetera — Beneficios (uno por línea)', type: 'textarea' },
  { key: 'plan_caribena_features', label: 'Plan Caribeña — Beneficios (uno por línea)', type: 'textarea' },
];

async function renderSiteContent(content) {
  content.innerHTML = `<div class="admin-section"><form id="content-form" class="admin-form"></form></div>`;
  const form = document.getElementById('content-form');

  const { data, error } = await supabaseClient.from('site_content').select('*');
  const values = {};
  (data || []).forEach(row => values[row.key] = row.value);

  form.innerHTML = CONTENT_FIELDS.map(f => {
    if (f.type === 'toggle') {
      const isChecked = values[f.key] === 'true';
      return `
        <div style="margin: 16px 0; padding: 12px 16px; background: rgba(14,90,96,0.04); border-radius: 8px; border: 1px solid rgba(14,90,96,0.12);">
          <label style="display: flex; align-items: center; gap: 12px; cursor: pointer; font-weight: 600; color: #0E5A60; margin: 0;">
            <input type="checkbox" data-key="${f.key}" ${isChecked ? 'checked' : ''} style="width: 20px; height: 20px; accent-color: #0E5A60; cursor: pointer;" />
            <span>${f.label}</span>
          </label>
          <small style="display: block; margin-top: 4px; color: #666;">Activa esta casilla cuando quieras que el botón de TikTok se muestre a los visitantes.</small>
        </div>
      `;
    }
    if (f.type === 'textarea') {
      return `<label class="admin-form-label">${f.label}</label><textarea data-key="${f.key}">${values[f.key] || ''}</textarea>`;
    }
    if (f.type === 'file') {
      const currentUrl = values[f.key];
      return `
        <div style="margin: 16px 0; padding: 16px; background: rgba(14,90,96,0.04); border-radius: 12px; border: 1.5px dashed rgba(14,90,96,0.25);">
          <label class="admin-form-label" style="font-weight: 700; color: #0E5A60; margin-bottom: 6px; display: block;">${f.label}</label>
          ${currentUrl ? `
            <div style="margin-bottom: 10px; display: flex; align-items: center; gap: 8px;">
              <span style="font-size: 13px; color: #0E5A60; font-weight: 600;">📄 PDF cargado:</span>
              <a href="${currentUrl}" target="_blank" style="font-size: 13px; color: #2A9D8F; text-decoration: underline; font-weight: bold;">Ver archivo actual ↗</a>
            </div>
          ` : '<p style="font-size: 12px; color: #888; margin-bottom: 8px;">No se ha subido ningún archivo PDF todavía.</p>'}
          <input type="file" accept=".pdf,application/pdf" data-key="${f.key}" class="content-file-input" style="font-size: 13px;" />
          <small style="display: block; margin-top: 6px; color: #666;">Selecciona un archivo PDF de tu computador. Al guardar, se subirá automáticamente y el enlace de "Terms & Conditions" en el pie de página de la academia abrirá este documento.</small>
        </div>
      `;
    }
    if (f.type === 'image') {
      return `<label class="admin-form-label">${f.label}</label>
        ${values[f.key] ? `<img src="${values[f.key]}" class="admin-card-img" style="max-width:150px;" />` : ''}
        <input type="file" accept="image/*" data-key="${f.key}" class="content-image-input" />`;
    }
    return `<label class="admin-form-label">${f.label}</label><input type="text" data-key="${f.key}" value="${values[f.key] || ''}" />`;
  }).join('') + '<div class="admin-form-actions"><button type="submit">Guardar todos los cambios</button></div>';

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const updates = [];

    for (const f of CONTENT_FIELDS) {
      if (f.type === 'toggle') {
        const checkbox = form.querySelector(`input[type="checkbox"][data-key="${f.key}"]`);
        updates.push({ key: f.key, value: checkbox && checkbox.checked ? 'true' : 'false' });
      } else if (f.type === 'file') {
        const fileInput = form.querySelector(`.content-file-input[data-key="${f.key}"]`);
        if (fileInput && fileInput.files && fileInput.files[0]) {
          const file = fileInput.files[0];
          const fileName = `documents/terms_${Date.now()}.pdf`;
          const { error: uploadError } = await supabaseClient.storage.from('photos').upload(fileName, file, { contentType: 'application/pdf', upsert: true });
          if (uploadError) { alert('Error subiendo PDF ' + f.label + ': ' + uploadError.message); return; }
          const { data: urlData } = supabaseClient.storage.from('photos').getPublicUrl(fileName);
          updates.push({ key: f.key, value: urlData.publicUrl });
        }
      } else if (f.type === 'image') {
        const fileInput = form.querySelector(`.content-image-input[data-key="${f.key}"]`);
        if (fileInput.files[0]) {
          const file = fileInput.files[0];
          const fileName = `site/${Date.now()}_${file.name}`;
          const { error: uploadError } = await supabaseClient.storage.from('photos').upload(fileName, file);
          if (uploadError) { alert('Error subiendo ' + f.label + ': ' + uploadError.message); return; }
          const { data: urlData } = supabaseClient.storage.from('photos').getPublicUrl(fileName);
          updates.push({ key: f.key, value: urlData.publicUrl });
        }
      } else {
        const el = form.querySelector(`[data-key="${f.key}"]`);
        updates.push({ key: f.key, value: el.value });
      }
    }

    const { error: upsertError } = await supabaseClient.from('site_content').upsert(updates, { onConflict: 'key' });
    if (upsertError) { alert('Error guardando: ' + upsertError.message); return; }
    alert('Guardado correctamente');
    renderSiteContent(content);
  });
}
