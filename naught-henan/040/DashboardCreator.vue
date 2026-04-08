<!--
CSWID-2026-00S1EG

<GridLayout :layout="layout" :cols="gridColNum" :rowHeight="gridRowHeight" :isDraggable="editable" :isResizable="editable">
  <GridItem v-for="item in layout" :key="item.i" :x="item.x" :y="item.y" :w="item.w" :h="item.h" :i="item.i">
    <!-- Widget Content -->
  </GridItem>
</GridLayout>

const chartWidget: Widget = {
  id: uuidv4(),
  type: 'chart',
  config: { ...defaultChartConfig, style: ImmediateQuery },
  data: [],
  title: '销售额趋势图'
}

const filters = getTheWidgetFiltersAndParams(widgetId)
this.$emit('filter-changed', filters) // 触发全局过滤

const requestData: ChartDataRequest = {
  datasetId: 'sales-data-2024',
  filters: [new ChartDataRequestFilter('region', 'beijing')],
  fields: ['date', 'amount'],
  aggregation: 'sum'
}

Vue.prototype.$indexedDB = myIndexedDB;

// 保存当前仪表盘
await this.$indexedDB.save('dashboards', { id: 'dashboard-1', config: dashboardConfig })

// 加载所有仪表盘
const dashboards = await this.$indexedDB.getAll('dashboards')

// 克隆仪表盘
const cloned = { ...original, id: uuidv4() }
await this.$indexedDB.save('dashboards', cloned)

// 导出为 JSON
exportDashboardAsJSON() {
  return JSON.stringify(this.dashboardConfig, null, 2)
}

// 导出为 PNG（需引入 html2canvas）
exportDashboardAsPNG() {
  const container = this.$refs.container
  html2canvas(container).then(canvas => {
    const link = document.createElement('a')
    link.download = 'dashboard.png'
    link.href = canvas.toDataURL()
    link.click()
  })
}

<GridItem ...>
  <transition name="fade" mode="out-in">
    <component :is="widgetType" :data="widgetData" />
  </transition>
</GridItem>

src/
├── components/
│   ├── DashboardLayout.vue               # 核心布局（代码片段1）
│   ├── WidgetRenderer.vue                # 动态渲染 widget
│   ├── ConfigPanel.vue                   # 配置面板（含控制器）
│   └── ExportMenu.vue                    # 导出 JSON/PNG
├── utils/
│   ├── indexedDB.ts                      # 数据库封装（代码片段3）
│   ├── dashboardManager.ts               # Dashboard CRUD 操作
│   └── exportUtils.ts                    # 导出逻辑
├── store/
│   └── modules/dashboardStore.ts         # Vuex 管理当前 dashboard 配置
├── types/
│   ├── widgetTypes.ts                    # 代码片段2 中的类型定义
│   └── dashboardConfig.d.ts              # Dashboard 结构定义
└── widgets/
    ├── ChartWidget.vue
    ├── TableWidget.vue
    └── KPIWidget.vue

npm install vue-grid-layout html2canvas
-->
