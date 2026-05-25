<template>
  <!-- Vue de page: .\client\src\views\user\Home.vue. Le template decrit l'ecran affiche par la route. -->
  <div class="space-y-6">

    <!-- ── Header ───────────────────────────────────────── -->
    <div class="flex items-center justify-between gap-4">
      <div>
        <p class="text-[10px] font-bold uppercase tracking-[0.25em] text-primary/60 mb-1">
          Candidat Panel
        </p>
        <h1 class="text-3xl text-slate-800 tracking-tight">
          Dashboard
        </h1>
      </div>
      <span class="text-xs font-medium text-muted-foreground bg-muted px-3 py-1.5 rounded-full border border-border shrink-0">
        {{ today }}
      </span>
    </div>

    <!-- ── KPI Cards ─────────────────────────────────────── -->
    <div class="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3">
      <div
        v-for="card in kpiCards"
        :key="card.label"
        class="rounded-xl border border-stone-200 bg-slate-50 p-3 flex items-center gap-4 hover:shadow-sm transition-all duration-300"
      >
        <div 
          class="w-12 h-12 rounded-xl flex items-center bg-slate-50 justify-center shrink-0 border border-stone-100"
          :class="card.iconBg || 'bg-stone-50'"
        >
          <component 
            :is="card.icon" 
            class="w-6 h-6 stroke-[1.8px]" 
            :class="card.iconColor || 'text-stone-600'"
          />
        </div>

        <div class="flex flex-col min-w-0">
          <span class="text-2xl font-medium text-slate-900 tracking-tight leading-tight">
            {{ loading ? '—' : card.value }}
          </span>

          <p class="text-[10px] font-medium text-slate-400 uppercase truncate">
            {{ card.label }}
          </p>
        </div>
      </div>
    </div>

    <!-- ── Charts (Same Level) ───────────────────────── -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">

      <!-- Area Chart -->
      <AppAreaChart
        :data="stats?.attemptTrend ?? []"
        title="Activite de mes tentatives"
        color="#6366f1"
        :height="240"
        :show-range-selector="true"
      />

      <!-- Pie Chart -->
      <AppPieChart
        :data="passFailPieData"
        title="Resultats de mes tests"
        :size="150"
        cutout="62%"
        :show-total="true"
      />

    </div>

    <!-- ── Stats Cards (Below Charts) ───────────────────── -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">

      <div class="flex-1 rounded-2xl border border-indigo-100 dark:border-indigo-800/40 bg-indigo-50 dark:bg-indigo-900/20 p-4 flex items-center gap-3">
        <div class="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-900/40 flex items-center justify-center shrink-0">
          <BarChart3 class="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
        </div>
        <div>
          <p class="text-sm font-semibold tracking-tight text-indigo-600 dark:text-indigo-400">Score moyen des tests</p>
          <p class="text-2xl text-slate-800 tabular-nums mt-0.5">
            <span v-if="loading">—</span>
            <span v-else>{{ stats?.avgScore ?? 0 }}%</span>
          </p>
        </div>
      </div>

      <div class="flex-1 rounded-2xl border border-emerald-100 dark:border-emerald-800/40 bg-emerald-50 dark:bg-emerald-900/20 p-4 flex items-center gap-3">
        <div class="w-10 h-10 rounded-xl bg-emerald-100 dark:bg-emerald-900/40 flex items-center justify-center shrink-0">
          <Target class="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
        </div>
        <div>
          <p class="text-sm font-semibold tracking-tight text-emerald-600 dark:text-emerald-400">Taux de reussite</p>
          <p class="text-2xl text-slate-800 tabular-nums mt-0.5">
            <span v-if="loading">—</span>
            <span v-else>{{ stats?.passRate ?? 0 }}%</span>
          </p>
        </div>
      </div>

    </div>

  </div>
</template>
<script setup lang="ts">
// Script setup de la vue: declare l'etat reactif, les computed et les actions utilisees par le template.
import { ref, computed, onMounted } from 'vue'
import { useRealtimeRefresh } from '@/composables/useRealtimeRefresh'
import { getCandidatStatsApi, type CandidatStats } from '@/utils/api/stats.api'
import AppAreaChart from '@/components/charts/AppAreaChart.vue'
import AppPieChart  from '@/components/charts/AppPieChart.vue'
import {
  ClipboardList, BarChart3, Award, Target, ClipboardCheck,
} from 'lucide-vue-next'

const today = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })

// ── Stats ─────────────────────────────────────────────────────────────────────
const loading = ref(true)
const stats   = ref<CandidatStats | null>(null)

// ── Campaigns ─────────────────────────────────────────────────────────────────
async function loadHomeData() {
  const { data } = await getCandidatStatsApi()
  stats.value = data ?? null
  loading.value = false
}

onMounted(loadHomeData)
useRealtimeRefresh(loadHomeData, { areas: ['campaign', 'attempt', 'stats'], intervalMs: 30000 })

// ── KPI Cards ─────────────────────────────────────────────────────────────────
const kpiCards = computed(() => [
  {
    label:     'Campaigns',
    value:     stats.value?.totalCampaigns ?? '–',
    icon:      ClipboardList,
    iconBg:    'bg-indigo-100 dark:bg-indigo-900/30',
    iconColor: 'text-indigo-600 dark:text-indigo-400',
    badge:     null as string | null,
  },
  {
    label:     'Completed',
    value:     stats.value?.completedAttempts ?? '–',
    icon:      ClipboardCheck,
    iconBg:    'bg-sky-100 dark:bg-sky-900/30',
    iconColor: 'text-sky-600 dark:text-sky-400',
    badge:     null as string | null,
  },
  {
    label:     'Certificates',
    value:     stats.value?.certificatesEarned ?? '–',
    icon:      Award,
    iconBg:    'bg-amber-100 dark:bg-amber-900/30',
    iconColor: 'text-amber-600 dark:text-amber-400',
    badge:      null as string | null,
  },
  {
    label:     'Pass Rate',
    value:     stats.value?.passRate != null ? stats.value.passRate + '%' : '–',
    icon:      Target,
    iconBg:    'bg-emerald-100 dark:bg-emerald-900/30',
    iconColor: 'text-emerald-600 dark:text-emerald-400',
    badge:     (stats.value?.passRate ?? 0) >= 70 ? 'Great' : null as string | null,
  },
])

// ── Charts ────────────────────────────────────────────────────────────────────
const passFailPieData = computed(() => {
  const pf = stats.value?.passFailRatio ?? { passed: 0, failed: 0 }
  return [
    { label: 'Passed', value: pf.passed, color: '#10b981' },
    { label: 'Failed', value: pf.failed, color: '#f43f5e' },
  ]
})

// ── Score bar chart ───────────────────────────────────────────────────────────
// ── Quick links ───────────────────────────────────────────────────────────────
// ── Helpers ───────────────────────────────────────────────────────────────────
</script>
