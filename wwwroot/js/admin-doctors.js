/* ==========================================================================
   Doctor screens — list search/filter, delete confirmation, and the working
   days quick-pick used by the create/edit form.
   ========================================================================== */
window.AdminDoctors = (function () {
    'use strict';

    var DELETE_URL = '/Admin/Doctors/Delete/';

    /* Turkish has two i's, and neither casing helper behaves for search:
       toLowerCase() turns "İSMAİL" into "i̇smai̇l", while
       toLocaleLowerCase('tr') turns "ISIK" into "ısık" and stops it matching
       "isik". Folding the dotted/dotless pair away makes both spellings equal,
       which is what a search box should do. */
    function normalise(value) {
        return (value || '')
            .replace(/[İI]/g, 'i')
            .replace(/ı/g, 'i')
            .toLowerCase();
    }

    /* ======================================================================
       LIST PAGE
       ====================================================================== */
    function initList() {
        var table = document.getElementById('doctorsTable');
        if (!table) { return; }

        var rows = Array.prototype.slice.call(table.querySelectorAll('tbody tr'));
        var searchInput = document.getElementById('searchName');
        var filterButtons = Array.prototype.slice.call(document.querySelectorAll('.adm-filter'));
        var noResults = document.getElementById('noResults');
        var activeFilter = 'all';

        var btnFilter = document.getElementById('btnFilter');
        var btnClear = document.getElementById('btnClear');
        var daySelect = document.getElementById('searchDays');

        // Tom Select is initialized in the View, we just need to get its instance or values
        function getSelectedDays() {
            if (!daySelect) return [];
            return Array.from(daySelect.selectedOptions).map(opt => opt.value);
        }

        function matchesFilter(row) {
            if (activeFilter === 'active') { return row.dataset.active === 'true'; }
            if (activeFilter === 'passive') { return row.dataset.active === 'false'; }
            return true;
        }

        function applyFilters() {
            var visible = 0;

            rows.forEach(function (row) {
                var hit = matchesFilter(row);

                row.hidden = !hit;
                if (hit) { visible++; }
            });

            if (noResults) { noResults.hidden = visible !== 0 || rows.length === 0; }
        }

        filterButtons.forEach(function (btn) {
            btn.addEventListener('click', function () {
                activeFilter = btn.dataset.filter;
                filterButtons.forEach(function (other) {
                    other.setAttribute('aria-pressed', String(other === btn));
                });
                applyFilters();
            });
        });

        /* Delete confirmation. One dialog is reused for every row; the row that
           opened it supplies the name and the form action. */
        var dialog = document.getElementById('deleteDialog');
        var form = document.getElementById('deleteForm');
        var nameEl = document.getElementById('deleteDialogName');
        var cancelBtn = document.getElementById('deleteCancel');

        table.querySelectorAll('.btn-delete-doctor').forEach(function (btn) {
            btn.addEventListener('click', function () {
                if (!dialog || !form) { return; }

                form.action = DELETE_URL + btn.dataset.id;
                if (nameEl) { nameEl.textContent = btn.dataset.name; }

                if (typeof dialog.showModal === 'function') {
                    dialog.showModal();
                } else {
                    // Old browsers: keep the action reachable rather than dead.
                    if (window.confirm(btn.dataset.name + ' adlı hekimi silmek istediğinize emin misiniz?')) {
                        form.submit();
                    }
                }
            });
        });

        if (cancelBtn && dialog) {
            cancelBtn.addEventListener('click', function () { dialog.close(); });
        }

        applyFilters();
    }

    /* ======================================================================
       CREATE / EDIT FORM
       ====================================================================== */
    function initForm() {
        var input = document.getElementById('WorkingDays');
        var picker = document.getElementById('dayPicker');
        if (!input || !picker) { return; }

        var buttons = Array.prototype.slice.call(picker.querySelectorAll('.adm-day'));

        function currentDays() {
            return input.value
                .split(',')
                .map(function (d) { return d.trim(); })
                .filter(function (d) { return d.length > 0; });
        }

        // Reflect the text field into the chips, so typing by hand stays in sync
        // and an existing record loads with the right chips lit.
        function syncFromInput() {
            var days = currentDays().map(normalise);
            buttons.forEach(function (btn) {
                var on = days.indexOf(normalise(btn.dataset.day)) !== -1;
                btn.setAttribute('aria-pressed', String(on));
            });
        }

        buttons.forEach(function (btn) {
            btn.addEventListener('click', function () {
                var day = btn.dataset.day;
                var days = currentDays();
                var index = days.map(normalise).indexOf(normalise(day));

                if (index === -1) {
                    days.push(day);
                    // Keep the stored order matching the week, not click order.
                    days.sort(function (a, b) {
                        return buttons.findIndex(function (x) { return normalise(x.dataset.day) === normalise(a); }) -
                            buttons.findIndex(function (x) { return normalise(x.dataset.day) === normalise(b); });
                    });
                } else {
                    days.splice(index, 1);
                }

                input.value = days.join(', ');
                syncFromInput();
            });
        });

        input.addEventListener('input', syncFromInput);
        syncFromInput();
        
        // Dynamic text for Active/Passive toggle switch
        var activeInput = document.getElementById('IsActive');
        var toggleWrap = activeInput ? activeInput.closest('.adm-toggle-wrap') : null;
        
        if (activeInput && toggleWrap) {
            var titleSpan = toggleWrap.querySelector('.adm-toggle-title');
            var descSpan = toggleWrap.querySelector('.adm-toggle-desc');
            
            function updateToggleText() {
                if (!titleSpan || !descSpan) return;
                
                if (activeInput.checked) {
                    titleSpan.textContent = 'Sistemde Aktif';
                    descSpan.textContent = 'Hekim, randevu takviminde hastalar tarafından seçilebilir.';
                } else {
                    titleSpan.textContent = 'Sistemde Pasif';
                    descSpan.textContent = 'Hekim, randevu takviminde listelenmez ve seçilemez.';
                }
            }
            
            activeInput.addEventListener('change', updateToggleText);
            updateToggleText(); // Set initial text on load
        }
    }

    return { initList: initList, initForm: initForm };
})();
