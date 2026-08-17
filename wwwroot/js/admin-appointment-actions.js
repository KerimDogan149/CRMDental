document.addEventListener('DOMContentLoaded', function() {
    // Initialize TomSelect for generic dropdowns
    document.querySelectorAll('.ts-select').forEach(el => {
        new TomSelect(el, {
            create: false,
            sortField: {
                field: "text",
                direction: "asc"
            }
        });
    });

    // Handle PatientProcedure logic
    const patientSelect = document.getElementById('PatientId');
    const procedureSelect = document.getElementById('PatientProcedureId');
    const btnNoProcedure = document.getElementById('btnNoProcedure');

    // Only run if elements exist (in case this file is loaded elsewhere)
    if (patientSelect && procedureSelect && btnNoProcedure) {
        let procedureTomSelect = null;

        function initProcedureSelect(placeholderText) {
            if (procedureTomSelect) {
                procedureTomSelect.destroy();
            }
            procedureSelect.innerHTML = ''; // clear native options
            procedureTomSelect = new TomSelect(procedureSelect, {
                create: false,
                valueField: 'id',
                labelField: 'text',
                searchField: 'text',
                placeholder: placeholderText || '-- Hasta Seçin --'
            });
        }

        initProcedureSelect('-- Hasta Seçin --');

        // Instead of native select event, hook into TomSelect's change event if possible,
        // or just trigger the logic directly for the initial load.
        function fetchProcedures(patientId) {
            // Reset No Procedure button state
            btnNoProcedure.classList.add('adm-btn--secondary');
            btnNoProcedure.classList.remove('adm-btn--primary');
            btnNoProcedure.innerHTML = '<i class="bi bi-slash-circle"></i> İşlem Planlanmadı';

            if (!patientId) {
                initProcedureSelect('-- Hasta Seçin --');
                procedureTomSelect.disable();
                return;
            }

            procedureTomSelect.disable();
            
            fetch(`/Admin/Appointments/GetPatientProcedures?patientId=${patientId}`)
                .then(response => response.json())
                .then(json => {
                    if (json.length === 0) {
                        initProcedureSelect('Hastanın aktif işlemi bulunmuyor.');
                        procedureTomSelect.disable();
                        
                        btnNoProcedure.classList.remove('adm-btn--secondary');
                        btnNoProcedure.classList.add('adm-btn--primary');
                        btnNoProcedure.innerHTML = '<i class="bi bi-check-circle-fill"></i> İşlem Seçilmedi';
                        btnNoProcedure.disabled = true;
                    } else {
                        initProcedureSelect('-- İşlem Seçin --');
                        json.forEach(item => procedureTomSelect.addOption(item));
                        procedureTomSelect.enable();
                        
                        // Restore previously selected procedure if any
                        const hiddenProcId = document.getElementById('hiddenPatientProcedureId');
                        if (hiddenProcId && hiddenProcId.value) {
                            procedureTomSelect.setValue(hiddenProcId.value);
                        } else if (hiddenProcId && !hiddenProcId.value && window.location.pathname.toLowerCase().includes('/edit/')) {
                            // In Edit mode, if no procedure is selected, set button to active state
                            procedureTomSelect.updateOption('', {id: '', text: 'İşlem Seçilmedi'});
                            procedureTomSelect.setValue('');
                            procedureTomSelect.disable();
                            
                            btnNoProcedure.classList.remove('adm-btn--secondary');
                            btnNoProcedure.classList.add('adm-btn--primary');
                            btnNoProcedure.innerHTML = '<i class="bi bi-check-circle-fill"></i> İşlem Seçilmedi';
                        }
                        
                        btnNoProcedure.disabled = false;
                    }
                })
                .catch(err => {
                    console.error(err);
                    initProcedureSelect('-- Hata Oluştu --');
                    procedureTomSelect.disable();
                });
        }

        // Trigger fetch if we have validation errors or patient is locked
        let initialPatientId = patientSelect.value;
        if (!initialPatientId) {
            const urlParams = new URLSearchParams(window.location.search);
            initialPatientId = urlParams.get('patientId');
        }
        if (initialPatientId) {
            fetchProcedures(initialPatientId);
        }

        // Bind change event
        patientSelect.addEventListener('change', function() {
            fetchProcedures(this.value);
        });
        
        btnNoProcedure.addEventListener('click', function() {
            if (!procedureTomSelect) return;
            
            const options = procedureTomSelect.options;
            if (options[''] && options[''].text === 'Hastanın aktif işlemi bulunmuyor.') return;
            
            if (btnNoProcedure.classList.contains('adm-btn--primary')) {
                procedureTomSelect.updateOption('', {id: '', text: '-- İşlem Seçin --'});
                procedureTomSelect.setValue('');
                procedureTomSelect.enable();
                
                btnNoProcedure.classList.add('adm-btn--secondary');
                btnNoProcedure.classList.remove('adm-btn--primary');
                btnNoProcedure.innerHTML = '<i class="bi bi-slash-circle"></i> İşlem Planlanmadı';
            } else {
                procedureTomSelect.updateOption('', {id: '', text: 'İşlem Seçilmedi'});
                procedureTomSelect.setValue('');
                procedureTomSelect.disable();
                
                btnNoProcedure.classList.remove('adm-btn--secondary');
                btnNoProcedure.classList.add('adm-btn--primary');
                btnNoProcedure.innerHTML = '<i class="bi bi-check-circle-fill"></i> İşlem Seçilmedi';
            }
        });
        
        // Trigger fetch if we have validation errors and patient is already selected
        if (patientSelect.value) {
            fetchProcedures(patientSelect.value);
        }
    }

    // Handle Doctor Working Days
    const doctorSelect = document.getElementById('DoctorId');
    const doctorWorkingDaysContainer = document.getElementById('doctorWorkingDaysContainer');
    const doctorWorkingDaysText = document.getElementById('doctorWorkingDaysText');

    if (doctorSelect && doctorWorkingDaysContainer && doctorWorkingDaysText) {
        function fetchDoctorWorkingDays(doctorId) {
            if (!doctorId) {
                doctorWorkingDaysContainer.style.display = 'none';
                return;
            }

            fetch(`/Admin/Appointments/GetDoctorWorkingDays?doctorId=${doctorId}`)
                .then(response => response.json())
                .then(json => {
                    if (json.workingDays && json.workingDays.trim() !== '') {
                        doctorWorkingDaysText.textContent = json.workingDays;
                        doctorWorkingDaysContainer.style.display = 'flex';
                    } else {
                        doctorWorkingDaysContainer.style.display = 'none';
                    }
                })
                .catch(err => {
                    console.error('Error fetching doctor working days:', err);
                    doctorWorkingDaysContainer.style.display = 'none';
                });
        }

        doctorSelect.addEventListener('change', function() {
            fetchDoctorWorkingDays(this.value);
        });

        // Trigger fetch on load if doctor is already selected
        if (doctorSelect.value) {
            fetchDoctorWorkingDays(doctorSelect.value);
        }
    }

    // Check Doctor Appointments on Date
    const btnCheckDoctorAppointments = document.getElementById('btnCheckDoctorAppointments');
    const appointmentDatePart = document.getElementById('AppointmentDatePart');

    if (btnCheckDoctorAppointments && doctorSelect && appointmentDatePart) {
        btnCheckDoctorAppointments.addEventListener('click', function() {
            const doctorId = doctorSelect.value;
            const dateStr = appointmentDatePart.value;
            
            if (!doctorId) {
                Swal.fire({
                    icon: 'warning',
                    title: 'Uyarı',
                    text: 'Lütfen önce bir hekim seçin.',
                    confirmButtonColor: '#3b82f6'
                });
                return;
            }
            if (!dateStr) {
                Swal.fire({
                    icon: 'warning',
                    title: 'Uyarı',
                    text: 'Lütfen bir tarih seçin.',
                    confirmButtonColor: '#3b82f6'
                });
                return;
            }

            // Parse date for display
            const dateParts = dateStr.split('-');
            const formattedDate = dateParts.length === 3 ? `${dateParts[2]}.${dateParts[1]}.${dateParts[0]}` : dateStr;
            const doctorName = doctorSelect.options[doctorSelect.selectedIndex].text;

            btnCheckDoctorAppointments.disabled = true;
            btnCheckDoctorAppointments.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true" style="width: 1rem; height: 1rem;"></span>';

            fetch(`/Admin/Appointments/GetDoctorAppointmentsOnDate?doctorId=${doctorId}&date=${dateStr}`)
                .then(response => response.json())
                .then(appointments => {
                    btnCheckDoctorAppointments.disabled = false;
                    btnCheckDoctorAppointments.innerHTML = '<i class="bi bi-search"></i>';

                    if (appointments.length === 0) {
                        Swal.fire({
                            icon: 'success',
                            title: 'Müsait',
                            html: `<strong style="color:#0284c7;">${doctorName}</strong> adlı hekimin <br><strong style="color:#334155;">${formattedDate}</strong> tarihinde planlı bir randevusu bulunmuyor.`,
                            confirmButtonColor: '#10b981'
                        });
                    } else {
                        let htmlContent = `<div style="margin-bottom: 15px; font-size: 0.95rem; color: #64748b; text-align: center;"><strong style="color:#0284c7;">${doctorName}</strong> adlı hekimin <br><strong>${formattedDate}</strong> tarihindeki randevuları:</div>`;
                        htmlContent += '<div style="max-height: 380px; overflow-y: auto; padding: 10px 15px; display: flex; flex-direction: column;">';
                        htmlContent += '<div style="position: relative; padding-left: 20px; border-left: 2px solid #e2e8f0; margin-left: 10px;">';
                        
                        appointments.forEach(app => {
                            let statusBadge = app.status === 'Scheduled' ? '<span style="background:#dbeafe; color:#2563eb; padding:4px 8px; border-radius:4px; font-size:0.75rem; font-weight:600; white-space:nowrap; display:inline-block;">Planlandı</span>' : 
                                              app.status === 'Completed' ? '<span style="background:#d1fae5; color:#059669; padding:4px 8px; border-radius:4px; font-size:0.75rem; font-weight:600; white-space:nowrap; display:inline-block;">Tamamlandı</span>' : 
                                              app.status === 'InProgress' ? '<span style="background:#fef3c7; color:#d97706; padding:4px 8px; border-radius:4px; font-size:0.75rem; font-weight:600; white-space:nowrap; display:inline-block;">Devam Ediyor</span>' : 
                                              `<span style="background:#f1f5f9; color:#475569; padding:4px 8px; border-radius:4px; font-size:0.75rem; font-weight:600; white-space:nowrap; display:inline-block;">${app.status}</span>`;
                            
                            let currentEditId = document.getElementById('Id') ? parseInt(document.getElementById('Id').value) : null;
                            let isCurrentEdit = currentEditId === app.id;
                            let editBadge = isCurrentEdit ? '<span style="margin-left: 8px; background:#fecdd3; color:#e11d48; padding:2px 6px; border-radius:4px; font-size:0.7rem; font-weight:700; white-space:nowrap; display:inline-block; vertical-align:middle;">DÜZENLENEN</span>' : '';
                            
                            htmlContent += `
                            <div style="position: relative; margin-bottom: 1.25rem;">
                                <div style="position: absolute; left: -27px; top: 0px; width: 12px; height: 12px; border-radius: 50%; background: ${isCurrentEdit ? '#e11d48' : '#3b82f6'}; border: 2px solid #fff; box-shadow: 0 0 0 1px ${isCurrentEdit ? '#f43f5e' : '#e2e8f0'};"></div>
                                <div style="background: ${isCurrentEdit ? '#fff1f2' : '#ffffff'}; border: 1px solid ${isCurrentEdit ? '#fda4af' : '#e2e8f0'}; border-radius: 6px; padding: 1rem; text-align: left; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
                                    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.75rem; border-bottom: 1px solid ${isCurrentEdit ? '#ffe4e6' : '#f1f5f9'}; padding-bottom: 0.5rem; gap: 0.5rem;">
                                        <div style="font-weight: 700; color: #0f172a; font-size: 1.05rem; display: flex; align-items: center; flex-wrap: wrap; gap: 4px;">
                                            <i class="bi bi-clock" style="color: #94a3b8; margin-right: 4px; font-size: 0.95rem;"></i> ${app.startTime} - ${app.endTime} ${editBadge}
                                        </div>
                                        <div>${statusBadge}</div>
                                    </div>
                                    <div style="display: flex; align-items: center; gap: 0.5rem; color: #475569;">
                                        <i class="bi bi-person-circle" style="font-size: 1.2rem; color: #cbd5e1;"></i>
                                        <span style="font-weight: 600; font-size: 0.95rem; color: #334155; word-break: break-word;">${app.patientName}</span>
                                    </div>
                                </div>
                            </div>`;
                        });
                        
                        htmlContent += '</div></div>';

                        Swal.fire({
                            title: 'Randevu Listesi',
                            html: htmlContent,
                            width: '550px',
                            showCloseButton: true,
                            showConfirmButton: false,
                            padding: '1.5em',
                            color: '#334155'
                        });
                    }
                })
                .catch(err => {
                    console.error('Error fetching daily appointments:', err);
                    btnCheckDoctorAppointments.disabled = false;
                    btnCheckDoctorAppointments.innerHTML = '<i class="bi bi-search"></i>';
                    Swal.fire({
                        icon: 'error',
                        title: 'Hata',
                        text: 'Randevular alınırken bir hata oluştu.',
                        confirmButtonColor: '#ef4444'
                    });
                });
        });
    }
});

// Helper function to show validation errors globally using SweetAlert2
function showAppointmentValidationErrors(errors) {
    if (errors && errors.length > 0) {
        var htmlContent = '<div style="max-height: 120px; overflow-y: auto; text-align: left; padding: 0 10px;">';
        htmlContent += '<ul style="margin-bottom: 0; padding-left: 20px;">';
        errors.forEach(function(err) {
            htmlContent += '<li style="margin-bottom: 8px;">' + err + '</li>';
        });
        htmlContent += '</ul></div>';
        
        Swal.fire({
            icon: 'error',
            title: 'Randevu Kaydedilemedi!',
            html: htmlContent,
            confirmButtonText: 'Tamam',
            confirmButtonColor: '#ef4444'
        });
    }
}
