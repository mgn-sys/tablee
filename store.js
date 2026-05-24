// ─── TABLÉE · store.js ───────────────────────────────────
// Shared localStorage helpers for demo.
// All data lives under the key "tablee_v1".

const Store = (() => {

  const KEY = 'tablee_v1';

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || defaultData(); }
    catch { return defaultData(); }
  }

  function save(data) {
    localStorage.setItem(KEY, JSON.stringify(data));
  }

  function defaultData() {
    return {
      restaurant: {
        name: "L'Ardoise",
        address: "12 rue des Abbesses, Paris 18e",
        convivesDefault: 8
      },
      tables: [],
      nextTableId: 1
    };
  }

  // ── Tables ─────────────────────────────────────────────

  function getTables() { return load().tables; }

  function getTable(id) {
    return load().tables.find(t => t.id === id) || null;
  }

  function createTable(name, convives) {
    const data = load();
    const table = {
      id: data.nextTableId++,
      name: name || `Table ${data.nextTableId - 1}`,
      convives: convives || 4,
      createdAt: Date.now(),
      status: 'open',    // open | paying | closed
      items: [],         // { lineId, name, detail, cat, price }
      nextLineId: 1,
      payments: []       // { name, amount, method, paidAt, lines: [{lineId,share}] }
    };
    data.tables.push(table);
    save(data);
    return table;
  }

  function updateTable(id, fn) {
    const data = load();
    const idx = data.tables.findIndex(t => t.id === id);
    if (idx === -1) return null;
    fn(data.tables[idx]);
    save(data);
    return data.tables[idx];
  }

  function deleteTable(id) {
    const data = load();
    data.tables = data.tables.filter(t => t.id !== id);
    save(data);
  }

  // ── Items ──────────────────────────────────────────────

  function addItem(tableId, item) {
    return updateTable(tableId, t => {
      t.items.push({
        lineId: t.nextLineId++,
        name: item.name,
        detail: item.detail || '',
        cat: item.cat || 'Divers',
        price: parseFloat(item.price)
      });
    });
  }

  function removeItem(tableId, lineId) {
    return updateTable(tableId, t => {
      t.items = t.items.filter(i => i.lineId !== lineId);
    });
  }

  // ── Payments ───────────────────────────────────────────

  function addPayment(tableId, payment) {
    return updateTable(tableId, t => {
      t.payments.push({ ...payment, paidAt: Date.now() });
      // check if all items fully covered
      const paidLineIds = new Set(t.payments.flatMap(p => (p.lines||[]).map(l => l.lineId)));
      if (t.items.every(i => paidLineIds.has(i.lineId))) {
        t.status = 'closed';
      } else {
        t.status = 'paying';
      }
    });
  }

  // ── Totals ─────────────────────────────────────────────

  function tableTotal(table) {
    return table.items.reduce((s, i) => s + i.price, 0);
  }

  function tablePaid(table) {
    return table.payments.reduce((s, p) => s + p.amount, 0);
  }

  function tableRemaining(table) {
    return Math.max(0, tableTotal(table) - tablePaid(table));
  }

  return {
    load, save, defaultData,
    getTables, getTable, createTable, updateTable, deleteTable,
    addItem, removeItem,
    addPayment,
    tableTotal, tablePaid, tableRemaining
  };
})();
