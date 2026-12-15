<template>
  <div class="min-h-screen bg-page py-8 px-4 pb-24" dir="rtl">
    <div class="max-w-[1600px] mx-auto">

      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div class="flex items-start gap-3">
          <button @click="goBack" class="mt-1 shrink-0 w-10 h-10 rounded-full bg-card border border-border text-navy flex items-center justify-center hover:bg-navy hover:text-white transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </button>
          <div>
            <h1 class="text-2xl font-bold text-navy">مصفوفة حضور الخدام</h1>
            <p class="text-sm text-navy/60 mt-1">حضور كل خادم قصاد كل اجتماع — نظرة شاملة</p>
          </div>
        </div>
        <div class="flex gap-2 self-start sm:self-auto">
          <button @click="exportCSV" class="btn-cancel text-sm">⬇️ تصدير CSV</button>
          <router-link to="/servant-attendance" class="btn-primary text-sm">✓ تسجيل الحضور</router-link>
        </div>
      </div>

      <!-- Filters -->
      <div class="card mb-4">
        <div class="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div>
            <label class="text-xs text-navy/60 block mb-1">من تاريخ</label>
            <input v-model="filters.from" type="date" class="input w-full" @change="loadData" />
          </div>
          <div>
            <label class="text-xs text-navy/60 block mb-1">إلى تاريخ</label>
            <input v-model="filters.to" type="date" class="input w-full" @change="loadData" />
          </div>
          <div>
            <label class="text-xs text-navy/60 block mb-1">نوع الاجتماع</label>
            <select v-model="filters.meetingType" class="input w-full" @change="loadData">
              <option value="">الكل</option>
              <option value="social">اجتماع عام</option>
              <option value="prep">إعدادي</option>
              <option value="youth">شباب</option>
              <option value="other">أخرى</option>
            </select>
          </div>
          <div>
            <label class="text-xs text-navy/60 block mb-1">بحث بالاسم</label>
            <input v-model="search" type="text" placeholder="اسم الخادم..." class="input w-full" />
          </div>
        </div>
      </div>

      <SkeletonCard v-if="loading" :count="3" />

      <div v-else-if="filteredServants.length === 0" class="card">
        <EmptyState icon="📊" title="مفيش بيانات" description="مفيش اجتماعات أو خدامين في الفترة دي" tone="brand" />
      </div>

      <!-- Matrix -->
      <div v-else class="card overflow-hidden p-0">
        <div class="overflow-auto max-h-[70vh]" dir="rtl">
          <table class="w-full text-sm border-collapse">
            <thead class="sticky top-0 z-20 bg-navy text-white">
              <tr>
                <th class="sticky right-0 z-30 bg-navy text-right px-3 py-3 min-w-[200px] font-semibold border-l border-white/10">
                  الخادم
                </th>
                <th
                  v-for="m in meetings"
                  :key="m.id"
                  class="px-2 py-3 text-center min-w-[80px] font-medium border-l border-white/10"
                >
                  <div class="text-[11px]">{{ formatDate(m.date) }}</div>
                  <div class="text-[10px] text-white/60">{{ meetingTypeLabel(m.meeting_type) }}</div>
                </th>
                <th class="sticky left-0 z-30 bg-navy text-center px-3 py-3 min-w-[70px] font-semibold border-r border-white/10">
                  النسبة
                </th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="(s, idx) in filteredServants"
                :key="s.id"
                class="border-b border-border hover:bg-page/60 transition"
                :class="idx % 2 === 0 ? 'bg-white' : 'bg-page/30'"
              >
                <!-- Name cell (sticky) -->
                <td class="sticky right-0 z-10 px-3 py-2 border-l border-border bg-inherit">
                  <div class="flex items-center gap-2">
                    <div
                      class="w-8 h-8 rounded-lg text-xs font-bold flex items-center justify-center shrink-0"
                      :class="avatarClass(s.stats)"
                    >
                      {{ s.name.charAt(0) }}
                    </div>
                    <div class="min-w-0">
                      <p class="font-medium text-navy truncate text-xs">{{ s.name }}</p>
                      <p class="text-[10px] text-navy/40 truncate" dir="ltr">{{ s.email }}</p>
                    </div>
                  </div>
                </td>

                <!-- Attendance cells -->
                <td
                  v-for="m in meetings"
                  :key="m.id"
                  class="px-1 py-2 text-center border-l border-border"
                >
                  <button
                    @click="cycleStatus(s, m)"
                    class="w-8 h-8 rounded-lg font-bold text-sm transition hover:scale-110"
                    :class="cellClass(s.attendance[m.id])"
                    :title="statusLabel(s.attendance[m.id]) + ' — اضغط للتغيير'"
                  >
                    {{ statusIcon(s.attendance[m.id]) }}
                  </button>
                </td>

                <!-- Rate cell (sticky) -->
                <td class="sticky left-0 z-10 px-3 py-2 text-center border-r border-border bg-inherit">
                  <span class="text-xs font-bold" :class="rateColor(s.stats.rate)">
                    {{ s.stats.rate === null ? '—' : s.stats.rate + '%' }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Summary stats table -->
      <div v-if="!loading && filteredServants.length > 0" class="card mt-6 overflow-hidden p-0">
        <div class="px-4 py-3 border-b border-border">
          <h2 class="font-semibold text-navy">ملخص إحصائيات كل خادم</h2>
        </div>
        <div class="overflow-auto">
          <table class="w-full text-sm border-collapse">
            <thead class="bg-page">
              <tr>
                <th class="text-right px-3 py-2 font-semibold text-navy text-xs">الخادم</th>
                <th class="text-center px-3 py-2 font-semibold text-success text-xs">✓ حاضر</th>
                <th class="text-center px-3 py-2 font-semibold text-gold text-xs">⏰ متأخر</th>
                <th class="text-center px-3 py-2 font-semibold text-danger text-xs">✕ غايب</th>
                <th class="text-center px-3 py-2 font-semibold text-brand text-xs">⊘ معذور</th>
                <th class="text-center px-3 py-2 font-semibold text-navy/50 text-xs">— مش متسجل</th>
                <th class="text-center px-3 py-2 font-semibold text-navy text-xs">النسبة</th>
                <th class="text-center px-3 py-2 font-semibold text-navy text-xs">الحالة</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="s in sortedByRate" :key="s.id" class="border-b border-border hover:bg-page/50">
                <td class="px-3 py-2 text-navy font-medium text-xs">{{ s.name }}</td>
                <td class="px-3 py-2 text-center text-success font-bold">{{ s.stats.present }}</td>
                <td class="px-3 py-2 text-center text-gold font-bold">{{ s.stats.late }}</td>
                <td class="px-3 py-2 text-center text-danger font-bold">{{ s.stats.absent }}</td>
                <td class="px-3 py-2 text-center text-brand font-bold">{{ s.stats.excused }}</td>
                <td class="px-3 py-2 text-center text-navy/40">{{ s.stats.unmarked }}</td>
                <td class="px-3 py-2 text-center font-bold" :class="rateColor(s.stats.rate)">
                  {{ s.stats.rate === null ? '—' : s.stats.rate + '%' }}
                </td>
                <td class="px-3 py-2 text-center">
                  <span class="text-[10px] px-2 py-0.5 rounded-full" :class="levelBadge(s.stats)">
                    {{ levelLabel(s.stats) }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import api from '../api/client'
import SkeletonCard from '../components/SkeletonCard.vue'
import EmptyState from '../components/EmptyState.vue'

const router = useRouter()
const loading = ref(true)
const meetings = ref([])
const servants = ref([])
const search = ref('')
const filters = ref({ from: '', to: '', meetingType: '' })

const filteredServants = computed(() => {
  if (!search.value.trim()) return servants.value
  const q = search.value.trim().toLowerCase()
  return servants.value.filter(s => s.name.toLowerCase().includes(q))
})

const sortedByRate = computed(() => {
  return [...filteredServants.value].sort((a, b) => {
    const ra = a.stats.rate ?? -1
    const rb = b.stats.rate ?? -1
    return rb - ra
  })
})

/* ---------- Status helpers ---------- */
function statusIcon(st) {
  return { present: '✓', late: '⏰', absent: '✕', excused: '⊘', unmarked: '—' }[st] || '—'
}
function statusLabel(st) {
  return { present: 'حاضر', late: 'متأخر', absent: 'غايب', excused: 'معذور', unmarked: 'مش متسجل' }[st] || st
}
function cellClass(st) {
  return {
    present: 'bg-success/15 text-success border border-success/30',
    late: 'bg-gold/15 text-gold border border-gold/30',
    absent: 'bg-danger/15 text-danger border border-danger/30',
    excused: 'bg-brand/15 text-brand border border-brand/30',
    unmarked: 'bg-navy/5 text-navy/30 border border-navy/10',
  }[st] || 'bg-navy/5 text-navy/30'
}

function avatarClass(stats) {
  const r = stats.rate
  if (r === null) return 'bg-navy/10 text-navy/40'
  if (r >= 80) return 'bg-success/15 text-success'
  if (r >= 60) return 'bg-brand/15 text-brand'
  if (r >= 40) return 'bg-gold/15 text-gold'
  return 'bg-danger/15 text-danger'
}

function rateColor(rate) {
  if (rate === null) return 'text-navy/40'
  if (rate >= 80) return 'text-success'
  if (rate >= 60) return 'text-brand'
  if (rate >= 40) return 'text-gold'
  return 'text-danger'
}

function levelBadge(stats) {
  if (stats.rate === null) return 'bg-navy/10 text-navy/60'
  if (stats.rate >= 80) return 'bg-success/10 text-success'
  if (stats.rate >= 60) return 'bg-brand/10 text-brand'
  if (stats.rate >= 40) return 'bg-gold/10 text-gold'
  return 'bg-danger/10 text-danger'
}

function levelLabel(stats) {
  if (stats.rate === null) return 'مفيش بيانات'
  if (stats.rate >= 80) return 'منتظم'
  if (stats.rate >= 60) return 'جيد'
  if (stats.rate >= 40) return 'محتاج متابعة'
  return 'في خطر'
}

function meetingTypeLabel(t) {
  return { social: 'عام', prep: 'إعدادي', youth: 'شباب', other: 'أخرى' }[t] || t
}

function formatDate(d) {
  if (!d) return ''
  const date = new Date(d)
  return date.toLocaleDateString('ar-EG', { day: '2-digit', month: 'short' })
}

/* ---------- Cycle status on click ---------- */
async function cycleStatus(servant, meeting) {
  const current = servant.attendance[meeting.id] || 'unmarked'
  const next = { unmarked: 'present', present: 'late', late: 'absent', absent: 'excused', excused: 'unmarked' }[current]

  const prev = current
  servant.attendance[meeting.id] = next
  recalcStats(servant)

  try {
    await api.patch('/servant-attendance/cell', {
      servant_id: servant.id,
      date: meeting.date,
      meeting_type: meeting.meeting_type,
      status: next,
    })
  } catch (e) {
    servant.attendance[meeting.id] = prev
    recalcStats(servant)
    console.error('Failed to update attendance', e)
    alert('مش قادر أحدّث الحضور. حاول تاني.')
  }
}

function recalcStats(servant) {
  let present = 0, absent = 0, late = 0, excused = 0, unmarked = 0
  meetings.value.forEach(m => {
    const st = servant.attendance[m.id] || 'unmarked'
    if (st === 'present') present++
    else if (st === 'late') late++
    else if (st === 'absent') absent++
    else if (st === 'excused') excused++
    else unmarked++
  })
  const counted = present + late + absent + excused
  servant.stats = {
    present, absent, late, excused, unmarked, total: counted,
    rate: counted > 0 ? Math.round(((present + late) / counted) * 100) : null,
  }
}

/* ---------- Export CSV ---------- */
function exportCSV() {
  const headers = ['الخادم', ...meetings.value.map(m => formatDate(m.date)), 'حاضر', 'متأخر', 'غايب', 'معذور', 'النسبة']
  const rows = filteredServants.value.map(s => [
    s.name,
    ...meetings.value.map(m => statusLabel(s.attendance[m.id] || 'unmarked')),
    s.stats.present, s.stats.late, s.stats.absent, s.stats.excused,
    s.stats.rate === null ? '' : s.stats.rate + '%',
  ])
  const csv = [headers, ...rows].map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `servants-attendance-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

/* ---------- Navigation & loading ---------- */
function goBack() {
  if (window.history.length > 1) router.back()
  else router.push('/')
}

async function loadData() {
  loading.value = true
  try {
    const params = {}
    if (filters.value.from) params.from = filters.value.from
    if (filters.value.to) params.to = filters.value.to
    if (filters.value.meetingType) params.meeting_type = filters.value.meetingType
    const { data } = await api.get('/servant-attendance/matrix', { params })
    meetings.value = data.meetings || []
    servants.value = data.servants || []
  } catch (e) {
    console.error(e)
  } finally {
    loading.value = false
  }
}

onMounted(loadData)
</script>