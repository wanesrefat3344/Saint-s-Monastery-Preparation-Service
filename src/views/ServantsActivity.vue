<template>
  <div class="min-h-screen bg-page py-8 px-4 pb-24" dir="rtl">
    <div class="max-w-7xl mx-auto">

      <!-- Header -->
      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div class="flex items-start gap-3">
          <button @click="goBack" class="mt-1 shrink-0 w-10 h-10 rounded-full bg-card border border-border text-navy flex items-center justify-center hover:bg-navy hover:text-white transition-colors">
            <svg xmlns="http://www.w3.org/2000/svg" class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
            </svg>
          </button>
          <div>
            <h1 class="text-2xl font-bold text-navy">نشاط الخدام</h1>
            <p class="text-sm text-navy/60 mt-1">تقرير شامل لكل خادم — مين شغال ومين لا</p>
          </div>
        </div>
        <router-link to="/servant-attendance" class="btn-cancel text-sm self-start sm:self-auto">
          ✓ تسجيل الحضور
        </router-link>
      </div>

      <!-- Filters -->
      <div v-if="!loading && servants.length > 0" class="flex gap-2 mb-4 flex-wrap">
        <button
          v-for="f in filters"
          :key="f.key"
          @click="activeFilter = f.key"
          class="text-xs px-3 py-1.5 rounded-full border transition"
          :class="activeFilter === f.key ? 'bg-brand text-white border-brand' : 'bg-card border-border text-navy hover:border-brand'"
        >
          {{ f.label }} ({{ f.count }})
        </button>
      </div>

      <SkeletonCard v-if="loading" :count="6" />

      <div v-else-if="servants.length === 0" class="card">
        <EmptyState icon="👤" title="مفيش خدامين" description="لسه مفيش خدامين نشطين" tone="brand" />
      </div>

      <div v-else-if="filteredServants.length === 0" class="card text-center py-8">
        <p class="text-navy/60 text-sm">مفيش خدامين في التصنيف ده</p>
      </div>

      <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div
          v-for="s in filteredServants"
          :key="s.id"
          class="card hover:border-brand transition border-r-4"
          :class="cardStatusClass(s)"
        >
          <!-- Header -->
          <div class="flex items-start justify-between gap-3 mb-3">
            <div class="flex items-center gap-3 min-w-0">
              <div
                class="w-12 h-12 rounded-xl text-lg font-bold flex items-center justify-center shrink-0"
                :class="avatarClass(s)"
              >
                {{ s.name.charAt(0) }}
              </div>
              <div class="min-w-0">
                <h2 class="font-semibold text-navy truncate">{{ s.name }}</h2>
                <p class="text-xs text-navy/60 truncate" dir="ltr">{{ s.email }}</p>
                <p class="text-[10px] text-navy/40 mt-0.5">{{ lastSeenText(s.last_attended) }}</p>
              </div>
            </div>
            <div class="flex flex-col items-end gap-1 shrink-0">
              <span class="text-[10px] px-2 py-0.5 rounded-full font-medium" :class="levelClass(s.level)">
                {{ levelLabel(s.level) }}
              </span>
              <span
                v-if="s.total_meetings === 0"
                class="text-[10px] px-2 py-0.5 rounded-full bg-navy/10 text-navy/60"
              >📊 لسه متسجلش</span>
              <span
                v-else-if="s.attendance_rate === 100"
                class="text-[10px] px-2 py-0.5 rounded-full bg-success/10 text-success"
              >✓ حاضر</span>
              <span
                v-else
                class="text-[10px] px-2 py-0.5 rounded-full bg-danger/10 text-danger"
              >✕ غايب</span>
            </div>
          </div>

          <!-- Attendance rate -->
          <div class="mb-3">
            <div class="flex items-center justify-between text-xs mb-1">
              <span class="text-navy/60">نسبة الحضور</span>
              <span class="font-bold" :class="rateColor(s.attendance_rate)">{{ s.attendance_rate }}%</span>
            </div>
            <div class="h-2 bg-navy/5 rounded-full overflow-hidden">
              <div class="h-full rounded-full transition-all" :class="rateBarColor(s.attendance_rate)" :style="{ width: s.attendance_rate + '%' }"></div>
            </div>
          </div>

          <!-- Stats grid -->
          <div class="grid grid-cols-3 gap-2 mb-3 text-center text-xs">
            <div class="bg-page rounded p-2">
              <p class="text-navy/50 text-[10px]">👥 مخدومين</p>
              <p class="font-bold text-navy text-base">{{ s.members_count }}</p>
            </div>
            <div class="bg-page rounded p-2">
              <p class="text-navy/50 text-[10px]">📁 مجموعات</p>
              <p class="font-bold text-navy text-base">{{ s.groups_count }}</p>
            </div>
            <div class="bg-page rounded p-2">
              <p class="text-navy/50 text-[10px]">📞 افتقاد</p>
              <p class="font-bold text-navy text-base">{{ s.followups_count }}</p>
            </div>
          </div>

          <!-- Challenges + Eval -->
          <div class="flex items-center justify-between text-xs mb-3 text-navy/60">
            <span v-if="s.challenges_count > 0">🏆 {{ s.challenges_count }} تحدي</span>
            <span v-else class="text-navy/30">🏆 مفيش تحديات</span>
            <span v-if="s.avg_score">
              ⭐ {{ s.avg_score }}/5
              <span class="text-navy/40">({{ s.evaluations_count }} تقييم)</span>
            </span>
            <span v-else class="text-navy/30">⭐ مفيش تقييم</span>
          </div>

          <!-- Attendance details -->
          <div class="flex items-center gap-2 text-xs mb-3 flex-wrap">
            <span class="bg-success/10 text-success px-2 py-0.5 rounded">✓ {{ s.present_count }} حاضر</span>
            <span v-if="s.late_count > 0" class="bg-gold/10 text-gold px-2 py-0.5 rounded">⏰ {{ s.late_count }} متأخر</span>
            <span v-if="s.absent_count > 0" class="bg-danger/10 text-danger px-2 py-0.5 rounded">✕ {{ s.absent_count }} غايب</span>
          </div>

          <!-- Contact actions -->
          <div v-if="s.phone" class="flex items-center gap-1 mb-2 flex-wrap">
            <a
              :href="`tel:${cleanPhone(s.phone)}`"
              class="text-xs px-2 py-1 rounded bg-brand/10 text-brand hover:bg-brand/20 transition"
            >📞 اتصال</a>
            <a
              :href="`https://wa.me/${waPhone(s.phone)}`"
              target="_blank"
              rel="noopener"
              class="text-xs px-2 py-1 rounded bg-success/10 text-success hover:bg-success/20 transition"
            >واتساب</a>
            <span class="text-[10px] text-navy/40" dir="ltr">{{ s.phone }}</span>
          </div>

          <!-- Actions -->
          <div class="flex justify-end gap-1 pt-2 border-t border-border">
            <router-link :to="`/servant-evaluation?servant=${s.id}`" class="text-gold text-xs font-medium hover:bg-gold/10 px-2 py-1 rounded">
              ⭐ تقييم
            </router-link>
            <router-link :to="`/servants/${s.id}`" class="text-brand text-xs font-medium hover:bg-brand/10 px-2 py-1 rounded">
              عرض
            </router-link>
          </div>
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
const servants = ref([])
const loading = ref(true)
const activeFilter = ref('all')

/* ---------- Filters ---------- */
const filters = computed(() => [
  { key: 'all', label: 'الكل', count: servants.value.length },
  { key: 'present', label: '✓ حاضر', count: servants.value.filter(s => s.attendance_rate === 100).length },
  { key: 'absent', label: '✕ غايب', count: servants.value.filter(s => s.total_meetings > 0 && s.attendance_rate < 100).length },
  { key: 'nodata', label: '📊 مفيش بيانات', count: servants.value.filter(s => s.total_meetings === 0).length },
])

const filteredServants = computed(() => {
  if (activeFilter.value === 'all') return servants.value
  return servants.value.filter(s => {
    if (activeFilter.value === 'present') return s.attendance_rate === 100
    if (activeFilter.value === 'absent') return s.total_meetings > 0 && s.attendance_rate < 100
    if (activeFilter.value === 'nodata') return s.total_meetings === 0
    return true
  })
})

/* ---------- Status helpers ---------- */
function cardStatusClass(s) {
  if (s.total_meetings === 0) return 'border-r-navy/20 bg-navy/[0.02]'
  if (s.attendance_rate === 100) return 'border-r-success bg-success/[0.03]'
  if (s.attendance_rate >= 50) return 'border-r-gold bg-gold/[0.03]'
  return 'border-r-danger bg-danger/[0.04]'
}

function avatarClass(s) {
  if (s.total_meetings === 0) return 'bg-navy/10 text-navy/40'
  if (s.attendance_rate === 100) return 'bg-success/15 text-success'
  if (s.attendance_rate >= 50) return 'bg-gold/15 text-gold'
  return 'bg-danger/15 text-danger'
}

/* ---------- Labels & colors ---------- */
function levelLabel(level) {
  return {
    excellent: '⭐ ممتاز',
    good: '✅ جيد',
    needs_attention: '⚠️ محتاج متابعة',
    at_risk: '🚨 في خطر',
    no_data: '📊 مفيش بيانات',
  }[level] || level
}

function levelClass(level) {
  return {
    excellent: 'bg-success/10 text-success',
    good: 'bg-brand/10 text-brand',
    needs_attention: 'bg-gold/10 text-gold',
    at_risk: 'bg-danger/10 text-danger',
    no_data: 'bg-navy/10 text-navy/60',
  }[level] || 'bg-page text-navy'
}

function rateColor(rate) {
  if (rate >= 80) return 'text-success'
  if (rate >= 60) return 'text-brand'
  if (rate >= 40) return 'text-gold'
  return 'text-danger'
}

function rateBarColor(rate) {
  if (rate >= 80) return 'bg-success'
  if (rate >= 60) return 'bg-brand'
  if (rate >= 40) return 'bg-gold'
  return 'bg-danger'
}

/* ---------- Date helper ---------- */
function lastSeenText(lastAttended) {
  if (!lastAttended) return 'لسه محضرش'
  const days = Math.floor((Date.now() - new Date(lastAttended).getTime()) / 86400000)
  if (days < 0) return 'حضر قريب'
  if (days === 0) return 'حضر النهاردة'
  if (days === 1) return 'حضر إمبارح'
  if (days < 30) return `آخر حضور من ${days} يوم`
  const months = Math.floor(days / 30)
  return `آخر حضور من ${months} شهر`
}

/* ---------- Phone helpers ---------- */
function cleanPhone(phone) {
  return phone.replace(/\D/g, '')
}

function waPhone(phone) {
  const digits = phone.replace(/\D/g, '')
  if (digits.startsWith('20')) return digits
  if (digits.startsWith('0')) return '20' + digits.slice(1)
  return digits
}

/* ---------- Navigation ---------- */
function goBack() {
  if (window.history.length > 1) router.back()
  else router.push('/')
}

/* ---------- Data loading ---------- */
async function loadData() {
  loading.value = true
  try {
    const { data } = await api.get('/servants-activity')
    servants.value = data
  } catch (e) {
    console.error(e)
  } finally {
    loading.value = false
  }
}

onMounted(loadData)
</script>