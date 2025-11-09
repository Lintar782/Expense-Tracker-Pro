document.addEventListener('DOMContentLoaded', () => {
    // ----------------------------------------------------
    // DOM Elements
    // ----------------------------------------------------
    const body = document.body;
    const themeToggleBtn = document.getElementById('theme-toggle');
    const transactionForm = document.getElementById('transaction-form');
    const transactionsList = document.getElementById('transactions-list');
    const totalIncomeEl = document.getElementById('total-income');
    const totalExpenseEl = document.getElementById('total-expense');
    const netBalanceEl = document.getElementById('net-balance');
    const emptyStateEl = document.getElementById('empty-state');
    const notificationEl = document.getElementById('notification');
    const filterEl = document.getElementById('filter');
    const downloadCsvBtn = document.getElementById('download-csv-btn');
    const mostFrequentEl = document.getElementById('most-frequent');
    const ratioEl = document.getElementById('ratio');

    let transactions = [];
    let pieChartInstance;
    
    // ----------------------------------------------------
    // Fitur Lanjutan: Dark/Light Mode Toggle
    // ----------------------------------------------------
    const setInitialTheme = () => {
        const savedTheme = localStorage.getItem('theme') || 'light';
        body.setAttribute('data-theme', savedTheme);
        themeToggleBtn.innerHTML = savedTheme === 'dark' ? '🌙' : '☀️';
    };

    themeToggleBtn.addEventListener('click', () => {
        const currentTheme = body.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        body.setAttribute('data-theme', newTheme);
        themeToggleBtn.innerHTML = newTheme === 'dark' ? '🌙' : '☀️';
        localStorage.setItem('theme', newTheme);
        renderChart(); // Render ulang chart agar warna menyesuaikan
    });

    // ----------------------------------------------------
    // Fitur Dasar: LocalStorage Integration
    // ----------------------------------------------------
    const saveToLocalStorage = () => {
        localStorage.setItem('transactions', JSON.stringify(transactions));
    };

    const loadFromLocalStorage = () => {
        const savedTransactions = localStorage.getItem('transactions');
        if (savedTransactions) {
            transactions = JSON.parse(savedTransactions);
        }
    };
    
    // ----------------------------------------------------
    // Fitur Dasar: Notifikasi / Alert Animasi
    // ----------------------------------------------------
    const showNotification = (message, isError = false) => {
        notificationEl.textContent = message;
        notificationEl.className = 'alert-box show';
        if (isError) {
            // Ubah warna notifikasi untuk error
            notificationEl.style.backgroundColor = '#E57373';
        } else {
             notificationEl.style.backgroundColor = ''; // Reset ke default/success
        }
        
        setTimeout(() => {
            notificationEl.classList.remove('show');
        }, 3000);
    };


    // ----------------------------------------------------
    // Fitur Dasar: Hitung Total Otomatis & Summary
    // ----------------------------------------------------
    const updateBalance = () => {
        let totalIncome = 0;
        let totalExpense = 0;

        // Hitung total
        transactions.forEach(t => {
            const amount = parseFloat(t.amount);
            if (t.category === 'Pemasukan') {
                totalIncome += amount;
            } else {
                totalExpense += amount;
            }
        });

        const netBalance = totalIncome - totalExpense;

        // Tampilkan di DOM
        totalIncomeEl.textContent = `Rp${totalIncome.toLocaleString('id-ID')}`;
        totalExpenseEl.textContent = `Rp${totalExpense.toLocaleString('id-ID')}`;
        netBalanceEl.textContent = `Rp${netBalance.toLocaleString('id-ID')}`;

        // Update Summary Section
        const ratio = totalIncome > 0 ? ((totalExpense / totalIncome) * 100).toFixed(2) : 'N/A';
        ratioEl.textContent = totalIncome > 0 ? `1 : ${ratio}%` : 'N/A';

        // Hitung Transaksi Terbanyak (berdasarkan deskripsi/kategori dummy)
        const categories = transactions.map(t => t.category);
        const categoryCounts = categories.reduce((acc, cat) => {
            acc[cat] = (acc[cat] || 0) + 1;
            return acc;
        }, {});
        
        let mostFrequent = 'Belum ada data';
        let maxCount = 0;
        for (const cat in categoryCounts) {
            if (categoryCounts[cat] > maxCount) {
                maxCount = categoryCounts[cat];
                mostFrequent = cat;
            }
        }
        mostFrequentEl.textContent = mostFrequent;
        
        // Render ulang chart setiap kali data berubah
        renderChart();
    };


    // ----------------------------------------------------
    // Fitur Dasar: Tampilkan Daftar Transaksi (DOM Manipulation)
    // ----------------------------------------------------
    const renderTransactions = (filteredTransactions = transactions) => {
        transactionsList.innerHTML = '';
        
        if (filteredTransactions.length === 0) {
            emptyStateEl.style.display = 'block';
            return;
        }

        emptyStateEl.style.display = 'none';

        filteredTransactions.forEach(t => {
            const isExpense = t.category === 'Pengeluaran';
            const amountText = isExpense 
                ? `- Rp${(parseFloat(t.amount)).toLocaleString('id-ID')}` 
                : `+ Rp${(parseFloat(t.amount)).toLocaleString('id-ID')}`;
            const amountClass = isExpense ? 'expense-text' : 'income-text';

            const transactionItem = document.createElement('div');
            transactionItem.className = 'transaction-item';
            transactionItem.setAttribute('data-id', t.id);

            transactionItem.innerHTML = `
                <div class="transaction-details">
                    <span class="transaction-desc">${t.description}</span>
                    <span class="transaction-date">${t.date} | ${t.category}</span>
                </div>
                <span class="transaction-amount ${amountClass}">${amountText}</span>
                <button class="delete-btn" data-id="${t.id}">🗑️</button>
            `;
            
            // Tambahkan event listener untuk edit (Fitur Lanjutan)
            transactionItem.querySelector('.transaction-details').addEventListener('click', () => editTransaction(t.id));
            
            transactionsList.appendChild(transactionItem);
            
            // Animasi fade-in
            setTimeout(() => transactionItem.style.opacity = '1', 10);
        });
    };

    // ----------------------------------------------------
    // Fitur Dasar: Tambah Transaksi
    // ----------------------------------------------------
    transactionForm.addEventListener('submit', (e) => {
        e.preventDefault();

        const description = document.getElementById('description').value.trim();
        const amount = document.getElementById('amount').value;
        const category = document.getElementById('category').value;
        
        if (!description || !amount || parseFloat(amount) <= 0) {
            showNotification('❌ Deskripsi dan Nominal wajib diisi dengan benar.', true);
            return;
        }

        const newTransaction = {
            id: Date.now(), // Unique ID
            description,
            amount: parseFloat(amount),
            category,
            date: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) // Tanggal Otomatis
        };

        transactions.unshift(newTransaction); // Tambah di awal agar tampil paling atas
        saveToLocalStorage();
        updateBalance();
        renderTransactions();
        showNotification('✅ Transaksi berhasil ditambahkan!');

        // Reset form
        transactionForm.reset();
    });

    // ----------------------------------------------------
    // Fitur Dasar: Hapus Transaksi
    // ----------------------------------------------------
    transactionsList.addEventListener('click', (e) => {
        if (e.target.classList.contains('delete-btn')) {
            const idToDelete = parseInt(e.target.dataset.id);
            const itemEl = e.target.closest('.transaction-item');
            
            // Animasi Fade Out
            itemEl.classList.add('fade-out');
            
            setTimeout(() => {
                transactions = transactions.filter(t => t.id !== idToDelete);
                saveToLocalStorage();
                updateBalance();
                renderTransactions(filterTransactions(filterEl.value)); // Render ulang dengan filter yang aktif
                showNotification('🗑️ Transaksi berhasil dihapus.');
            }, 300); // Tunggu sampai animasi selesai
        }
    });

    // ----------------------------------------------------
    // Fitur Menengah: Filter Transaksi
    // ----------------------------------------------------
    const filterTransactions = (filterType) => {
        if (filterType === 'all') {
            return transactions;
        } else if (filterType === 'income') {
            return transactions.filter(t => t.category === 'Pemasukan');
        } else if (filterType === 'expense') {
            return transactions.filter(t => t.category === 'Pengeluaran');
        }
    };

    filterEl.addEventListener('change', (e) => {
        const filtered = filterTransactions(e.target.value);
        renderTransactions(filtered);
    });
    
    // ----------------------------------------------------
    // Fitur Menengah: Chart.js Integration (Pie Chart)
    // ----------------------------------------------------
    const renderChart = () => {
        const income = transactions.filter(t => t.category === 'Pemasukan').reduce((acc, t) => acc + t.amount, 0);
        const expense = transactions.filter(t => t.category === 'Pengeluaran').reduce((acc, t) => acc + t.amount, 0);

        const ctx = document.getElementById('pie-chart').getContext('2d');
        
        // Warna Chart menyesuaikan tema
        const isDark = body.getAttribute('data-theme') === 'dark';
        const primaryColor = isDark ? '#00E676' : '#2C7BE5';
        const secondaryColor = isDark ? '#00BFA6' : '#00BFA6';
        const expenseColor = isDark ? '#E57373' : '#FA5252';
        const textColor = isDark ? '#EEE' : '#333';
        const borderColor = isDark ? '#2C2C2C' : '#FFFFFF';

        if (pieChartInstance) {
            pieChartInstance.destroy();
        }

        pieChartInstance = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Pemasukan', 'Pengeluaran'],
                datasets: [{
                    data: [income, expense],
                    backgroundColor: [secondaryColor, expenseColor],
                    borderColor: borderColor,
                    borderWidth: 2,
                    hoverOffset: 10
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: true,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: {
                            color: textColor // Warna teks legend
                        }
                    },
                    tooltip: {
                        callbacks: {
                            label: function(context) {
                                const label = context.label || '';
                                const value = context.parsed;
                                return `${label}: Rp${value.toLocaleString('id-ID')}`;
                            }
                        }
                    },
                    title: {
                        display: true,
                        text: 'Perbandingan Pemasukan vs Pengeluaran',
                        color: textColor
                    }
                }
            }
        });
    };
    
    // ----------------------------------------------------
    // Fitur Lanjutan: Edit Transaksi (Menggunakan Prompt/Sederhana)
    // ----------------------------------------------------
    const editTransaction = (id) => {
        const index = transactions.findIndex(t => t.id === id);
        if (index === -1) return;
        
        const transaction = transactions[index];

        const newDescription = prompt(`Edit Deskripsi (Saat ini: ${transaction.description}):`, transaction.description);
        if (newDescription === null) return; // Cancel
        
        let newAmount = prompt(`Edit Nominal (Saat ini: ${transaction.amount}):`, transaction.amount);
        if (newAmount === null) return; // Cancel
        
        newAmount = parseFloat(newAmount);

        if (isNaN(newAmount) || newAmount <= 0) {
            showNotification('❌ Nominal tidak valid.', true);
            return;
        }

        // Update data
        transactions[index].description = newDescription.trim();
        transactions[index].amount = newAmount;
        
        saveToLocalStorage();
        updateBalance();
        renderTransactions(filterTransactions(filterEl.value));
        showNotification('✏️ Transaksi berhasil diubah!');
    };
    
    // ----------------------------------------------------
    // Fitur Lanjutan: Download Data ke CSV
    // ----------------------------------------------------
    downloadCsvBtn.addEventListener('click', () => {
        if (transactions.length === 0) {
             showNotification('❌ Tidak ada data untuk diexport.', true);
             return;
        }
        
        let csv = 'ID,Tanggal,Deskripsi,Kategori,Nominal\n';
        
        transactions.forEach(t => {
            const amount = t.category === 'Pengeluaran' ? -t.amount : t.amount;
            const line = `${t.id},"${t.date}","${t.description.replace(/"/g, '""')}",${t.category},${amount.toFixed(2)}`;
            csv += line + '\n';
        });

        const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.setAttribute('href', url);
        link.setAttribute('download', 'expense_tracker_report.csv');
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        showNotification('⬇️ Laporan CSV berhasil didownload!');
    });


    // ----------------------------------------------------
    // Inisialisasi Aplikasi
    // ----------------------------------------------------
    setInitialTheme();
    loadFromLocalStorage();
    updateBalance();
    renderTransactions(); // Initial render
});