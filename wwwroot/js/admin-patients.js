/* ==========================================================================
   Patient screens — phone masking on the form, delete confirmation on the list.
   ========================================================================== */
window.AdminPatients = (function () {
    'use strict';

    /* ----------------------------------------------------------------------
       Phone formatting -> (5XX) XXX XX XX, matching the public appointment
       form so numbers are stored in one shape across the app.
       ---------------------------------------------------------------------- */
    function formatPhone(raw) {
        var digits = (raw || '').replace(/\D/g, '');

        // Turkish mobile numbers are often written with a leading 0 or +90.
        // Both have to come off before grouping, otherwise the trailing digit
        // falls outside the mask and is silently discarded.
        if (digits.indexOf('90') === 0 && digits.length > 10) {
            digits = digits.substring(2);
        }
        if (digits.charAt(0) === '0') {
            digits = digits.substring(1);
        }
        digits = digits.substring(0, 10);

        var out = '';
        if (digits.length > 0) { out += '(' + digits.substring(0, 3); }
        if (digits.length >= 4) { out += ') ' + digits.substring(3, 6); }
        if (digits.length >= 7) { out += ' ' + digits.substring(6, 8); }
        if (digits.length >= 9) { out += ' ' + digits.substring(8, 10); }
        return out;
    }

    function initPhoneMask() {
        var inputs = document.querySelectorAll('.adm-phone-mask');

        Array.prototype.forEach.call(inputs, function (input) {
            input.addEventListener('input', function (e) {
                e.target.value = formatPhone(e.target.value);
            });

            // Normalise an already-stored value so Edit shows the same shape it
            // will save. Done directly rather than by dispatching an event, so
            // nothing else listening on 'input' fires on page load.
            if (input.value) {
                input.value = formatPhone(input.value);
            }
        });
    }

    /* ----------------------------------------------------------------------
       Digits-only guard for the national id field.
       ---------------------------------------------------------------------- */
    function initIdentityMask() {
        var input = document.getElementById('IdentityNumber');
        if (!input) { return; }

        input.addEventListener('input', function (e) {
            e.target.value = e.target.value.replace(/\D/g, '').substring(0, 11);
        });
    }

    /* ======================================================================
       LIST PAGE — delete confirmation
       ====================================================================== */
    function initList() {
        initPhoneMask();

        var dialog = document.getElementById('deleteDialog');
        var form = document.getElementById('deleteForm');
        var idInput = document.getElementById('deletePatientId');
        var nameEl = document.getElementById('deleteDialogName');
        var cancelBtn = document.getElementById('deleteCancel');

        document.querySelectorAll('.btn-delete-patient').forEach(function (btn) {
            btn.addEventListener('click', function () {
                if (!dialog || !form) { return; }

                idInput.value = btn.dataset.id;
                if (nameEl) { nameEl.textContent = btn.dataset.name; }

                if (typeof dialog.showModal === 'function') {
                    dialog.showModal();
                } else {
                    // Old browsers: keep the action reachable rather than dead.
                    if (window.confirm(btn.dataset.name + ' isimli hastayı silmek istediğinize emin misiniz?')) {
                        form.submit();
                    }
                }
            });
        });

        if (cancelBtn && dialog) {
            cancelBtn.addEventListener('click', function () { dialog.close(); });
        }
    }

    function initForm() {
        initPhoneMask();
        initIdentityMask();
    }

    return { initForm: initForm, initList: initList, formatPhone: formatPhone };
})();
