<template>
  <div class="travel-planner">
    <div v-for="(day, index) in itinerary.days" :key="index" class="day">
      <h3>{{ day.date }}</h3>
      <draggable v-model="day.activities" group="activities" @end="saveItinerary">
        <div v-for="(activity, activityIndex) in day.activities" :key="activityIndex" class="activity-card">
          <span>{{ activity.name }} - {{ activity.category }} - {{ activity.cost }}</span>
          <img :src="activity.image" alt="activity image" v-if="activity.image"/>
          <a :href="activity.link" target="_blank" v-if="activity.link">Link</a>
          <!-- 其他操作按钮 -->
        </div>
      </draggable>
    </div>
    <!-- 添加新行程的表单 -->
  </div>
</template>

<script>
// CSWID-2025-000457

import draggable from 'vuedraggable';

export default {
  components: {
    draggable,
  },
  data() {
    return {
      itinerary: {
        days: [
          { date: '2023-10-01', activities: [] },
          // 更多天...
        ],
      },
    };
  },
  methods: {
    saveItinerary() {
      // 保存到IndexedDB
    },
  },
};
</script>

<style scoped>
/* 使用pastel颜色 */
.day {
  background-color: #f0f8ff;
  border-radius: 8px;
  margin-bottom: 16px;
  padding: 16px;
}

.activity-card {
  background-color: #fff;
  border: 1px solid #ddd;
  border-radius: 4px;
  margin-bottom: 8px;
  padding: 8px;
}
</style>

<!--
import idb from 'idb';

const dbPromise = idb.open('travel-planner-db', 1, upgradeDb => {
  if (!upgradeDb.objectStoreNames.contains('itineraries')) {
    upgradeDb.createObjectStore('itineraries', { keyPath: 'id', autoIncrement: true });
  }
});

async function saveItinerary(itinerary) {
  const db = await dbPromise;
  const tx = db.transaction('itineraries', 'readwrite');
  const store = tx.objectStore('itineraries');
  await store.put(itinerary);
  await tx.done;
}

async function getItineraries() {
  const db = await dbPromise;
  const tx = db.transaction('itineraries', 'readonly');
  const store = tx.objectStore('itineraries');
  return await store.getAll();
}

<template>
  <div>
    <v-calendar :attributes='attributes'>
    </v-calendar>
  </div>
</template>

<script>
export default {
  data() {
    return {
      attributes: [
        // 根据行程生成日历属性
      ],
    };
  },
};
</script>

-->
