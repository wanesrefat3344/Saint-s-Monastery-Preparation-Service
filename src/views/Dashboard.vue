<template>
  <div class="dash min-h-screen" dir="rtl">
    <div class="max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-7 pb-32 lg:pb-12">

      <!-- الشريط العلوي -->
      <header class="flex items-center justify-between gap-3 mb-6">
        <div class="flex items-center gap-3 min-w-0">
          <span class="d-logo" aria-hidden="true">
            <svg viewBox="0 0 100 100" class="w-5 h-5"><path fill="currentColor" d="M42 4h16v34h34v16H58v42H42V54H8V38h34z" /></svg>
          </span>
          <div class="min-w-0">
            <p class="text-sm font-extrabold leading-tight">خدمة إعدادي</p>
            <p class="d-muted text-xs truncate">{{ todayLabel }}</p>
          </div>
        </div>
        <div class="flex items-center gap-2 shrink-0 pe-12 sm:pe-14">
          <ThemeToggle />
          <button @click="logout" class="d-ghost-btn" aria-label="تسجيل الخروج">
            <Icon name="logout" class="w-4 h-4" />
            <span class="hidden sm:inline">خروج</span>
          </button>
        </div>
      </header>

      <!-- التحميل -->
      <div v-if="loading" class="space-y-4 animate-pulse motion-reduce:animate-none">
        <div class="d-skel h-64 !rounded-[2rem]"></div>
        <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div v-for="n in 4" :key="n" class="d-skel h-32"></div>
        </div>
        <div class="d-skel h-72"></div>
      </div>

      <!-- خطأ -->
      <div v-else-if="error" class="d-card p-10 text-center">
        <span class="d-avatar t-coral mx-auto mb-4 !w-14 !h-14"><Icon name="alert" class="w-7 h-7" /></span>
        <p class="font-extrabold mb-1">مقدرناش نحمّل البيانات</p>
        <p class="d-muted text-sm mb-5">اتأكد من الاتصال بالنت وجرّب تاني.</p>
        <button @click="loadData" class="d-btn-solid">إعادة المحاولة</button>
      </div>

      <div v-else>

        <!-- تنبيه فشل جزئي -->
        <div v-if="failedRequests.length" class="d-alert mb-5" role="alert">
          <span>تعذّر تحميل: {{ failedRequests.join('، ') }}. بعض الأرقام ممكن تكون ناقصة.</span>
          <button @click="loadData" class="font-extrabold underline">إعادة المحاولة</button>
        </div>

        <!-- الهيرو + صحة الخدمة -->
        <section class="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-4">

          <div class="d-hero lg:col-span-8">
            <svg viewBox="0 0 200 200" class="absolute -start-16 -bottom-20 w-80 h-80 pointer-events-none" aria-hidden="true">
              <circle cx="100" cy="100" r="96" fill="none" stroke="rgb(255 255 255 / .07)" stroke-width="1.5" />
              <circle cx="100" cy="100" r="68" fill="none" stroke="rgb(255 255 255 / .07)" stroke-width="1.5" />
              <path fill="rgb(255 255 255 / .06)" d="M92 52h16v40h40v16h-40v40H92v-40H52V92h40z" />
            </svg>

            <div class="relative p-6 sm:p-9">
              <span class="d-pill">{{ greeting }} · {{ roleLabel }}</span>
              <h1 class="mt-5 text-4xl sm:text-6xl font-extrabold leading-[1.15] truncate">أهلاً {{ user?.name || 'بك' }}</h1>
              <p class="mt-3 text-[15px] sm:text-lg leading-relaxed max-w-lg" style="color: rgb(255 255 255 / .78)">{{ heroSentence }}</p>

              <div class="flex flex-wrap items-center gap-3 mt-7">
                <router-link to="/attendance" class="d-btn-gold">
                  <Icon name="check" class="w-4 h-4" />
                  تسجيل الحضور
                </router-link>
                <router-link to="/members/new" class="d-btn-glass">
                  <Icon name="plus" class="w-4 h-4" />
                  تسجيل مخدوم
                </router-link>
              </div>
            </div>
          </div>

          <div class="d-card lg:col-span-4 p-6 flex flex-row lg:flex-col items-center justify-center gap-5 text-center">
            <div class="relative w-36 h-36 sm:w-40 sm:h-40 shrink-0">
              <svg viewBox="0 0 100 100" class="w-full h-full -rotate-90" aria-hidden="true">
                <circle cx="50" cy="50" r="42" fill="none" stroke="rgb(var(--line))" stroke-width="8" />
                <circle
                  cx="50" cy="50" r="42" fill="none" stroke="rgb(var(--saffron))" stroke-width="8" stroke-linecap="round"
                  class="motion-reduce:!transition-none"
                  :stroke-dasharray="RING_C"
                  :stroke-dashoffset="ringOffset"
                  style="transition: stroke-dashoffset 0.9s ease"
                />
              </svg>
              <span class="absolute inset-0 flex items-center justify-center text-5xl font-extrabold tabular-nums">{{ healthScore }}</span>
            </div>
            <div class="text-start lg:text-center">
              <p class="font-extrabold text-lg">صحة الخدمة</p>
              <p class="d-muted text-sm mt-1.5 inline-flex items-center gap-2">
                <span class="w-2 h-2 rounded-full" style="background: rgb(var(--saffron))" :class="healthColor?.dot"></span>
                {{ healthLabel }}
              </p>
            </div>
          </div>
        </section>

        <!-- الإحصائيات -->
        <section class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
          <Stat label="إجمالي المخدومين" :value="members.length" icon="users" />
          <Stat label="حضور الأسبوع" :value="`${attendanceRate}%`" icon="chart" :tone="attendanceRate >= 70 ? 'ok' : 'danger'" :progress="Number(attendanceRate) || 0" />
          <Stat label="غايبين 3 مرات" :value="consecutiveAbsentCount" icon="alert" :tone="consecutiveAbsentCount ? 'danger' : 'muted'" />
          <Stat label="محتاجين افتقاد" :value="needsFollowupCount" icon="phone" :tone="needsFollowupCount ? 'gold' : 'muted'" />
        </section>

        <!-- الانتباه + أعياد الميلاد -->
        <section class="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-10">

          <div class="d-card lg:col-span-7 overflow-hidden">
            <div class="flex items-center justify-between gap-3 px-5 sm:px-6 pt-5">
              <h2 class="text-xl font-extrabold">محتاج انتباهك</h2>
              <router-link v-if="needsFollowupCount > 0" to="/followups" class="d-link-text">
                فتح الافتقاد
                <Icon name="chevron" class="w-4 h-4" />
              </router-link>
            </div>

            <div v-if="alertCount" class="px-5 sm:px-6 mt-4">
              <div class="d-tabs" role="tablist" aria-label="أقسام الانتباه">
                <button role="tab" :aria-selected="activeTab === 'absent'" @click="tab = 'absent'" class="d-tab">
                  غياب متتالي <span class="ms-1 tabular-nums opacity-80">{{ consecutiveAbsentCount }}</span>
                </button>
                <button role="tab" :aria-selected="activeTab === 'followup'" @click="tab = 'followup'" class="d-tab">
                  محتاجين افتقاد <span class="ms-1 tabular-nums opacity-80">{{ needsFollowupCount }}</span>
                </button>
              </div>
            </div>

            <div v-if="!alertCount" class="px-6 py-14 text-center">
              <span class="d-avatar t-aqua mx-auto mb-3 !w-14 !h-14"><Icon name="check" class="w-7 h-7" /></span>
              <p class="font-extrabold">كله تمام</p>
              <p class="d-muted text-sm mt-1">مفيش حد محتاج متابعة دلوقتي.</p>
            </div>

            <div v-else-if="!visibleList.length" class="d-muted px-6 py-10 text-center text-sm">مفيش حد في القايمة دي.</div>

            <ul v-else class="px-3 sm:px-4 pt-3 pb-4">
              <li v-for="m in visibleList" :key="m.id">
                <div class="d-row">
                  <span class="d-avatar" :class="activeTab === 'absent' ? 't-coral' : 't-saffron'">{{ nameOf(m).charAt(0) }}</span>
                  <div class="min-w-0 flex-1">
                    <p class="text-sm font-extrabold truncate">{{ nameOf(m) }}</p>
                    <p class="d-muted text-xs mt-0.5">{{ metaOf(m) }}</p>
                  </div>
                  <div class="flex items-center gap-1.5 shrink-0">
                    <a v-if="phoneOf(m)" :href="`tel:${phoneOf(m)}`" class="d-ibtn t-lapis" :aria-label="`اتصال بـ ${nameOf(m)}`" title="اتصال">
                      <Icon name="phone" class="w-4 h-4" />
                    </a>
                    <a v-if="waOf(m)" :href="waOf(m)" target="_blank" rel="noopener" @click="openLog(m, 'whatsapp')" class="d-ibtn t-aqua">واتساب</a>
                    <button @click="openLog(m, 'call')" class="d-ibtn d-ibtn-line">سجّل</button>
                  </div>
                </div>
              </li>
            </ul>

            <div v-if="hiddenCount > 0" class="px-5 sm:px-6 pb-5 -mt-1">
              <router-link :to="activeTab === 'followup' ? '/followups' : '/attendance-report'" class="d-muted text-sm font-semibold hover:underline">
                و {{ hiddenCount }} كمان…
              </router-link>
            </div>
          </div>

          <div class="d-card lg:col-span-5 p-5 sm:p-6">
            <div class="flex items-center justify-between gap-2 mb-4">
              <h2 class="text-xl font-extrabold">أعياد ميلاد {{ currentMonthLabel }}</h2>
              <div class="flex items-center gap-1">
                <button @click="selectedMonth = selectedMonth > 1 ? selectedMonth - 1 : 12" class="d-sq" aria-label="الشهر السابق">
                  <Icon name="chevron" class="w-4 h-4 rotate-180" />
                </button>
                <button @click="selectedMonth = selectedMonth < 12 ? selectedMonth + 1 : 1" class="d-sq" aria-label="الشهر التالي">
                  <Icon name="chevron" class="w-4 h-4" />
                </button>
              </div>
            </div>

            <div v-if="!birthdaysForMonth.length" class="py-10 text-center">
              <span class="text-4xl">🎂</span>
              <p class="d-muted text-sm mt-3">مفيش أعياد ميلاد في الشهر ده.</p>
              <button v-if="selectedMonth !== getCurrentMonth()" @click="selectedMonth = getCurrentMonth()" class="d-link-text mt-3">
                <Icon name="refresh" class="w-4 h-4" />
                الرجوع للشهر الحالي
              </button>
            </div>

            <div v-else class="space-y-2.5 max-h-96 overflow-y-auto">
              <BirthdayCard v-for="m in birthdaysForMonth" :key="m.id" :m="m" />
            </div>
          </div>
        </section>

        <!-- كل الأقسام -->
        <section>
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
            <h2 class="text-2xl font-extrabold">كل الأقسام</h2>
            <label class="relative block sm:w-80">
              <span class="sr-only">ابحث في الأقسام</span>
              <Icon name="search" class="d-muted absolute top-1/2 -translate-y-1/2 start-4 w-4 h-4 pointer-events-none" />
              <input v-model="query" type="search" placeholder="ابحث في الأقسام…" class="d-input" />
            </label>
          </div>

          <div v-if="!filteredGroups.length" class="d-empty">مفيش قسم بالاسم ده. جرّب كلمة تانية.</div>

          <div v-for="(group, gi) in filteredGroups" :key="group.title" class="mb-7 last:mb-0">
            <h3 class="d-muted text-sm font-extrabold mb-3 px-1">{{ group.title }}</h3>
            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <router-link
                v-for="l in group.items"
                :key="l.to"
                :to="l.to"
                class="d-link"
                :class="group.title === 'الإدارة' ? 't-saffron' : 't-lapis'"
              >
                <span class="d-chip"><Icon :name="l.icon" class="w-5 h-5" /></span>
                <span class="min-w-0 flex-1">
                  <span class="block text-sm font-extrabold">{{ l.label }}</span>
                  <span class="d-muted block text-xs mt-0.5 truncate">{{ l.desc }}</span>
                </span>
                <span v-if="l.badge" class="d-badge">{{ l.badge }}</span>
              </router-link>
            </div>
          </div>
        </section>
      </div>
    </div>

    <!-- نافذة تسجيل الافتقاد -->
    <div v-if="logging" class="d-overlay" @click.self="logging = null">
      <div class="d-modal">
        <h3 class="text-xl font-extrabold mb-1">تسجيل افتقاد</h3>
        <p class="d-muted text-sm mb-5">{{ nameOf(logging.member) }}</p>

        <div class="grid grid-cols-2 gap-2 mb-4">
          <button v-for="r in RESULTS" :key="r" @click="logForm.result = r" class="d-opt" :class="{ on: logForm.result === r }">{{ r }}</button>
        </div>

        <input v-model="logForm.note" maxlength="200" placeholder="ملاحظة (اختياري)" class="d-input !ps-4 mb-3" />
        <p v-if="logError" class="text-sm font-semibold mb-3" style="color: rgb(var(--coral))">{{ logError }}</p>

        <div class="flex gap-2">
          <button @click="saveLog" :disabled="saving" class="d-btn-solid flex-1 disabled:opacity-50">{{ saving ? 'بيحفظ…' : 'حفظ' }}</button>
          <button @click="logging = null" class="d-btn-line">إلغاء</button>
        </div>
      </div>
    </div>

    <!-- شريط التنقل السفلي (موبايل) -->
    <nav class="d-nav lg:hidden" aria-label="التنقل الرئيسي">
      <ul class="grid grid-cols-4 max-w-md mx-auto">
        <li v-for="n in bottomNav" :key="n.to">
          <router-link :to="n.to" class="d-nav-item" :class="{ on: isActive(n.to) }">
            <Icon :name="n.icon" class="w-5 h-5" />
            <span>{{ n.label }}</span>
            <span v-if="n.badge" class="d-nav-badge">{{ n.badge }}</span>
          </router-link>
        </li>
      </ul>
    </nav>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, h } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import api from '../api/client'
import ThemeToggle from '../composables/ThemeToggle.vue'
import { useCalculations } from '../composables/useCalculations'
import { MAX_DASHBOARD_ROWS, ROLE_LABELS } from '../constants/app'
import BirthdayCard from '../components/BirthdayCard.vue'
import { waLink, followupMessage } from '../utils/whatsapp'
import {
  getBirthdaysForMonth,
  MONTHS_AR,
  getCurrentMonth,
  filterMembersByPermission,
} from '../utils/birthdays'

const ICONS = {
  plus: 'M12 5v14M5 12h14',
  list: 'M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01',
  check: 'M20 6 9 17l-5-5',
  chevron: 'm15 18-6-6 6-6',
  search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.35-4.35',
  home: 'M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z',
  phone: 'M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 22 16.92z',
  chart: 'M3 3v18h18M7 14l4-4 4 4 5-5',
  user: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  users: 'M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
  book: 'M4 19.5A2.5 2.5 0 0 1 6.5 17H20M4 19.5A2.5 2.5 0 0 0 6.5 22H20V2H6.5A2.5 2.5 0 0 0 4 4.5v15z',
  trophy: 'M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22M18 2H6v7a6 6 0 0 0 12 0V2z',
  alert: 'M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0zM12 9v4M12 17h.01',
  logout: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
  refresh: 'M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z',
}

const Icon = {
  props: { name: String },
  setup(props) {
    return () =>
      h('svg', {
        viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8,
        'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true',
      }, [h('path', { d: ICONS[props.name] || '' })])
  },
}

// بطاقة إحصائية
const Stat = {
  props: {
    label: String,
    value: [String, Number],
    icon: String,
    tone: { type: String, default: 'default' },
    progress: { type: Number, default: null },
  },
  setup(props) {
    const toneClass = { default: 't-lapis', ok: 't-aqua', danger: 't-coral', gold: 't-saffron', muted: 't-muted' }
    return () =>
      h('div', { class: ['d-stat', toneClass[props.tone] || 't-lapis'] }, [
        h('div', { class: 'flex items-center justify-between gap-2 mb-5' }, [
          h('p', { class: 'd-muted text-xs sm:text-sm font-semibold' }, props.label),
          props.icon ? h('span', { class: 'd-chip !w-9 !h-9' }, [h(Icon, { name: props.icon, class: 'w-[18px] h-[18px]' })]) : null,
        ]),
        h('p', { class: 'd-num text-4xl sm:text-5xl font-extrabold tabular-nums leading-none' }, String(props.value)),
        props.progress !== null
          ? h('div', { class: 'd-bar mt-5' }, [h('i', { style: { width: `${Math.min(100, props.progress)}%` } })])
          : null,
      ])
  },
}

const router = useRouter()
const route = useRoute()
const user = JSON.parse(localStorage.getItem('user') || '{}')
const isAdmin = user.role === 'admin'

const members = ref([])
const followupsMap = ref({})
const attendanceData = ref({})
const loading = ref(true)
const error = ref(false)
const failedRequests = ref([])
const tab = ref(null)
const query = ref('')
const selectedMonth = ref(getCurrentMonth())

const RING_C = 2 * Math.PI * 42

const todayLabel = new Date().toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' })
const greeting = (() => {
  const hr = new Date().getHours()
  if (hr < 12) return 'صباح الخير'
  if (hr < 18) return 'نهارك سعيد'
  return 'مساء الخير'
})()

const roleLabel = computed(() => (user?.role ? ROLE_LABELS[user.role] || 'خادم' : 'مستخدم'))

const {
  attendanceRate,
  healthScore,
  healthLabel,
  healthColor,
  needsFollowupList,
  needsFollowupCount,
  consecutiveAbsentList,
  consecutiveAbsentCount,
} = useCalculations(members, attendanceData, followupsMap)

const ringOffset = computed(() => {
  const score = Math.max(0, Math.min(100, Number(healthScore?.value ?? healthScore) || 0))
  return RING_C * (1 - score / 100)
})

const heroSentence = computed(() => {
  if (!members.value.length) return 'ابدأ بتسجيل أول مخدوم في الخدمة.'
  if (consecutiveAbsentCount.value > 0) return `فيه ${consecutiveAbsentCount.value} محتاجين اتصال عشان غابوا كتير.`
  if (needsFollowupCount.value > 0) return `فيه ${needsFollowupCount.value} محتاجين افتقاد.`
  return 'كل حاجة ماشية تمام. ربنا يبارك خدمتك.'
})

/* قايمة الانتباه */
const alertCount = computed(() => consecutiveAbsentCount.value + needsFollowupCount.value)
const activeTab = computed(() => {
  if (tab.value) return tab.value
  return consecutiveAbsentCount.value ? 'absent' : 'followup'
})
const fullList = computed(() => {
  if (activeTab.value === 'absent') return consecutiveAbsentList.value
  return [...needsFollowupList.value].sort((a, b) => (b.followupDays ?? Infinity) - (a.followupDays ?? Infinity))
})
const visibleList = computed(() => fullList.value.slice(0, MAX_DASHBOARD_ROWS))
const hiddenCount = computed(() => Math.max(0, fullList.value.length - MAX_DASHBOARD_ROWS))

const nameOf = (m) => m.name || m.full_name || 'بدون اسم'
const phoneOf = (m) => m.parent_phone || m.member_phone || m.phone || m.mobile || ''
const waOf = (m) => waLink(phoneOf(m), followupMessage(nameOf(m)))
const metaOf = (m) => {
  if (activeTab.value === 'absent') return `غاب ${m.consecutiveAbsent} مرات متتالية`
  return m.followupDays === null ? 'لم يتم افتقاده من قبل' : `آخر افتقاد من ${m.followupDays} يوم`
}

/* تسجيل الافتقاد */
const logging = ref(null)
const logForm = ref({ result: 'تم الرد', note: '' })
const logError = ref('')
const saving = ref(false)
const RESULTS = ['تم الرد', 'مردش', 'هيرجع يكلمنا', 'أخرى']

const openLog = (member, method) => {
  logging.value = { member, method }
  logForm.value = { result: 'تم الرد', note: '' }
  logError.value = ''
}

// تاريخ النهارده بتوقيت جهاز المستخدم (مش UTC)
const localToday = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

async function saveLog() {
  saving.value = true
  logError.value = ''
  try {
    const result = logForm.value.note
      ? `${logForm.value.result} - ${logForm.value.note}`
      : logForm.value.result
    await api.post('/followups', {
      member_id: logging.value.member.id,
      date: localToday(),
      method: logging.value.method,
      result,
    })
    logging.value = null
    await loadData()
  } catch (e) {
    logError.value = 'تعذّر الحفظ، جرّب تاني.'
  } finally {
    saving.value = false
  }
}

/* الأقسام */
const linkGroups = computed(() => {
  const groups = [
    {
      title: 'الخدمة',
      items: [
        { to: '/members', label: 'قائمة المخدومين', desc: 'عرض وبحث', icon: 'list' },
        { to: '/followups', label: 'الافتقاد', desc: 'متابعة المحتاجين', icon: 'phone', badge: needsFollowupCount.value || null },
        { to: '/attendance-report', label: 'تقرير الحضور', desc: 'حضور حسب التاريخ', icon: 'chart' },
        { to: '/challenges', label: 'التحديات', desc: 'التحديات المتاحة', icon: 'trophy' },
        { to: '/groups', label: 'المجموعات', desc: 'مجموعاتي', icon: 'users' },
        { to: '/readings', label: 'القراءات', desc: 'قراءات الإنجيل', icon: 'book' },
        { to: '/reports', label: 'التقارير', desc: 'إحصائيات', icon: 'chart' },
        { to: '/servant-attendance', label: 'حضور الخدام', desc: 'تسجيل حضور الخدام', icon: 'check' },
        { to: '/servants-activity', label: 'نشاط الخدام', desc: 'تقرير شامل', icon: 'chart' },
      ],
    },
  ]
  if (isAdmin) {
    groups.push({
      title: 'الإدارة',
      items: [
        { to: '/users', label: 'الحسابات', desc: 'المستخدمين والصلاحيات', icon: 'user' },
        { to: '/servants', label: 'الخدام', desc: 'إدارة الخدام', icon: 'user' },
        { to: '/challenges-approval', label: 'موافقات التحديات', desc: 'طلبات الاشتراك', icon: 'trophy' },
        { to: '/audit-log', label: 'سجل النشاط', desc: 'كل العمليات', icon: 'list' },
        { to: '/settings', label: 'الإعدادات', desc: 'النسخ الاحتياطي والبيانات', icon: 'settings' },
        { to: '/members/cards/all', label: 'تحميل كل البطاقات', desc: 'ZIP فيه بطاقات كل المخدومين', icon: 'list' },
      ],
    })
  }
  return groups
})

const filteredGroups = computed(() => {
  const q = query.value.trim()
  if (!q) return linkGroups.value
  return linkGroups.value
    .map((g) => ({ ...g, items: g.items.filter((l) => l.label.includes(q) || l.desc.includes(q)) }))
    .filter((g) => g.items.length)
})

const bottomNav = computed(() => [
  { to: '/', label: 'الرئيسية', icon: 'home' },
  { to: '/attendance', label: 'الحضور', icon: 'check' },
  { to: '/members', label: 'المخدومين', icon: 'users' },
  { to: '/followups', label: 'الافتقاد', icon: 'phone', badge: needsFollowupCount.value || null },
])
const isActive = (to) => (to === '/' ? route.path === '/' : route.path.startsWith(to))

/* أعياد الميلاد */
const permittedMembers = computed(() => filterMembersByPermission(members.value, user))
const birthdaysForMonth = computed(() => getBirthdaysForMonth(permittedMembers.value, selectedMonth.value))
const currentMonthLabel = computed(() => MONTHS_AR[selectedMonth.value - 1])

function logout() {
  localStorage.removeItem('token')
  localStorage.removeItem('user')
  router.push({ name: 'login' })
}

const toArray = (d) => (Array.isArray(d) ? d : Array.isArray(d?.data) ? d.data : [])

async function loadData() {
  loading.value = true
  error.value = false
  failedRequests.value = []
  try {
    const token = localStorage.getItem('token')
    if (!token) {
      router.push({ name: 'login' })
      return
    }

    const names = ['المخدومين', 'الافتقاد', 'الحضور']
    const results = await Promise.allSettled([
      api.get('/members'),
      api.get('/followups'),
      api.get('/attendance'),
    ])

    results.forEach((r, i) => {
      if (r.status === 'rejected') {
        failedRequests.value.push(names[i])
        console.error(`[Dashboard] ${names[i]} failed:`, r.reason?.response?.status, r.reason?.response?.data || r.reason)
      }
    })

    if (results[0].status === 'fulfilled') members.value = toArray(results[0].value.data)

    if (results[1].status === 'fulfilled') {
      const fmap = {}
      toArray(results[1].value.data).forEach((f) => {
        if (!fmap[f.member_id]) fmap[f.member_id] = []
        fmap[f.member_id].push(f)
      })
      followupsMap.value = fmap
    }

    if (results[2].status === 'fulfilled') {
      const amap = {}
      toArray(results[2].value.data).forEach((a) => {
        const key = `${String(a.date).slice(0, 10)}_${a.meeting_type}`
        if (!amap[key]) amap[key] = {}
        amap[key][a.member_id] = a.present
      })
      attendanceData.value = amap
    }

    if (results.every((r) => r.status === 'rejected')) error.value = true
  } catch (e) {
    console.error(e)
    error.value = true
  } finally {
    loading.value = false
  }
}

onMounted(loadData)
</script>

<style>
/* ============================================================
   لوحة الألوان: حبر عميق + لازورد + زعفران ذهبي + أكوا + مرجاني
   (مستقلة عن ألوان Tailwind القديمة، وبتدعم الدارك مود)
   ============================================================ */
.dash {
  --hero: 11 27 58;
  --lapis: 47 91 255;
  --aqua: 14 165 146;
  --saffron: 245 176 36;
  --coral: 234 84 85;
  --page: 243 246 252;
  --card: 255 255 255;
  --line: 226 232 243;
  --text: 14 27 51;
  --muted: 99 112 140;
  background: rgb(var(--page));
  color: rgb(var(--text));
}
:is(.dark, [data-theme='dark']) .dash {
  --hero: 20 36 84;
  --lapis: 125 154 255;
  --aqua: 45 212 191;
  --saffron: 251 191 36;
  --coral: 255 120 120;
  --page: 8 14 30;
  --card: 15 25 50;
  --line: 33 47 84;
  --text: 232 238 251;
  --muted: 142 158 192;
}

/* ألوان الدرجات */
.dash .t-lapis { --tone: var(--lapis); }
.dash .t-aqua { --tone: var(--aqua); }
.dash .t-saffron { --tone: var(--saffron); }
.dash .t-coral { --tone: var(--coral); }
.dash .t-muted { --tone: var(--muted); }

.dash .d-muted { color: rgb(var(--muted)); }
.dash .d-card { background: rgb(var(--card)); border: 1px solid rgb(var(--line)); border-radius: 1.75rem; }
.dash .d-skel { background: rgb(var(--line) / 0.6); border-radius: 1.75rem; }
.dash .d-empty { border: 1px dashed rgb(var(--line)); border-radius: 1.25rem; padding: 3rem 1rem; text-align: center; color: rgb(var(--muted)); font-size: 0.875rem; }

/* الشعار */
.dash .d-logo { width: 2.5rem; height: 2.5rem; border-radius: 0.9rem; display: grid; place-items: center; background: rgb(var(--hero)); color: rgb(var(--saffron)); flex-shrink: 0; }

/* الهيرو */
.dash .d-hero {
  position: relative; overflow: hidden; border-radius: 2rem; color: #fff;
  background:
    radial-gradient(55% 90% at 100% 0%, rgb(47 91 255 / 0.55), transparent 62%),
    radial-gradient(50% 80% at 0% 100%, rgb(20 184 166 / 0.35), transparent 62%),
    rgb(var(--hero));
}
.dash .d-pill { display: inline-flex; align-items: center; padding: 0.35rem 0.9rem; border-radius: 99px; font-size: 0.75rem; font-weight: 700; background: rgb(255 255 255 / 0.12); border: 1px solid rgb(255 255 255 / 0.18); }

/* الأزرار */
.dash .d-btn-gold, .dash .d-btn-glass, .dash .d-btn-solid, .dash .d-btn-line {
  display: inline-flex; align-items: center; justify-content: center; gap: 0.5rem;
  border-radius: 1rem; font-size: 0.875rem; font-weight: 800; padding: 0.85rem 1.6rem;
  transition: transform 0.15s ease, background-color 0.15s ease, border-color 0.15s ease;
}
.dash .d-btn-gold { background: rgb(var(--saffron)); color: #231703; box-shadow: 0 10px 24px -10px rgb(245 176 36 / 0.7); }
.dash .d-btn-gold:hover { transform: translateY(-2px); }
.dash .d-btn-glass { background: rgb(255 255 255 / 0.1); border: 1px solid rgb(255 255 255 / 0.25); color: #fff; }
.dash .d-btn-glass:hover { background: rgb(255 255 255 / 0.2); }
.dash .d-btn-solid { background: rgb(var(--hero)); color: #fff; }
.dash .d-btn-solid:hover { transform: translateY(-1px); }
.dash .d-btn-line { border: 1px solid rgb(var(--line)); color: rgb(var(--muted)); }
.dash .d-ghost-btn { display: inline-flex; align-items: center; gap: 0.5rem; padding: 0.55rem 0.8rem; border-radius: 0.9rem; font-size: 0.875rem; font-weight: 700; color: rgb(var(--muted)); transition: background-color 0.15s, color 0.15s; }
.dash .d-ghost-btn:hover { background: rgb(var(--coral) / 0.12); color: rgb(var(--coral)); }
.dash .d-sq { width: 2.25rem; height: 2.25rem; border-radius: 0.8rem; display: grid; place-items: center; color: rgb(var(--muted)); border: 1px solid rgb(var(--line)); transition: all 0.15s; }
.dash .d-sq:hover { color: rgb(var(--saffron)); border-color: rgb(var(--saffron) / 0.6); }
.dash .d-link-text { display: inline-flex; align-items: center; gap: 0.25rem; font-size: 0.875rem; font-weight: 800; color: rgb(var(--lapis)); }
.dash .d-link-text:hover { text-decoration: underline; }

/* بطاقة إحصائية */
.dash .d-stat { position: relative; overflow: hidden; background: rgb(var(--card)); border: 1px solid rgb(var(--line)); border-radius: 1.75rem; padding: 1.25rem; }
.dash .d-stat::before { content: ''; position: absolute; inset-inline: 0; top: 0; height: 3px; background: rgb(var(--tone)); opacity: 0.9; }
.dash .d-stat .d-num { color: rgb(var(--tone)); }
.dash .d-chip { width: 2.75rem; height: 2.75rem; border-radius: 0.9rem; display: grid; place-items: center; flex-shrink: 0; background: rgb(var(--tone) / 0.14); color: rgb(var(--tone)); transition: background-color 0.15s, color 0.15s; }
.dash .d-bar { height: 6px; border-radius: 99px; background: rgb(var(--line)); overflow: hidden; }
.dash .d-bar > i { display: block; height: 100%; border-radius: inherit; background: rgb(var(--tone)); }

/* تنبيه */
.dash .d-alert { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem; border-radius: 1.1rem; padding: 0.8rem 1rem; font-size: 0.875rem; background: rgb(var(--coral) / 0.12); border: 1px solid rgb(var(--coral) / 0.3); }

/* التبويبات */
.dash .d-tabs { display: inline-flex; padding: 4px; border-radius: 1.1rem; background: rgb(var(--page)); border: 1px solid rgb(var(--line)); }
.dash .d-tab { padding: 0.55rem 1.1rem; border-radius: 0.85rem; font-size: 0.875rem; font-weight: 800; color: rgb(var(--muted)); transition: all 0.15s; }
.dash .d-tab[aria-selected='true'] { background: rgb(var(--hero)); color: #fff; }

/* صفوف القايمة */
.dash .d-row { display: flex; align-items: center; gap: 0.85rem; padding: 0.7rem 0.6rem; border-radius: 1.1rem; transition: background-color 0.15s; }
.dash .d-row:hover { background: rgb(var(--page)); }
.dash .d-avatar { width: 2.75rem; height: 2.75rem; border-radius: 1rem; display: grid; place-items: center; flex-shrink: 0; font-weight: 800; background: rgb(var(--tone) / 0.14); color: rgb(var(--tone)); }
.dash .d-ibtn { height: 2.5rem; min-width: 2.5rem; padding: 0 0.8rem; border-radius: 0.8rem; display: inline-flex; align-items: center; justify-content: center; font-size: 0.75rem; font-weight: 800; background: rgb(var(--tone) / 0.14); color: rgb(var(--tone)); transition: all 0.15s; }
.dash .d-ibtn:hover { background: rgb(var(--tone)); color: #fff; }
.dash .d-ibtn-line { background: transparent; border: 1px solid rgb(var(--line)); color: rgb(var(--muted)); }
.dash .d-ibtn-line:hover { background: rgb(var(--hero)); border-color: rgb(var(--hero)); color: #fff; }

/* روابط الأقسام */
.dash .d-link { display: flex; align-items: center; gap: 0.9rem; padding: 0.85rem 1rem; border-radius: 1.25rem; background: rgb(var(--card)); border: 1px solid rgb(var(--line)); transition: transform 0.15s ease, border-color 0.15s, box-shadow 0.15s; }
.dash .d-link:hover { transform: translateY(-2px); border-color: rgb(var(--tone) / 0.7); box-shadow: 0 12px 28px -16px rgb(var(--tone) / 0.6); }
.dash .d-link:hover .d-chip { background: rgb(var(--tone)); color: #fff; }
.dash .d-badge { min-width: 1.4rem; text-align: center; font-size: 0.7rem; font-weight: 800; padding: 0.1rem 0.45rem; border-radius: 99px; background: rgb(var(--coral)); color: #fff; }

/* حقل البحث */
.dash .d-input { width: 100%; border-radius: 1.1rem; border: 1px solid rgb(var(--line)); background: rgb(var(--card)); color: rgb(var(--text)); padding: 0.8rem 1rem; padding-inline-start: 2.9rem; font-size: 0.875rem; transition: border-color 0.15s, box-shadow 0.15s; }
.dash .d-input::placeholder { color: rgb(var(--muted)); }
.dash .d-input:focus { outline: none; border-color: rgb(var(--lapis)); box-shadow: 0 0 0 3px rgb(var(--lapis) / 0.2); }

/* النافذة */
.dash .d-overlay { position: fixed; inset: 0; z-index: 50; display: flex; align-items: flex-end; justify-content: center; padding: 1rem; background: rgb(6 12 28 / 0.6); backdrop-filter: blur(6px); }
@media (min-width: 640px) { .dash .d-overlay { align-items: center; } }
.dash .d-modal { width: 100%; max-width: 28rem; border-radius: 1.75rem; padding: 1.5rem; background: rgb(var(--card)); border: 1px solid rgb(var(--line)); box-shadow: 0 30px 60px -20px rgb(0 0 0 / 0.5); }
.dash .d-opt { border-radius: 1rem; border: 1px solid rgb(var(--line)); padding: 0.8rem; font-size: 0.875rem; font-weight: 700; color: rgb(var(--muted)); transition: all 0.15s; }
.dash .d-opt:hover { border-color: rgb(var(--lapis) / 0.6); }
.dash .d-opt.on { background: rgb(var(--hero)); border-color: rgb(var(--hero)); color: #fff; }

/* شريط التنقل السفلي (عائم) */
.dash .d-nav { position: fixed; z-index: 30; inset-inline: 0.75rem; bottom: calc(0.75rem + env(safe-area-inset-bottom, 0px)); padding: 0.4rem; border-radius: 1.6rem; background: rgb(11 27 58 / 0.94); backdrop-filter: blur(14px); box-shadow: 0 20px 40px -16px rgb(11 27 58 / 0.7); }
:is(.dark, [data-theme='dark']) .dash .d-nav { background: rgb(20 36 84 / 0.94); }
.dash .d-nav-item { position: relative; display: flex; flex-direction: column; align-items: center; gap: 0.2rem; padding: 0.55rem 0; border-radius: 1.2rem; font-size: 0.68rem; font-weight: 700; color: rgb(255 255 255 / 0.6); transition: all 0.15s; }
.dash .d-nav-item.on { color: rgb(var(--saffron)); background: rgb(255 255 255 / 0.1); }
.dash .d-nav-badge { position: absolute; top: 0.2rem; inset-inline-end: 1.3rem; min-width: 1rem; text-align: center; font-size: 0.6rem; font-weight: 800; padding: 0 0.25rem; border-radius: 99px; background: rgb(var(--coral)); color: #fff; }

.dash a:focus-visible, .dash button:focus-visible, .dash input:focus-visible { outline: 2px solid rgb(var(--lapis)); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) { .dash * { transition: none !important; } }
</style>