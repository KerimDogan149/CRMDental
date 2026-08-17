const AdminPatientActions = (function () {
    let _activities = [];

    function init(activities) {
        _activities = activities || [];

        // Kebab menu JS logic
        document.addEventListener('click', function (e) {
            if (!e.target.closest('.adm-kebab-menu')) {
                document.querySelectorAll('.adm-kebab-dropdown.show').forEach(el => el.classList.remove('show'));
            }
        });

        const formProcedure = document.querySelector('#editProcedureDialog form');
        if (formProcedure) {
            formProcedure.addEventListener('submit', handleEditProcedureSubmit);
        }

        const formNote = document.querySelector('#editNoteDialog form');
        if (formNote) {
            formNote.addEventListener('submit', handleEditNoteSubmit);
        }
    }

    window.toggleKebab = function (btn) {
        document.querySelectorAll('.adm-kebab-dropdown.show').forEach(el => {
            if (el !== btn.nextElementSibling) el.classList.remove('show');
        });
        btn.nextElementSibling.classList.toggle('show');
    };

    let currentEditCard = null;
    let currentEditId = null;
    let currentEditType = null;

    window.deleteActivity = function (id, type, btnEl) {
        document.querySelectorAll('.adm-kebab-dropdown.show').forEach(el => el.classList.remove('show'));

        const dialog = document.getElementById('deleteConfirmDialog');
        const btnConfirm = document.getElementById('btnConfirmDelete');

        // Olayı temizlemek için kopyasını oluştur
        const newBtn = btnConfirm.cloneNode(true);
        btnConfirm.parentNode.replaceChild(newBtn, btnConfirm);

        dialog.showModal();

        newBtn.addEventListener('click', function () {
            if (type === 'Appointment') {
                // Dynamically create a form and submit it to the delete action
                const form = document.createElement('form');
                form.method = 'POST';
                form.action = `/Admin/Appointments/Delete/${id}?fromDetails=true`;
                
                // Try to get CSRF token from page
                const tokenInput = document.querySelector('input[name="__RequestVerificationToken"]');
                if (tokenInput) {
                    const tokenClone = tokenInput.cloneNode();
                    form.appendChild(tokenClone);
                }
                
                document.body.appendChild(form);
                form.submit();
                return;
            }

            const formId = type === 'Procedure' ? 'formDeleteProcedure' : 'formDeleteNote';
            const form = document.getElementById(formId);
            const input = form.querySelector('input[name="procedureId"]') || form.querySelector('input[name="noteId"]');
            input.value = id;

            const formData = new FormData(form);

            newBtn.disabled = true;
            newBtn.innerText = "Siliniyor...";

            fetch(form.action, {
                method: 'POST',
                body: formData,
                headers: { 'X-Requested-With': 'XMLHttpRequest' }
            })
                .then(res => res.json())
                .then(data => {
                    if (data.success) {
                        // Remove ALL instances of this card (main timeline + popup)
                        document.querySelectorAll(`.adm-timeline-item[data-activity-id="${id}"]`).forEach(el => el.remove());

                        // Check if popup timeline is empty
                        const popupTimeline = document.getElementById('toothHistoryTimeline');
                        if (popupTimeline && popupTimeline.querySelectorAll('.adm-timeline-item').length === 0) {
                            popupTimeline.innerHTML = '<div style="text-align: center; color: #64748b; padding: 2rem 0;">Bu dişe ait geçmiş bir işlem bulunmamaktadır.</div>';
                        }

                        if (type === 'Procedure') {
                            const idx = _activities.findIndex(a => (a.Id || a.id) == id);
                            if (idx > -1) {
                                _activities.splice(idx, 1);
                            if (typeof AdminPatientDetails !== 'undefined') {
                                AdminPatientDetails.init(_activities);
                            }
                            }
                        }
                        dialog.close();
                        if (window.showToast) window.showToast(data.message || 'Başarıyla silindi');
                    } else {
                        if (window.showToast) window.showToast(data.message || 'Hata oluştu', true);
                        else alert(data.message || 'Hata oluştu');
                    }
                })
                .finally(() => {
                    newBtn.disabled = false;
                    newBtn.innerText = "Evet, Sil";
                });
        });
    };

    window.openEditActivity = function (id, type, btnEl) {
        document.querySelectorAll('.adm-kebab-dropdown.show').forEach(el => el.classList.remove('show'));

        currentEditCard = btnEl.closest('.adm-timeline-content');
        currentEditId = id;
        currentEditType = type;

        let textValue = '';
        const preWrapNode = currentEditCard.querySelector('[style*="white-space: pre-wrap"]');
        if (preWrapNode) {
            textValue = preWrapNode.innerText;
        } else {
            const legacyNode = currentEditCard.querySelector('.adm-timeline-desc') || currentEditCard.querySelector('[style*="border-left"]');
            textValue = legacyNode ? legacyNode.innerText : '';
        }

        if (type === 'Procedure') {
            document.getElementById('editProcedureId').value = id;
            document.getElementById('editProcedureText').value = textValue;

            const badge = currentEditCard.querySelector('.adm-badge');
            let statusVal = 'Planned';
            if (badge) {
                if (badge.innerText.includes('Devam Ediyor')) statusVal = 'InProgress';
                if (badge.innerText.includes('Tamamlandı')) statusVal = 'Completed';
            }
            document.getElementById('editProcedureStatus').value = statusVal;

            document.getElementById('editProcedureDialog').showModal();
        } else if (type === 'Appointment') {
            window.location.href = `/Admin/Appointments/Edit/${id}?fromDetails=true`;
        } else {
            document.getElementById('editNoteId').value = id;
            document.getElementById('editNoteText').value = textValue;
            document.getElementById('editNoteDialog').showModal();
        }
    };

    function handleEditProcedureSubmit(e) {
        e.preventDefault();
        const form = this;
        const formData = new FormData(form);
        const btn = form.querySelector('button[type="submit"]');
        btn.disabled = true;

        fetch(form.action, {
            method: 'POST',
            body: formData,
            headers: { 'X-Requested-With': 'XMLHttpRequest' }
        })
            .then(res => res.json())
            .then(data => {
                if (data.success && currentEditId) {

                    // Update ALL instances of this activity card (main timeline + popup)
                    document.querySelectorAll(`.adm-timeline-item[data-activity-id="${currentEditId}"]`).forEach(card => {
                        let contentCard = card.querySelector('.adm-timeline-content');
                        if (!contentCard) return;

                        // Update text
                        let preWrapNode = contentCard.querySelector('[style*="white-space: pre-wrap"]');
                        let legacyNoteContainer = contentCard.querySelector('[style*="border-left"]');
                        
                        if (data.updatedText) {
                            if (preWrapNode) {
                                preWrapNode.innerText = data.updatedText;
                            } else if (legacyNoteContainer) {
                                legacyNoteContainer.innerText = data.updatedText;
                            } else {
                                let titleStr = (currentEditType === "Procedure" ? "İşlem Notu" : "Not");
                                contentCard.insertAdjacentHTML('beforeend', `
                                    <div style="margin-top: 1rem; padding: 0.75rem 1rem; background: #f8fafc; border-radius: 6px; border-left: 3px solid #3b82f6;">
                                        <div style="font-size: 0.75rem; color: #3b82f6; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 0.25rem;">${titleStr}</div>
                                        <div style="display: flex; align-items: flex-start; gap: 0.5rem; color: #475569; font-size: 0.95rem;">
                                            <i class="bi bi-chat-left-text" style="color: #3b82f6; margin-top: 0.1rem;"></i>
                                            <div style="white-space: pre-wrap; word-break: break-word; line-height: 1.6;">${data.updatedText}</div>
                                        </div>
                                    </div>
                                `);
                            }
                        } else if (legacyNoteContainer) {
                            legacyNoteContainer.remove();
                        }

                        // Update badge
                        const badge = contentCard.querySelector('.adm-badge');
                        if (badge) {
                            badge.className = 'adm-badge adm-badge--' + (data.updatedStatus === 'Completed' ? 'ok' : data.updatedStatus === 'InProgress' ? 'wait' : 'new');
                            badge.innerText = data.updatedStatus === 'Completed' ? 'Tamamlandı' : data.updatedStatus === 'InProgress' ? 'Devam Ediyor' : 'Planlandı';
                        }

                        // Update date
                        if (data.updatedAt) {
                            let rawDate = data.updatedAt;
                            if (typeof rawDate === 'string' && !rawDate.endsWith('Z')) rawDate += 'Z';
                            let dateContainer = contentCard.querySelector('.bi-calendar3').parentElement;
                            let uDate = new Date(rawDate).toLocaleString('tr-TR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
                            let existingUpdate = dateContainer.querySelector('.adm-updated-date');
                            if (existingUpdate) {
                                existingUpdate.innerText = `(Düzenlendi: ${uDate})`;
                            } else {
                                dateContainer.insertAdjacentHTML('beforeend', `<span class="adm-updated-date" style="font-style: italic; opacity: 0.8; margin-left: 0.5rem;">(Düzenlendi: ${uDate})</span>`);
                            }
                        }

                        // Kartı bulunduğu zaman çizelgesinde animasyonla en üste taşı
                        const mainTimeline = document.getElementById('activitiesTimeline');
                        const toothTimeline = document.getElementById('toothHistoryTimeline');

                        let targetTimeline = null;
                        if (mainTimeline && mainTimeline.contains(card)) targetTimeline = mainTimeline;
                        else if (toothTimeline && toothTimeline.contains(card)) targetTimeline = toothTimeline;

                        if (targetTimeline) {
                            card.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
                            card.style.opacity = '0';
                            card.style.transform = 'translateY(-10px)';
                            setTimeout(() => {
                                targetTimeline.prepend(card);
                                setTimeout(() => {
                                    card.style.opacity = '1';
                                    card.style.transform = 'translateY(0)';
                                }, 50);
                            }, 400);
                        }
                    });

                    // Update odontogram array
                    const idx = _activities.findIndex(a => (a.Id || a.id) == currentEditId);
                    if (idx > -1) {
                        if (_activities[idx].ProcedureStatus !== undefined) _activities[idx].ProcedureStatus = data.updatedStatus;
                        else _activities[idx].procedureStatus = data.updatedStatus;

                        if (_activities[idx].UpdatedAt !== undefined) _activities[idx].UpdatedAt = data.updatedAt;
                        else _activities[idx].updatedAt = data.updatedAt;

                        if (typeof AdminPatientDetails !== 'undefined') {
                            AdminPatientDetails.init(_activities);
                        }
                    }

                    document.getElementById('editProcedureDialog').close();
                    if (window.showToast) window.showToast(data.message || 'Başarıyla güncellendi');
                } else {
                    if (window.showToast) window.showToast(data.message || 'Hata oluştu', true);
                    else alert(data.message || 'Hata oluştu');
                }
            })
            .finally(() => btn.disabled = false);
    }

    function handleEditNoteSubmit(e) {
        e.preventDefault();
        const form = this;
        const formData = new FormData(form);
        const btn = form.querySelector('button[type="submit"]');
        btn.disabled = true;

        fetch(form.action, {
            method: 'POST',
            body: formData,
            headers: { 'X-Requested-With': 'XMLHttpRequest' }
        })
            .then(res => res.json())
            .then(data => {
                if (data.success && currentEditId) {

                    // Update ALL instances of this activity card (main timeline + popup)
                    document.querySelectorAll(`.adm-timeline-item[data-activity-id="${currentEditId}"]`).forEach(card => {
                        let contentCard = card.querySelector('.adm-timeline-content');
                        if (!contentCard) return;

                        // Update text
                        let preWrapNode = contentCard.querySelector('[style*="white-space: pre-wrap"]');
                        let legacyNoteContainer = contentCard.querySelector('[style*="border-left"]');
                        
                        if (data.updatedText) {
                            if (preWrapNode) {
                                preWrapNode.innerText = data.updatedText;
                            } else if (legacyNoteContainer) {
                                legacyNoteContainer.innerText = data.updatedText;
                            } else {
                                let titleStr = (currentEditType === "Procedure" ? "İşlem Notu" : "Not");
                                contentCard.insertAdjacentHTML('beforeend', `
                                    <div style="margin-top: 1rem; padding: 0.75rem 1rem; background: #f8fafc; border-radius: 6px; border-left: 3px solid #3b82f6;">
                                        <div style="font-size: 0.75rem; color: #3b82f6; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 0.25rem;">${titleStr}</div>
                                        <div style="display: flex; align-items: flex-start; gap: 0.5rem; color: #475569; font-size: 0.95rem;">
                                            <i class="bi bi-chat-left-text" style="color: #3b82f6; margin-top: 0.1rem;"></i>
                                            <div style="white-space: pre-wrap; word-break: break-word; line-height: 1.6;">${data.updatedText}</div>
                                        </div>
                                    </div>
                                `);
                            }
                        } else if (legacyNoteContainer) {
                            legacyNoteContainer.remove();
                        }

                        // Update date
                        if (data.updatedAt) {
                            let dateContainer = contentCard.querySelector('.bi-calendar3').parentElement;
                            let uDate = new Date(data.updatedAt).toLocaleString('tr-TR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
                            let existingUpdate = dateContainer.querySelector('.adm-updated-date');
                            if (existingUpdate) {
                                existingUpdate.innerText = `(Düzenlendi: ${uDate})`;
                            } else {
                                dateContainer.insertAdjacentHTML('beforeend', `<span class="adm-updated-date" style="font-style: italic; opacity: 0.8; margin-left: 0.5rem;">(Düzenlendi: ${uDate})</span>`);
                            }
                        }

                        // Kartı bulunduğu zaman çizelgesinde animasyonla en üste taşı
                        const mainTimeline = document.getElementById('activitiesTimeline');
                        const toothTimeline = document.getElementById('toothHistoryTimeline');

                        let targetTimeline = null;
                        if (mainTimeline && mainTimeline.contains(card)) targetTimeline = mainTimeline;
                        else if (toothTimeline && toothTimeline.contains(card)) targetTimeline = toothTimeline;

                        if (targetTimeline) {
                            card.style.transition = 'opacity 0.4s ease, transform 0.4s ease';
                            card.style.opacity = '0';
                            card.style.transform = 'translateY(-10px)';
                            setTimeout(() => {
                                targetTimeline.prepend(card);
                                setTimeout(() => {
                                    card.style.opacity = '1';
                                    card.style.transform = 'translateY(0)';
                                }, 50);
                            }, 400);
                        }
                    });

                    // Update odontogram array for notes if needed
                    const idx = _activities.findIndex(a => (a.Id || a.id) == currentEditId);
                    if (idx > -1) {
                        if (_activities[idx].UpdatedAt !== undefined) _activities[idx].UpdatedAt = data.updatedAt;
                        else _activities[idx].updatedAt = data.updatedAt;

                        if (typeof AdminPatientDetails !== 'undefined') {
                            AdminPatientDetails.init(_activities);
                        }
                    }

                    document.getElementById('editNoteDialog').close();
                    if (window.showToast) window.showToast(data.message || 'Başarıyla güncellendi');
                } else {
                    if (window.showToast) window.showToast(data.message || 'Hata oluştu', true);
                    else alert(data.message || 'Hata oluştu');
                }
            })
            .finally(() => btn.disabled = false);
    }

    return {
        init: init
    };
})();
