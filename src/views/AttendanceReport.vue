<template>
  <div class="arp min-h-screen px-4 sm:px-6 py-6 sm:py-9 pb-24" dir="rtl">
    <div class="max-w-6xl mx-auto">

      <!-- الهيرو -->
      <section class="arp-hero mb-5">
        <svg viewBox="0 0 200 200" class="absolute -start-16 -bottom-20 w-72 h-72 pointer-events-none" aria-hidden="true">
          <circle cx="100" cy="100" r="96" fill="none" stroke="rgb(255 255 255 / .07)" stroke-width="1.5" />
          <circle cx="100" cy="100" r="68" fill="none" stroke="rgb(255 255 255 / .07)" stroke-width="1.5" />
          <path fill="rgb(255 255 255 / .06)" d="M92 52h16v40h40v16h-40v40H92v-40H52V92h40z" />
        </svg>

        <div class="relative p-6 sm:p-9 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-7">
          <div class="min-w-0">
            <router-link to="/" class="arp-pill arp-noprint hover:bg-white/20 transition-colors">
              <svg viewBox="0 0 24 24" class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
              الرئيسية
            </router-link>
            <h1 class="mt-4 text-3xl sm:text-5xl font-extrabold leading-tight">تقرير الحضور</h1>
            <p class="mt-2 text-[15px] leading-relaxed max-w-md" style="color: rgb(255 255 255 / .78)">نظرة شاملة ودقيقة على الحضور والغياب.</p>
            <button @click="exportPDF" class="arp-btn-gold arp-noprint mt-6">
              <svg viewBox="0 0 24 24" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v7H6z" /></svg>
              طباعة
            </button>
          </div>

          <div v-if="!loading && !error" class="arp-glass self-start sm:self-center flex items-center gap-4">
            <div class="relative w-24 h-24 shrink-0">
              <svg viewBox="0 0 100 100" class="w-full h-full -rotate-90" aria-hidden="true">
                <circle cx="50" cy="50" r="42" fill="none" stroke="rgb(255 255 255 / .2)" stroke-width="9" />
                <circle cx="50" cy="50" r="42" fill="none" stroke="rgb(var(--saffron))" stroke-width="9" stroke-linecap="round"
                  :stroke-dasharray="RING_C" :stroke-dashoffset="ringOffset" style="transition: stroke-dashoffset 0.9s ease" />
              </svg>
              <span class="absolute inset-0 flex items-center justify-center text-2xl font-extrabold tabular-nums">{{ avgAttendance === null ? '—' : avgAttendance + '%' }}</span>
            </div>
            <div>
              <p class="font-extrabold">متوسط الحضور</p>
              <p class="text-xs mt-1.5" style="color: rgb(255 255 255 / .75)">{{ sessions.length }} اجتماع</p>
            </div>
          </div>
        </div>
      </section>

      <!-- الفلاتر -->
      <div class="arp-card p-4 mb-5 flex items-center gap-x-6 gap-y-4 flex-wrap arp-noprint">
        <div class="flex items-center gap-2.5 flex-wrap">
          <span class="arp-label">آخر</span>
          <div class="arp-tabs" role="group" aria-label="عدد الاجتماعات">
            <button v-for="n in [4, 8, 12, 24]" :key="n" @click="limit = n" class="arp-tab" :class="{ on: limit === n }">{{ n }} اجتماع</button>
          </div>
        </div>

        <div v-if="groups.length > 1" class="flex items-center gap-2.5">
          <span class="arp-label">المجموعة</span>
          <select v-model="groupFilter" class="arp-input">
            <option value="all">الكل</option>
            <option v-for="g in groups" :key="g" :value="g">{{ g }}</option>
          </select>
        </div>

        <div v-if="meetingTypes.length > 1" class="flex items-center gap-2.5">
          <span class="arp-label">نوع الاجتماع</span>
          <select v-model="typeFilter" class="arp-input">
            <option value="all">الكل</option>
            <option v-for="t in meetingTypes" :key="t" :value="t">{{ t }}</option>
          </select>
        </div>

        <div class="flex items-center gap-2.5 sm:me-auto">
          <span class="arp-label">ترتيب الجدول</span>
          <div class="arp-tabs" role="group" aria-label="ترتيب الجدول">
            <button v-for="o in sortOptions" :key="o.value" @click="sortBy = o.value" class="arp-tab" :class="{ on: sortBy === o.value }">{{ o.label }}</button>
          </div>
        </div>
      </div>

      <SkeletonTable v-if="loading" :rows="6" :columns="5" />

      <div v-else-if="error" class="arp-card text-center py-12">
        <p class="arp-bad font-semibold mb-4">{{ error }}</p>
        <button @click="loadData" class="arp-btn-solid">إعادة المحاولة</button>
      </div>

      <template v-else>

        <!-- الإحصائيات -->
        <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 mb-5">
          <div v-for="s in stats" :key="s.label" class="arp-stat" :class="statTone(s)">
            <p class="arp-muted text-xs font-semibold mb-2">{{ s.label }}</p>
            <p class="arp-num text-3xl font-extrabold tabular-nums leading-none">{{ s.value }}</p>
            <p v-if="s.sub" class="arp-muted text-[11px] mt-2 leading-snug">{{ s.sub }}</p>
          </div>
        </div>

        <div v-if="sessions.length === 0" class="arp-card text-center arp-muted py-10">
          مفيش بيانات حضور في الفترة دي لسه
        </div>

        <template v-else>

          <!-- الاتجاه -->
          <section class="arp-card p-5 sm:p-6 mb-5">
            <h2 class="text-xl font-extrabold mb-1">نسبة الحضور في كل اجتماع</h2>
            <p class="arp-muted text-xs mb-5">محسوبة من المسجّل فقط (الحاضر ÷ الحاضر + الغايب)</p>
            <div class="overflow-x-auto arp-scroll">
              <div class="flex items-end gap-2.5 h-44 min-w-max px-1">
                <div
                  v-for="s in sessionStats"
                  :key="s.key"
                  class="flex flex-col items-center justify-end h-full w-12"
                  :class="rateTone(s.rate)"
                  :title="`${formatShortDate(s.date)} — حضر ${s.present} / ${s.recorded}`"
                >
                  <span class="arp-c text-[11px] font-extrabold mb-1">{{ s.rate === null ? '—' : s.rate + '%' }}</span>
                  <div class="arp-col" :style="{ height: (s.rate ?? 0) + '%', minHeight: s.rate === null ? '0' : '4px' }"></div>
                  <span class="arp-muted text-[11px] font-semibold mt-1.5">{{ formatShortDate(s.date) }}</span>
                </div>
              </div>
            </div>
          </section>

          <!-- خريطة الحرارة -->
          <section class="arp-card p-5 sm:p-6 mb-5">
            <div class="flex items-center justify-between flex-wrap gap-3 mb-4">
              <h2 class="text-xl font-extrabold">خريطة حرارة الحضور</h2>
              <div class="flex items-center gap-3 text-xs arp-muted font-semibold">
                <span class="inline-flex items-center gap-1.5"><i class="arp-key t-aqua"></i>حضر</span>
                <span class="inline-flex items-center gap-1.5"><i class="arp-key t-coral"></i>غاب</span>
                <span class="inline-flex items-center gap-1.5"><i class="arp-key t-muted"></i>مش مسجّل</span>
              </div>
            </div>

            <div class="overflow-x-auto arp-scroll">
              <table class="w-full text-xs border-separate" style="border-spacing: 0 4px">
                <thead>
                  <tr>
                    <th class="arp-sticky text-start px-3 py-2 font-extrabold">الاسم</th>
                    <th v-for="s in sessions" :key="s.key" class="text-center px-1 py-2 font-bold arp-muted min-w-[50px]">
                      {{ formatShortDate(s.date) }}
                      <span v-if="meetingTypes.length > 1 && s.type" class="block text-[10px] font-normal opacity-70">{{ s.type }}</span>
                    </th>
                    <th class="text-center px-2 py-2 font-extrabold">النسبة</th>
                    <th class="text-center px-2 py-2 font-extrabold whitespace-nowrap">غياب متتالي</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="m in sortedMembers" :key="m.id" class="arp-tr">
                    <td class="arp-sticky px-3 py-1.5 whitespace-nowrap">
                      <router-link :to="`/members/${m.id}`" class="font-bold hover:underline">{{ m.full_name }}</router-link>
                    </td>
                    <td v-for="s in sessions" :key="s.key" class="text-center px-1 py-1.5">
                      <span class="arp-cell" :class="cellTone(m.id, s)" :title="`${m.full_name} — ${formatShortDate(s.date)}`">{{ cellIcon(m.id, s) }}</span>
                    </td>
                    <td class="text-center px-2 py-1.5 whitespace-nowrap" :class="rateTone(m.rate)">
                      <b class="arp-c">{{ m.rate === null ? '—' : m.rate + '%' }}</b>
                      <span class="arp-muted block text-[10px]">{{ m.attended }}/{{ m.total }}</span>
                    </td>
                    <td class="text-center px-2 py-1.5">
                      <span v-if="m.streak >= 2" class="arp-pill-soft t-coral">{{ m.streak }}</span>
                      <span v-else class="arp-muted opacity-50">—</span>
                    </td>
                  </tr>
                </tbody>
                <tfoot>
                  <tr>
                    <td class="arp-sticky arp-foot px-3 py-2.5 font-extrabold">نسبة الحضور</td>
                    <td v-for="s in sessionStats" :key="s.key" class="arp-foot text-center px-1 py-2.5 font-extrabold" :class="rateTone(s.rate)">
                      <span class="arp-c">{{ s.rate === null ? '—' : s.rate + '%' }}</span>
                    </td>
                    <td class="arp-foot text-center px-2 py-2.5 font-extrabold" :class="rateTone(avgAttendance)">
                      <span class="arp-c">{{ avgAttendance === null ? '—' : avgAttendance + '%' }}</span>
                    </td>
                    <td class="arp-foot"></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </section>

          <!-- محتاجين افتقاد -->
          <section v-if="atRisk.length" class="arp-card arp-danger p-5 sm:p-6 mb-5">
            <h2 class="text-xl font-extrabold mb-1 flex items-center gap-2">
              📞 محتاجين افتقاد
              <span class="arp-count">{{ atRisk.length }}</span>
            </h2>
            <p class="arp-muted text-xs mb-4">غابوا آخر {{ CONSECUTIVE_ABSENT_THRESHOLD }} اجتماعين مسجّلين أو أكتر ورا بعض</p>
            <ul class="arp-divide">
              <li v-for="m in atRisk" :key="m.id" class="flex items-center justify-between gap-3 py-3 text-sm">
                <div class="flex items-center gap-3 min-w-0">
                  <span class="arp-avatar t-coral">{{ (m.full_name || '?').charAt(0) }}</span>
                  <div class="min-w-0">
                    <router-link :to="`/members/${m.id}`" class="font-extrabold hover:underline">{{ m.full_name }}</router-link>
                    <p class="arp-muted text-xs truncate mt-0.5">
                      {{ m.parent_name || 'ولي الأمر' }}
                      <a v-if="m.parent_phone" :href="`tel:${m.parent_phone}`" dir="ltr" class="arp-link ms-1">{{ m.parent_phone }}</a>
                    </p>
                  </div>
                </div>
                <span class="arp-pill-soft t-coral shrink-0">غايب {{ m.streak }} مرات ورا بعض</span>
              </li>
            </ul>
          </section>

          <!-- الأكثر التزاماً + الأكثر غياباً -->
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">

            <section class="arp-card p-5 sm:p-6">
              <h2 class="text-xl font-extrabold mb-4 flex items-center gap-2">
                🏆 أكثر الملتزمين
                <span class="arp-count">{{ topAttendees.length }}</span>
              </h2>
              <div v-if="topAttendees.length === 0" class="text-center arp-muted py-4 text-sm">مفيش بيانات</div>
              <ul v-else class="arp-divide">
                <li v-for="m in topAttendees" :key="m.id" class="flex items-center justify-between gap-3 py-3 text-sm">
                  <div class="flex items-center gap-3 min-w-0">
                    <span class="text-xl shrink-0">{{ medal(m.rank) }}</span>
                    <router-link :to="`/members/${m.id}`" class="font-extrabold truncate hover:underline">{{ m.full_name }}</router-link>
                  </div>
                  <span class="arp-pill-soft t-aqua shrink-0 tabular-nums">{{ m.rate }}% • {{ m.attended }} / {{ m.total }}</span>
                </li>
              </ul>
            </section>

            <section class="arp-card p-5 sm:p-6">
              <h2 class="text-xl font-extrabold mb-4 flex items-center gap-2">
                🚨 أكثر الغايبين
                <span class="arp-count">{{ topAbsentees.length }}</span>
              </h2>
              <div v-if="topAbsentees.length === 0" class="text-center arp-muted py-4 text-sm">مفيش غياب في الفترة دي 🎉</div>
              <ul v-else class="arp-divide">
                <li v-for="m in topAbsentees" :key="m.id" class="flex items-center justify-between gap-3 py-3 text-sm">
                  <div class="flex items-center gap-3 min-w-0">
                    <span class="text-xl shrink-0">{{ medal(m.rank) }}</span>
                    <router-link :to="`/members/${m.id}`" class="font-extrabold truncate hover:underline">{{ m.full_name }}</router-link>
                  </div>
                  <span class="arp-pill-soft t-coral shrink-0 tabular-nums">{{ m.absent }} غياب من {{ m.total }}</span>
                </li>
              </ul>
            </section>

          </div>
        </template>
      </template>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import api from '../api/client'
import { useCalculations } from '../composables/useCalculations'
import SkeletonTable from '../components/SkeletonTable.vue'
import { TOP_N_RANKING, STREAK_WINDOW_MEETINGS, ATTENDANCE_WINDOW_MEETINGS } from '../constants/app'

const TOP_N = TOP_N_RANKING

const members = ref([])
const records = ref([]) // [{ member_id, date, type, present: boolean }]
const loading = ref(true)
const error = ref('')

const limit = ref(8)
const groupFilter = ref('all')
const typeFilter = ref('all')
const sortBy = ref('name')

const RING_C = 2 * Math.PI * 42

const sortOptions = [
  { value: 'name', label: 'الاسم' },
  { value: 'rate', label: 'الأقل حضوراً' },
]

/* تحويل records لصيغة attendanceData المطلوبة في useCalculations (YYYY-MM-DD_type) */
const attendanceData = computed(() => {
  const map = {}
  for (const r of records.value) {
    const key = `${r.date}_${r.type}`
    if (!map[key]) map[key] = {}
    map[key][r.member_id] = r.present
  }
  return map
})

const followupsMap = ref({}) // مش محتاجينه هنا، بنبعت فاضي

/* ---------- الاجتماعات (كل تاريخ + نوع اجتماع = عمود) ---------- */
const meetingTypes = computed(() => [...new Set(records.value.map((r) => r.type).filter(Boolean))])

const groups = computed(() => [...new Set(members.value.map((m) => m.group_name).filter(Boolean))])

const sessions = computed(() => {
  const map = {}
  for (const r of records.value) {
    if (typeFilter.value !== 'all' && r.type !== typeFilter.value) continue
    const key = `${r.date}_${r.type}`
    if (!map[key]) map[key] = { key, date: r.date, type: r.type, byMember: {} }
    map[key].byMember[r.member_id] = r.present
  }
  return Object.values(map)
    .sort((a, b) => a.date.localeCompare(b.date) || String(a.type).localeCompare(String(b.type)))
    .slice(-limit.value)
})

/* الحسابات الموحدة (على كل المخدومين، وبنفلتر بعدين) */
const { memberRows: calculatedMemberRows, CONSECUTIVE_ABSENT_THRESHOLD } = useCalculations(
  members,
  attendanceData,
  followupsMap,
  {
    attendanceWindowMeetings: ATTENDANCE_WINDOW_MEETINGS,
    streakWindowMeetings: STREAK_WINDOW_MEETINGS,
  }
)

/* فلترة المخدومين حسب المجموعة */
const filteredMemberRows = computed(() => {
  if (groupFilter.value === 'all') return calculatedMemberRows.value
  return calculatedMemberRows.value.filter((m) => m.group_name === groupFilter.value)
})

const memberStats = computed(() => {
  // memberRows فيه كل الحقول المطلوبة: rate, consecutiveAbsent, needsFollowup, followupDays, riskScore, riskLevel
  return filteredMemberRows.value.map((m) => ({
    ...m,
    attended: Math.round((m.attendanceRate || 0) * (m.total || 1) / 100), // تقريبي
    absent: (m.total || 0) - Math.round((m.attendanceRate || 0) * (m.total || 1) / 100),
    total: m.total || 0,
    streak: m.consecutiveAbsent,
    rate: m.attendanceRate,
  }))
})

const sortedMembers = computed(() => {
  const list = [...memberStats.value]
  if (sortBy.value === 'rate') {
    return list.sort((a, b) => (a.rate ?? 101) - (b.rate ?? 101) || a.full_name.localeCompare(b.full_name, 'ar'))
  }
  return list.sort((a, b) => a.full_name.localeCompare(b.full_name, 'ar'))
})

/* ---------- إحصائيات كل اجتماع ---------- */
const sessionStats = computed(() =>
  sessions.value.map((s) => {
    let present = 0
    let absent = 0
    for (const m of filteredMemberRows.value) {
      const v = s.byMember[m.id]
      if (v === undefined) continue
      v ? present++ : absent++
    }
    const recorded = present + absent
    return { ...s, present, absent, recorded, rate: recorded ? Math.round((present / recorded) * 100) : null }
  }),
)

// متوسط مرجّح: إجمالي الحضور ÷ إجمالي المسجّل (مش متوسط نسب)
const avgAttendance = computed(() => {
  let present = 0
  let recorded = 0
  for (const s of sessionStats.value) {
    present += s.present
    recorded += s.recorded
  }
  return recorded ? Math.round((present / recorded) * 100) : null
})

const ringOffset = computed(() => RING_C * (1 - Math.max(0, Math.min(100, avgAttendance.value ?? 0)) / 100))

const bestSession = computed(() => {
  const list = sessionStats.value.filter((s) => s.rate !== null)
  return list.length ? list.reduce((a, b) => (b.rate > a.rate ? b : a)) : null
})

const worstSession = computed(() => {
  const list = sessionStats.value.filter((s) => s.rate !== null)
  return list.length ? list.reduce((a, b) => (b.rate < a.rate ? b : a)) : null
})

/* ---------- الغياب المتتالي ---------- */
const atRisk = computed(() =>
  memberStats.value.filter((m) => m.streak >= CONSECUTIVE_ABSENT_THRESHOLD).sort((a, b) => b.streak - a.streak),
)

/* ---------- أعلى الملتزمين / أكثر الغايبين (مع التعادل وترتيب صحيح) ---------- */
function rankWithTies(sorted, valueOf, n) {
  if (!sorted.length) return []
  const cutoff = valueOf(sorted[Math.min(n, sorted.length) - 1])
  const picked = sorted.filter((m) => valueOf(m) >= cutoff)
  let rank = 0
  let prev = null
  return picked.map((m) => {
    if (valueOf(m) !== prev) {
      rank++
      prev = valueOf(m)
    }
    return { ...m, rank }
  })
}

const topAttendees = computed(() => {
  const sorted = memberStats.value
    .filter((m) => m.total > 0)
    .sort((a, b) => b.rate - a.rate || b.attended - a.attended || a.full_name.localeCompare(b.full_name, 'ar'))
  return rankWithTies(sorted, (m) => m.rate, TOP_N)
})

const topAbsentees = computed(() => {
  const sorted = memberStats.value
    .filter((m) => m.absent > 0)
    .sort((a, b) => b.absent - a.absent || a.rate - b.rate || a.full_name.localeCompare(b.full_name, 'ar'))
  return rankWithTies(sorted, (m) => m.absent, TOP_N)
})

/* ---------- كروت الإحصائيات ---------- */
const stats = computed(() => [
  {
    label: 'إجمالي المخدومين',
    value: filteredMemberRows.value.length,
    sub: groupFilter.value === 'all' ? 'كل المجموعات' : groupFilter.value,
  },
  { label: 'عدد الاجتماعات', value: sessions.value.length, sub: 'في الفترة المحددة' },
  {
    label: 'متوسط الحضور',
    value: avgAttendance.value === null ? '—' : `${avgAttendance.value}%`,
    color: avgAttendance.value !== null && avgAttendance.value < 70 ? 'danger' : 'brand',
    sub: 'من المسجّل فقط',
  },
  {
    label: 'أعلى حضور',
    value: bestSession.value ? `${bestSession.value.rate}%` : '—',
    sub: bestSession.value ? `${formatShortDate(bestSession.value.date)} • ${bestSession.value.present} حاضر` : '',
  },
  {
    label: 'أقل حضور',
    value: worstSession.value ? `${worstSession.value.rate}%` : '—',
    color: 'danger',
    sub: worstSession.value ? `${formatShortDate(worstSession.value.date)} • ${worstSession.value.absent} غايب` : '',
  },
  {
    label: 'غياب متتالي',
    value: atRisk.value.length,
    color: atRisk.value.length ? 'danger' : 'brand',
    sub: 'محتاجين افتقاد',
  },
])

/* ---------- Helpers ---------- */
function statTone(s) {
  if (s.color === 'danger') return 't-coral'
  if (s.color === 'brand') return 't-aqua'
  return 't-lapis'
}

function cellTone(memberId, session) {
  const v = session.byMember[memberId]
  if (v === undefined) return 't-muted arp-cell-none'
  return v ? 't-aqua' : 't-coral'
}

function cellIcon(memberId, session) {
  const v = session.byMember[memberId]
  if (v === undefined) return '·'
  return v ? '✓' : '✗'
}

function rateTone(r) {
  if (r === null || r === undefined) return 't-muted'
  if (r >= 80) return 't-aqua'
  if (r >= 60) return 't-lapis'
  return 't-coral'
}

function medal(rank) {
  return rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : '⭐'
}

function formatShortDate(d) {
  if (!d) return ''
  const [, m, day] = d.split('-')
  return `${Number(day)}/${Number(m)}`
}

function exportPDF() {
  window.print()
}

async function loadData() {
  loading.value = true
  error.value = ''
  try {
    const [membersRes, attendanceRes] = await Promise.all([api.get('/members'), api.get('/attendance')])
    members.value = membersRes.data
    records.value = attendanceRes.data.map((a) => ({
      member_id: a.member_id,
      date: String(a.date).slice(0, 10),
      type: a.meeting_type || '',
      present: a.present === true || a.present === 1 || a.present === '1', // يدعم true/1
    }))
  } catch (e) {
    console.error(e)
    error.value = e.response?.data?.message || 'فشل تحميل بيانات التقارير'
  } finally {
    loading.value = false
  }
}

onMounted(loadData)
</script>

<style>
/* نفس هوية الداشبورد: حبر + لازورد + زعفران + أكوا + مرجاني */
.arp {
  --hero: 11 27 58; --lapis: 47 91 255; --aqua: 14 165 146; --saffron: 232 163 23; --coral: 226 85 88;
  --page: 243 246 252; --card: 255 255 255; --line: 228 233 243; --text: 14 27 51; --muted: 99 112 140;
  background: rgb(var(--page)); color: rgb(var(--text));
}
:is(.dark, [data-theme='dark']) .arp {
  --hero: 20 36 84; --lapis: 125 154 255; --aqua: 45 212 191; --saffron: 251 191 36; --coral: 255 120 120;
  --page: 8 14 30; --card: 15 25 50; --line: 33 47 84; --text: 232 238 251; --muted: 142 158 192;
}
.arp .t-lapis { --tone: var(--lapis); }
.arp .t-aqua { --tone: var(--aqua); }
.arp .t-saffron { --tone: var(--saffron); }
.arp .t-coral { --tone: var(--coral); }
.arp .t-muted { --tone: var(--muted); }
.arp .arp-muted { color: rgb(var(--muted)); }
.arp .arp-bad { color: rgb(var(--coral)); }
.arp .arp-link { color: rgb(var(--lapis)); }
.arp .arp-num, .arp .arp-c { color: rgb(var(--tone)); }
.arp .arp-card { background: rgb(var(--card)); border: 1px solid rgb(var(--line)); border-radius: 1.75rem; }
.arp .arp-danger { border-color: rgb(var(--coral) / 0.4); }
.arp .arp-divide > * + * { border-top: 1px solid rgb(var(--line)); }
.arp .arp-label { font-size: 0.8rem; font-weight: 800; color: rgb(var(--muted)); }
.arp .arp-count { display: inline-block; min-width: 1.6rem; text-align: center; padding: 0.05rem 0.55rem; border-radius: 99px; font-size: 0.75rem; font-weight: 800; background: rgb(var(--line)); color: rgb(var(--muted)); }

/* الهيرو */
.arp .arp-hero {
  position: relative; overflow: hidden; border-radius: 2rem; color: #fff;
  background:
    radial-gradient(55% 90% at 100% 0%, rgb(47 91 255 / 0.5), transparent 62%),
    radial-gradient(50% 80% at 0% 100%, rgb(20 184 166 / 0.32), transparent 62%),
    rgb(var(--hero));
}
.arp .arp-pill { display: inline-flex; align-items: center; gap: 0.3rem; padding: 0.35rem 0.9rem; border-radius: 99px; font-size: 0.75rem; font-weight: 700; background: rgb(255 255 255 / 0.12); border: 1px solid rgb(255 255 255 / 0.18); color: #fff; }
.arp .arp-glass { border-radius: 1.75rem; padding: 1rem 1.25rem; background: rgb(255 255 255 / 0.1); border: 1px solid rgb(255 255 255 / 0.2); backdrop-filter: blur(8px); }
.arp .arp-btn-gold, .arp .arp-btn-solid { display: inline-flex; align-items: center; gap: 0.5rem; border-radius: 1rem; padding: 0.8rem 1.5rem; font-size: 0.875rem; font-weight: 800; transition: transform 0.15s; }
.arp .arp-btn-gold { background: rgb(var(--saffron)); color: #231703; box-shadow: 0 10px 24px -10px rgb(245 176 36 / 0.7); }
.arp .arp-btn-gold:hover { transform: translateY(-2px); }
.arp .arp-btn-solid { background: rgb(var(--hero)); color: #fff; }

/* الفلاتر */
.arp .arp-tabs { display: inline-flex; flex-wrap: wrap; gap: 3px; padding: 4px; border-radius: 1.1rem; background: rgb(var(--page)); border: 1px solid rgb(var(--line)); }
.arp .arp-tab { padding: 0.45rem 0.95rem; border-radius: 0.8rem; font-size: 0.78rem; font-weight: 800; color: rgb(var(--muted)); transition: all 0.15s; }
.arp .arp-tab.on { background: rgb(var(--hero)); color: #fff; }
.arp .arp-input { border-radius: 0.9rem; border: 1px solid rgb(var(--line)); background: rgb(var(--card)); color: rgb(var(--text)); padding: 0.5rem 0.8rem; font-size: 0.8rem; font-weight: 700; }
.arp .arp-input:focus { outline: none; border-color: rgb(var(--lapis)); box-shadow: 0 0 0 3px rgb(var(--lapis) / 0.18); }

/* الإحصائيات */
.arp .arp-stat { position: relative; overflow: hidden; background: rgb(var(--card)); border: 1px solid rgb(var(--line)); border-radius: 1.5rem; padding: 1.05rem 1.15rem; }
.arp .arp-stat::before { content: ''; position: absolute; inset-inline: 0; top: 0; height: 3px; background: rgb(var(--tone)); }

/* الأعمدة */
.arp .arp-col { width: 100%; border-radius: 0.5rem 0.5rem 0 0; background: rgb(var(--tone)); transition: height 0.5s ease; }
.arp .arp-scroll { scrollbar-width: thin; }

/* الجدول */
.arp .arp-sticky { position: sticky; inset-inline-start: 0; z-index: 10; background: rgb(var(--card)); }
.arp .arp-tr:hover td { background: rgb(var(--page) / 0.7); }
.arp .arp-foot { border-top: 2px solid rgb(var(--line)); }
.arp .arp-cell { display: inline-grid; place-items: center; width: 1.65rem; height: 1.65rem; border-radius: 0.55rem; font-size: 0.75rem; font-weight: 800; background: rgb(var(--tone) / 0.16); color: rgb(var(--tone)); }
.arp .arp-cell-none { background: rgb(var(--muted) / 0.1); }
.arp .arp-key { display: inline-block; width: 0.8rem; height: 0.8rem; border-radius: 0.3rem; background: rgb(var(--tone) / 0.5); }
.arp .arp-pill-soft { display: inline-flex; align-items: center; padding: 0.15rem 0.7rem; border-radius: 99px; font-size: 0.72rem; font-weight: 800; background: rgb(var(--tone) / 0.13); color: rgb(var(--tone)); white-space: nowrap; }
.arp .arp-avatar { width: 2.5rem; height: 2.5rem; border-radius: 0.9rem; display: grid; place-items: center; flex-shrink: 0; font-weight: 800; background: rgb(var(--tone) / 0.14); color: rgb(var(--tone)); }

.arp a:focus-visible, .arp button:focus-visible, .arp select:focus-visible { outline: 2px solid rgb(var(--lapis)); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) { .arp * { transition: none !important; } }

/* الطباعة */
@media print {
  .arp .arp-noprint { display: none !important; }
  .arp { --page: 255 255 255; background: #fff !important; }
  .arp .arp-hero { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .arp .arp-card, .arp .arp-stat { break-inside: avoid; }
  .arp .arp-cell, .arp .arp-col, .arp .arp-pill-soft, .arp .arp-stat::before { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .arp .arp-link { color: rgb(var(--text)); }
}
</style>