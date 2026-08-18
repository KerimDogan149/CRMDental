document.addEventListener('DOMContentLoaded', function() {
    var calendarEl = document.getElementById('calendar');
    var doctorFilter = document.getElementById('filterDoctor');
    var statusFilter = document.getElementById('filterStatus');
    var dateFilter = document.getElementById('gotoDate');
    var clearDoctor = document.getElementById('clearDoctor');
    var clearStatus = document.getElementById('clearStatus');
    var clearDate = document.getElementById('clearDate');
    
    // ------------------------------------------------------------------
    // RESPONSIVE VIEW
    // dayGridWeek splits the width into seven columns. On a 375px phone that
    // is ~45px per day, which is narrower than the appointment card rendered
    // by eventContent below — the cards overlapped and the grid overflowed
    // the page. Below 768px the calendar shows one day at a time instead,
    // which keeps the same card markup readable.
    // ------------------------------------------------------------------
    var SMALL = '(max-width: 767px)';

    function isSmall() {
        return window.matchMedia(SMALL).matches;
    }

    function viewFor(small) {
        return small ? 'dayGridDay' : 'dayGridWeek';
    }

    function toolbarFor(small) {
        // The desktop bar has 5 buttons + a title; that is more than a phone
        // can fit on one row even with wrapping, so the view switcher moves
        // to its own row underneath.
        return small
            ? { left: 'prev,next', center: 'title', right: 'myToday' }
            : { left: 'prev,next myToday', center: 'title', right: 'dayGridWeek,dayGridDay' };
    }

    function footerFor(small) {
        // `false`, not `{}`: an empty object still renders an empty
        // .fc-footer-toolbar, which carries a 24px top margin and leaves dead
        // space under the calendar on desktop.
        return small ? { center: 'dayGridWeek,dayGridDay' } : false;
    }

    var wasSmall = isSmall();

    var calendar = new FullCalendar.Calendar(calendarEl, {
        locale: 'tr',
        initialView: viewFor(wasSmall),
        customButtons: {
            myToday: {
                text: 'Bu Hafta',
                click: function() {
                    calendar.today();
                    if (dateFilter) dateFilter.value = '';
                    if (clearDate) clearDate.style.display = 'none';
                }
            }
        },
        headerToolbar: toolbarFor(wasSmall),
        footerToolbar: footerFor(wasSmall),
        allDaySlot: false,
        // A fixed 800px frame forces inner scrolling on a phone, where the
        // page itself is the natural scroller.
        height: wasSmall ? 'auto' : 800,
        eventDisplay: 'block', // Zorunlu: Tüm etkinlikleri nokta (dot) yerine blok (kutu) olarak çiz!
        events: function(info, successCallback, failureCallback) {
            var doctorId = doctorFilter.value;
            var status = statusFilter.value;
            
            var url = '/Admin/Appointments/GetAppointments?start=' + encodeURIComponent(info.startStr) + '&end=' + encodeURIComponent(info.endStr) + '&doctorId=' + encodeURIComponent(doctorId) + '&status=' + encodeURIComponent(status) + '&_t=' + new Date().getTime();
            
            fetch(url)
                .then(response => response.json())
                .then(data => successCallback(data))
                .catch(error => failureCallback(error));
        },
        eventContent: function(arg) {
            var props = arg.event.extendedProps;
            
            var statusBg = '';
            var statusText = '';
            
            switch(props.status) {
                case 'Scheduled':
                    statusBg = '#3b82f6';
                    statusText = 'Planlandı';
                    break;
                case 'Completed':
                    statusBg = '#22c55e';
                    statusText = 'Tamamlandı';
                    break;
                case 'Cancelled':
                case 'No-Show':
                    statusBg = '#ef4444';
                    statusText = 'İptal Edildi';
                    break;
                default:
                    statusBg = '#94a3b8';
                    statusText = props.status || 'Bilinmiyor';
                    break;
            }

            var isDayView = arg.view.type === 'timeGridDay';
            var widthStyle = isDayView ? 'width: 100%; height: 100%; overflow: hidden; box-sizing: border-box;' : 'width: 100%; box-sizing: border-box;';
            var paddingStyle = isDayView ? 'padding: 8px 10px;' : 'padding: 14px 16px;';
            var gapStyle = isDayView ? 'gap: 4px;' : 'gap: 10px;';

            var html = `
                <div style="${paddingStyle} border-radius: 10px; border: 2px solid #cbd5e1; border-left: 5px solid ${statusBg}; background: #ffffff; ${widthStyle} box-shadow: 0 4px 12px rgba(0,0,0,0.05); display: flex; flex-direction: column; ${gapStyle} position: relative; z-index: 5; transition: transform 0.2s ease, box-shadow 0.2s ease;" onmouseover="this.style.zIndex='10'; this.style.transform='translateY(-2px)'; this.style.boxShadow='0 8px 20px rgba(0,0,0,0.08)';" onmouseout="this.style.zIndex='5'; this.style.transform='translateY(0)'; this.style.boxShadow='0 4px 12px rgba(0,0,0,0.05)';">
                    
                    <!-- Header: Time -->
                    <div style="display: flex; justify-content: space-between; align-items: center; padding-bottom: 6px; margin-bottom: 2px; border-bottom: 1px solid #f1f5f9;">
                        <div style="color: #334155; background-color: #f1f5f9; padding: 3px 8px; border-radius: 6px; font-size: 0.85rem; font-weight: 700; display: flex; align-items: center; gap: 6px;">
                            <i class="bi bi-clock"></i>
                            <span>${props.timeString} - ${props.endTimeString || '?'}</span>
                        </div>
                    </div>
                    
                    <!-- Main Info: Doctor & Patient & Procedure -->
                    <div style="display: flex; flex-direction: column; gap: 5px;">
                        <div style="color: #0f172a; font-size: 1rem; font-weight: 700; display: flex; align-items: center; gap: 6px;">
                            <i class="bi bi-person-badge" style="color: #4338ca;"></i>
                            <span>${props.doctorName || 'Bilinmiyor'}</span>
                        </div>
                        <div style="color: #475569; font-size: 0.9rem; font-weight: 500; display: flex; align-items: center; gap: 6px;">
                            <i class="bi bi-person-hearts" style="color: #0369a1;"></i>
                            <span>${props.patientName || 'Bilinmiyor'}</span>
                        </div>
                        <div>
                            ${props.procedureName ? `
                            <span style="background-color: #f3e8ff; color: #7e22ce; padding: 3px 8px; border-radius: 6px; font-size: 0.75rem; font-weight: 500; border: 1px solid #e9d5ff; display: inline-flex; align-items: center; gap: 6px;">
                                <i class="bi bi-bandaid"></i> <span>${props.procedureName}</span>
                            </span>
                            ` : `
                            <span style="background-color: #f8fafc; color: #94a3b8; padding: 3px 8px; border-radius: 6px; font-size: 0.75rem; font-style: italic; font-weight: 500; display: inline-flex; align-items: center; gap: 6px; border: 1px dashed #e2e8f0;">
                                <i class="bi bi-dash-circle"></i> <span>İşlem Planlanmadı</span>
                            </span>
                            `}
                        </div>
                    </div>
                    
                    <!-- Status Footer -->
                    <div style="margin-top: auto; padding-top: 4px; display: flex; justify-content: flex-end;">
                        <div style="color: ${statusBg}; font-size: 0.8rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.5px;">
                            ${statusText}
                        </div>
                    </div>
                </div>
            `;

            var wrapper = document.createElement('div');
            wrapper.innerHTML = html.trim();
            return { domNodes: [wrapper.firstChild] };
        },
        eventClick: function(info) {
            info.jsEvent.preventDefault(); // Don't navigate immediately
            if (info.event.url) {
                window.location.href = info.event.url;
            }
        },
        datesSet: function(info) {
            var now = new Date();
            var myTodayBtn = document.querySelector('.fc-myToday-button');
            if (myTodayBtn) {
                if (now >= info.start && now < info.end) {
                    myTodayBtn.disabled = true;
                } else {
                    myTodayBtn.disabled = false;
                }
            }
        },
        // Fires on viewport resize and on orientation change.
        windowResize: function() {
            var small = isSmall();

            // Only act when the breakpoint is actually crossed. Reacting to
            // every resize event would fight a user who has deliberately
            // switched to the week view on a phone, and Android fires a
            // resize every time the address bar hides.
            if (small === wasSmall) { return; }
            wasSmall = small;

            calendar.setOption('headerToolbar', toolbarFor(small));
            calendar.setOption('footerToolbar', footerFor(small));
            calendar.setOption('height', small ? 'auto' : 800);
            calendar.changeView(viewFor(small));
        }
    });

    calendar.render();

    // Event Listeners for Filters
    doctorFilter.addEventListener('change', function() {
        if (clearDoctor) clearDoctor.style.display = this.value !== '0' ? 'block' : 'none';
        calendar.refetchEvents();
    });
    if (clearDoctor) {
        clearDoctor.addEventListener('click', function() {
            doctorFilter.value = '0';
            this.style.display = 'none';
            calendar.refetchEvents();
        });
    }

    statusFilter.addEventListener('change', function() {
        if (clearStatus) clearStatus.style.display = this.value !== 'all' ? 'block' : 'none';
        calendar.refetchEvents();
    });
    if (clearStatus) {
        clearStatus.addEventListener('click', function() {
            statusFilter.value = 'all';
            this.style.display = 'none';
            calendar.refetchEvents();
        });
    }
    dateFilter.addEventListener('change', function(e) {
        var val = e.target.value;
        if (clearDate) clearDate.style.display = val ? 'block' : 'none';
        if (val) {
            if (val.includes('-W')) {
                var parts = val.split('-W');
                var year = parseInt(parts[0], 10);
                var week = parseInt(parts[1], 10);
                
                // ISO haftasinin Pazartesi gununu hesapla
                var simple = new Date(year, 0, 1 + (week - 1) * 7);
                var dow = simple.getDay();
                var ISOweekStart = simple;
                if (dow <= 4) {
                    ISOweekStart.setDate(simple.getDate() - simple.getDay() + 1);
                } else {
                    ISOweekStart.setDate(simple.getDate() + 8 - simple.getDay());
                }
                
                calendar.gotoDate(ISOweekStart);
            } else {
                calendar.gotoDate(val);
            }
        }
    });

    if (clearDate) {
        clearDate.addEventListener('click', function() {
            dateFilter.value = '';
            this.style.display = 'none';
            calendar.today();
        });
    }
});
