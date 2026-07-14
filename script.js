// Element Selection
const reservationForm = document.getElementById("reservationForm");
const reservationTable = document.getElementById("reservationTable");
const totalReservation = document.getElementById("totalReservation");
const checkedInToday = document.getElementById("checkedInToday");
const totalRevenue = document.getElementById("totalRevenue");
const searchReservation = document.getElementById("searchReservation");
const statusFilter = document.getElementById("statusFilter");
const checkinInput = document.getElementById("checkin");
const checkoutInput = document.getElementById("checkout");
const liveCostWidget = document.getElementById("liveCostWidget");
const widgetNights = document.getElementById("widgetNights");
const widgetTotalCost = document.getElementById("widgetTotalCost");
const dynamicRoomsContainer = document.getElementById("dynamicRoomsContainer");

// Collapsible Room Status Panel Selection
const statusCollapseBtn = document.getElementById("statusCollapseBtn");
const statusCollapsible = document.getElementById("statusCollapsible");
const statusBtnText = document.getElementById("statusBtnText");

// Database State
let reservations = JSON.parse(localStorage.getItem("hotelReservations")) || [];
let editId = null;

// Pricing Configuration
const ROOM_PRICES = {
    "Standard Room": 450000,
    "Deluxe Room": 850000,
    "Suite Room": 1500000
};

// Hardcoded Room Numbers List For Tracking (10 kamar per tipe)
const ROOM_MAP = {
    "Standard Room": ["101", "102", "103", "104", "105", "106", "107", "108", "109", "110"],
    "Deluxe Room": ["201", "202", "203", "204", "205", "206", "207", "208", "209", "210"],
    "Suite Room": ["301", "302", "303", "304", "305", "306", "307", "308", "309", "310"]
};

// Data Storage Operations
function saveData() {
    localStorage.setItem("hotelReservations", JSON.stringify(reservations));
}

// Toast System
function showToast(message, type = "success") {
    const container = document.getElementById("toastContainer");
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    
    let icon = "fa-circle-check";
    if (type === "error") icon = "fa-circle-xmark";
    if (type === "info") icon = "fa-circle-info";

    toast.innerHTML = `<i class="fa-solid ${icon}"></i> <span>${message}</span>`;
    container.appendChild(toast);

    setTimeout(() => toast.classList.add("show"), 100);
    setTimeout(() => {
        toast.classList.remove("show");
        setTimeout(() => toast.remove(), 400);
    }, 4000);
}

// Date Formatter Indonesia standard
function formatDate(dateString) {
    if (!dateString) return "-";
    return new Date(dateString).toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "long",
        year: "numeric"
    });
}

// Interaktif Menampilkan Panel Fasilitas
function switchFacilityTab(slideId) {
    const currentActive = document.querySelector('.facility-slide-content.active');
    const targetSlide = document.getElementById(slideId);
    const panel = document.getElementById('facilityDetailsPanel');

    if (currentActive && currentActive.id === slideId) {
        panel.classList.remove('open');
        currentActive.classList.remove('active');
        return;
    }

    document.querySelectorAll('.facility-slide-content').forEach(slide => {
        slide.classList.remove('active');
    });

    panel.classList.add('open');
    targetSlide.classList.add('active');

    panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

// Dynamic Multi-Room Row Builder
function addRoomSelectionField(selectedRoom = "", selectedNumber = "") {
    const dynamicId = Date.now() + Math.random().toString(36).substr(2, 5);
    const itemRow = document.createElement("div");
    itemRow.className = "room-selection-row animate-fade-in";
    itemRow.id = `row-${dynamicId}`;

    itemRow.innerHTML = `
        <div class="row-input-group">
            <select class="select-room-type" onchange="updateRoomNumberDropdown('${dynamicId}')" required>
                <option value="">-- Tipe Kamar --</option>
                <option value="Standard Room" ${selectedRoom === 'Standard Room' ? 'selected' : ''}>Standard Room (Rp450k)</option>
                <option value="Deluxe Room" ${selectedRoom === 'Deluxe Room' ? 'selected' : ''}>Deluxe Room (Rp850k)</option>
                <option value="Suite Room" ${selectedRoom === 'Suite Room' ? 'selected' : ''}>Suite Room (Rp1.5M)</option>
            </select>
        </div>
        <div class="row-input-group">
            <select class="select-room-number" id="num-${dynamicId}" required>
                <option value="">-- Pilih No Kamar --</option>
            </select>
        </div>
        <button type="button" class="btn-remove-room" onclick="removeRoomSelectionField('row-${dynamicId}')">
            <i class="fa-solid fa-trash-can"></i>
        </button>
    `;

    dynamicRoomsContainer.appendChild(itemRow);

    if (selectedRoom) {
        updateRoomNumberDropdown(dynamicId, selectedNumber);
    }
    
    itemRow.querySelector('.select-room-type').addEventListener("change", calculateLiveCost);
    calculateLiveCost();
}

function removeRoomSelectionField(rowId) {
    const totalRows = dynamicRoomsContainer.querySelectorAll('.room-selection-row').length;
    if (totalRows <= 1) {
        showToast("Minimal wajib memesan 1 unit kamar!", "error");
        return;
    }
    const targetRow = document.getElementById(rowId);
    if (targetRow) {
        targetRow.remove();
        calculateLiveCost();
    }
}

// Mengupdate Dropdown Nomor Kamar berdasarkan Tipe yang dipilih
function updateRoomNumberDropdown(dynamicId, preselectedValue = "") {
    const row = document.getElementById(`row-${dynamicId}`);
    const typeVal = row.querySelector('.select-room-type').value;
    const numDropdown = document.getElementById(`num-${dynamicId}`);

    numDropdown.innerHTML = '<option value="">-- Pilih No Kamar --</option>';

    if (ROOM_MAP[typeVal]) {
        ROOM_MAP[typeVal].forEach(num => {
            const opt = document.createElement("option");
            opt.value = num;
            opt.textContent = `Kamar ${num}`;
            if (num === preselectedValue) opt.selected = true;
            numDropdown.appendChild(opt);
        });
    }
}

// Live Cost Calculator Function
function calculateLiveCost() {
    const cin = checkinInput.value;
    const cout = checkoutInput.value;
    
    const roomRows = dynamicRoomsContainer.querySelectorAll('.room-selection-row');

    if (cin && cout && roomRows.length > 0) {
        const date1 = new Date(cin);
        const date2 = new Date(cout);
        const diffTime = date2 - date1;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays > 0) {
            let grandTotal = 0;
            roomRows.forEach(row => {
                const roomType = row.querySelector('.select-room-type').value;
                if (roomType && ROOM_PRICES[roomType]) {
                    grandTotal += ROOM_PRICES[roomType] * diffDays;
                }
            });

            if (grandTotal > 0) {
                liveCostWidget.classList.remove("estimation-hide");
                widgetNights.textContent = diffDays;
                widgetTotalCost.textContent = `Rp${grandTotal.toLocaleString("id-ID")}`;
                return;
            }
        }
    }
    liveCostWidget.classList.add("estimation-hide");
}

[checkinInput, checkoutInput].forEach(el => {
    if (el) el.addEventListener("change", calculateLiveCost);
});

// Render Status Kamar Map (Terisi / Kosong)
function renderRoomOccupancyTracker() {
    const floorStandard = document.getElementById("floorStandard");
    const floorDeluxe = document.getElementById("floorDeluxe");
    const floorSuite = document.getElementById("floorSuite");

    floorStandard.innerHTML = "";
    floorDeluxe.innerHTML = "";
    floorSuite.innerHTML = "";

    let occupiedRooms = [];
    reservations.forEach(res => {
        if (res.rooms && Array.isArray(res.rooms)) {
            res.rooms.forEach(r => occupiedRooms.push(r.number));
        }
    });

    ROOM_MAP["Standard Room"].forEach(num => {
        const isOccupied = occupiedRooms.includes(num);
        floorStandard.innerHTML += `
            <div class="room-box-status ${isOccupied ? 'occupied' : 'available'}">
                <i class="fa-solid fa-door-${isOccupied ? 'closed' : 'open'}"></i>
                <span>${num}</span>
                <small>${isOccupied ? 'TERISI' : 'KOSONG'}</small>
            </div>
        `;
    });

    ROOM_MAP["Deluxe Room"].forEach(num => {
        const isOccupied = occupiedRooms.includes(num);
        floorDeluxe.innerHTML += `
            <div class="room-box-status ${isOccupied ? 'occupied' : 'available'}">
                <i class="fa-solid fa-door-${isOccupied ? 'closed' : 'open'}"></i>
                <span>${num}</span>
                <small>${isOccupied ? 'TERISI' : 'KOSONG'}</small>
            </div>
        `;
    });

    ROOM_MAP["Suite Room"].forEach(num => {
        const isOccupied = occupiedRooms.includes(num);
        floorSuite.innerHTML += `
            <div class="room-box-status ${isOccupied ? 'occupied' : 'available'}">
                <i class="fa-solid fa-door-${isOccupied ? 'closed' : 'open'}"></i>
                <span>${num}</span>
                <small>${isOccupied ? 'TERISI' : 'KOSONG'}</small>
            </div>
        `;
    });
}

// COLLAPSIBLE HANDLER: Buka/Tutup bagian Status Kamar
if (statusCollapseBtn && statusCollapsible) {
    statusCollapseBtn.addEventListener("click", () => {
        statusCollapsible.classList.toggle("open");
        statusCollapseBtn.classList.toggle("active");

        if (statusCollapsible.classList.contains("open")) {
            statusBtnText.textContent = "Sembunyikan Status Kamar";
            statusCollapseBtn.querySelector("i").className = "fa-solid fa-eye-slash";
            statusCollapsible.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        } else {
            statusBtnText.textContent = "Tampilkan Status Kamar";
            statusCollapseBtn.querySelector("i").className = "fa-solid fa-eye";
        }
    });
}

// Update System Dashboard Realtime
function updateDashboard() {
    totalReservation.textContent = reservations.length;

    const todayStr = new Date().toISOString().split("T")[0];
    const checkinCount = reservations.filter(item => item.checkin === todayStr).length;
    checkedInToday.textContent = checkinCount;

    let revenue = 0;
    reservations.forEach(item => {
        const d1 = new Date(item.checkin);
        const d2 = new Date(item.checkout);
        const nights = Math.ceil((d2 - d1) / (1000 * 60 * 60 * 24)) || 1;
        
        let reservationCost = 0;
        if (item.rooms && Array.isArray(item.rooms)) {
            item.rooms.forEach(r => {
                reservationCost += (ROOM_PRICES[r.type] || 0) * nights;
            });
        }

        if (item.payment === "Lunas") {
            revenue += reservationCost;
        } else if (item.payment === "DP") {
            revenue += (reservationCost * 0.5); 
        }
    });
    totalRevenue.textContent = `Rp${revenue.toLocaleString("id-ID")}`;
    renderRoomOccupancyTracker();
}

// Render Core Table Component
function renderTable(data = reservations) {
    reservationTable.innerHTML = "";

    if (data.length === 0) {
        reservationTable.innerHTML = `
            <tr>
                <td colspan="7" style="text-align: center; color: var(--gray); padding: 40px 0;">
                    <i class="fa-solid fa-folder-open" style="font-size: 40px; margin-bottom: 10px; display:block;"></i>
                    Belum ada data reservasi terdaftar di system database.
                </td>
            </tr>
        `;
        updateDashboard();
        return;
    }

    data.forEach((item, index) => {
        let badgeClass = "status-belumbayar";
        if (item.payment === "Lunas") badgeClass = "status-lunas";
        if (item.payment === "DP") badgeClass = "status-dp";

        let roomsSummaryText = "";
        if (item.rooms && item.rooms.length > 0) {
            roomsSummaryText = item.rooms.map(r => `${r.type} (${r.number})`).join(", ");
        } else {
            roomsSummaryText = "-";
        }

        reservationTable.innerHTML += `
            <tr>
                <td><span class="text-bold">${index + 1}</span></td>
                <td><span class="text-bold">${item.name}</span></td>
                <td><i class="fa-solid fa-bed text-primary"></i> <small>${roomsSummaryText}</small></td>
                <td>${formatDate(item.checkin)}</td>
                <td>${formatDate(item.checkout)}</td>
                <td><span class="status-badge ${badgeClass}">${item.payment}</span></td>
                <td>
                    <div class="action-buttons">
                        <button class="detail-btn" onclick="showDetail(${item.id})"><i class="fa-solid fa-eye"></i> Detail</button>
                        <button class="edit-btn" onclick="editReservation(${item.id})"><i class="fa-solid fa-pen-to-square"></i> Edit</button>
                        <button class="delete-btn" onclick="deleteReservation(${item.id})"><i class="fa-solid fa-trash"></i> Delete</button>
                    </div>
                </td>
            </tr>
        `;
    });

    updateDashboard();
}

// Reset Form Controls
function resetForm() {
    reservationForm.reset();
    editId = null;
    dynamicRoomsContainer.innerHTML = "";
    addRoomSelectionField();
    document.querySelector(".submit-btn").textContent = "Check In Sekarang";
    document.getElementById("cancelEditBtn").classList.add("hide");
    liveCostWidget.classList.add("estimation-hide");
}

// Form Validation and Submission (Create & Update + Proteksi Tabrakan Jadwal Kamar)
reservationForm.addEventListener("submit", function (e) {
    e.preventDefault();

    const checkinVal = document.getElementById("checkin").value;
    const checkoutVal = document.getElementById("checkout").value;

    if (new Date(checkoutVal) <= new Date(checkinVal)) {
        showToast("Tanggal Check Out wajib setelah tanggal Check In!", "error");
        return;
    }

    const roomRows = dynamicRoomsContainer.querySelectorAll('.room-selection-row');
    let selectedRoomsArray = [];
    let duplicateCheck = [];
    let hasDuplicate = false;

    roomRows.forEach(row => {
        const type = row.querySelector('.select-room-type').value;
        const number = row.querySelector('.select-room-number').value;
        
        if (duplicateCheck.includes(number)) {
            hasDuplicate = true;
        }
        duplicateCheck.push(number);

        selectedRoomsArray.push({ type, number });
    });

    if (hasDuplicate) {
        showToast("Ada nomor kamar yang sama dipilih berulang kali di form!", "error");
        return;
    }

    // =========================================================================
    // VALIDASI CORE: CEK BENTROK KAMAR DAN TANGGAL DI DATABASE
    // =========================================================================
    let isRoomAlreadyBooked = false;
    let bookedRoomNumber = "";

    const newIn = new Date(checkinVal);
    const newOut = new Date(checkoutVal);

    for (let res of reservations) {
        // Jika sedang mode edit, abaikan data diri kita sendiri yang ada di database agar tidak bentrok
        if (editId !== null && res.id === editId) continue;

        const existingIn = new Date(res.checkin);
        const existingOut = new Date(res.checkout);

        // Algoritma mendeteksi tanggal beririsan (Overlap)
        const isDateOverlap = (newIn < existingOut && newOut > existingIn);

        if (isDateOverlap && res.rooms && Array.isArray(res.rooms)) {
            for (let room of selectedRoomsArray) {
                const match = res.rooms.some(r => r.number === room.number);
                if (match) {
                    isRoomAlreadyBooked = true;
                    bookedRoomNumber = room.number;
                    break;
                }
            }
        }
        if (isRoomAlreadyBooked) break;
    }

    if (isRoomAlreadyBooked) {
        showToast(`Kamar ${bookedRoomNumber} sudah dipesan oleh pelanggan lain pada tanggal tersebut!`, "error");
        return; // Gagalkan submit data
    }
    // =========================================================================

    const data = {
        id: editId || Date.now(),
        name: document.getElementById("guestName").value,
        identity: document.getElementById("identity").value,
        email: document.getElementById("email").value,
        phone: document.getElementById("phone").value,
        checkin: checkinVal,
        checkout: checkoutVal,
        guest: document.getElementById("guest").value,
        rooms: selectedRoomsArray,
        payment: document.getElementById("payment").value,
        note: document.getElementById("note").value
    };

    if (editId !== null) {
        const index = reservations.findIndex(item => item.id === editId);
        reservations[index] = data;
        showToast("Data reservasi berhasil diperbarui!");
    } else {
        reservations.push(data);
        showToast("Reservasi tamu baru berhasil ditambahkan!");
    }

    saveData();
    renderTable();
    resetForm();
});

// Edit Core Controller
function editReservation(id) {
    const data = reservations.find(item => item.id === id);
    if (!data) return;

    editId = id;
    document.getElementById("guestName").value = data.name;
    document.getElementById("identity").value = data.identity;
    document.getElementById("email").value = data.email;
    document.getElementById("phone").value = data.phone;
    document.getElementById("checkin").value = data.checkin;
    document.getElementById("checkout").value = data.checkout;
    document.getElementById("guest").value = data.guest;
    document.getElementById("payment").value = data.payment;
    document.getElementById("note").value = data.note;

    dynamicRoomsContainer.innerHTML = "";
    if (data.rooms && data.rooms.length > 0) {
        data.rooms.forEach(r => {
            addRoomSelectionField(r.type, r.number);
        });
    } else {
        addRoomSelectionField();
    }

    document.querySelector(".submit-btn").textContent = "Simpan Perubahan";
    document.getElementById("cancelEditBtn").classList.remove("hide");
    
    calculateLiveCost();

    window.scrollTo({
        top: reservationForm.offsetTop - 120,
        behavior: "smooth"
    });
}

// Batal Pengeditan
function cancelEdit() {
    resetForm();
    showToast("Pengeditan data dibatalkan", "info");
}

// Delete Operation CRUD
function deleteReservation(id) {
    if (confirm("Apakah Anda yakin ingin menghapus permanen data reservasi ini?")) {
        reservations = reservations.filter(item => item.id !== id);
        saveData();
        renderTable();
        showToast("Data reservasi berhasil dihapus dari sistem.", "error");
    }
}

// Modal Operation for Details
function showDetail(id) {
    const data = reservations.find(item => item.id === id);
    if (!data) return;

    const d1 = new Date(data.checkin);
    const d2 = new Date(data.checkout);
    const nights = Math.ceil((d2 - d1) / (1000 * 60 * 60 * 24)) || 0;
    
    let totalCost = 0;
    let roomsHtmlList = "";
    if (data.rooms && data.rooms.length > 0) {
        data.rooms.forEach(r => {
            totalCost += (ROOM_PRICES[r.type] || 0) * nights;
            roomsHtmlList += `<li>${r.type} (No. Kamar: ${r.number})</li>`;
        });
    }

    const bodyHtml = `
        <div class="detail-row"><span class="detail-label">Nama Tamu</span><span class="detail-value">${data.name}</span></div>
        <div class="detail-row"><span class="detail-label">Nomor Identitas</span><span class="detail-value">${data.identity}</span></div>
        <div class="detail-row"><span class="detail-label">Alamat Email</span><span class="detail-value">${data.email}</span></div>
        <div class="detail-row"><span class="detail-label">Nomor Kontak</span><span class="detail-value">${data.phone}</span></div>
        <div class="detail-row"><span class="detail-label">Tanggal Check In</span><span class="detail-value">${formatDate(data.checkin)}</span></div>
        <div class="detail-row"><span class="detail-label">Tanggal Check Out</span><span class="detail-value">${formatDate(data.checkout)}</span></div>
        <div class="detail-row"><span class="detail-label">Durasi Menginap</span><span class="detail-value">${nights} malam</span></div>
        <div class="detail-row" style="flex-direction:column; align-items:flex-start; gap:5px;">
            <span class="detail-label">Daftar Kamar Dipesan:</span>
            <ul style="padding-left: 20px; font-weight:600;">
                ${roomsHtmlList}
            </ul>
        </div>
        <div class="detail-row"><span class="detail-label">Jumlah Pack Tamu</span><span class="detail-value">${data.guest} Orang</span></div>
        <div class="detail-row"><span class="detail-label">Status Pembayaran</span><span class="detail-value text-primary">${data.payment}</span></div>
        <div class="detail-row"><span class="detail-label">Total Biaya Kamar</span><span class="detail-value">Rp${totalCost.toLocaleString("id-ID")}</span></div>
        <div class="detail-row" style="flex-direction:column; align-items:flex-start; gap:5px;">
            <span class="detail-label">Catatan Tambahan Khusus:</span>
            <span class="detail-value" style="font-weight:400; font-style:italic; color:var(--gray);">${data.note || "-"}</span>
        </div>
    `;

    document.getElementById("modalBody").innerHTML = bodyHtml;
    document.getElementById("detailModal").classList.add("show");
}

function closeModal() {
    document.getElementById("detailModal").classList.remove("show");
}

// Live Search Event Listeners
searchReservation.addEventListener("keyup", function () {
    const keyword = this.value.toLowerCase();
    const result = reservations.filter(item => item.name.toLowerCase().includes(keyword));
    renderTable(result);
});

// Dropdown Dynamic Filtering
statusFilter.addEventListener("change", function () {
    if (this.value === "all") {
        renderTable();
    } else {
        const result = reservations.filter(item => item.payment === this.value);
        renderTable(result);
    }
});

// Back to Top Utilities Button
const backToTop = document.getElementById("backToTop");
if (backToTop) {
    window.addEventListener("scroll", () => {
        if (window.scrollY > 400) backToTop.classList.add("show");
        else backToTop.classList.remove("show");
    });
    backToTop.addEventListener("click", () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
    });
}

// Loader End Control Screen Animations
window.addEventListener("load", () => {
    const loader = document.getElementById("loader");
    if (loader) {
        setTimeout(() => {
            loader.style.opacity = "0";
            loader.style.visibility = "hidden";
        }, 600);
    }
});

// Select Room Shortcut from Card Buttons
function selectRoom(roomName) {
    dynamicRoomsContainer.innerHTML = "";
    addRoomSelectionField(roomName, "");
    
    document.getElementById("reservation").scrollIntoView({ behavior: "smooth" });
    showToast(`Kamar ${roomName} berhasil dipilih. Silakan isi form data diri dan tentukan nomor kamar.`, "info");
}

// Set Minimum Input Date Restriction
if (checkinInput && checkoutInput) {
    const todayStr = new Date().toISOString().split("T")[0];
    checkinInput.min = todayStr;
    checkinInput.addEventListener("change", () => {
        checkoutInput.min = checkinInput.value;
    });
}

// Bootstrapping Engine Init
addRoomSelectionField();
updateDashboard();
renderTable();
