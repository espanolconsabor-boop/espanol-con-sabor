/**
 * Español con Sabor - Portal Privado de Tutoras
 * Archivo: js/tutor-portal.js
 */

const SESSION_KEY = 'sabor_logged_tutor_id';
const SESSION_PIN_KEY = 'sabor_logged_tutor_pin';
let currentTutorId = sessionStorage.getItem(SESSION_KEY);
let currentTutorPin = sessionStorage.getItem(SESSION_PIN_KEY);
const daysNames = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

document.addEventListener('DOMContentLoaded', async () => {
  const params = new URLSearchParams(window.location.search);
  const gcalStatus = params.get('status');
  const oauthError = params.get('oauth_error');

  if (currentTutorId && currentTutorPin) {
    showDashboard();
    await loadTutorPortalData();
  } else {
    showLoginScreen();
  }

  if (gcalStatus === 'google_connected') {
    window.history.replaceState({}, '', window.location.pathname);
    alert('✅ ¡Tu Google Calendar quedó sincronizado con éxito! Las invitaciones automáticas de Google Calendar y enlaces de Google Meet ya están activos.');
  } else if (oauthError) {
    window.history.replaceState({}, '', window.location.pathname);
    alert('⚠️ No se pudo completar la conexión con Google Calendar (' + oauthError + '). Por favor intenta reconectar nuevamente.');
  }
});

function showLoginScreen() {
  document.getElementById('login-modal-screen').classList.remove('hidden');
  document.getElementById('tutor-dashboard-screen').classList.add('hidden');
}

function showDashboard() {
  document.getElementById('login-modal-screen').classList.add('hidden');
  document.getElementById('tutor-dashboard-screen').classList.remove('hidden');
}

async function handleTutorLogin(e) {
  e.preventDefault();
  const select = document.getElementById('login-tutor-select');
  const pinInput = document.getElementById('login-pin-input');
  const errorMsg = document.getElementById('login-error-msg');
  const btn = document.getElementById('btn-login-submit');

  const selectedTutorId = select.value;
  const enteredPin = pinInput.value.trim();

  btn.disabled = true;
  btn.innerText = 'Verificando PIN...';
  errorMsg.classList.add('hidden');

  try {
    // Verificación segura del PIN en el servidor (RPC) sin exponer PINs ni tokens al navegador
    const { data: res, error } = await supabaseClient.rpc('tutor_login_and_data', {
      p_tutor_id: selectedTutorId,
      p_pin: enteredPin
    });

    if (error) {
      throw new Error('Error de conexión con el servidor. Intenta de nuevo.');
    }

    if (res && res.ok) {
      currentTutorId = selectedTutorId;
      currentTutorPin = enteredPin;
      sessionStorage.setItem(SESSION_KEY, selectedTutorId);
      sessionStorage.setItem(SESSION_PIN_KEY, enteredPin);
      showDashboard();
      renderTutorPortalData(res);
    } else {
      errorMsg.classList.remove('hidden');
      errorMsg.innerText = (res && res.error) || 'Código PIN incorrecto. Por favor intenta de nuevo.';
      pinInput.value = '';
      pinInput.focus();
    }
  } catch (err) {
    errorMsg.classList.remove('hidden');
    errorMsg.innerText = err.message || 'Error de conexión. Intenta de nuevo.';
  } finally {
    btn.disabled = false;
    btn.innerText = 'Ingresar a mi Portal →';
  }
}

function handleTutorLogout() {
  sessionStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_PIN_KEY);
  currentTutorId = null;
  currentTutorPin = null;
  const pinInput = document.getElementById('login-pin-input');
  if (pinInput) pinInput.value = '';
  showLoginScreen();
}

async function loadTutorPortalData() {
  const { data: res, error } = await supabaseClient.rpc('tutor_login_and_data', {
    p_tutor_id: currentTutorId,
    p_pin: currentTutorPin
  });

  if (error || !res || !res.ok) {
    handleTutorLogout();
    return;
  }

  renderTutorPortalData(res);
}

function renderTutorPortalData(res) {
  renderTutorProfile(res.tutor);
  renderTutorClasses(res.bookings || []);
  renderTutorSchedule(res.rules || []);
}

function renderTutorProfile(tutor) {
  if (!tutor) return;

  const headerName = document.getElementById('header-active-name');
  if (headerName) headerName.innerText = tutor.name;

  document.getElementById('tutor-name').innerText = tutor.name;
  document.getElementById('tutor-email').innerText = tutor.email || '';
  if (tutor.avatar_url) document.getElementById('tutor-avatar').src = tutor.avatar_url;

  // Google OAuth URL button
  const clientId = '986277451892-k13d7la3ftcr0huhg95h3p2bp9g2ii3s.apps.googleusercontent.com';
  const redirectUri = encodeURIComponent('https://xpmyayjtowdhrjdbezas.supabase.co/functions/v1/google-oauth-callback');
  const scope = encodeURIComponent('https://www.googleapis.com/auth/calendar.events');
  const googleAuthUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${clientId}&redirect_uri=${redirectUri}&response_type=code&scope=${scope}&access_type=offline&prompt=consent&state=${currentTutorId}`;

  const gcalBtn = document.getElementById('connect-gcal-btn');
  if (gcalBtn) {
    gcalBtn.href = googleAuthUrl;
    if (tutor.has_gcal_connected) {
      gcalBtn.innerHTML = '<span>✓ Google Calendar Sincronizado · Reconectar</span>';
      gcalBtn.className = 'btn-gcal-sync';
      gcalBtn.style.cssText = 'background: rgba(255,255,255,0.16); color: #FFFFFF; border: 1px solid rgba(255,255,255,0.5); text-decoration: none; padding: 9px 15px; border-radius: 12px; font-size: 12px; font-weight: 700; display: inline-flex; align-items: center; gap: 6px; cursor: pointer;';
    } else {
      gcalBtn.innerHTML = '<span>🗓️ Conectar mi Google Calendar</span>';
      gcalBtn.className = 'btn-gcal-sync';
      gcalBtn.style.cssText = '';
    }
  }
}

function renderTutorClasses(bookings) {
  const list = document.getElementById('classes-list');
  const countEl = document.getElementById('classes-count');

  if (!bookings || bookings.length === 0) {
    if (countEl) countEl.innerText = '0';
    list.innerHTML = `
      <div class="p-12 text-center bg-white rounded-3xl border border-gray-200 text-gray-400 text-sm">
        <span class="text-3xl block mb-2">🎉</span>
        <p class="font-bold text-gray-700">No tienes clases próximas pendientes.</p>
        <p class="text-xs text-gray-400 mt-1">Cuando un alumno reserve una clase de prueba o use su membresía, aparecerá aquí.</p>
      </div>
    `;
    return;
  }

  if (countEl) countEl.innerText = bookings.length.toString();

  list.innerHTML = bookings
    .map((b) => {
      const start = new Date(b.start_time);
      const formattedDate = start.toLocaleDateString('es-ES', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
      });
      const formattedTime = start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const meet = b.meet_link || 'https://meet.google.com';
      const mcer = b.dynamic_responses?.mcer_level || 'No especificado';
      const goal = b.dynamic_responses?.learning_goal || 'Conversación general';

      return `
        <div class="bg-white rounded-2xl border border-gray-200 p-5 shadow-xs hover:shadow-sm transition space-y-3">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-gray-100">
            <div>
              <span class="text-xs uppercase font-bold tracking-wider text-[#2A9D8F] block">
                ${b.payment_type === 'subscription_credit' ? '💎 Clase de Membresía' : '🚀 Clase de Prueba ($15 USD)'}
              </span>
              <h4 class="text-base font-bold text-gray-900 mt-0.5">${b.student_name}</h4>
              <p class="text-xs text-gray-500">${b.student_email} ${b.student_phone ? '• ' + b.student_phone : ''}</p>
            </div>
            <div class="text-left sm:text-right">
              <span class="font-bold text-gray-900 text-sm capitalize block">${formattedDate}</span>
              <span class="text-xs text-gray-500 font-medium">${formattedTime} (Hora Local)</span>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs bg-gray-50 p-3 rounded-xl text-gray-700">
            <div><strong>Nivel MCER:</strong> ${mcer}</div>
            <div><strong>Objetivo:</strong> ${goal}</div>
          </div>

          <div class="flex items-center justify-between pt-1">
            <span class="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
              Confirmada ✓
            </span>
            <a href="${meet}" target="_blank" class="bg-[#0E5A60] hover:bg-[#093c40] text-white text-xs font-bold py-2 px-4 rounded-xl shadow-xs transition flex items-center space-x-1.5">
              <span>🎥 Entrar a Google Meet</span>
            </a>
          </div>
        </div>
      `;
    })
    .join('');
}

function buildTimeSlotRowHtml(dayNum, startVal, endVal, canRemove) {
  return `
    <div class="time-slot-row" data-day="${dayNum}">
      <div class="time-field-group">
        <span class="time-field-label">Desde</span>
        <input type="time" class="tutor-time-input start-time-input" value="${startVal}" />
      </div>
      <span class="time-sep">—</span>
      <div class="time-field-group">
        <span class="time-field-label">Hasta</span>
        <input type="time" class="tutor-time-input end-time-input" value="${endVal}" />
      </div>
      ${canRemove
        ? `<button type="button" class="btn-remove-slot" onclick="removeScheduleSlot(this, ${dayNum})" title="Eliminar franja">✕</button>`
        : `<span style="width:30px; flex-shrink:0;"></span>`
      }
    </div>
  `;
}

function updateDayBadgeCount(dayNum) {
  const card = document.querySelector(`.rule-card[data-day="${dayNum}"]`);
  if (!card) return;
  const chk = card.querySelector('.day-available-chk');
  const rows = card.querySelectorAll('.time-slot-row');
  const badge = card.querySelector('.rule-day-count');
  const isOn = chk ? chk.checked : false;
  card.classList.toggle('is-enabled', isOn);
  if (badge) {
    badge.innerText = !isOn
      ? 'No disponible'
      : rows.length === 1
        ? '1 franja'
        : `${rows.length} franjas`;
  }
}

function renderTutorSchedule(rules) {
  const container = document.getElementById('schedule-rules');
  if (!container) return;

  const weekDays = [1, 2, 3, 4, 5, 6, 0]; // Lunes a Domingo

  container.innerHTML = weekDays
    .map((dayNum) => {
      const dayRules = (rules || [])
        .filter((r) => r.day_of_week === dayNum && r.is_available !== false && r.is_active !== false)
        .sort((a, b) => String(a.start_time || '').localeCompare(String(b.start_time || '')));

      const isAvailable = dayRules.length > 0;
      const slotsToRender = isAvailable
        ? dayRules.map((r) => ({
            start: String(r.start_time || '09:00').slice(0, 5),
            end: String(r.end_time || '13:00').slice(0, 5),
          }))
        : [{ start: '09:00', end: '13:00' }];

      const slotsHtml = slotsToRender
        .map((s, idx) => buildTimeSlotRowHtml(dayNum, s.start, s.end, idx > 0))
        .join('');

      const countLabel = !isAvailable
        ? 'No disponible'
        : slotsToRender.length === 1
          ? '1 franja'
          : `${slotsToRender.length} franjas`;

      return `
        <div class="rule-card ${isAvailable ? 'is-enabled' : ''}" data-day="${dayNum}">
          <div class="rule-card-header">
            <div class="rule-day-title-wrap">
              <span class="rule-day-title">${daysNames[dayNum]}</span>
              <span class="rule-day-count">${countLabel}</span>
            </div>
            <label class="tutor-switch" title="Activar o desactivar ${daysNames[dayNum]}">
              <input type="checkbox" class="day-available-chk" ${isAvailable ? 'checked' : ''} onchange="toggleDayStatus(${dayNum}, this.checked)" />
              <span class="tutor-switch-slider"></span>
            </label>
          </div>

          <div class="day-slots-list ${isAvailable ? '' : 'is-disabled'}" id="inputs-day-${dayNum}">
            ${slotsHtml}
          </div>

          <div class="rule-card-footer">
            <button type="button" class="btn-add-slot" onclick="addScheduleSlot(${dayNum})">
              <span>+</span>
              <span>Agregar franja</span>
            </button>
          </div>
        </div>
      `;
    })
    .join('');
}

function toggleDayStatus(dayNum, isChecked) {
  const inputs = document.getElementById(`inputs-day-${dayNum}`);
  if (inputs) {
    inputs.classList.toggle('is-disabled', !isChecked);
  }
  updateDayBadgeCount(dayNum);
}

function addScheduleSlot(dayNum) {
  const list = document.getElementById(`inputs-day-${dayNum}`);
  if (!list) return;

  // Smart default: suggest 1 hour after the previous slot's end (e.g. lunch break)
  let nextStart = '14:00';
  let nextEnd = '18:00';
  const rows = list.querySelectorAll('.time-slot-row');
  if (rows.length > 0) {
    const lastEnd = rows[rows.length - 1].querySelector('.end-time-input')?.value || '12:00';
    const [hStr, mStr] = lastEnd.split(':');
    const endH = parseInt(hStr, 10);
    if (!isNaN(endH)) {
      const sH = Math.min(20, endH + 1);
      const eH = Math.min(22, sH + 4);
      nextStart = `${String(sH).padStart(2, '0')}:${mStr || '00'}`;
      nextEnd = `${String(eH).padStart(2, '0')}:${mStr || '00'}`;
    }
  }

  list.insertAdjacentHTML('beforeend', buildTimeSlotRowHtml(dayNum, nextStart, nextEnd, true));
  updateDayBadgeCount(dayNum);
}

function removeScheduleSlot(btnEl, dayNum) {
  const row = btnEl.closest('.time-slot-row');
  if (row) row.remove();
  updateDayBadgeCount(dayNum);
}

async function saveScheduleChanges() {
  const cards = document.querySelectorAll('.rule-card');
  const rulesToSave = [];
  let validationError = '';

  cards.forEach((card) => {
    const day = parseInt(card.getAttribute('data-day'), 10);
    const isAvailable = card.querySelector('.day-available-chk')?.checked;
    if (!isAvailable) return;

    const rows = card.querySelectorAll('.time-slot-row');
    rows.forEach((row) => {
      const start = row.querySelector('.start-time-input')?.value || '';
      const end = row.querySelector('.end-time-input')?.value || '';
      if (!start || !end) return;
      if (start >= end) {
        validationError = `En ${daysNames[day]}, la hora "Hasta" (${end}) debe ser posterior a "Desde" (${start}).`;
        return;
      }
      rulesToSave.push({
        tutor_id: currentTutorId,
        day_of_week: day,
        is_available: true,
        start_time: start + ':00',
        end_time: end + ':00',
      });
    });
  });

  if (validationError) {
    alert('⚠️ ' + validationError);
    return;
  }

  const saveBtn = document.querySelector('.btn-save-schedule');
  const origLabel = saveBtn ? saveBtn.innerText : 'Guardar Cambios ✓';
  if (saveBtn) {
    saveBtn.disabled = true;
    saveBtn.innerText = 'Guardando...';
  }

  try {
    const { data: res, error } = await supabaseClient.rpc('save_tutor_schedule', {
      p_tutor_id: currentTutorId,
      p_pin: currentTutorPin,
      p_rules: rulesToSave
    });

    if (error) throw error;
    if (!res || !res.ok) throw new Error((res && res.error) || 'No se pudieron guardar los horarios.');

    if (saveBtn) {
      saveBtn.innerText = '¡Guardado ✓!';
      setTimeout(() => {
        saveBtn.disabled = false;
        saveBtn.innerText = origLabel;
      }, 1800);
    }
    alert('¡Tus franjas horarias de disponibilidad han sido guardadas con éxito!');
  } catch (err) {
    if (saveBtn) {
      saveBtn.disabled = false;
      saveBtn.innerText = origLabel;
    }
    alert('Error al guardar horarios: ' + err.message);
  }
}

function switchTab(tab) {
  const classesView = document.getElementById('view-classes');
  const scheduleView = document.getElementById('view-schedule');
  const tabBtnClasses = document.getElementById('tab-btn-classes');
  const tabBtnSchedule = document.getElementById('tab-btn-schedule');

  const isClasses = tab === 'classes';

  classesView.classList.toggle('hidden', !isClasses);
  scheduleView.classList.toggle('hidden', isClasses);

  if (tabBtnClasses) tabBtnClasses.classList.toggle('active', isClasses);
  if (tabBtnSchedule) tabBtnSchedule.classList.toggle('active', !isClasses);
}
