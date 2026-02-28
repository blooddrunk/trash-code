<template>
  <div class="kanban-app">
    <!-- Header -->
    <header class="app-header">
      <h1>Local-First Kanban</h1>
      <div class="board-controls">
        <select v-model="currentBoardId" @change="switchBoard">
          <option v-for="board in boards" :key="board.id" :value="board.id">
            {{ board.title }}
          </option>
        </select>
        <button @click="createNewBoard" class="btn-primary">New Board</button>
        <button @click="exportBoard" class="btn-secondary">Export</button>
        <input type="file" ref="importInput" @change="importBoard" accept=".json" style="display: none;">
        <button @click="$refs.importInput.click()" class="btn-secondary">Import</button>
      </div>
    </header>

    <!-- Main Content -->
    <main class="main-content">
      <!-- Sidebar Filters -->
      <aside class="sidebar">
        <div class="filter-section">
          <h3>Filters</h3>
          <input 
            v-model="searchKeyword" 
            placeholder="Search cards..." 
            class="search-input"
          />
          
          <div class="filter-group">
            <h4>Labels</h4>
            <div 
              v-for="label in allLabels" 
              :key="label.id"
              class="label-filter"
              :class="{ active: activeLabels.includes(label.id) }"
              @click="toggleLabelFilter(label.id)"
            >
              <span class="label-color" :style="{ backgroundColor: label.color }"></span>
              {{ label.text }}
            </div>
          </div>
          
          <div class="filter-group">
            <h4>Due Dates</h4>
            <label><input type="checkbox" v-model="showOverdue"> Overdue</label>
            <label><input type="checkbox" v-model="showDueToday"> Due Today</label>
            <label><input type="checkbox" v-model="showUpcoming"> Upcoming</label>
          </div>
        </div>
        
        <div class="activity-history">
          <h3>Recent Activity</h3>
          <ul>
            <li v-for="activity in recentActivities.slice(0, 5)" :key="activity.id">
              {{ activity.description }}
              <span class="timestamp">{{ formatTime(activity.timestamp) }}</span>
            </li>
          </ul>
        </div>
      </aside>

      <!-- Board Area -->
      <section class="board-area">
        <div class="columns-container">
          <draggable 
            v-model="currentColumns" 
            group="columns"
            item-key="id"
            class="columns-wrapper"
            @end="onColumnDragEnd"
          >
            <template #item="{ element: column }">
              <div class="column" :key="column.id">
                <div class="column-header">
                  <h2>{{ column.title }}</h2>
                  <div class="column-actions">
                    <button @click="editColumn(column)" class="icon-btn">✏️</button>
                    <button @click="deleteColumn(column)" class="icon-btn">🗑️</button>
                  </div>
                </div>
                
                <draggable 
                  v-model="filteredCards[column.id]" 
                  group="cards"
                  item-key="id"
                  class="cards-list"
                  :animation="200"
                  @end="onCardDragEnd"
                >
                  <template #item="{ element: card }">
                    <div 
                      class="card"
                      :class="{ selected: selectedCard?.id === card.id }"
                      @click="openCardDetails(card)"
                    >
                      <div class="card-header">
                        <h3>{{ card.title }}</h3>
                        <div class="card-labels">
                          <span 
                            v-for="labelId in card.labels" 
                            :key="labelId"
                            class="card-label"
                            :style="{ backgroundColor: getLabelColor(labelId) }"
                          ></span>
                        </div>
                      </div>
                      <p v-if="card.description" class="card-description">{{ truncate(card.description, 100) }}</p>
                      <div class="card-footer">
                        <span v-if="card.dueDate" class="due-date" :class="getDueDateClass(card.dueDate)">
                          📅 {{ formatDate(card.dueDate) }}
                        </span>
                        <div class="card-checklist" v-if="card.checklist && card.checklist.length">
                          <span>✅ {{ getCompletedCheckItems(card.checklist) }}/{{ card.checklist.length }}</span>
                        </div>
                      </div>
                    </div>
                  </template>
                </draggable>
                
                <button @click="addCard(column.id)" class="add-card-btn">+ Add Card</button>
              </div>
            </template>
          </draggable>
          
          <div class="add-column">
            <button @click="addColumn" class="add-column-btn">+ Add Column</button>
          </div>
        </div>
      </section>
    </main>

    <!-- Card Details Modal -->
    <div v-if="selectedCard" class="modal-overlay" @click.self="closeCardDetails">
      <div class="card-details-modal">
        <div class="modal-header">
          <h2>{{ selectedCard.title }}</h2>
          <button @click="closeCardDetails" class="close-btn">×</button>
        </div>
        
        <div class="modal-content">
          <div class="card-field">
            <label>Description</label>
            <textarea 
              v-model="selectedCard.description" 
              placeholder="Add description..."
              @blur="updateCard"
            ></textarea>
          </div>
          
          <div class="card-field">
            <label>Labels</label>
            <div class="labels-selector">
              <div 
                v-for="label in allLabels" 
                :key="label.id"
                class="label-option"
                :class="{ selected: selectedCard.labels.includes(label.id) }"
                @click="toggleCardLabel(label.id)"
              >
                <span class="label-color" :style="{ backgroundColor: label.color }"></span>
                {{ label.text }}
              </div>
            </div>
          </div>
          
          <div class="card-field">
            <label>Due Date</label>
            <input 
              type="date" 
              v-model="selectedCard.dueDate"
              @change="updateCard"
            />
          </div>
          
          <div class="card-field">
            <label>Checklist</label>
            <div class="checklist-items">
              <div 
                v-for="(item, index) in selectedCard.checklist" 
                :key="index"
                class="checklist-item"
              >
                <input 
                  type="checkbox" 
                  v-model="item.completed"
                  @change="updateCard"
                />
                <input 
                  v-model="item.text"
                  @blur="updateCard"
                  class="checklist-text"
                />
                <button @click="removeChecklistItem(index)" class="icon-btn">🗑️</button>
              </div>
              <button @click="addChecklistItem" class="add-checklist-btn">+ Add Item</button>
            </div>
          </div>
          
          <div class="card-field">
            <label>Activity History</label>
            <ul class="activity-list">
              <li v-for="activity in getCardActivities(selectedCard.id)" :key="activity.id">
                {{ activity.description }}
                <span class="timestamp">{{ formatTime(activity.timestamp) }}</span>
              </li>
            </ul>
          </div>
        </div>
        
        <div class="modal-footer">
          <button @click="archiveCard" class="btn-danger">Archive Card</button>
          <button @click="closeCardDetails" class="btn-primary">Done</button>
        </div>
      </div>
    </div>

    <!-- Column Editor Modal -->
    <div v-if="editingColumn" class="modal-overlay" @click.self="closeColumnEditor">
      <div class="modal">
        <h2>Edit Column</h2>
        <input v-model="editingColumn.title" placeholder="Column title" />
        <div class="modal-actions">
          <button @click="saveColumn" class="btn-primary">Save</button>
          <button @click="closeColumnEditor" class="btn-secondary">Cancel</button>
        </div>
      </div>
    </div>

    <!-- Undo/Redo Controls -->
    <div class="history-controls">
      <button 
        @click="undo" 
        :disabled="!canUndo" 
        class="btn-icon"
        title="Undo (Ctrl+Z)"
      >
        ↶
      </button>
      <button 
        @click="redo" 
        :disabled="!canRedo" 
        class="btn-icon"
        title="Redo (Ctrl+Y)"
      >
        ↷
      </button>
    </div>
  </div>
</template>

<script>
import { defineComponent, ref, reactive, computed, onMounted, watch } from 'vue'
import { VueDraggableNext as draggable } from 'vue-draggable-next'
import { uid } from 'uid'

// Mock data for initial state
const INITIAL_BOARDS = [
  {
    id: 'board-1',
    title: 'Project Alpha',
    columns: [
      { id: 'col-1', title: 'To Do', boardId: 'board-1' },
      { id: 'col-2', title: 'In Progress', boardId: 'board-1' },
      { id: 'col-3', title: 'Review', boardId: 'board-1' },
      { id: 'col-4', title: 'Done', boardId: 'board-1' }
    ],
    cards: [
      {
        id: 'card-1',
        columnId: 'col-1',
        title: 'Research competitors',
        description: 'Analyze competitor products and features',
        labels: ['label-1'],
        dueDate: '2023-12-15',
        checklist: [
          { id: 'check-1', text: 'Identify main competitors', completed: true },
          { id: 'check-2', text: 'List key features', completed: false }
        ]
      },
      {
        id: 'card-2',
        columnId: 'col-1',
        title: 'Create wireframes',
        description: 'Design initial UI wireframes for dashboard',
        labels: ['label-2', 'label-3'],
        dueDate: '2023-12-20',
        checklist: []
      }
    ]
  }
]

const LABELS = [
  { id: 'label-1', text: 'Urgent', color: '#e74c3c' },
  { id: 'label-2', text: 'Feature', color: '#3498db' },
  { id: 'label-3', text: 'Bug', color: '#f39c12' },
  { id: 'label-4', text: 'Documentation', color: '#9b59b6' }
]

export default defineComponent({
  name: 'KanbanBoard',
  components: {
    draggable
  },
  setup() {
    // State management
    const boards = ref([...INITIAL_BOARDS])
    const currentBoardId = ref('board-1')
    const editingColumn = ref(null)
    const selectedCard = ref(null)
    const searchKeyword = ref('')
    const activeLabels = ref([])
    const showOverdue = ref(false)
    const showDueToday = ref(false)
    const showUpcoming = ref(false)
    
    // History state for time travel
    const history = reactive({
      states: [JSON.parse(JSON.stringify(boards.value))],
      currentIndex: 0
    })
    
    // Activity log
    const activities = ref([])

    // Computed properties
    const currentBoard = computed(() => {
      return boards.value.find(board => board.id === currentBoardId.value) || boards.value[0]
    })

    const currentColumns = computed({
      get: () => currentBoard.value.columns,
      set: (value) => {
        const boardIndex = boards.value.findIndex(b => b.id === currentBoardId.value)
        if (boardIndex !== -1) {
          boards.value[boardIndex].columns = value
          saveState()
        }
      }
    })

    const allLabels = computed(() => LABELS)

    const filteredCards = computed(() => {
      const result = {}
      currentBoard.value.columns.forEach(column => {
        result[column.id] = currentBoard.value.cards
          .filter(card => card.columnId === column.id)
          .filter(card => {
            // Keyword filter
            if (searchKeyword.value && 
                !card.title.toLowerCase().includes(searchKeyword.value.toLowerCase()) &&
                !card.description?.toLowerCase().includes(searchKeyword.value.toLowerCase())) {
              return false
            }
            
            // Label filter
            if (activeLabels.value.length > 0 && 
                !activeLabels.value.some(labelId => card.labels.includes(labelId))) {
              return false
            }
            
            // Due date filters
            if (showOverdue.value || showDueToday.value || showUpcoming.value) {
              if (!card.dueDate) return false
              
              const dueDate = new Date(card.dueDate)
              const today = new Date()
              today.setHours(0, 0, 0, 0)
              
              const isOverdue = dueDate < today
              const isToday = dueDate.toDateString() === today.toDateString()
              const isUpcoming = dueDate > today
              
              if (showOverdue.value && isOverdue) return true
              if (showDueToday.value && isToday) return true
              if (showUpcoming.value && isUpcoming) return true
              
              return false
            }
            
            return true
          })
      })
      return result
    })

    const recentActivities = computed(() => {
      return [...activities.value].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    })

    const canUndo = computed(() => history.currentIndex > 0)
    const canRedo = computed(() => history.currentIndex < history.states.length - 1)

    // Methods
    const saveState = () => {
      // Save to localStorage
      localStorage.setItem('kanban-boards', JSON.stringify(boards.value))
      
      // Add to history for time travel
      const newState = JSON.parse(JSON.stringify(boards.value))
      history.states.splice(history.currentIndex + 1)
      history.states.push(newState)
      history.currentIndex = history.states.length - 1
      
      // Limit history size
      if (history.states.length > 50) {
        history.states.shift()
        history.currentIndex--
      }
    }

    const addActivity = (description) => {
      activities.value.push({
        id: uid(),
        description,
        timestamp: new Date().toISOString()
      })
    }

    const switchBoard = () => {
      // Board switching handled by v-model
    }

    const createNewBoard = () => {
      const newBoard = {
        id: `board-${uid()}`,
        title: `Board ${boards.value.length + 1}`,
        columns: [
          { id: `col-${uid()}`, title: 'To Do', boardId: `board-${uid()}` },
          { id: `col-${uid()}`, title: 'In Progress', boardId: `board-${uid()}` },
          { id: `col-${uid()}`, title: 'Done', boardId: `board-${uid()}` }
        ],
        cards: []
      }
      boards.value.push(newBoard)
      currentBoardId.value = newBoard.id
      saveState()
      addActivity(`Created new board: ${newBoard.title}`)
    }

    const addColumn = () => {
      const newColumn = {
        id: `col-${uid()}`,
        title: 'New Column',
        boardId: currentBoardId.value
      }
      const boardIndex = boards.value.findIndex(b => b.id === currentBoardId.value)
      boards.value[boardIndex].columns.push(newColumn)
      saveState()
      addActivity(`Added column: ${newColumn.title}`)
    }

    const editColumn = (column) => {
      editingColumn.value = { ...column }
    }

    const saveColumn = () => {
      const boardIndex = boards.value.findIndex(b => b.id === currentBoardId.value)
      const columnIndex = boards.value[boardIndex].columns.findIndex(c => c.id === editingColumn.value.id)
      if (columnIndex !== -1) {
        boards.value[boardIndex].columns[columnIndex] = { ...editingColumn.value }
        saveState()
        addActivity(`Updated column: ${editingColumn.value.title}`)
      }
      editingColumn.value = null
    }

    const closeColumnEditor = () => {
      editingColumn.value = null
    }

    const deleteColumn = (column) => {
      if (confirm(`Delete column "${column.title}"? This will also delete all cards in it.`)) {
        const boardIndex = boards.value.findIndex(b => b.id === currentBoardId.value)
        boards.value[boardIndex].columns = boards.value[boardIndex].columns.filter(c => c.id !== column.id)
        boards.value[boardIndex].cards = boards.value[boardIndex].cards.filter(c => c.columnId !== column.id)
        saveState()
        addActivity(`Deleted column: ${column.title}`)
      }
    }

    const addCard = (columnId) => {
      const newCard = {
        id: `card-${uid()}`,
        columnId,
        title: 'New Card',
        description: '',
        labels: [],
        dueDate: null,
        checklist: []
      }
      const boardIndex = boards.value.findIndex(b => b.id === currentBoardId.value)
      boards.value[boardIndex].cards.push(newCard)
      saveState()
      addActivity(`Added card: ${newCard.title}`)
    }

    const openCardDetails = (card) => {
      selectedCard.value = { ...card }
    }

    const closeCardDetails = () => {
      if (selectedCard.value) {
        updateCard()
      }
      selectedCard.value = null
    }

    const updateCard = () => {
      if (!selectedCard.value) return
      
      const boardIndex = boards.value.findIndex(b => b.id === currentBoardId.value)
      const cardIndex = boards.value[boardIndex].cards.findIndex(c => c.id === selectedCard.value.id)
      if (cardIndex !== -1) {
        boards.value[boardIndex].cards[cardIndex] = { ...selectedCard.value }
        saveState()
        addActivity(`Updated card: ${selectedCard.value.title}`)
      }
    }

    const archiveCard = () => {
      if (!selectedCard.value) return
      
      const boardIndex = boards.value.findIndex(b => b.id === currentBoardId.value)
      boards.value[boardIndex].cards = boards.value[boardIndex].cards.filter(c => c.id !== selectedCard.value.id)
      saveState()
      addActivity(`Archived card: ${selectedCard.value.title}`)
      selectedCard.value = null
    }

    const toggleCardLabel = (labelId) => {
      if (!selectedCard.value) return
      
      const labels = selectedCard.value.labels
      const index = labels.indexOf(labelId)
      if (index > -1) {
        labels.splice(index, 1)
      } else {
        labels.push(labelId)
      }
    }

    const addChecklistItem = () => {
      if (!selectedCard.value) return
      
      selectedCard.value.checklist.push({
        id: `check-${uid()}`,
        text: '',
        completed: false
      })
    }

    const removeChecklistItem = (index) => {
      if (!selectedCard.value) return
      selectedCard.value.checklist.splice(index, 1)
    }

    const getLabelColor = (labelId) => {
      const label = LABELS.find(l => l.id === labelId)
      return label ? label.color : '#ccc'
    }

    const getCompletedCheckItems = (checklist) => {
      return checklist.filter(item => item.completed).length
    }

    const getCardActivities = (cardId) => {
      return activities.value.filter(activity => 
        activity.description.includes(cardId) || 
        activity.description.includes(selectedCard.value?.title)
      )
    }

    const formatDate = (dateString) => {
      if (!dateString) return ''
      const options = { year: 'numeric', month: 'short', day: 'numeric' }
      return new Date(dateString).toLocaleDateString(undefined, options)
    }

    const formatTime = (timestamp) => {
      return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }

    const getDueDateClass = (dateString) => {
      const dueDate = new Date(dateString)
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      
      if (dueDate < today) return 'overdue'
      if (dueDate.toDateString() === today.toDateString()) return 'due-today'
      return 'upcoming'
    }

    const truncate = (str, length) => {
      if (!str) return ''
      return str.length > length ? str.substring(0, length) + '...' : str
    }

    const onColumnDragEnd = () => {
      saveState()
      addActivity('Reordered columns')
    }

    const onCardDragEnd = (event) => {
      const { to, from, item } = event
      const cardId = item.dataset.id
      const newColumnId = to.parentElement.dataset.id
      
      // Update card's columnId
      const boardIndex = boards.value.findIndex(b => b.id === currentBoardId.value)
      const cardIndex = boards.value[boardIndex].cards.findIndex(c => c.id === cardId)
      if (cardIndex !== -1) {
        boards.value[boardIndex].cards[cardIndex].columnId = newColumnId
        saveState()
        const cardTitle = boards.value[boardIndex].cards[cardIndex].title
        addActivity(`Moved card "${cardTitle}" to another column`)
      }
    }

    const toggleLabelFilter = (labelId) => {
      const index = activeLabels.value.indexOf(labelId)
      if (index > -1) {
        activeLabels.value.splice(index, 1)
      } else {
        activeLabels.value.push(labelId)
      }
    }

    const exportBoard = () => {
      const board = currentBoard.value
      const dataStr = JSON.stringify(board, null, 2)
      const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr)
      
      const exportFileDefaultName = `${board.title.replace(/\s+/g, '_')}_export.json`
      
      const linkElement = document.createElement('a')
      linkElement.setAttribute('href', dataUri)
      linkElement.setAttribute('download', exportFileDefaultName)
      linkElement.click()
      addActivity(`Exported board: ${board.title}`)
    }

    const importBoard = (event) => {
      const file = event.target.files[0]
      if (!file) return
      
      const reader = new FileReader()
      reader.onload = (e) => {
        try {
          const importedBoard = JSON.parse(e.target.result)
          importedBoard.id = `board-${uid()}`
          boards.value.push(importedBoard)
          currentBoardId.value = importedBoard.id
          saveState()
          addActivity(`Imported board: ${importedBoard.title}`)
        } catch (error) {
          console.error('Error importing board:', error)
          alert('Invalid file format')
        }
      }
      reader.readAsText(file)
    }

    const undo = () => {
      if (canUndo.value) {
        history.currentIndex--
        boards.value = JSON.parse(JSON.stringify(history.states[history.currentIndex]))
        addActivity('Performed undo action')
      }
    }

    const redo = () => {
      if (canRedo.value) {
        history.currentIndex++
        boards.value = JSON.parse(JSON.stringify(history.states[history.currentIndex]))
        addActivity('Performed redo action')
      }
    }

    // Keyboard shortcuts
    const handleKeyDown = (event) => {
      // Ctrl+Z for undo
      if (event.ctrlKey && event.key === 'z' && !event.shiftKey) {
        event.preventDefault()
        undo()
      }
      // Ctrl+Y or Ctrl+Shift+Z for redo
      if ((event.ctrlKey && event.key === 'y') || (event.ctrlKey && event.shiftKey && event.key === 'Z')) {
        event.preventDefault()
        redo()
      }
      // ESC to close modals
      if (event.key === 'Escape') {
        closeCardDetails()
        closeColumnEditor()
      }
    }

    // Lifecycle hooks
    onMounted(() => {
      window.addEventListener('keydown', handleKeyDown)
      
      // Load saved data from localStorage
      const savedBoards = localStorage.getItem('kanban-boards')
      if (savedBoards) {
        try {
          boards.value = JSON.parse(savedBoards)
        } catch (e) {
          console.error('Failed to parse saved boards', e)
        }
      }
      
      // Load history
      const savedHistory = localStorage.getItem('kanban-history')
      if (savedHistory) {
        try {
          const parsedHistory = JSON.parse(savedHistory)
          history.states = parsedHistory.states
          history.currentIndex = parsedHistory.currentIndex
        } catch (e) {
          console.error('Failed to parse saved history', e)
        }
      }
    })

    watch(boards, saveState, { deep: true })
    watch(history, () => {
      localStorage.setItem('kanban-history', JSON.stringify({
        states: history.states.slice(-20), // Only save last 20 states
        currentIndex: history.currentIndex
      }))
    }, { deep: true })

    return {
      boards,
      currentBoardId,
      editingColumn,
      selectedCard,
      searchKeyword,
      activeLabels,
      showOverdue,
      showDueToday,
      showUpcoming,
      currentColumns,
      allLabels,
      filteredCards,
      recentActivities,
      canUndo,
      canRedo,
      
      switchBoard,
      createNewBoard,
      addColumn,
      editColumn,
      saveColumn,
      closeColumnEditor,
      deleteColumn,
      addCard,
      openCardDetails,
      closeCardDetails,
      updateCard,
      archiveCard,
      toggleCardLabel,
      addChecklistItem,
      removeChecklistItem,
      getLabelColor,
      getCompletedCheckItems,
      getCardActivities,
      formatDate,
      formatTime,
      getDueDateClass,
      truncate,
      onColumnDragEnd,
      onCardDragEnd,
      toggleLabelFilter,
      exportBoard,
      importBoard,
      undo,
      redo
    }
  }
})
</script>

<style scoped>
.kanban-app {
  display: flex;
  flex-direction: column;
  height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
  background-color: #f6f9fc;
  color: #333;
}

.app-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 2rem;
  background: white;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  z-index: 10;
}

.board-controls {
  display: flex;
  gap: 0.5rem;
  align-items: center;
}

.board-controls select {
  padding: 0.5rem;
  border-radius: 4px;
  border: 1px solid #ddd;
}

.main-content {
  display: flex;
  flex: 1;
  overflow: hidden;
}

.sidebar {
  width: 280px;
  background: white;
  padding: 1.5rem;
  border-right: 1px solid #eee;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 2rem;
}

.filter-section h3,
.activity-history h3 {
  margin-top: 0;
  color: #2d3748;
}

.search-input {
  width: 100%;
  padding: 0.75rem;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  margin-bottom: 1rem;
  font-size: 1rem;
}

.filter-group {
  margin-bottom: 1.5rem;
}

.filter-group h4 {
  margin-top: 0;
  margin-bottom: 0.5rem;
  color: #4a5568;
}

.label-filter {
  display: flex;
  align-items: center;
  padding: 0.5rem;
  cursor: pointer;
  border-radius: 4px;
  margin-bottom: 0.25rem;
}

.label-filter:hover {
  background-color: #f7fafc;
}

.label-filter.active {
  background-color: #ebf8ff;
}

.label-color {
  display: inline-block;
  width: 12px;
  height: 12px;
  border-radius: 50%;
  margin-right: 0.5rem;
}

.activity-list, .activity-history ul {
  list-style: none;
  padding: 0;
}

.activity-list li, .activity-history ul li {
  padding: 0.5rem 0;
  border-bottom: 1px solid #edf2f7;
  font-size: 0.9rem;
}

.timestamp {
  color: #a0aec0;
  font-size: 0.8rem;
  float: right;
}

.board-area {
  flex: 1;
  overflow-x: auto;
  padding: 1.5rem;
}

.columns-container {
  display: flex;
  min-width: fit-content;
}

.columns-wrapper {
  display: flex;
  gap: 1.5rem;
}

.column {
  background: #f7fafc;
  border-radius: 8px;
  width: 300px;
  display: flex;
  flex-direction: column;
  box-shadow: 0 1px 3px rgba(0,0,0,0.1);
}

.column-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem;
  border-bottom: 1px solid #e2e8f0;
}

.column-header h2 {
  margin: 0;
  font-size: 1.1rem;
  color: #2d3748;
}

.column-actions {
  display: flex;
  gap: 0.5rem;
}

.cards-list {
  padding: 1rem;
  flex: 1;
  overflow-y: auto;
  min-height: 100px;
}

.card {
  background: white;
  border-radius: 6px;
  padding: 1rem;
  margin-bottom: 1rem;
  box-shadow: 0 1px 3px rgba(0,0,0,0.05);
  cursor: pointer;
  transition: box-shadow 0.2s ease, transform 0.2s ease;
  border-left: 3px solid transparent;
}

.card:hover {
  box-shadow: 0 4px 6px rgba(0,0,0,0.1);
  transform: translateY(-2px);
}

.card.selected {
  border-left-color: #3182ce;
  box-shadow: 0 4px 6px rgba(49, 130, 206, 0.2);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 0.5rem;
}

.card-header h3 {
  margin: 0 0 0.5rem 0;
  font-size: 1rem;
  color: #2d3748;
}

.card-labels {
  display: flex;
  gap: 0.25rem;
}

.card-label {
  display: inline-block;
  width: 16px;
  height: 4px;
  border-radius: 2px;
}

.card-description {
  color: #718096;
  font-size: 0.9rem;
  line-height: 1.4;
  margin-bottom: 0.75rem;
}

.card-footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 0.8rem;
}

.due-date {
  padding: 0.25rem 0.5rem;
  border-radius: 12px;
}

.due-date.overdue {
  background-color: #fed7d7;
  color: #c53030;
}

.due-date.due-today {
  background-color: #feebc8;
  color: #975a16;
}

.due-date.upcoming {
  background-color: #c6f6d5;
  color: #2f855a;
}

.add-card-btn, .add-column-btn {
  width: calc(100% - 2rem);
  padding: 0.75rem;
  margin: 0 1rem 1rem;
  background: transparent;
  border: 1px dashed #cbd5e0;
  border-radius: 6px;
  color: #718096;
  cursor: pointer;
  transition: all 0.2s ease;
}

.add-card-btn:hover, .add-column-btn:hover {
  background-color: #f7fafc;
  border-color: #a0aec0;
}

.add-column {
  display: flex;
  align-items: center;
}

.btn-primary, .btn-secondary, .btn-danger {
  padding: 0.5rem 1rem;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-weight: 500;
  transition: background-color 0.2s ease;
}

.btn-primary {
  background-color: #3182ce;
  color: white;
}

.btn-primary:hover {
  background-color: #2c5282;
}

.btn-secondary {
  background-color: #718096;
  color: white;
}

.btn-secondary:hover {
  background-color: #4a5568;
}

.btn-danger {
  background-color: #e53e3e;
  color: white;
}

.btn-danger:hover {
  background-color: #c53030;
}

.btn-icon {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  border: none;
  background: white;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  font-size: 1.2rem;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}

.btn-icon:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.icon-btn {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 1rem;
  width: 30px;
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 4px;
}

.icon-btn:hover {
  background-color: #f7fafc;
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.card-details-modal, .modal {
  background: white;
  border-radius: 8px;
  box-shadow: 0 10px 25px rgba(0,0,0,0.2);
  width: 90%;
  max-width: 600px;
  max-height: 90vh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1.5rem;
  border-bottom: 1px solid #e2e8f0;
}

.modal-header h2 {
  margin: 0;
  color: #2d3748;
}

.close-btn {
  background: none;
  border: none;
  font-size: 1.5rem;
  cursor: pointer;
  color: #a0aec0;
}

.modal-content {
  padding: 1.5rem;
  overflow-y: auto;
  flex: 1;
}

.card-field {
  margin-bottom: 1.5rem;
}

.card-field label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: 500;
  color: #4a5568;
}

.card-field textarea,
.card-field input[type="date"],
.checklist-text {
  width: 100%;
  padding: 0.75rem;
  border: 1px solid #e2e8f0;
  border-radius: 6px;
  font-family: inherit;
  font-size: 1rem;
}

.card-field textarea {
  min-height: 100px;
  resize: vertical;
}

.labels-selector {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}

.label-option {
  display: flex;
  align-items: center;
  padding: 0.5rem;
  border-radius: 4px;
  cursor: pointer;
  border: 1px solid #e2e8f0;
}

.label-option:hover {
  background-color: #f7fafc;
}

.label-option.selected {
  background-color: #ebf8ff;
  border-color: #3182ce;
}

.checklist-items {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.checklist-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.checklist-item input[type="checkbox"] {
  width: auto;
}

.checklist-text {
  flex: 1;
}

.add-checklist-btn {
  align-self: flex-start;
  margin-top: 0.5rem;
  padding: 0.5rem 1rem;
  background-color: #3182ce;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

.modal-footer {
  padding: 1.5rem;
  border-top: 1px solid #e2e8f0;
  display: flex;
  justify-content: flex-end;
  gap: 1rem;
}

.history-controls {
  position: fixed;
  bottom: 2rem;
  right: 2rem;
  display: flex;
  gap: 0.5rem;
}

@media (max-width: 768px) {
  .main-content {
    flex-direction: column;
  }
  
  .sidebar {
    width: 100%;
    border-right: none;
    border-bottom: 1px solid #eee;
  }
  
  .board-area {
    padding: 1rem;
  }
  
  .columns-wrapper {
    flex-direction: column;
    align-items: center;
  }
  
  .column {
    width: 100%;
    max-width: 500px;
    margin-bottom: 1.5rem;
  }
}
</style>
