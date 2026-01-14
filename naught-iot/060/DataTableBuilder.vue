<template>
  <div class="data-table-builder" :class="{ 'dark': isDarkMode }">
    <!-- Header Controls -->
    <div class="controls-bar">
      <div class="left-controls">
        <button @click="addColumn" class="btn-primary">Add Column</button>
        <button @click="importData" class="btn-secondary">Import</button>
        <button @click="exportData" class="btn-secondary">Export</button>
        <button @click="addRow" class="btn-secondary">Add Row</button>
      </div>
      
      <div class="right-controls">
        <button @click="toggleTheme" class="btn-icon">
          <i :class="isDarkMode ? 'sun-icon' : 'moon-icon'"></i>
        </button>
        <select v-model="currentView" @change="loadView" class="view-selector">
          <option value="">Default View</option>
          <option v-for="view in savedViews" :key="view.id" :value="view.id">
            {{ view.name }}
          </option>
        </select>
        <button @click="saveCurrentView" class="btn-secondary">Save View</button>
      </div>
    </div>

    <!-- Column Configuration -->
    <div class="column-config" v-if="showColumnConfig">
      <div v-for="(col, index) in columns" :key="col.key" class="column-item">
        <input v-model="col.name" @blur="updateColumnKey(col)" class="column-name-input">
        <select v-model="col.type" class="column-type-select">
          <option value="text">Text</option>
          <option value="number">Number</option>
          <option value="date">Date</option>
          <option value="computed">Computed</option>
        </select>
        <input 
          v-if="col.type === 'computed'" 
          v-model="col.formula" 
          placeholder="Formula (e.g., A+B)"
          class="formula-input"
        >
        <button @click="removeColumn(index)" class="btn-icon remove-column">×</button>
      </div>
    </div>

    <!-- Filter Controls -->
    <div class="filter-bar">
      <input 
        v-for="col in filterableColumns" 
        :key="col.key"
        v-model="filters[col.key]"
        :placeholder="`Filter by ${col.name}`"
        class="filter-input"
      >
      <button @click="clearFilters" class="btn-text">Clear Filters</button>
    </div>

    <!-- Data Table -->
    <div class="table-container">
      <table class="data-table">
        <thead>
          <tr>
            <th v-for="col in visibleColumns" :key="col.key" @click="sort(col.key)" class="sortable-header">
              {{ col.name }}
              <span v-if="sortKey === col.key" class="sort-indicator">
                {{ sortOrder === 1 ? '↑' : '↓' }}
              </span>
            </th>
            <th class="actions-header">Actions</th>
          </tr>
        </thead>
        <tbody>
          <transition-group name="row" tag="tbody">
            <tr 
              v-for="(row, rowIndex) in paginatedRows" 
              :key="row._id"
              class="data-row"
              :class="{ 'editing': editingCell && editingCell.rowIndex === rowIndex }"
            >
              <td 
                v-for="col in visibleColumns" 
                :key="col.key"
                @click="startEditing(rowIndex, col.key, $event)"
                class="cell"
                :class="{ 'editable': true }"
              >
                <div v-if="!isEditing(rowIndex, col.key)" class="cell-content">
                  {{ formatCell(row[col.key], col.type) }}
                </div>
                <input 
                  v-else
                  v-model="editingCell.value"
                  @blur="finishEditing"
                  @keydown.enter="finishEditing"
                  @keydown.esc="cancelEditing"
                  ref="editInput"
                  class="cell-editor"
                  :type="getInputType(col.type)"
                >
              </td>
              <td class="actions-cell">
                <button @click="deleteRow(rowIndex)" class="btn-icon delete-btn">×</button>
              </td>
            </tr>
          </transition-group>
        </tbody>
      </table>
    </div>

    <!-- Pagination -->
    <div class="pagination-controls">
      <button @click="prevPage" :disabled="currentPage === 1" class="btn-pagination">←</button>
      <span class="page-info">
        Page {{ currentPage }} of {{ totalPages }}
      </span>
      <button @click="nextPage" :disabled="currentPage === totalPages" class="btn-pagination">→</button>
    </div>

    <!-- Summary Bar -->
    <div class="summary-bar">
      <div v-for="col in summarizableColumns" :key="col.key" class="summary-item">
        <strong>{{ col.name }}:</strong> 
        Sum: {{ getSummary(col.key, 'sum') }}, 
        Avg: {{ getSummary(col.key, 'avg') }}
      </div>
    </div>

    <!-- Import/Export Modal -->
    <div v-if="showImportModal" class="modal-overlay">
      <div class="modal-content">
        <h3>Import Data</h3>
        <textarea v-model="importText" placeholder="Paste CSV or JSON here" class="import-textarea"></textarea>
        <div class="modal-actions">
          <button @click="performImport" class="btn-primary">Import</button>
          <button @click="showImportModal = false" class="btn-secondary">Cancel</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { openDB } from 'idb';

export default {
  name: 'DataTableBuilder',
  data() {
    return {
      // Core data
      columns: [
        { key: 'id', name: 'ID', type: 'number' },
        { key: 'name', name: 'Name', type: 'text' },
        { key: 'value', name: 'Value', type: 'number' }
      ],
      rows: [],
      
      // UI state
      isDarkMode: false,
      showColumnConfig: true,
      showImportModal: false,
      importText: '',
      
      // Editing
      editingCell: null,
      
      // Filtering and sorting
      filters: {},
      sortKey: '',
      sortOrder: 1,
      
      // Pagination
      currentPage: 1,
      pageSize: 10,
      
      // Views
      currentView: '',
      savedViews: [],
      
      // Database
      db: null
    };
  },
  
  computed: {
    visibleColumns() {
      return this.columns.filter(col => col.type !== 'computed' || col.formula);
    },
    
    filterableColumns() {
      return this.columns.filter(col => col.type !== 'computed');
    },
    
    summarizableColumns() {
      return this.columns.filter(col => col.type === 'number');
    },
    
    filteredRows() {
      let result = [...this.rows];
      
      // Apply filters
      Object.keys(this.filters).forEach(key => {
        if (this.filters[key]) {
          const filterValue = this.filters[key].toLowerCase();
          result = result.filter(row => 
            String(row[key] || '').toLowerCase().includes(filterValue)
          );
        }
      });
      
      // Apply sorting
      if (this.sortKey) {
        result.sort((a, b) => {
          const aVal = a[this.sortKey];
          const bVal = b[this.sortKey];
          
          if (aVal < bVal) return -1 * this.sortOrder;
          if (aVal > bVal) return 1 * this.sortOrder;
          return 0;
        });
      }
      
      return result;
    },
    
    paginatedRows() {
      const start = (this.currentPage - 1) * this.pageSize;
      return this.filteredRows.slice(start, start + this.pageSize);
    },
    
    totalPages() {
      return Math.ceil(this.filteredRows.length / this.pageSize);
    }
  },
  
  async mounted() {
    // Initialize database
    this.db = await openDB('DataTableDB', 1, {
      upgrade(db) {
        db.createObjectStore('views', { keyPath: 'id' });
        db.createObjectStore('data', { keyPath: 'id' });
      }
    });
    
    // Load saved views
    this.loadSavedViews();
    
    // Load sample data
    this.rows = [
      { _id: 1, id: 1, name: 'Item 1', value: 100 },
      { _id: 2, id: 2, name: 'Item 2', value: 200 },
      { _id: 3, id: 3, name: 'Item 3', value: 150 }
    ];
    
    // Initialize filters
    this.initFilters();
  },
  
  methods: {
    // Column management
    addColumn() {
      const key = `col_${Date.now()}`;
      this.columns.push({
        key,
        name: `Column ${this.columns.length + 1}`,
        type: 'text'
      });
      this.initFilters();
    },
    
    removeColumn(index) {
      const col = this.columns.splice(index, 1)[0];
      delete this.filters[col.key];
      
      // Remove column data from rows
      this.rows.forEach(row => {
        delete row[col.key];
      });
    },
    
    updateColumnKey(column) {
      // In a real app, you'd want to handle key updates more carefully
      column.key = column.name.toLowerCase().replace(/\s+/g, '_');
    },
    
    // Row management
    addRow() {
      const newRow = { _id: Date.now() };
      this.columns.forEach(col => {
        newRow[col.key] = col.type === 'number' ? 0 : '';
      });
      this.rows.push(newRow);
    },
    
    deleteRow(index) {
      const actualIndex = this.filteredRows.indexOf(this.paginatedRows[index]);
      this.rows.splice(actualIndex, 1);
    },
    
    // Editing
    startEditing(rowIndex, colKey, event) {
      const row = this.paginatedRows[rowIndex];
      this.editingCell = {
        rowIndex,
        colKey,
        originalValue: row[colKey],
        value: row[colKey]
      };
      
      this.$nextTick(() => {
        const input = this.$refs.editInput[0];
        if (input) {
          input.focus();
        }
      });
    },
    
    finishEditing() {
      if (this.editingCell) {
        const { rowIndex, colKey, value } = this.editingCell;
        const actualIndex = this.filteredRows.indexOf(this.paginatedRows[rowIndex]);
        this.rows[actualIndex][colKey] = value;
        this.editingCell = null;
      }
    },
    
    cancelEditing() {
      this.editingCell = null;
    },
    
    isEditing(rowIndex, colKey) {
      return this.editingCell && 
             this.editingCell.rowIndex === rowIndex && 
             this.editingCell.colKey === colKey;
    },
    
    getInputType(type) {
      switch (type) {
        case 'number': return 'number';
        case 'date': return 'date';
        default: return 'text';
      }
    },
    
    // Formatting
    formatCell(value, type) {
      if (value === null || value === undefined) return '';
      
      switch (type) {
        case 'number':
          return Number(value).toLocaleString();
        case 'date':
          return new Date(value).toLocaleDateString();
        default:
          return String(value);
      }
    },
    
    // Sorting
    sort(key) {
      if (this.sortKey === key) {
        this.sortOrder = this.sortOrder === 1 ? -1 : 1;
      } else {
        this.sortKey = key;
        this.sortOrder = 1;
      }
    },
    
    // Filtering
    initFilters() {
      this.columns.forEach(col => {
        if (!this.filters.hasOwnProperty(col.key)) {
          this.$set(this.filters, col.key, '');
        }
      });
    },
    
    clearFilters() {
      Object.keys(this.filters).forEach(key => {
        this.filters[key] = '';
      });
    },
    
    // Pagination
    prevPage() {
      if (this.currentPage > 1) {
        this.currentPage--;
      }
    },
    
    nextPage() {
      if (this.currentPage < this.totalPages) {
        this.currentPage++;
      }
    },
    
    // Views
    async saveCurrentView() {
      const viewName = prompt('Enter view name:');
      if (viewName) {
        const view = {
          id: Date.now(),
          name: viewName,
          filters: { ...this.filters },
          sortKey: this.sortKey,
          sortOrder: this.sortOrder,
          columns: [...this.columns]
        };
        
        await this.db.put('views', view);
        this.savedViews.push(view);
      }
    },
    
    loadView() {
      const view = this.savedViews.find(v => v.id == this.currentView);
      if (view) {
        this.filters = { ...view.filters };
        this.sortKey = view.sortKey;
        this.sortOrder = view.sortOrder;
        this.columns = [...view.columns];
      }
    },
    
    async loadSavedViews() {
      this.savedViews = await this.db.getAll('views');
    },
    
    // Import/Export
    importData() {
      this.importText = '';
      this.showImportModal = true;
    },
    
    performImport() {
      try {
        const data = JSON.parse(this.importText);
        if (Array.isArray(data)) {
          this.rows = data.map((row, i) => ({ ...row, _id: Date.now() + i }));
        }
      } catch (e) {
        // Try as CSV
        const lines = this.importText.trim().split('\n');
        if (lines.length > 0) {
          const headers = lines[0].split(',').map(h => h.trim());
          this.columns = headers.map((header, i) => ({
            key: header.toLowerCase().replace(/\s+/g, '_'),
            name: header,
            type: i === 0 ? 'number' : 'text'
          }));
          
          this.rows = lines.slice(1).map((line, i) => {
            const values = line.split(',');
            const row = { _id: Date.now() + i };
            headers.forEach((header, j) => {
              const key = header.toLowerCase().replace(/\s+/g, '_');
              row[key] = values[j] ? values[j].trim() : '';
            });
            return row;
          });
        }
      }
      this.showImportModal = false;
    },
    
    exportData() {
      const dataStr = JSON.stringify(this.rows, null, 2);
      const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
      
      const exportFileDefaultName = 'data.json';
      const linkElement = document.createElement('a');
      linkElement.setAttribute('href', dataUri);
      linkElement.setAttribute('download', exportFileDefaultName);
      linkElement.click();
    },
    
    // Summary calculations
    getSummary(columnKey, type) {
      const values = this.filteredRows
        .map(row => parseFloat(row[columnKey]))
        .filter(val => !isNaN(val));
        
      if (values.length === 0) return 'N/A';
      
      switch (type) {
        case 'sum':
          return values.reduce((a, b) => a + b, 0).toLocaleString();
        case 'avg':
          const avg = values.reduce((a, b) => a + b, 0) / values.length;
          return avg.toFixed(2);
        default:
          return 'N/A';
      }
    },
    
    // Theme
    toggleTheme() {
      this.isDarkMode = !this.isDarkMode;
    }
  }
};
</script>

<style scoped>
.data-table-builder {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  padding: 20px;
  background-color: #f8fafc;
  color: #334155;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
}

.dark {
  background-color: #1e293b;
  color: #cbd5e1;
}

.controls-bar {
  display: flex;
  justify-content: space-between;
  margin-bottom: 20px;
  gap: 10px;
  flex-wrap: wrap;
}

.left-controls, .right-controls {
  display: flex;
  gap: 10px;
  align-items: center;
  flex-wrap: wrap;
}

.btn-primary, .btn-secondary, .btn-text {
  padding: 8px 16px;
  border-radius: 6px;
  border: none;
  cursor: pointer;
  font-weight: 500;
  transition: all 0.2s ease;
}

.btn-primary {
  background-color: #3b82f6;
  color: white;
}

.btn-primary:hover {
  background-color: #2563eb;
  transform: translateY(-2px);
  box-shadow: 0 4px 8px rgba(59, 130, 246, 0.3);
}

.btn-secondary {
  background-color: #e2e8f0;
  color: #334155;
}

.dark .btn-secondary {
  background-color: #334155;
  color: #e2e8f0;
}

.btn-secondary:hover {
  background-color: #cbd5e1;
}

.dark .btn-secondary:hover {
  background-color: #475569;
}

.btn-icon {
  width: 36px;
  height: 36px;
  border-radius: 6px;
  border: none;
  background: transparent;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
}

.btn-icon:hover {
  background-color: #e2e8f0;
}

.dark .btn-icon:hover {
  background-color: #334155;
}

.view-selector {
  padding: 8px 12px;
  border-radius: 6px;
  border: 1px solid #cbd5e1;
  background: white;
  color: #334155;
}

.dark .view-selector {
  background: #1e293b;
  border-color: #475569;
  color: #e2e8f0;
}

.column-config {
  background: white;
  border-radius: 8px;
  padding: 15px;
  margin-bottom: 20px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.05);
}

.dark .column-config {
  background: #334155;
}

.column-item {
  display: flex;
  gap: 10px;
  margin-bottom: 10px;
  align-items: center;
}

.column-name-input, .column-type-select, .formula-input {
  padding: 8px 12px;
  border-radius: 6px;
  border: 1px solid #cbd5e1;
  background: white;
  color: #334155;
}

.dark .column-name-input,
.dark .column-type-select,
.dark .formula-input {
  background: #1e293b;
  border-color: #475569;
  color: #e2e8f0;
}

.remove-column {
  color: #ef4444;
  font-size: 20px;
  width: auto;
  height: auto;
}

.filter-bar {
  display: flex;
  gap: 10px;
  margin-bottom: 20px;
  flex-wrap: wrap;
}

.filter-input {
  flex: 1;
  min-width: 150px;
  padding: 8px 12px;
  border-radius: 6px;
  border: 1px solid #cbd5e1;
  background: white;
  color: #334155;
}

.dark .filter-input {
  background: #1e293b;
  border-color: #475569;
  color: #e2e8f0;
}

.table-container {
  overflow-x: auto;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.05);
  margin-bottom: 20px;
}

.data-table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  background: white;
}

.dark .data-table {
  background: #334155;
}

.data-table th,
.data-table td {
  padding: 12px 15px;
  text-align: left;
  border-bottom: 1px solid #e2e8f0;
}

.dark .data-table th,
.dark .data-table td {
  border-bottom-color: #475569;
}

.data-table th {
  background-color: #f1f5f9;
  font-weight: 600;
  position: sticky;
  top: 0;
}

.dark .data-table th {
  background-color: #475569;
}

.sortable-header {
  cursor: pointer;
  user-select: none;
  transition: background-color 0.2s;
}

.sortable-header:hover {
  background-color: #e2e8f0;
}

.dark .sortable-header:hover {
  background-color: #64748b;
}

.sort-indicator {
  margin-left: 5px;
  opacity: 0.7;
}

.cell {
  position: relative;
  cursor: pointer;
  transition: background-color 0.15s;
}

.cell:hover {
  background-color: #f8fafc;
}

.dark .cell:hover {
  background-color: #475569;
}

.cell-content {
  padding: 8px 0;
}

.cell-editor {
  width: 100%;
  padding: 8px;
  border: 2px solid #3b82f6;
  border-radius: 4px;
  outline: none;
  background: white;
  color: #334155;
}

.dark .cell-editor {
  background: #1e293b;
  color: #e2e8f0;
}

.actions-cell {
  text-align: center;
  width: 60px;
}

.delete-btn {
  color: #ef4444;
  font-size: 20px;
  width: 30px;
  height: 30px;
}

.pagination-controls {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 15px;
  margin-bottom: 20px;
}

.btn-pagination {
  width: 36px;
  height: 36px;
  border-radius: 6px;
  border: 1px solid #cbd5e1;
  background: white;
  cursor: pointer;
  font-weight: 500;
}

.dark .btn-pagination {
  background: #1e293b;
  border-color: #475569;
  color: #e2e8f0;
}

.page-info {
  font-weight: 500;
}

.summary-bar {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
  padding: 15px;
  background: #f1f5f9;
  border-radius: 8px;
  font-size: 14px;
}

.dark .summary-bar {
  background: #475569;
}

.summary-item {
  display: flex;
  gap: 5px;
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal-content {
  background: white;
  border-radius: 8px;
  padding: 25px;
  width: 90%;
  max-width: 600px;
  box-shadow: 0 10px 25px rgba(0,0,0,0.2);
}

.dark .modal-content {
  background: #1e293b;
}

.import-textarea {
  width: 100%;
  height: 200px;
  padding: 15px;
  border-radius: 6px;
  border: 1px solid #cbd5e1;
  margin: 15px 0;
  font-family: monospace;
  background: white;
  color: #334155;
}

.dark .import-textarea {
  background: #0f172a;
  border-color: #475569;
  color: #e2e8f0;
}

.modal-actions {
  display: flex;
  gap: 10px;3
  justify-content: flex-end;
}

/* Transitions */
.row-enter-active, .row-leave-active {
  transition: all 0.3s ease;
}

.row-enter-from, .row-leave-to {
  opacity: 0;
  transform: translateX(30px);
}

.row-move {
  transition: transform 0.3s ease;
}

/* Responsive design */
@media (max-width: 768px) {
  .controls-bar {
    flex-direction: column;
  }
  
  .filter-bar {
    flex-direction: column;
  }
  
  .filter-input {
    min-width: auto;
  }
  
  .summary-bar {
    flex-direction: column;
    gap: 10px;
  }
}
</style>
