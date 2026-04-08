<!--
CSWID-2026-00S14U

function exportToJSON() {
  const data = JSON.stringify(events.value, null, 2)
  const blob = new Blob([data], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `calendar-events-${new Date().toISOString().split('T')[0]}.json`
  a.click()
  URL.revokeObjectURL(url)
}

function importFromJSON(event) {
  const file = event.target.files[0]
  if (!file) return

  const reader = new FileReader()
  reader.onload = (e) => {
    try {
      const importedEvents = JSON.parse(e.target.result)
      events.value = [...importedEvents]
      saveToIndexedDB() // 自动持久化
    } catch (err) {
      console.error('导入失败:', err)
    }
  }
  reader.readAsText(file)
}

function exportToICS() {
  let icsContent = 'BEGIN:VCALENDAR\nVERSION:2.0\nPRODID:-//Smart Calendar//EN\nCALSCALE:GREGORIAN\n'
  
  events.value.forEach(event => {
    const start = new Date(event.start)
    const end = new Date(event.end)

    icsContent += `BEGIN:VEVENT\n`
    icsContent += `UID:${event.id}\n`
    icsContent += `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '')}Z\n`
    icsContent += `DTSTART;TZID=Asia/Shanghai:${start.toISOString().replace(/[-:]/g, '')}Z\n`
    icsContent += `DTEND;TZID=Asia/Shanghai:${end.toISOString().replace(/[-:]/g, '')}Z\n`
    icsContent += `SUMMARY:${event.title}\n`
    if (event.description) {
      icsContent += `DESCRIPTION:${event.description.replace(/\n/g, '\\n')}\n`
    }
    if (event.tags && event.tags.length > 0) {
      icsContent += `CATEGORIES:${event.tags.join(',')}\n`
    }
    icsContent += `END:VEVENT\n`
  })

  icsContent += 'END:VCALENDAR'

  const blob = new Blob([icsContent], { type: 'text/calendar' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'calendar-events.ics'
  a.click()
  URL.revokeObjectURL(url)
}

{
  id: 1,
  title: "每周例会",
  description: "",
  startTime: "09:00",
  endTime: "10:00",
  tags: ["会议"],
  color: "#2196F3",
  recurrenceRule: "weekly", // 或 "daily", "monthly"
  recurrenceEnd: "2025-12-31" // 可选结束时间
}

.event {
  transition: all 0.3s ease;
  transform: translateY(0);
}
.event.dragging {
  opacity: 0.6;
  transform: scale(0.95);
}

:root {
  --van-calendar-day-font-size: 14px;
  --van-calendar-day-color: #333;
  --van-calendar-selected-color: #fff;
  --van-calendar-selected-bg-color: #07c160;
}

const tagColors = {
  '工作': '#4CAF50',
  '家庭': '#FF9800',
  '学习': '#2196F3',
  '健康': '#E91E63'
}

// 在模板中使用：
:style="{ backgroundColor: tagColors[event.tag] || '#ccc' }"
-->
