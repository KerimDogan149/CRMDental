const AdminPatientDetails = (function () {
    let _activities = [];

    function init(activities) {
        _activities = activities || [];
        
        setupOdontogram();
        setupProcedureModal();
        setupLoadMore();
    }

    function setupOdontogram() {
        const teeth = document.querySelectorAll('.adm-tooth');
        
        const priorityByTooth = {};
        _activities.forEach(a => {
            if (!a.ToothNumber) return;
            if (!priorityByTooth[a.ToothNumber]) {
                priorityByTooth[a.ToothNumber] = { status: a.ProcedureStatus, name: a.ProcedureName };
            } else {
                const current = priorityByTooth[a.ToothNumber].status;
                const newStatus = a.ProcedureStatus;
                
                if (newStatus === 'InProgress') {
                    priorityByTooth[a.ToothNumber] = { status: 'InProgress', name: a.ProcedureName };
                } else if (newStatus === 'Planned' && current !== 'InProgress') {
                    priorityByTooth[a.ToothNumber] = { status: 'Planned', name: a.ProcedureName };
                } else if (newStatus === 'Completed' && current !== 'InProgress' && current !== 'Planned') {
                    priorityByTooth[a.ToothNumber] = { status: 'Completed', name: a.ProcedureName };
                }
            }
        });

        teeth.forEach(tooth => {
            const toothNumber = tooth.dataset.tooth;
            
            // Mevcut status classlarını temizle (sunucu ve JS çakışmasını önlemek için)
            tooth.classList.forEach(className => {
                if (className.startsWith('status-')) {
                    tooth.classList.remove(className);
                }
            });
            
            if (priorityByTooth[toothNumber]) {
                const status = priorityByTooth[toothNumber].status;
                tooth.classList.add(`status-${status.toLowerCase()}`);
                
                // Add tooltip title
                tooth.title = `İşlem: ${priorityByTooth[toothNumber].name} (${status === 'Completed' ? 'Tamamlandı' : status === 'InProgress' ? 'Devam Ediyor' : 'Planlandı'})`;
            } else {
                tooth.title = `Diş ${toothNumber}`;
            }

            // Click to show tooth history modal
            tooth.addEventListener('click', () => {
                showToothHistory(toothNumber);
            });
        });
    }

    let currentToothNumber = null;

    function showToothHistory(toothNumber) {
        currentToothNumber = toothNumber;
        const dialog = document.getElementById('toothHistoryDialog');
        
        const titleSpan = document.getElementById('thToothNumber');
        const timeline = document.getElementById('toothHistoryTimeline');
        
        if (!dialog || !timeline) return;
        
        titleSpan.textContent = toothNumber;
        timeline.innerHTML = '';
        
        let toothActivities = _activities.filter(a => a.ToothNumber == toothNumber || a.toothNumber == toothNumber);
        
        toothActivities.sort((a, b) => {
            let dateA = new Date(a.UpdatedAt || a.updatedAt || a.CreatedAt || a.createdAt);
            let dateB = new Date(b.UpdatedAt || b.updatedAt || b.CreatedAt || b.createdAt);
            return dateB - dateA;
        });
            
        if (toothActivities.length === 0) {
            timeline.innerHTML = '<p class="adm-timeline-desc">Bu dişe ait geçmiş bir işlem bulunmamaktadır.</p>';
        } else {
            toothActivities.forEach(activity => {
                let badgeClass = activity.ProcedureStatus === 'Completed' ? 'ok' : activity.ProcedureStatus === 'InProgress' ? 'wait' : 'new';
                let badgeText = activity.ProcedureStatus === 'Completed' ? 'Tamamlandı' : activity.ProcedureStatus === 'InProgress' ? 'Devam Ediyor' : 'Planlandı';
                let cDateRaw = activity.CreatedAt || activity.createdAt;
                if (cDateRaw && typeof cDateRaw === 'string' && !cDateRaw.endsWith('Z')) cDateRaw += 'Z';
                let cDate = new Date(cDateRaw).toLocaleString('tr-TR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

                let updatedDateHTML = '';
                let uDateRaw = activity.UpdatedAt || activity.updatedAt;
                if (uDateRaw) {
                    if (typeof uDateRaw === 'string' && !uDateRaw.endsWith('Z')) uDateRaw += 'Z';
                    let uDate = new Date(uDateRaw).toLocaleString('tr-TR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
                    updatedDateHTML = `<span class="adm-updated-date" style="font-style: italic; opacity: 0.8; margin-left: 0.5rem;">(Düzenlendi: ${uDate})</span>`;
                }

                let textHTML = activity.Text ? `
                    <div style="margin-top: 1rem; padding: 0.75rem 1rem; background: #f8fafc; border-radius: 6px; border-left: 3px solid #3b82f6;">
                        <div style="font-size: 0.75rem; color: #3b82f6; font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 0.25rem;">İşlem Notu</div>
                        <div style="display: flex; align-items: flex-start; gap: 0.5rem; color: #475569; font-size: 0.95rem;">
                            <i class="bi bi-chat-left-text" style="color: #3b82f6; margin-top: 0.1rem;"></i>
                            <div style="white-space: pre-wrap; word-break: break-word; line-height: 1.6;">${activity.Text}</div>
                        </div>
                    </div>` : '';
                
                const html = `
                    <div class="adm-timeline-item" data-activity-id="${activity.Id || activity.id}" style="padding-bottom: 1.5rem;">
                        <div class="adm-timeline-marker adm-timeline-marker--procedure">
                            <i class="bi bi-bandaid"></i>
                        </div>
                        <div class="adm-timeline-content adm-card" style="padding: 1.25rem; box-shadow: 0 4px 12px rgba(0,0,0,0.03); border: 1px solid #e2e8f0;">
                            <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem;">
                                <div>
                                    <h4 style="margin: 0 0 0.25rem 0; font-size: 1.1rem; color: #0f172a; font-weight: 600;">${activity.ProcedureName}</h4>
                                    <span style="font-size: 0.85rem; color: #64748b;"><i class="bi bi-calendar3" style="margin-right: 0.25rem;"></i>${cDate} tarihinde oluşturuldu${updatedDateHTML}</span>
                                </div>
                                <div style="display: flex; align-items: center; gap: 0.5rem;">
                                    <span class="adm-badge adm-badge--${badgeClass}" style="white-space: nowrap;">${badgeText}</span>
                                    <div class="adm-kebab-menu" onclick="event.stopPropagation();">
                                        <button type="button" class="adm-kebab-btn" onclick="toggleKebab(this)">
                                            <i class="bi bi-three-dots-vertical"></i>
                                        </button>
                                        <div class="adm-kebab-dropdown">
                                            <a class="adm-kebab-item" onclick="openEditActivity('${activity.Id}', 'Procedure', this)">
                                                <i class="bi bi-pencil" style="font-size: 1rem;"></i> Düzenle
                                            </a>
                                            <a class="adm-kebab-item adm-kebab-item--danger" onclick="deleteActivity('${activity.Id}', 'Procedure', this)">
                                                <i class="bi bi-trash" style="font-size: 1rem;"></i> Sil
                                            </a>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            ${textHTML}
                        </div>
                    </div>
                `;
                timeline.insertAdjacentHTML('beforeend', html);
            });
        }
        
        dialog.showModal();
    }

    function setupProcedureModal() {
        const btnOpen = document.getElementById('btnOpenProcedureModal');
        const btnCancel = document.getElementById('btnCancelProcedure');
        const dialog = document.getElementById('procedureDialog');
        
        function resetProcedureForm(defaultTooth = null) {
            const form = document.querySelector('#procedureDialog form');
            if (form) form.reset();
            
            const procSelect = document.getElementById('procedureName');
            if (procSelect && procSelect.tomselect) procSelect.tomselect.clear();
            
            const toothSelect = document.getElementById('toothNumber');
            if (toothSelect && toothSelect.tomselect) {
                if (defaultTooth) {
                    toothSelect.tomselect.setValue(defaultTooth);
                    toothSelect.tomselect.lock();
                } else {
                    toothSelect.tomselect.unlock();
                    toothSelect.tomselect.clear();
                }
            } else if (toothSelect) {
                if (defaultTooth) {
                    toothSelect.value = defaultTooth;
                    toothSelect.disabled = true;
                } else {
                    toothSelect.value = '';
                    toothSelect.disabled = false;
                }
            }
        }

        if (btnOpen && dialog) {
            btnOpen.addEventListener('click', () => {
                resetProcedureForm();
                dialog.showModal();
            });
        }
        if (btnCancel && dialog) {
            btnCancel.addEventListener('click', () => {
                dialog.close();
            });
        }

        // Tooth History Modal buttons
        const btnThClose = document.getElementById('btnThClose');
        const btnThAddProcedure = document.getElementById('btnThAddProcedure');
        const thDialog = document.getElementById('toothHistoryDialog');

        if (btnThClose && thDialog) {
            btnThClose.addEventListener('click', () => {
                thDialog.close();
            });
        }

        if (btnThAddProcedure && thDialog) {
            btnThAddProcedure.addEventListener('click', () => {
                thDialog.close();
                resetProcedureForm(currentToothNumber);
                if (dialog) dialog.showModal();
            });
        }
    }

    function setupLoadMore() {
        const btnLoadMore = document.getElementById('btnLoadMoreActivities');
        if (!btnLoadMore) return;

        btnLoadMore.addEventListener('click', async () => {
            const patientId = btnLoadMore.dataset.patient;
            const page = parseInt(btnLoadMore.dataset.page);
            
            try {
                btnLoadMore.disabled = true;
                btnLoadMore.textContent = 'Yükleniyor...';
                
                const response = await fetch(`/Admin/Patients/LoadMoreActivities?patientId=${patientId}&page=${page}`);
                const data = await response.json();
                
                if (data && data.items) {
                    renderMoreActivities(data.items);
                    
                    if (data.hasMore) {
                        btnLoadMore.dataset.page = page + 1;
                        btnLoadMore.disabled = false;
                        btnLoadMore.textContent = 'Daha Fazla Yükle';
                    } else {
                        btnLoadMore.parentElement.style.display = 'none';
                    }
                }
            } catch (error) {
                console.error("Yükleme hatası", error);
                btnLoadMore.disabled = false;
                btnLoadMore.textContent = 'Tekrar Dene';
            }
        });
    }

    function renderMoreActivities(items) {
        const container = document.getElementById('activitiesTimeline');
        
        items.forEach(activity => {
            // Build HTML
            let icon = activity.activityType === 'Procedure' ? '<i class="bi bi-bandaid"></i>' : '<i class="bi bi-chat-left-text"></i>';
            let markerClass = activity.activityType === 'Procedure' ? 'adm-timeline-marker--procedure' : '';
            let cDateRaw = activity.createdAt || activity.CreatedAt;
            if (cDateRaw && typeof cDateRaw === 'string' && !cDateRaw.endsWith('Z')) cDateRaw += 'Z';
            let cDate = new Date(cDateRaw).toLocaleString('tr-TR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
            
            let updatedDateHTML = '';
            let uDateRaw = activity.updatedAt || activity.UpdatedAt;
            if (uDateRaw) {
                if (typeof uDateRaw === 'string' && !uDateRaw.endsWith('Z')) uDateRaw += 'Z';
                let uDate = new Date(uDateRaw).toLocaleString('tr-TR', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
                updatedDateHTML = `<span class="adm-updated-date" style="font-style: italic; opacity: 0.8; margin-left: 0.5rem;">(Düzenlendi: ${uDate})</span>`;
            }
            
            let statusBadge = '';
            let titleHTML = '';
            
            if (activity.activityType === 'Procedure') {
                let badgeClass = activity.procedureStatus === 'Completed' ? 'ok' : activity.procedureStatus === 'InProgress' ? 'wait' : 'new';
                let badgeText = activity.procedureStatus === 'Completed' ? 'Tamamlandı' : activity.procedureStatus === 'InProgress' ? 'Devam Ediyor' : 'Planlandı';
                statusBadge = `<span class="adm-badge adm-badge--${badgeClass}" style="white-space: nowrap;">${badgeText}</span>`;
                
                let tNum = activity.toothNumber 
                    ? `<span style="color: #3b82f6;">(Diş ${activity.toothNumber})</span> ` 
                    : `<span style="color: #10b981;">(Tüm Ağız)</span> `;
                titleHTML = `<h4 style="margin: 0 0 0.25rem 0; font-size: 1.1rem; color: #0f172a; font-weight: 600;">${tNum}${activity.procedureName}</h4>`;
            } else {
                titleHTML = `<h4 style="margin: 0 0 0.25rem 0; font-size: 1.1rem; color: #0f172a; font-weight: 600;">Not</h4>`;
            }

            let textHTML = activity.text ? `<div style="margin-top: 1rem; padding: 0.75rem 1rem; background: #f8fafc; border-radius: 6px; font-size: 0.9rem; color: #475569; border-left: 3px solid #3b82f6;">${activity.text}</div>` : '';

            const html = `
                <div class="adm-timeline-item" data-type="${activity.activityType}" data-tooth="${activity.toothNumber || ''}" style="padding-bottom: 1.5rem;">
                    <div class="adm-timeline-marker ${markerClass}">
                        ${icon}
                    </div>
                    <div class="adm-timeline-content adm-card" style="padding: 1.25rem; box-shadow: 0 4px 12px rgba(0,0,0,0.03); border: 1px solid #e2e8f0;">
                        <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem;">
                            <div>
                                ${titleHTML}
                                <span style="font-size: 0.85rem; color: #64748b;"><i class="bi bi-calendar3" style="margin-right: 0.25rem;"></i>${date}${updatedDateHTML}</span>
                            </div>
                        <div style="display: flex; align-items: center; gap: 0.5rem;">
                            ${statusBadge}
                            <div class="adm-kebab-menu" onclick="event.stopPropagation();">
                                <button type="button" class="adm-kebab-btn" onclick="toggleKebab(this)">
                                    <i class="bi bi-three-dots-vertical"></i>
                                </button>
                                <div class="adm-kebab-dropdown">
                                    <a class="adm-kebab-item" onclick="openEditActivity('${activity.id}', '${activity.activityType}', this)">
                                        <i class="bi bi-pencil" style="font-size: 1rem;"></i> Düzenle
                                    </a>
                                    <a class="adm-kebab-item adm-kebab-item--danger" onclick="deleteActivity('${activity.id}', '${activity.activityType}', this)">
                                        <i class="bi bi-trash" style="font-size: 1rem;"></i> Sil
                                    </a>
                                </div>
                            </div>
                        </div>
                    </div>
                        ${textHTML}
                    </div>
                </div>
            `;
            container.insertAdjacentHTML('beforeend', html);
        });
    }

    return {
        init: init
    };
})();
