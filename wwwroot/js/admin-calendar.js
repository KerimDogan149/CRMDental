// Status -> rail colour + Turkish label. Was a switch inside the renderer.
var STATUS = {
    'Scheduled': { color: '#3b82f6', text: 'Planlandı' },
    'Completed': { color: '#22c55e', text: 'Tamamlandı' },
    'Cancelled': { color: '#ef4444', text: 'İptal Edildi' },
    'No-Show':   { color: '#ef4444', text: 'İptal Edildi' }
};

// "Kerem Aydın" -> "K. Aydın". A narrow week column cannot hold two full
// names, so the compact card abbreviates the given names and keeps the surname
// whole — the convention a printed clinic schedule uses, and the part that
// actually identifies the person. The full value stays on the row's title.
// Turkish casing matters here: "irem" has to become "İ." (dotted), which is
// what toLocaleUpperCase('tr') gives; a plain toUpperCase() would yield "I."
function abbrev(name) {
    var parts = String(name == null ? '' : name).trim().split(/\s+/);
    if (parts.length < 2) { return name; }
    var last = parts.pop();
    return parts.map(function (part) {
        return part.charAt(0).toLocaleUpperCase('tr') + '.';
    }).join(' ') + ' ' + last;
}

function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
        return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
}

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
        // ------------------------------------------------------------------
        // EVENT CARD
        //
        // Rewritten from an inline-style string to class-based markup. The old
        // version hardcoded padding, font sizes and widths in the style
        // attribute, so no media query could reach them: in the week view on a
        // 375px phone each day column is 45px wide while the card's content
        // needs 154px, and with nothing constraining it the text spilled across
        // the neighbouring days. All presentation now lives in
        // admin-calendar.css, which adapts the card per view and width.
        //
        // It also branched on `timeGridDay`, a view this calendar never uses
        // (the two views are dayGridWeek and dayGridDay), so that branch was
        // dead and every card rendered at the roomy width.
        // ------------------------------------------------------------------
        eventContent: function(arg) {
            var props = arg.event.extendedProps;
            var st = STATUS[props.status] || { color: '#94a3b8', text: props.status || 'Bilinmiyor' };

            var card = document.createElement('div');
            card.className = 'cal-event';
            // The only value that genuinely varies per event; everything else
            // is a class.
            card.style.setProperty('--cal-status', st.color);

            // Two spellings per name; CSS picks one, the same way it picks
            // between the two time spans. abbrev() runs on the raw value and
            // esc() after it, not the other way round — abbreviating an
            // already-escaped string would slice through entities like &amp;.
            // esc() also escapes quotes, so the values are safe in an
            // attribute, which is where the full name is kept when the short
            // one is displayed.
            var doctorRaw = props.doctorName || 'Bilinmiyor';
            var patientRaw = props.patientName || 'Bilinmiyor';
            var doctor = esc(doctorRaw);
            var patient = esc(patientRaw);

            var proc = props.procedureName
                ? '<span class="cal-proc"><i class="bi bi-bandaid" aria-hidden="true"></i><span>' + esc(props.procedureName) + '</span></span>'
                : '<span class="cal-proc cal-proc--none"><i class="bi bi-dash-circle" aria-hidden="true"></i><span>İşlem Planlanmadı</span></span>';

            // Names come from operator-entered records, so they are escaped
            // rather than interpolated straight into markup.
            card.innerHTML =
                '<div class="cal-event-time">' +
                    '<i class="bi bi-clock" aria-hidden="true"></i>' +
                    '<span class="cal-time--full">' + esc(props.timeString) + ' - ' + esc(props.endTimeString || '?') + '</span>' +
                    '<span class="cal-time--short">' + esc(props.timeString) + '</span>' +
                '</div>' +
                '<div class="cal-event-body">' +
                    '<p class="cal-event-row cal-event-doctor" title="Hekim: ' + doctor + '">' +
                        '<i class="bi bi-person-badge" aria-hidden="true"></i>' +
                        '<span class="cal-name--full">' + doctor + '</span>' +
                        '<span class="cal-name--short">' + esc(abbrev(doctorRaw)) + '</span>' +
                    '</p>' +
                    '<p class="cal-event-row cal-event-patient" title="Hasta: ' + patient + '">' +
                        '<i class="bi bi-person-hearts" aria-hidden="true"></i>' +
                        '<span class="cal-name--full">' + patient + '</span>' +
                        '<span class="cal-name--short">' + esc(abbrev(patientRaw)) + '</span>' +
                    '</p>' +
                    '<p class="cal-event-proc">' + proc + '</p>' +
                '</div>' +
                '<div class="cal-event-status">' + esc(st.text) + '</div>';

            return { domNodes: [card] };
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
