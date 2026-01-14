<template>
  <div id="brainstorm-board" class="board">
    <!-- 添加笔记的输入框 -->
    <div class="note-input">
      <input v-model="newNote.text" placeholder="添加笔记..." />
      <select v-model="newNote.category">
        <option value="idea">想法</option>
        <option value="question">问题</option>
        <option value="task">任务</option>
      </select>
      <button @click="addNote">添加</button>
    </div>

    <!-- 笔记区域 -->
    <draggable v-model="notes" @end="onDragEnd" group="notes" class="notes">
      <div 
        v-for="(note, index) in notes" 
        :key="index" 
        class="note" 
        :class="note.category"
        :style="{ backgroundColor: note.color }"
        draggable="true"
        @click="toggleGroup(index)"
      >
        {{ note.text }}
        <span v-if="note.groupedWith.length > 0" class="group-indicator">+</span>
      </div>
    </draggable>

    <!-- 远程用户的笔记 -->
    <div v-for="(remoteNote, index) in remoteNotes" :key="'remote-' + index" class="note remote">
      {{ remoteNote.text }}
    </div>
  </div>
</template>

<script>
// CSWID-2025-000EUL

import draggable from 'vuedraggable'

export default {
  components: {
    draggable
  },
  data() {
    return {
      newNote: { text: '', category: 'idea', color: '#fff' },
      notes: [],
      remoteNotes: [],
      groupedIndices: []
    }
  },
  methods: {
    addNote() {
      this.notes.push({ ...this.newNote, groupedWith: [] })
      this.newNote = { text: '', category: 'idea', color: '#fff' }
    },
    onDragEnd() {
      // 存储到IndexedDB
      this.saveState()
    },
    toggleGroup(index) {
      if (!this.groupedIndices.includes(index)) {
        this.groupedIndices.push(index)
      } else {
        const idx = this.groupedIndices.indexOf(index)
        this.groupedIndices.splice(idx, 1)
      }
    },
    saveState() {
      // 使用IndexedDB保存状态的逻辑
    }
  },
  created() {
    // 初始化时从IndexedDB加载状态
    // ...
  }
}
</script>

<style scoped>
.board {
  width: 100%;
  height: 100vh;
  background-color: #f0f0f0;
  position: relative;
}

.note-input {
  position: absolute;
  top: 10px;
  left: 10px;
}

.notes {
  padding-top: 60px;
}

.note {
  position: absolute;
  padding: 10px;
  border-radius: 5px;
  box-shadow: 0 2px 5px rgba(0,0,0,0.1);
  cursor: pointer;
  transition: all 0.3s ease;
}

.note:hover {
  transform: scale(1.05);
}

.idea {
  background-color: #e7f3fe;
}

.question {
  background-color: #fef9e7;
}

.task {
  background-color: #fde7fe;
}

.remote {
  opacity: 0.8;
}

.group-indicator {
  position: absolute;
  bottom: 5px;
  right: 5px;
  font-size: 12px;
  color: #333;
}
</style>
