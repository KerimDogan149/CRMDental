/* ==========================================================================
   Appointment request screens — list filtering and call-status toggling.

   Exposed as a small namespace rather than auto-running, so each view calls
   only the initialiser it needs.
   ========================================================================== */
window.AdminRequests = (function () {
    'use strict';

    var TOGGLE_URL = '/Admin/AppointmentRequests/ToggleCallStatus/';

    /* ----------------------------------------------------------------------
       Toast — replaces alert(), which blocks the page and cannot be styled.
       ---------------------------------------------------------------------- */
    function toast(message, kind) {
        var region = document.getElementById('toastRegion');
        if (!region) { return; }

        var el = document.createElement('div');
        el.className = 'adm-toast' + (kind === 'error' ? ' adm-toast--error' : '');
        // role=alert on errors so assistive tech announces them immediately;
        // the polite region handles the rest.
        if (kind === 'error') { el.setAttribute('role', 'alert'); }

        var icon = document.createElement('i');
        icon.className = kind === 'error' ? 'bi bi-exclamation-triangle-fill' : 'bi bi-check-circle-fill';
        icon.setAttribute('aria-hidden', 'true');

        var text = document.createElement('span');
        text.textContent = message;

        el.appendChild(icon);
        el.appendChild(text);
        region.appendChild(el);

        setTimeout(function () {
            el.remove();
        }, 4000);
    }

    function antiForgeryToken() {
        var input = document.querySelector('input[name="__RequestVerificationToken"]');
        return input ? input.value : null;
    }

    /* ----------------------------------------------------------------------
       Shared POST. Returns the new isCalled value, or throws.
       ---------------------------------------------------------------------- */
    async function postToggle(id) {
        var headers = { 'Content-Type': 'application/json' };
        var token = antiForgeryToken();
        if (token) { headers['RequestVerificationToken'] = token; }

        var response = await fetch(TOGGLE_URL + id, { method: 'POST', headers: headers });

        if (!response.ok) {
            throw new Error('HTTP ' + response.status);
        }

        var data = await response.json();
        if (!data.success) {
            throw new Error(data.message || 'İşlem tamamlanamadı.');
        }
        return data.isCalled;
    }

    /* ======================================================================
       LIST PAGE
       ====================================================================== */
    function initList() {
        var table = document.getElementById('requestsTable');
        if (!table) { return; }

        var searchPhoneInput = document.getElementById('searchPhone');
        if (searchPhoneInput) {
            searchPhoneInput.addEventListener('input', function (e) {
                let input = e.target.value.replace(/\D/g, '');
                if (input.length > 0 && input[0] === '0') {
                    input = input.substring(1);
                }
                input = input.substring(0, 10);
                let formatted = '';
                if (input.length > 0) formatted += '(' + input.substring(0, 3);
                if (input.length >= 4) formatted += ') ' + input.substring(3, 6);
                if (input.length >= 7) formatted += ' ' + input.substring(6, 8);
                if (input.length >= 9) formatted += ' ' + input.substring(8, 10);
                e.target.value = formatted;
            });
        }
        table.querySelectorAll('.btn-toggle-call').forEach(function (btn) {
            btn.addEventListener('click', async function () {
                var row = btn.closest('tr');
                btn.setAttribute('aria-busy', 'true');

                try {
                    var wasCalled = btn.getAttribute('aria-pressed') === 'true';
                    var isCalled = await postToggle(btn.dataset.id);

                    if (wasCalled !== isCalled) {
                        var waitingStat = document.querySelector('.adm-stat-value[data-stat="waiting"]');
                        var calledStat = document.querySelector('.adm-stat-value[data-stat="called"]');
                        
                        if (waitingStat && calledStat) {
                            var waitCount = parseInt(waitingStat.textContent, 10) || 0;
                            var callCount = parseInt(calledStat.textContent, 10) || 0;
                            
                            if (isCalled) {
                                waitCount = Math.max(0, waitCount - 1);
                                callCount++;
                            } else {
                                callCount = Math.max(0, callCount - 1);
                                waitCount++;
                            }
                            
                            waitingStat.textContent = waitCount;
                            calledStat.textContent = callCount;
                        }
                    }

                    btn.setAttribute('aria-pressed', String(isCalled));
                    btn.querySelector('i').className = isCalled ? 'bi bi-telephone-fill' : 'bi bi-telephone';

                    if (row) {
                        row.dataset.called = String(isCalled);

                        var badge = row.querySelector('.call-status-badge');
                        if (badge) {
                            badge.className = 'adm-badge call-status-badge ' +
                                (isCalled ? 'adm-badge--ok' : 'adm-badge--wait');
                            badge.innerHTML = '<i class="bi ' +
                                (isCalled ? 'bi-telephone-fill' : 'bi-clock') +
                                '" aria-hidden="true"></i> ' +
                                (isCalled ? 'Arandı' : 'Bekliyor');
                        }
                    }

                    toast(isCalled ? 'Arandı olarak işaretlendi.' : 'Arama durumu geri alındı.');
                } catch (error) {
                    console.error(error);
                    toast(error.message || 'Bağlantı hatası oluştu.', 'error');
                } finally {
                    btn.removeAttribute('aria-busy');
                }
            });
        });
    }

    /* ======================================================================
       DETAILS PAGE
       ====================================================================== */
    function initDetails() {
        var sw = document.querySelector('.adm-switch');

        if (sw) {
            sw.addEventListener('click', async function () {
                sw.setAttribute('aria-busy', 'true');

                try {
                    var isCalled = await postToggle(sw.dataset.id);

                    sw.setAttribute('aria-checked', String(isCalled));
                    sw.querySelector('i').className = isCalled ? 'bi bi-telephone-fill' : 'bi bi-clock';
                    sw.querySelector('.adm-switch-text').textContent = isCalled ? 'Arandı' : 'Bekliyor';

                    var headerBadge = document.getElementById('headerCallBadge');
                    if (headerBadge) {
                        headerBadge.className = 'adm-badge ' + (isCalled ? 'adm-badge--ok' : 'adm-badge--wait');
                        headerBadge.innerHTML = '<i class="bi ' + (isCalled ? 'bi-telephone-fill' : 'bi-clock') + '" aria-hidden="true"></i> ' + (isCalled ? 'Arandı' : 'Aranmayı bekliyor');
                    }

                    toast(isCalled ? 'Arandı olarak işaretlendi.' : 'Arama durumu geri alındı.');
                } catch (error) {
                    console.error(error);
                    toast(error.message || 'Bağlantı hatası oluştu.', 'error');
                } finally {
                    sw.removeAttribute('aria-busy');
                }
            });
        }

        /* Delete confirmation — a real dialog instead of window.confirm(), so it
           can be styled and keeps focus handling native. */
        var dialog = document.getElementById('deleteDialog');
        var openBtn = document.getElementById('deleteOpen');
        var cancelBtn = document.getElementById('deleteCancel');

        if (dialog && openBtn) {
            openBtn.addEventListener('click', function () {
                if (typeof dialog.showModal === 'function') {
                    dialog.showModal();
                } else {
                    // Very old browsers: fall back to the native confirm so the
                    // action stays reachable rather than silently doing nothing.
                    if (window.confirm('Bu randevu talebini silmek istediğinize emin misiniz?')) {
                        document.getElementById('deleteForm').submit();
                    }
                }
            });

            if (cancelBtn) {
                cancelBtn.addEventListener('click', function () { dialog.close(); });
            }
        }
    }

    return { initList: initList, initDetails: initDetails, toast: toast };
})();
