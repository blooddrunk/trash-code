<!--CSWID-2026-00S4DE-->
<template>
  <div class="data-table-builder" :class="{ 'dark-theme': isDarkTheme }">
    <!-- Header Controls -->
    <div class="controls-header">
      <h2>Interactive Data Table</h2>
      <div class="control-buttons">
        <button @click="addColumn">Add Column</button>
        <button @click="importData">Import</button>
        <button @click="exportData">Export</button>
        <button @click="toggleTheme">{{ isDarkTheme ? 'Light' : 'Dark' }} Theme</button>
      </div>
    </div>

    <!-- Column Configuration -->
    <div class="column-config">
      <div v-for="(col, index) in columns" :key="col.id" class="column-item">
        <input 
          v-model="col.name" 
          @blur="saveColumnConfig"
          placeholder="Column name"
        />
        <select v-model="col.type" @change="saveColumnConfig">
          <option value="text">Text</option>
          <option value="number">Number</option>
          <option value="date">Date</option>
          <option value="computed">Computed</option>
        </select>
        <input 
          v-if="col.type === 'computed'" 
          v-model="col.formula" 
          @blur="saveColumnConfig"
          placeholder="Formula (e.g., A+B)"
        />
        <button @click="removeColumn(index)">Remove</button>
      </div>
    </div>

    <!-- Filter & Summary Section -->
    <div class="filter-summary-section">
      <div class="filters">
        <input 
          v-for="col in columns" 
          :key="col.id"
          v-model="filters[col.id]"
          :placeholder="`Filter by ${col.name}`"
          @input="applyFilters"
        />
      </div>
      
      <div class="summaries">
        <span v-for="summary in summaries" :key="summary.columnId">
          {{ summary.label }}: {{ summary.value }}
        </span>
      </div>
    </div>

    <!-- Data Table -->
    <div class="table-container">
      <table style="border-collapse: collapse; width: 100%; border: 1px solid #ddd;">
        <thead>
          <tr>
            <th v-for="col in visibleColumns" :key="col.id" @click="sort(col.id)">
              {{ col.name }}
              <span v-if="sortConfig.key === col.id">
                {{ sortConfig.direction === 'asc' ? '↑' : '↓' }}
              </span>
            </th>
            <th style="border: 1px solid #ddd; padding: 8px; text-align: left; background-color: #f5f5f5;">Actions</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, rowIndex) in paginatedRows" :key="rowIndex" class="table-row">
            <td v-for="col in visibleColumns" :key="col.id" @dblclick="editCell(rowIndex, col.id)">
              <input 
                v-if="editingCell.row === rowIndex && editingCell.col === col.id"
                v-model="localData[rowIndex][col.id]"
                @blur="finishEditing"
                @keyup.enter="finishEditing"
                @keyup.esc="cancelEditing"
                :class="{ error: !isValid(localData[rowIndex][col.id], col.type) }"
              />
              <span v-else>{{ formatValue(row[col.id], col) }}</span>
            </td>
            <td style="border: 1px solid #ddd; padding: 8px; text-align: left;">
              <button @click="deleteRow(rowIndex)" class="delete-btn">×</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Pagination -->
    <div class="pagination-controls">
      <button @click="prevPage" :disabled="currentPage === 1">Previous</button>
      <span>Page {{ currentPage }} of {{ totalPages }}</span>
      <button @click="nextPage" :disabled="currentPage === totalPages">Next</button>
      <select v-model="rowsPerPage">
        <option value="5">5 rows</option>
        <option value="10">10 rows</option>
        <option value="20">20 rows</option>
      </select>
    </div>

    <!-- Saved Views -->
    <div class="saved-views">
      <h3>Saved Views</h3>
      <div class="view-list">
        <div v-for="view in savedViews" :key="view.id" class="view-item">
          <span @click="loadView(view)">{{ view.name }}</span>
          <button @click="deleteView(view.id)">Delete</button>
        </div>
      </div>
      <div class="save-view-form">
        <input v-model="newViewName" placeholder="View name" />
        <button @click="saveCurrentView">Save Current View</button>
      </div>
    </div>
  </div>
</template>

<script>
import { nextTick } from 'vue';

export default {
  name: 'DataTableBuilder',
  data() {
    return {
      // Core data
      columns: [
        { id: 'id', name: 'ID', type: 'number' },
        { id: 'name', name: 'Name', type: 'text' }
      ],
      data: [
        { id: 1, name: 'John Doe' },
        { id: 2, name: 'Jane Smith' }
      ],
      localData: [],
      
      // UI state
      isDarkTheme: false,
      editingCell: { row: null, col: null },
      originalValue: '',
      
      // Sorting
      sortConfig: { key: '', direction: 'asc' },
      
      // Filtering
      filters: {},
      
      // Pagination
      currentPage: 1,
      rowsPerPage: 10,
      
      // Saved views
      savedViews: [],
      newViewName: '',
      
      // Computed values
      summaries: []
    };
  },
  
  computed: {
    visibleColumns() {
      return this.columns.filter(col => col.type !== 'computed' || col.formula);
    },
    
    filteredSortedData() {
      let result = [...this.localData];
      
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
      if (this.sortConfig.key) {
        result.sort((a, b) => {
          const aValue = a[this.sortConfig.key];
          const bValue = b[this.sortConfig.key];
          
          if (aValue < bValue) return this.sortConfig.direction === 'asc' ? -1 : 1;
          if (aValue > bValue) return this.sortConfig.direction === 'asc' ? 1 : -1;
          return 0;
        });
      }
      
      return result;
    },
    
    paginatedRows() {
      const start = (this.currentPage - 1) * this.rowsPerPage;
      return this.filteredSortedData.slice(start, start + this.rowsPerPage);
    },
    
    totalPages() {
      return Math.ceil(this.filteredSortedData.length / this.rowsPerPage);
    }
  },
  
  async created() {
    await this.initIndexedDB();
    this.localData = JSON.parse(JSON.stringify(this.data));
    this.calculateSummaries();
    this.loadSavedViews();
    window.addEventListener('keydown', this.handleKeyDown);
  },
  
  beforeUnmount() {
    window.removeEventListener('keydown', this.handleKeyDown);
  },
  
  methods: {
    // Column Management
    addColumn() {
      const newCol = {
        id: `col_${Date.now()}`,
        name: `Column ${this.columns.length + 1}`,
        type: 'text'
      };
      this.columns.push(newCol);
      this.saveColumnConfig();
      
      // Add new field to all rows
      this.localData.forEach(row => {
        this.$set(row, newCol.id, '');
      });
    },
    
    removeColumn(index) {
      const colId = this.columns[index].id;
      this.columns.splice(index, 1);
      this.saveColumnConfig();
      
      // Remove field from all rows
      this.localData.forEach(row => {
        this.$delete(row, colId);
      });
    },
    
    saveColumnConfig() {
      localStorage.setItem('dataTableColumns', JSON.stringify(this.columns));
    },
    
    // Data Import/Export
    importData() {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.csv,.json';
      input.onchange = e => {
        const file = e.target.files[0];
        const reader = new FileReader();
        
        reader.onload = event => {
          try {
            if (file.name.endsWith('.json')) {
              this.localData = JSON.parse(event.target.result);
            } else {
              // Simple CSV parsing (in real app, use a library like PapaParse)
              const lines = event.target.result.split('\n');
              const headers = lines[0].split(',');
              
              this.localData = lines.slice(1).map(line => {
                const values = line.split(',');
                const obj = {};
                headers.forEach((header, i) => {
                  obj[header.trim()] = values[i]?.trim() || '';
                });
                return obj;
              });
            }
            this.saveToIndexedDB();
          } catch (error) {
            console.error('Error importing data:', error);
          }
        };
        
        reader.readAsText(file);
      };
      input.click();
    },
    
    exportData() {
      const dataStr = JSON.stringify(this.localData, null, 2);
      const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
      
      const exportFileDefaultName = 'data.json';
      const linkElement = document.createElement('a');
      linkElement.setAttribute('href', dataUri);
      linkElement.setAttribute('download', exportFileDefaultName);
      linkElement.click();
    },
    
    // Cell Editing
    editCell(rowIndex, colId) {
      this.editingCell = { row: rowIndex, col: colId };
      this.originalValue = this.localData[rowIndex][colId];
      nextTick(() => {
        const input = document.querySelector('input:focus');
        if (input) input.select();
      });
    },
    
    finishEditing() {
      const { row, col } = this.editingCell;
      const newValue = this.localData[row][col];
      const column = this.columns.find(c => c.id === col);
      
      if (this.isValid(newValue, column.type)) {
        this.editingCell = { row: null, col: null };
        this.calculateComputedColumns();
        this.calculateSummaries();
        this.saveToIndexedDB();
      }
    },
    
    cancelEditing() {
      this.localData[this.editingCell.row][this.editingCell.col] = this.originalValue;
      this.editingCell = { row: null, col: null };
    },
    
    isValid(value, type) {
      if (type === 'number') {
        return !isNaN(parseFloat(value)) && isFinite(value);
      }
      return true;
    },
    
    // Computed Columns
    calculateComputedColumns() {
      const computedCols = this.columns.filter(col => col.type === 'computed' && col.formula);
      
      this.localData.forEach(row => {
        computedCols.forEach(col => {
          try {
            // Simple formula evaluation (in production, use a safer expression evaluator)
            let formula = col.formula;
            this.columns.forEach(sourceCol => {
              if (sourceCol.type === 'number') {
                const regex = new RegExp(`\\b${sourceCol.name.replace(/\s+/g, '')}\\b`, 'gi');
                formula = formula.replace(regex, `row['${sourceCol.id}']`);
              }
            });
            
            // Evaluate formula (WARNING: not safe for user input in production)
            const result = new Function('row', `return ${formula}`)(row);
            row[col.id] = isNaN(result) ? '' : result;
          } catch (e) {
            row[col.id] = 'Error';
          }
        });
      });
    },
    
    formatValue(value, column) {
      if (column.type === 'number' && !isNaN(value)) {
        return parseFloat(value).toFixed(2);
      }
      return value;
    },
    
    // Sorting
    sort(key) {
      if (this.sortConfig.key === key) {
        this.sortConfig.direction = this.sortConfig.direction === 'asc' ? 'desc' : 'asc';
      } else {
        this.sortConfig.key = key;
        this.sortConfig.direction = 'asc';
      }
    },
    
    // Filtering
    applyFilters() {
      this.currentPage = 1; // Reset to first page when filtering
    },
    
    // Pagination
    prevPage() {
      if (this.currentPage > 1) this.currentPage--;
    },
    
    nextPage() {
      if (this.currentPage < this.totalPages) this.currentPage++;
    },
    
    // Row Management
    deleteRow(index) {
      const actualIndex = (this.currentPage - 1) * this.rowsPerPage + index;
      this.localData.splice(actualIndex, 1);
      this.saveToIndexedDB();
      this.calculateSummaries();
    },
    
    // Summaries
    calculateSummaries() {
      const numberCols = this.columns.filter(col => col.type === 'number');
      this.summaries = numberCols.map(col => {
        const values = this.localData
          .map(row => parseFloat(row[col.id]))
          .filter(val => !isNaN(val));
        
        const sum = values.reduce((a, b) => a + b, 0);
        const avg = values.length ? sum / values.length : 0;
        
        return {
          columnId: col.id,
          label: `${col.name} (Σ:${sum.toFixed(2)}, Avg:${avg.toFixed(2)})`,
          value: sum
        };
      });
    },
    
    // Saved Views
    saveCurrentView() {
      if (!this.newViewName) return;
      
      const view = {
        id: Date.now(),
        name: this.newViewName,
        filters: { ...this.filters },
        sort: { ...this.sortConfig },
        page: this.currentPage
      };
      
      this.savedViews.push(view);
      this.saveViewsToStorage();
      this.newViewName = '';
    },
    
    loadView(view) {
      this.filters = { ...view.filters };
      this.sortConfig = { ...view.sort };
      this.currentPage = view.page || 1;
      this.applyFilters();
    },
    
    deleteView(id) {
      this.savedViews = this.savedViews.filter(view => view.id !== id);
      this.saveViewsToStorage();
    },
    
    loadSavedViews() {
      const views = localStorage.getItem('dataTableView');
      if (views) {
        this.savedViews = JSON.parse(views);
      }
    },
    
    saveViewsToStorage() {
      localStorage.setItem('dataTableView', JSON.stringify(this.savedViews));
    },
    
    // Theme
    toggleTheme() {
      this.isDarkTheme = !this.isDarkTheme;
      localStorage.setItem('dataTableTheme', this.isDarkTheme ? 'dark' : 'light');
    },
    
    // Keyboard Navigation
    handleKeyDown(event) {
      // Add row with Ctrl+Insert
      if (event.ctrlKey && event.key === 'Insert') {
        event.preventDefault();
        this.addRow();
      }
      
      // Navigate with arrow keys while editing
      if (this.editingCell.row !== null) {
        switch (event.key) {
          case 'Tab':
            event.preventDefault();
            this.navigateCells(event.shiftKey ? -1 : 1);
            break;
          case 'Enter':
            if (!event.ctrlKey) {
              event.preventDefault();
              this.finishEditing();
            }
            break;
        }
      }
    },
    
    navigateCells(direction) {
      // Simplified cell navigation logic
      this.finishEditing();
      // In a full implementation, you would calculate the next cell based on direction
    },
    
    addRow() {
      const newRow = {};
      this.columns.forEach(col => {
        newRow[col.id] = col.type === 'number' ? 0 : '';
      });
      this.localData.push(newRow);
      this.saveToIndexedDB();
    },
    
    // IndexedDB Integration
    async initIndexedDB() {
      // In a real implementation, initialize IndexedDB here
      // This is a simplified version
      const savedData = localStorage.getItem('dataTableData');
      if (savedData) {
        this.localData = JSON.parse(savedData);
      }
    },
    
    async saveToIndexedDB() {
      // Save to localStorage as a simple persistence mechanism
      localStorage.setItem('dataTableData', JSON.stringify(this.localData));
    }
  },
  
  watch: {
    localData: {
      handler() {
        this.calculateComputedColumns();
        this.calculateSummaries();
      },
      deep: true
    },
    
    columns: {
      handler() {
        this.saveColumnConfig();
      },
      deep: true
    }
  }
};
</script>

<style scoped>
.data-table-builder {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
  padding: 20px;
  background-color: #f8f9fa;
  border-radius: 8px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

.dark-theme {
  background-color: #2d3748;
  color: #e2e8f0;
}

.controls-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  flex-wrap: wrap;
  gap: 10px;
}

.control-buttons {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.control-buttons button,
.column-item button,
.delete-btn,
.pagination-controls button,
.save-view-form button {
  padding: 8px 16px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-weight: 500;
  transition: all 0.2s ease;
  background-color: #4a5568;
  color: white;
}

.dark-theme .control-buttons button,
.dark-theme .column-item button,
.dark-theme .delete-btn,
.dark-theme .pagination-controls button,
.dark-theme .save-view-form button {
  background-color: #4a5568;
}

.control-buttons button:hover,
.column-item button:hover,
.delete-btn:hover,
.pagination-controls button:hover,
.save-view-form button:hover {
  opacity: 0.9;
  transform: translateY(-2px);
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
}

.column-config {
  display: flex;
  flex-wrap: wrap;
  gap: 15px;
  margin-bottom: 20px;
  padding: 15px;
  background: rgba(0, 0, 0, 0.03);
  border-radius: 6px;
}

.dark-theme .column-config {
  background: rgba(255, 255, 255, 0.05);
}

.column-item {
  display: flex;
  gap: 10px;
  align-items: center;
  padding: 10px;
  background: white;
  border-radius: 4px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.dark-theme .column-item {
  background: #4a5568;
}

.column-item input,
.column-item select {
  padding: 6px 12px;
  border: 1px solid #cbd5e0;
  border-radius: 4px;
  font-size: 14px;
}

.dark-theme .column-item input,
.dark-theme .column-item select {
  background: #2d3748;
  border-color: #4a5568;
  color: #e2e8f0;
}

.filter-summary-section {
  display: flex;
  justify-content: space-between;
  margin-bottom: 20px;
  flex-wrap: wrap;
  gap: 20px;
}

.filters {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.filters input {
  padding: 8px 12px;
  border: 1px solid #cbd5e0;
  border-radius: 4px;
  min-width: 150px;
}

.dark-theme .filters input {
  background: #2d3748;
  border-color: #4a5568;
  color: #e2e8f0;
}

.summaries {
  display: flex;
  gap: 15px;
  font-weight: 500;
  color: #4a5568;
}

.dark-theme .summaries {
  color: #a0aec0;
}

.table-container {
  overflow-x: auto;
  margin-bottom: 20px;
  border-radius: 6px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  background: white;
}

.dark-theme table {
  background: #2d3748;
}

th {
  background-color: #edf2f7;
  padding: 12px 15px;
  text-align: left;
  font-weight: 600;
  cursor: pointer;
  user-select: none;
  position: relative;
  transition: background-color 0.2s;
}

.dark-theme th {
  background-color: #4a5568;
}

th:hover {
  background-color: #e2e8f0;
}

.dark-theme th:hover {
  background-color: #718096;
}

th::after {
  content: '↕';
  position: absolute;
  right: 10px;
  opacity: 0.3;
}

th:hover::after {
  opacity: 0.8;
}

td {
  padding: 12px 15px;
  border-top: 1px solid #edf2f7;
}

.dark-theme td {
  border-top: 1px solid #4a5568;
}

.table-row {
  transition: background-color 0.2s;
}

.table-row:hover {
  background-color: #f7fafc;
}

.dark-theme .table-row:hover {
  background-color: #4a5568;
}

.table-row input {
  width: 100%;
  padding: 6px 8px;
  border: 1px solid #cbd5e0;
  border-radius: 4px;
  font-size: inherit;
}

.dark-theme .table-row input {
  background: #2d3748;
  border-color: #4a5568;
  color: #e2e8f0;
}

.table-row input.error {
  border-color: #e53e3e;
  box-shadow: 0 0 0 1px #e53e3e;
}

.delete-btn {
  background: #e53e3e;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  font-size: 18px;
  line-height: 1;
}

.pagination-controls {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  flex-wrap: wrap;
  gap: 10px;
}

.pagination-controls select {
  padding: 8px 12px;
  border: 1px solid #cbd5e0;
  border-radius: 4px;
}

.dark-theme .pagination-controls select {
  background: #2d3748;
  border-color: #4a5568;
  color: #e2e8f0;
}

.saved-views {
  margin-top: 30px;
}

.view-list {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin: 10px 0;
}

.view-item {
  display: flex;
  align-items: center;
  gap: 5px;
  padding: 8px 12px;
  background: white;
  border-radius: 4px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
}

.dark-theme .view-item {
  background: #4a5568;
}

.view-item span {
  cursor: pointer;
  color: #3182ce;
  text-decoration: underline;
}

.dark-theme .view-item span {
  color: #63b3ed;
}

.save-view-form {
  display: flex;
  gap: 10px;
  align-items: center;
  margin-top: 15px;
  flex-wrap: wrap;
}

.save-view-form input {
  padding: 8px 12px;
  border: 1px solid #cbd5e0;
  border-radius: 4px;
  flex: 1;
  min-width: 200px;
}

.dark-theme .save-view-form input {
  background: #2d3748;
  border-color: #4a5568;
  color: #e2e8f0;
}

/* Animations */
.table-row-enter-active,
.table-row-leave-active {
  transition: all 0.3s ease;
}

.table-row-enter-from,
.table-row-leave-to {
  opacity: 0;
  transform: translateX(30px);
}

.table-row-move {
  transition: transform 0.3s;
}
</style>
