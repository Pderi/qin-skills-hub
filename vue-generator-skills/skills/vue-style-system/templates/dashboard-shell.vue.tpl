<template>
  <div class="page-shell">
    <header class="page-header">
      <h1 class="page-title">{{ title }}</h1>
      <div class="actions">
        <button class="btn-primary">主要操作</button>
      </div>
    </header>

    <section class="kpi-row">
      <article class="kpi-card" v-for="item in kpis" :key="item.key">
        <div class="kpi-label">{{ item.label }}</div>
        <div class="kpi-value">{{ item.value }}</div>
      </article>
    </section>

    <section class="panel-grid">
      <article class="panel-card">
        <h3 class="panel-title">趋势图表</h3>
        <div ref="trendChartRef" class="chart-canvas"></div>
      </article>
      <article class="panel-card">
        <h3 class="panel-title">分布图表</h3>
        <div ref="distributionChartRef" class="chart-canvas"></div>
      </article>
    </section>
  </div>
</template>

<script setup lang="ts">
import * as echarts from 'echarts'
import { onBeforeUnmount, onMounted, ref } from 'vue'

type Kpi = { key: string; label: string; value: string | number }
defineProps<{ title: string; kpis: Kpi[] }>()

const trendChartRef = ref<HTMLDivElement | null>(null)
const distributionChartRef = ref<HTMLDivElement | null>(null)
let trendChart: echarts.ECharts | null = null
let distributionChart: echarts.ECharts | null = null

const trendData = [38, 42, 45, 48, 46, 51, 57, 61, 59, 63, 67, 72]
const distributionData = [
  { name: '重大', value: 8 },
  { name: '高', value: 16 },
  { name: '中', value: 27 },
  { name: '低', value: 20 },
]

const renderCharts = () => {
  if (trendChartRef.value) {
    trendChart = echarts.init(trendChartRef.value)
    trendChart.setOption({
      tooltip: { trigger: 'axis' },
      xAxis: { type: 'category', data: Array.from({ length: 12 }, (_, i) => `${i + 1}月`) },
      yAxis: { type: 'value' },
      grid: { left: 24, right: 12, top: 20, bottom: 20 },
      series: [{ type: 'line', smooth: true, areaStyle: {}, data: trendData }],
    })
  }

  if (distributionChartRef.value) {
    distributionChart = echarts.init(distributionChartRef.value)
    distributionChart.setOption({
      tooltip: { trigger: 'item' },
      legend: { bottom: 0 },
      series: [{ type: 'pie', radius: ['45%', '70%'], center: ['50%', '42%'], data: distributionData }],
    })
  }
}

const resizeCharts = () => {
  trendChart?.resize()
  distributionChart?.resize()
}

onMounted(() => {
  renderCharts()
  window.addEventListener('resize', resizeCharts)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', resizeCharts)
  trendChart?.dispose()
  distributionChart?.dispose()
})
</script>

<style scoped>
.page-shell { padding: var(--space-page); background: var(--color-bg-page); }
.page-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: var(--space-block); }
.page-title { margin: 0; font-size: 18px; color: var(--color-text-main); }
.kpi-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: var(--space-block); margin-bottom: var(--space-block); }
.kpi-card,.panel-card { background: var(--color-bg-card); border: 1px solid var(--color-border); border-radius: var(--radius-card); padding: 12px; }
.kpi-label { font-size: 12px; color: var(--color-text-sub); }
.kpi-value { font-size: 28px; color: var(--color-primary); line-height: 1.2; }
.panel-grid { display: grid; grid-template-columns: 2fr 1fr; gap: var(--space-block); }
.panel-title { margin: 0 0 8px; font-size: 14px; color: var(--color-text-main); }
.chart-canvas { width: 100%; height: 260px; }
.btn-primary { height: var(--height-control); border: 0; border-radius: 6px; padding: 0 12px; color: #fff; background: var(--color-primary); cursor: pointer; }
</style>
