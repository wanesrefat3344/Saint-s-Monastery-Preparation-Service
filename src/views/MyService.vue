<template>
  <div class="min-h-screen bg-page" dir="rtl">
    <div class="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10">

      <!-- التحميل -->
      <div v-if="loading" class="space-y-4 animate-pulse motion-reduce:animate-none">
        <div class="h-56 rounded-[2rem] bg-navy/5"></div>
        <div class="h-28 rounded-3xl bg-navy/5"></div>
        <div class="h-40 rounded-3xl bg-navy/5"></div>
      </div>

      <!-- خطأ -->
      <div v-else-if="error" class="rounded-3xl bg-danger/5 p-10 text-center">
        <p class="text-danger font-semibold mb-4">{{ error }}</p>
        <button @click="load" class="rounded-xl bg-brand px-6 py-2.5 text-sm font-semibold text-white hover:opacity-90 transition-opacity">
          إعادة المحاولة
        </button>
      </div>

      <template v-else>

        <!-- الهيرو -->
        <section class="relative overflow-hidden rounded-[2rem] bg-brand text-white mb-5">
          <div class="absolute inset-0 bg-gradient-to-tr from-black/30 via-transparent to-white/20 pointer-events-none"></div>
          <svg viewBox="0 0 100 100" class="absolute -start-10 -bottom-16 w-72 h-72 text-white/10 pointer-events-none" aria-hidden="true">
            <path fill="currentColor" d="M42 4h16v34h34v16H58v42H42V54H8V38h34z" />
          </svg>
          <div class="absolute -top-24 -end-16 w-72 h-72 rounded-full bg-white/10 blur-2xl pointer-events-none"></div>

          <div class="relative p-6 sm:p-10">
            <router-link
              to="/"
              class="inline-flex items-center gap-1.5 rounded-full bg-white/15 border border-white/20 px-4 py-1.5 text-xs font-semibold backdrop-blur hover:bg-white/25 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
            >
              <svg viewBox="0 0 24 24" class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
              الرئيسية
            </router-link>

            <div class="mt-6 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-8">
              <div class="min-w-0">
                <p class="text-sm text-white/75">خدمتي</p>
                <h1 class="mt-1 text-3xl sm:text-5xl font-extrabold leading-tight truncate">{{ user?.name || 'خادمنا الحبيب' }}</h1>
                <p class="mt-3 text-white/80 text-[15px] leading-relaxed max-w-md">{{ summaryLine }}</p>
              </div>

              <!-- نسبة الحضور -->
              <div class="flex items-center gap-4 self-start sm:self-center rounded-3xl bg-white/12 border border-white/20 backdrop-blur px-5 py-4">
                <div class="relative w-24 h-24 shrink-0">
                  <svg viewBox="0 0 100 100" class="w-full h-full -rotate-90" aria-hidden="true">
                    <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" stroke-width="9" class="text-white/20" />
                    <circle
                      cx="50" cy="50" r="42" fill="none" stroke="currentColor" stroke-width="9" stroke-linecap="round"
                      class="text-white motion-reduce:!transition-none"
                      :stroke-dasharray="RING_C"
                      :stroke-dashoffset="ringOffset"
                      style="transition: stroke-dashoffset 0.9s ease"
                    />
                  </svg>
                  <span class="absolute inset-0 flex items-center justify-center text-2xl font-extrabold tabular-nums">{{ rate }}%</span>
                </div>
                <div>
                  <p class="text-sm font-bold">نسبة الحضور</p>
                  <p class="text-xs text-white/75 mt-1.5 tabular-nums">{{ data.attendance.present }} من {{ data.attendance.total }}</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        <!-- الإحصائيات -->
        <section class="grid grid-cols-2 md:grid-cols-4 gap-px rounded-3xl overflow-hidden border border-border bg-border mb-5">
          <Stat label="مخدوميني" :value="data.members.total" tone="brand" icon="users" />
          <Stat label="مجموعاتي" :value="data.groups.length" tone="brand" icon="grid" />
          <Stat label="محتاجين افتقاد" :value="data.followups.needs_count" :tone="data.followups.needs_count ? 'gold' : 'muted'" icon="phone" />
          <Stat label="تحدياتي" :value="data.challenges.length" tone="gold" icon="trophy" />
        </section>

        <!-- المجموعات -->
        <section v-if="data.groups.length > 0" class="rounded-3xl border border-border bg-card p-5 sm:p-6 mb-5">
          <h2 class="text-lg font-extrabold text-navy mb-4">مجموعاتي</h2>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <router-link
              v-for="g in data.groups"
              :key="g.id"
              :to="`/groups/${g.id}`"
              class="group flex items-center gap-3.5 rounded-2xl border border-border px-4 py-3.5 hover:border-brand/60 hover:shadow-md hover:shadow-brand/5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
            >
              <span class="w-11 h-11 shrink-0 rounded-xl bg-brand/10 text-brand group-hover:bg-brand group-hover:text-white transition-colors flex items-center justify-center text-base font-extrabold">
                {{ g.name.charAt(0) }}
              </span>
              <span class="font-bold text-navy truncate">{{ g.name }}</span>
            </router-link>
          </div>
        </section>

        <!-- التحديات -->
        <section v-if="data.challenges.length > 0" class="rounded-3xl border border-border bg-card p-5 sm:p-6 mb-5">
          <div class="flex items-center justify-between gap-3 mb-4">
            <h2 class="text-lg font-extrabold text-navy">تحدياتي</h2>
            <router-link to="/challenges" class="text-sm font-semibold text-brand hover:underline">كل التحديات</router-link>
          </div>
          <ul class="space-y-3">
            <li v-for="c in data.challenges" :key="c.id" class="rounded-2xl border border-border p-4">
              <div class="flex items-center justify-between gap-3">
                <div class="flex items-center gap-3 min-w-0">
                  <span class="w-11 h-11 shrink-0 rounded-xl bg-gold/15 flex items-center justify-center text-2xl">{{ c.challenge_icon || '🏆' }}</span>
                  <div class="min-w-0">
                    <p class="font-bold text-navy truncate">{{ c.challenge_name }}</p>
                    <p class="text-xs text-navy/55 truncate mt-0.5">{{ c.group_name }}</p>
                  </div>
                </div>
                <span class="shrink-0 rounded-full px-3 py-1 text-xs font-bold" :class="statusPill(c.status)">{{ statusLabel(c.status) }}</span>
              </div>
              <div class="mt-3 flex items-center gap-3">
                <div class="h-2 flex-1 rounded-full bg-navy/5 overflow-hidden">
                  <div class="h-full rounded-full bg-gold" :style="{ width: progressOf(c) + '%' }"></div>
                </div>
                <span class="text-xs font-bold text-gold tabular-nums">{{ c.points || 0 }} / {{ c.challenge_total_points }}</span>
              </div>
            </li>
          </ul>
        </section>

        <!-- الافتقاد -->
        <section v-if="data.followups.list.length > 0" class="rounded-3xl border border-border bg-card p-5 sm:p-6 mb-5">
          <div class="flex items-center justify-between gap-3 mb-3">
            <h2 class="text-lg font-extrabold text-navy">محتاجين افتقاد</h2>
            <router-link to="/followups" class="text-sm font-semibold text-brand hover:underline">فتح الافتقاد</router-link>
          </div>
          <ul>
            <li v-for="m in data.followups.list.slice(0, 5)" :key="m.member_id">
              <router-link
                :to="`/members/${m.member_id}`"
                class="flex items-center justify-between gap-3 rounded-2xl px-3 py-3 hover:bg-page transition-colors"
              >
                <span class="flex items-center gap-3 min-w-0">
                  <span class="w-10 h-10 shrink-0 rounded-xl flex items-center justify-center font-extrabold" :class="m.days_since === null ? 'bg-danger/10 text-danger' : 'bg-gold/15 text-gold'">
                    {{ (m.member_name || '').charAt(0) }}
                  </span>
                  <span class="font-bold text-navy truncate">{{ m.member_name }}</span>
                </span>
                <span class="shrink-0 rounded-full px-3 py-1 text-xs font-bold" :class="m.days_since === null ? 'bg-danger/10 text-danger' : 'bg-gold/15 text-gold'">
                  {{ m.days_since === null ? 'لم يتم' : `من ${m.days_since} يوم` }}
                </span>
              </router-link>
            </li>
          </ul>
        </section>

        <!-- المخدومين -->
        <section class="rounded-3xl border border-border bg-card p-5 sm:p-6">
          <div class="flex items-center justify-between gap-3 mb-4">
            <h2 class="text-lg font-extrabold text-navy">مخدوميني</h2>
            <router-link to="/members" class="text-sm font-semibold text-brand hover:underline">عرض الكل</router-link>
          </div>

          <div v-if="data.members.list.length === 0" class="text-center py-8">
            <p class="text-sm text-navy/60 mb-3">مفيش مخدومين لسه.</p>
            <router-link to="/members/new" class="inline-flex items-center rounded-xl bg-brand px-5 py-2.5 text-sm font-bold text-white hover:opacity-90 transition-opacity">
              سجّل أول مخدوم
            </router-link>
          </div>

          <div v-else class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <router-link
              v-for="m in data.members.list.slice(0, 10)"
              :key="m.id"
              :to="`/members/${m.id}`"
              class="group flex items-center gap-3 rounded-2xl border border-border px-3.5 py-3 hover:border-brand/60 hover:shadow-md hover:shadow-brand/5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
            >
              <span class="w-10 h-10 shrink-0 rounded-xl bg-brand/10 text-brand group-hover:bg-brand group-hover:text-white transition-colors flex items-center justify-center text-sm font-extrabold">
                {{ (m.full_name || '').charAt(0) }}
              </span>
              <span class="min-w-0">
                <span class="block text-sm font-bold text-navy truncate">{{ m.full_name }}</span>
                <span class="block text-xs text-navy/55 truncate mt-0.5">{{ m.grade }}</span>
              </span>
            </router-link>
          </div>
        </section>

      </template>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, h } from 'vue'
import api from '../api/client'

const ICONS = {
  users: 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM14 14h7v7h-7zM3 14h7v7H3z',
  phone: 'M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z',
  trophy: 'M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22M18 2H6v7a6 6 0 0 0 12 0V2z',
}

// خلية إحصائية (جزء من شريط واحد)
const Stat = {
  props: ['label', 'value', 'tone', 'icon'],
  setup(props) {
    const text = { brand: 'text-brand', success: 'text-success', danger: 'text-danger', gold: 'text-gold', muted: 'text-navy/40' }
    const soft = { brand: 'bg-brand/10 text-brand', success: 'bg-success/10 text-success', danger: 'bg-danger/10 text-danger', gold: 'bg-gold/15 text-gold', muted: 'bg-navy/5 text-navy/40' }
    return () =>
      h('div', { class: 'bg-card p-5 sm:p-6' }, [
        h('div', { class: 'flex items-center justify-between gap-2 mb-4' }, [
          h('p', { class: 'text-xs sm:text-sm font-medium text-navy/60' }, props.label),
          props.icon
            ? h('span', { class: ['w-9 h-9 rounded-xl flex items-center justify-center', soft[props.tone] || soft.brand] }, [
                h('svg', {
                  viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8,
                  'stroke-linecap': 'round', 'stroke-linejoin': 'round', class: 'w-[18px] h-[18px]', 'aria-hidden': 'true',
                }, [h('path', { d: ICONS[props.icon] || '' })]),
              ])
            : null,
        ]),
        h('p', { class: ['text-3xl sm:text-4xl font-extrabold tabular-nums leading-none', text[props.tone] || 'text-navy'] }, String(props.value)),
      ])
  },
}

const user = JSON.parse(localStorage.getItem('user') || '{}')
const loading = ref(true)
const error = ref('')
const data = ref({
  members: { total: 0, list: [] },
  groups: [],
  followups: { needs_count: 0, list: [] },
  attendance: { rate: 0, present: 0, total: 0 },
  challenges: [],
})

const RING_C = 2 * Math.PI * 42
const rate = computed(() => Math.max(0, Math.min(100, Math.round(Number(data.value.attendance?.rate) || 0))))
const ringOffset = computed(() => RING_C * (1 - rate.value / 100))

const summaryLine = computed(() => {
  if (!data.value.members.total) return 'لسه ماسجلتش مخدومين. ابدأ بأول واحد.'
  if (data.value.followups.needs_count > 0) return `فيه ${data.value.followups.needs_count} من مخدوميك محتاجين افتقاد.`
  return 'كل مخدوميك متابَعين. ربنا يبارك خدمتك.'
})

function statusLabel(s) {
  return s === 'approved' ? 'مقبول' : s === 'pending' ? 'معلق' : 'مرفوض'
}
function statusPill(s) {
  return s === 'approved' ? 'bg-success/10 text-success' : s === 'pending' ? 'bg-gold/15 text-gold' : 'bg-danger/10 text-danger'
}
function progressOf(c) {
  const total = Number(c.challenge_total_points) || 0
  if (!total) return 0
  return Math.max(0, Math.min(100, Math.round(((Number(c.points) || 0) / total) * 100)))
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const res = await api.get('/me/overview')
    data.value = res.data
  } catch (e) {
    error.value = e.response?.data?.message || 'فشل تحميل البيانات'
  } finally {
    loading.value = false
  }
}

onMounted(load)
</script>