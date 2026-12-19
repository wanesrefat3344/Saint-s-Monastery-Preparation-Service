<template>
  <div class="att min-h-screen px-4 sm:px-6 py-6 sm:py-8 pb-32" dir="rtl">
    <div class="max-w-5xl mx-auto">

      <!-- الهيرو -->
      <section class="att-hero mb-4">
        <svg viewBox="0 0 200 200" class="absolute -start-16 -bottom-20 w-64 h-64 pointer-events-none" aria-hidden="true">
          <circle cx="100" cy="100" r="96" fill="none" stroke="rgb(255 255 255 / .07)" stroke-width="1.5" />
          <circle cx="100" cy="100" r="68" fill="none" stroke="rgb(255 255 255 / .07)" stroke-width="1.5" />
          <path fill="rgb(255 255 255 / .06)" d="M92 52h16v40h40v16h-40v40H92v-40H52V92h40z" />
        </svg>
        <div class="relative p-5 sm:p-8 flex items-center justify-between gap-4 flex-wrap">
          <div class="min-w-0">
            <button type="button" @click="goBack" class="att-pill hover:bg-white/20 transition-colors" aria-label="رجوع">
              <svg viewBox="0 0 24 24" class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
              رجوع
            </button>
            <h1 class="mt-3 text-2xl sm:text-4xl font-extrabold leading-tight">تسجيل الحضور والغياب</h1>
            <p class="mt-1.5 text-sm" style="color: rgb(255 255 255 / .75)">اختر التاريخ والاجتماع ثم حدّد حضور المخدومين</p>
          </div>
          <div v-if="!loading && members.length" class="att-glass text-center shrink-0">
            <p class="text-3xl font-extrabold tabular-nums leading-none">{{ attendanceRate === null ? '—' : attendanceRate + '%' }}</p>
            <p class="text-xs mt-1.5" style="color: rgb(255 255 255 / .75)">نسبة الحضور</p>
          </div>
        </div>
      </section>

      <!-- إشعار -->
      <transition name="fade">
        <div v-if="notice" class="fixed top-4 inset-x-0 z-[60] flex justify-center px-4 pointer-events-none">
          <div class="att-toast" :class="noticeTone" role="status">{{ notice.text }}</div>
        </div>
      </transition>

      <!-- الجلسة: تاريخ + نوع الاجتماع + مسح -->
      <div class="att-card p-4 sm:p-5 mb-4">
        <div class="grid grid-cols-1 md:grid-cols-[auto_1fr_auto] gap-4 items-end">

          <!-- التاريخ -->
          <div>
            <label class="att-label">التاريخ</label>
            <div class="flex items-center gap-1.5">
              <button type="button" @click="shiftDay(-7)" class="att-sq" aria-label="الأسبوع السابق" title="الأسبوع السابق">››</button>
              <input v-model="date" type="date" class="att-input !w-auto" />
              <button type="button" @click="shiftDay(7)" class="att-sq" aria-label="الأسبوع التالي" title="الأسبوع التالي">‹‹</button>
              <button v-if="!isToday" type="button" @click="date = todayStr()" class="att-today">اليوم</button>
            </div>
            <p class="att-muted text-xs mt-2 flex items-center gap-1.5 flex-wrap">
              {{ dateLabel }}
              <span v-if="isToday" class="att-pill-soft t-aqua">النهارده</span>
              <span v-else-if="isFuture" class="att-pill-soft t-coral">تاريخ في المستقبل</span>
            </p>
          </div>

          <!-- نوع الاجتماع -->
          <div>
            <label class="att-label">نوع الاجتماع</label>
            <div class="att-tabs" role="group" aria-label="نوع الاجتماع">
              <button
                v-for="t in meetingTypes"
                :key="t.value"
                type="button"
                @click="meetingType = t.value"
                class="att-tab"
                :class="{ on: meetingType === t.value }"
                :aria-pressed="meetingType === t.value"
              >{{ t.label }}</button>
            </div>
          </div>

          <!-- مسح QR -->
          <button type="button" @click="showScanner = true" class="att-btn-gold">
            <svg viewBox="0 0 24 24" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2M7 12h10" /></svg>
            مسح QR
          </button>
        </div>

        <p v-if="hasRecords" class="att-note mt-4">
          ✏️ الاجتماع ده اتسجّل قبل كده — أي تعديل هيحدّث التسجيل القديم.
        </p>
      </div>

      <!-- التحميل -->
      <SkeletonTable v-if="loading" :rows="8" :columns="4" />

      <!-- خطأ -->
      <div v-else-if="loadError" class="att-card text-center py-12">
        <p class="att-bad font-semibold mb-4">{{ loadError }}</p>
        <button @click="retry" class="att-btn-solid">إعادة المحاولة</button>
      </div>

      <!-- فاضي -->
      <div v-else-if="members.length === 0" class="att-card">
        <EmptyState icon="👥" title="مفيش مخدومين مسجلين" description="سجل أول مخدوم عشان تقدر تسجل حضوره" tone="brand">
          <template #actions>
            <router-link to="/members/new" class="att-btn-solid">سجل مخدوم</router-link>
          </template>
        </EmptyState>
      </div>

      <template v-else>

        <!-- بطاقات الملخص (فلاتر) -->
        <div class="grid grid-cols-2 md:grid-cols-4 gap-3 mb-3">
          <button
            v-for="t in tiles"
            :key="t.key"
            type="button"
            @click="statusFilter = statusFilter === t.key ? 'all' : t.key"
            class="att-tile"
            :class="['t-' + t.tone, { on: statusFilter === t.key }]"
            :aria-pressed="statusFilter === t.key"
          >
            <p class="att-muted text-xs font-semibold mb-2">{{ t.label }}</p>
            <p class="att-num text-3xl font-extrabold tabular-nums leading-none">{{ t.value }}</p>
          </button>
        </div>

        <!-- التقدم -->
        <div class="att-card px-4 py-3.5 mb-4">
          <div class="flex items-center justify-between text-xs att-muted mb-2.5 gap-2">
            <span>
              نسبة الحضور:
              <b :class="attendanceRate === null ? 'att-muted' : ''">{{ attendanceRate === null ? '—' : attendanceRate + '%' }}</b>
              <span class="opacity-70"> (من {{ markedCount }} اتحدد)</span>
            </span>
            <span class="font-semibold">اتحدد {{ markedCount }} من {{ counts.total }}</span>
          </div>
          <div class="att-bar">
            <i class="t-aqua" :style="{ width: pct(counts.present) + '%' }"></i>
            <i class="t-coral" :style="{ width: pct(counts.absent) + '%' }"></i>
          </div>
        </div>

        <!-- شريط الأدوات -->
        <div class="att-card p-3.5 sm:p-4 mb-3">
          <div class="flex flex-col lg:flex-row gap-3 lg:items-center">
            <div class="relative flex-1">
              <svg viewBox="0 0 24 24" class="att-muted absolute start-3.5 top-1/2 -translate-y-1/2 w-4 h-4 pointer-events-none" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.35-4.35" /></svg>
              <input v-model="search" type="search" placeholder="ابحث بالاسم..." class="att-input att-input-search" />
            </div>

            <select v-if="grades.length > 1" v-model="gradeFilter" class="att-input lg:!w-auto">
              <option value="all">كل الصفوف</option>
              <option v-for="g in grades" :key="g" :value="g">{{ g }}</option>
            </select>

            <div class="flex gap-2 flex-wrap">
              <button @click="markVisible(true)" class="att-bulk t-aqua">✓ {{ bulkLabel }} حاضر</button>
              <button @click="markVisible(false)" class="att-bulk t-coral">✕ {{ bulkLabel }} غائب</button>
              <button v-if="visibleUnmarked > 0" @click="markRestAbsent" class="att-bulk att-bulk-line">الباقي غائب ({{ visibleUnmarked }})</button>
            </div>
          </div>

          <p class="att-muted text-xs mt-3">
            عرض {{ filteredMembers.length }} من {{ members.length }}
            <button v-if="filtersActive" @click="clearFilters" class="att-link font-extrabold ms-2">مسح الفلاتر</button>
          </p>
        </div>

        <!-- القائمة -->
        <div v-if="filteredMembers.length === 0" class="att-card text-center att-muted py-10">
          مفيش نتايج مطابقة
          <button @click="clearFilters" class="att-link block mx-auto mt-3 text-sm font-extrabold">مسح الفلاتر</button>
        </div>

        <ul
          v-else
          class="grid grid-cols-1 lg:grid-cols-2 gap-2.5 transition-opacity"
          :class="refreshing ? 'opacity-50 pointer-events-none' : ''"
        >
          <li
            v-for="m in filteredMembers"
            :key="m.id"
            class="att-row"
            :class="[rowTone(m.id), { flash: highlightId === m.id }]"
          >
            <span class="att-avatar" aria-hidden="true">{{ initial(m.full_name) }}</span>

            <div class="min-w-0 flex-1">
              <router-link :to="`/members/${m.id}`" class="block font-extrabold truncate hover:underline">{{ m.full_name }}</router-link>
              <p class="att-muted text-xs truncate mt-0.5">
                {{ m.grade || '—' }}<span v-if="m.group_name"> • {{ m.group_name }}</span>
              </p>
            </div>

            <div class="att-seg" role="group" :aria-label="`حالة ${m.full_name}`">
              <button
                type="button"
                @click="setStatus(m.id, true)"
                class="att-seg-btn is-present"
                :class="{ on: status[m.id] === true }"
                :aria-pressed="status[m.id] === true"
              >حاضر</button>
              <button
                type="button"
                @click="setStatus(m.id, false)"
                class="att-seg-btn is-absent"
                :class="{ on: status[m.id] === false }"
                :aria-pressed="status[m.id] === false"
              >غائب</button>
            </div>
          </li>
        </ul>
      </template>
    </div>

    <!-- شريط الحفظ العائم -->
    <div class="fixed bottom-4 inset-x-0 z-10 px-4 pointer-events-none">
      <div class="att-savebar max-w-5xl mx-auto pointer-events-auto">
        <div class="text-sm min-w-0">
          <p v-if="dirty" class="att-bad font-extrabold">● فيه {{ dirtyCount }} تعديل لسه ما اتحفظش</p>
          <p v-else-if="lastSaved" class="att-ok font-extrabold">✓ تم الحفظ {{ lastSaved }}</p>
          <p v-else class="att-muted font-semibold">مفيش تعديلات</p>
          <p class="att-muted text-xs hidden sm:block mt-0.5">
            حاضر <b class="att-ok">{{ counts.present }}</b> •
            غائب <b class="att-bad">{{ counts.absent }}</b> •
            لم يحدد <b>{{ counts.unmarked }}</b>
          </p>
        </div>
        <button @click="onSaveClick" :disabled="saving || !dirty || members.length === 0" class="att-btn-save">
          {{ saving ? 'جارٍ الحفظ...' : 'حفظ الحضور' }}
        </button>
      </div>
    </div>

    <!-- سؤال عن اللي لم يحدد -->
    <transition name="fade">
      <div v-if="showUnmarkedPrompt" class="att-overlay" @click.self="showUnmarkedPrompt = false">
        <div class="att-modal" role="dialog" aria-modal="true">
          <h3 class="text-xl font-extrabold mb-1">فيه {{ counts.unmarked }} لسه ما اتحددش</h3>
          <p class="att-muted text-sm mb-5">تحب نسجّلهم غايبين، ولا نحفظ اللي اتحدد بس ونسيبهم من غير تسجيل؟</p>
          <div class="flex flex-col gap-2">
            <button class="att-btn-save !w-full" @click="doSave(true)">سجّلهم غياب واحفظ</button>
            <button class="att-btn-line !w-full" @click="doSave(false)">احفظ اللي اتحدد بس</button>
            <button class="att-muted text-sm font-semibold py-2 hover:underline" @click="showUnmarkedPrompt = false">رجوع للتعديل</button>
          </div>
        </div>
      </div>
    </transition>

    <QRScanner v-if="showScanner" @scanned="onScanned" @close="showScanner = false" />
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, onBeforeUnmount, watch } from 'vue'
import { useRouter, onBeforeRouteLeave } from 'vue-router'
import api from '../api/client'
import QRScanner from '../components/QRScanner.vue'
import SkeletonTable from '../components/SkeletonTable.vue'
import EmptyState from '../components/EmptyState.vue'

const router = useRouter()

const meetingTypes = [
  { value: 'prep', label: 'إعدادي' },
  { value: 'social', label: 'اجتماع عام' },
  { value: 'youth', label: 'شباب' },
  { value: 'other', label: 'أخرى' },
]

/* ---------- Date helpers (بالتوقيت المحلي، مش UTC) ---------- */
function toStr(d) {
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}
function todayStr() {
  return toStr(new Date())
}
function parseStr(s) {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/* ---------- State ---------- */
const members = ref([])
// id -> true (حاضر) | false (غائب) | null (لم يحدد)
const status = reactive({})
const baseline = ref({}) // آخر حالة اتحفظت على السيرفر
const date = ref(todayStr())
const meetingType = ref('prep')

const loading = ref(true)
const refreshing = ref(false)
const loadError = ref('')
const saving = ref(false)
const hasRecords = ref(false)
const lastSaved = ref('')

const showScanner = ref(false)
const showUnmarkedPrompt = ref(false)

const search = ref('')
const gradeFilter = ref('all')
const statusFilter = ref('all')

const notice = ref(null)
const highlightId = ref(null)

const noticeTone = computed(() => {
  const t = notice.value?.type
  return t === 'success' ? 't-aqua' : t === 'error' ? 't-coral' : 't-lapis'
})

/* ---------- Derived ---------- */
const isToday = computed(() => date.value === todayStr())
const isFuture = computed(() => date.value > todayStr())
const dateLabel = computed(() => {
  if (!date.value) return ''
  return parseStr(date.value).toLocaleDateString('ar-EG', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
})

const counts = computed(() => {
  let present = 0
  let absent = 0
  let unmarked = 0
  for (const m of members.value) {
    const s = status[m.id]
    if (s === true) present++
    else if (s === false) absent++
    else unmarked++
  }
  return { present, absent, unmarked, total: members.value.length }
})

const markedCount = computed(() => counts.value.present + counts.value.absent)
const attendanceRate = computed(() =>
  markedCount.value ? Math.round((counts.value.present / markedCount.value) * 100) : null,
)

const tiles = computed(() => [
  { key: 'all', label: 'الإجمالي', value: counts.value.total, tone: 'lapis' },
  { key: 'present', label: 'حاضر', value: counts.value.present, tone: 'aqua' },
  { key: 'absent', label: 'غائب', value: counts.value.absent, tone: 'coral' },
  { key: 'unmarked', label: 'لم يحدد', value: counts.value.unmarked, tone: 'muted' },
])

function pct(n) {
  return counts.value.total ? (n / counts.value.total) * 100 : 0
}

const dirtyCount = computed(() => {
  let n = 0
  for (const m of members.value) {
    if ((status[m.id] ?? null) !== (baseline.value[m.id] ?? null)) n++
  }
  return n
})
const dirty = computed(() => dirtyCount.value > 0)

/* ---------- Filtering ---------- */
function norm(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .trim()
}

const grades = computed(() => [...new Set(members.value.map((m) => m.grade).filter(Boolean))])

const filteredMembers = computed(() => {
  const q = norm(search.value)
  return members.value.filter((m) => {
    if (gradeFilter.value !== 'all' && m.grade !== gradeFilter.value) return false
    if (q && !norm(m.full_name).includes(q)) return false
    const s = status[m.id] ?? null
    if (statusFilter.value === 'present' && s !== true) return false
    if (statusFilter.value === 'absent' && s !== false) return false
    if (statusFilter.value === 'unmarked' && s !== null) return false
    return true
  })
})

const filtersActive = computed(
  () => !!search.value || gradeFilter.value !== 'all' || statusFilter.value !== 'all',
)
const bulkLabel = computed(() => (filtersActive.value ? `الظاهرين (${filteredMembers.value.length})` : 'الكل'))
const visibleUnmarked = computed(() => filteredMembers.value.filter((m) => (status[m.id] ?? null) === null).length)

function clearFilters() {
  search.value = ''
  gradeFilter.value = 'all'
  statusFilter.value = 'all'
}

/* ---------- Row styling ---------- */
function rowTone(id) {
  if (status[id] === true) return 't-aqua'
  if (status[id] === false) return 't-coral'
  return 't-muted'
}
function initial(name) {
  return (name || '?').trim().charAt(0)
}

/* ---------- Actions ---------- */
function setStatus(id, v) {
  status[id] = v
}
function markVisible(v) {
  filteredMembers.value.forEach((m) => (status[m.id] = v))
}
function markRestAbsent() {
  filteredMembers.value.forEach((m) => {
    if ((status[m.id] ?? null) === null) status[m.id] = false
  })
}
function shiftDay(days) {
  const d = parseStr(date.value)
  d.setDate(d.getDate() + days)
  date.value = toStr(d)
}
function goBack() {
  if (window.history.length > 1) router.back()
  else router.push('/')
}

/* ---------- Notices ---------- */
let noticeTimer
function notify(type, text, ms = 2500) {
  clearTimeout(noticeTimer)
  notice.value = { type, text }
  noticeTimer = setTimeout(() => (notice.value = null), ms)
}

/* ---------- Scan ---------- */
const scanning = new Set()

async function onScanned(rawId) {
  const id = Number(rawId)
  if (!Number.isFinite(id)) {
    notify('error', 'الكود مش صالح')
    return
  }
  const m = members.value.find((x) => x.id === id)
  if (!m) {
    notify('error', 'المخدوم مش موجود في القائمة')
    return
  }
  if (status[id] === true) {
    notify('info', `${m.full_name} متسجل حاضر بالفعل`)
    return
  }
  if (scanning.has(id)) return
  scanning.add(id)
  try {
    const { data } = await api.post('/attendance/scan', {
      member_id: id,
      date: date.value,
      meeting_type: meetingType.value,
    })
    status[id] = true
    baseline.value = { ...baseline.value, [id]: true } // اتحفظ على السيرفر فعلاً
    hasRecords.value = true
    highlightId.value = id
    setTimeout(() => {
      if (highlightId.value === id) highlightId.value = null
    }, 2500)
    notify('success', `✅ تم تسجيل ${data?.member?.full_name || m.full_name} حاضر`, 1800)
  } catch (e) {
    notify('error', e.response?.data?.message || 'فشل تسجيل الحضور')
  } finally {
    scanning.delete(id)
  }
}

/* ---------- Load ---------- */
let loadToken = 0

async function loadAttendance() {
  const token = ++loadToken
  refreshing.value = true
  loadError.value = ''
  try {
    const { data } = await api.get('/attendance', {
      params: { date: date.value, meeting_type: meetingType.value },
    })
    if (token !== loadToken) return // طلب أقدم، اتجاهله
    const saved = {}
    data.forEach((a) => {
      saved[a.member_id] = a.present === true || a.present === 1 || a.present === '1'
    })
    const snap = {}
    members.value.forEach((m) => {
      const v = saved[m.id] === undefined ? null : saved[m.id]
      status[m.id] = v
      snap[m.id] = v
    })
    baseline.value = snap
    hasRecords.value = data.length > 0
    lastSaved.value = ''
  } catch (e) {
    if (token !== loadToken) return
    console.error(e)
    loadError.value = e.response?.data?.message || 'فشل تحميل بيانات الحضور'
  } finally {
    if (token === loadToken) refreshing.value = false
  }
}

async function init() {
  loading.value = true
  loadError.value = ''
  try {
    const { data } = await api.get('/members')
    members.value = data
    await loadAttendance()
  } catch (e) {
    console.error(e)
    loadError.value = e.response?.data?.message || 'فشل تحميل المخدومين'
  } finally {
    loading.value = false
  }
}

function retry() {
  if (members.value.length) loadAttendance()
  else init()
}

/* ---------- Save ---------- */
function onSaveClick() {
  if (!dirty.value) return
  if (counts.value.unmarked > 0) showUnmarkedPrompt.value = true
  else doSave(false)
}

async function doSave(fillAbsent) {
  showUnmarkedPrompt.value = false

  const snapshot = {}
  members.value.forEach((m) => {
    let s = status[m.id] ?? null
    if (s === null && fillAbsent) {
      s = false
      status[m.id] = false
    }
    snapshot[m.id] = s
  })

  const records = members.value
    .filter((m) => snapshot[m.id] !== null)
    .map((m) => ({ member_id: m.id, present: snapshot[m.id] }))

  if (!records.length) {
    notify('error', 'حدد حضور أو غياب مخدوم واحد على الأقل')
    return
  }

  saving.value = true
  try {
    await api.post('/attendance', { date: date.value, meeting_type: meetingType.value, records })
    baseline.value = snapshot
    hasRecords.value = true
    lastSaved.value = new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })
    notify('success', `تم حفظ ${records.length} تسجيل ✅`)
  } catch (e) {
    notify('error', e.response?.data?.message || 'فشل الحفظ', 3500)
  } finally {
    saving.value = false
  }
}

/* ---------- تغيير التاريخ/الاجتماع مع حماية التعديلات ---------- */
let reverting = false
watch([date, meetingType], (_, [oldDate, oldType]) => {
  if (reverting) {
    reverting = false
    return
  }
  if (dirty.value && !window.confirm('فيه تعديلات لسه ما اتحفظتش، لو غيّرت هتضيع. تكمل؟')) {
    reverting = true
    date.value = oldDate
    meetingType.value = oldType
    return
  }
  loadAttendance()
})

/* ---------- حماية الخروج بتعديلات غير محفوظة ---------- */
function onBeforeUnload(e) {
  if (dirty.value) {
    e.preventDefault()
    e.returnValue = ''
  }
}

onBeforeRouteLeave(() => {
  if (dirty.value && !window.confirm('فيه تعديلات لسه ما اتحفظتش. تخرج برضه؟')) return false
})

onMounted(() => {
  window.addEventListener('beforeunload', onBeforeUnload)
  init()
})

onBeforeUnmount(() => {
  window.removeEventListener('beforeunload', onBeforeUnload)
  clearTimeout(noticeTimer)
})
</script>

<style>
/* نفس هوية الداشبورد: حبر + لازورد + زعفران + أكوا + مرجاني */
.att {
  --hero: 11 27 58; --lapis: 47 91 255; --aqua: 14 165 146; --saffron: 232 163 23; --coral: 226 85 88;
  --page: 243 246 252; --card: 255 255 255; --line: 228 233 243; --text: 14 27 51; --muted: 99 112 140;
  background: rgb(var(--page)); color: rgb(var(--text));
}
:is(.dark, [data-theme='dark']) .att {
  --hero: 20 36 84; --lapis: 125 154 255; --aqua: 45 212 191; --saffron: 251 191 36; --coral: 255 120 120;
  --page: 8 14 30; --card: 15 25 50; --line: 33 47 84; --text: 232 238 251; --muted: 142 158 192;
}
.att .t-lapis { --tone: var(--lapis); }
.att .t-aqua { --tone: var(--aqua); }
.att .t-saffron { --tone: var(--saffron); }
.att .t-coral { --tone: var(--coral); }
.att .t-muted { --tone: var(--muted); }
.att .att-muted { color: rgb(var(--muted)); }
.att .att-ok { color: rgb(var(--aqua)); }
.att .att-bad { color: rgb(var(--coral)); }
.att .att-link { color: rgb(var(--lapis)); }
.att .att-link:hover { text-decoration: underline; }
.att .att-num { color: rgb(var(--tone)); }
.att .att-card { background: rgb(var(--card)); border: 1px solid rgb(var(--line)); border-radius: 1.5rem; }

/* الهيرو */
.att .att-hero {
  position: relative; overflow: hidden; border-radius: 2rem; color: #fff;
  background:
    radial-gradient(55% 90% at 100% 0%, rgb(47 91 255 / 0.5), transparent 62%),
    radial-gradient(50% 80% at 0% 100%, rgb(20 184 166 / 0.32), transparent 62%),
    rgb(var(--hero));
}
.att .att-pill { display: inline-flex; align-items: center; gap: 0.3rem; padding: 0.35rem 0.9rem; border-radius: 99px; font-size: 0.75rem; font-weight: 700; background: rgb(255 255 255 / 0.12); border: 1px solid rgb(255 255 255 / 0.18); color: #fff; }
.att .att-glass { border-radius: 1.5rem; padding: 0.9rem 1.3rem; background: rgb(255 255 255 / 0.1); border: 1px solid rgb(255 255 255 / 0.2); backdrop-filter: blur(8px); }

/* الأزرار */
.att .att-btn-gold, .att .att-btn-solid, .att .att-btn-line, .att .att-btn-save { display: inline-flex; align-items: center; justify-content: center; gap: 0.5rem; border-radius: 1rem; font-size: 0.875rem; font-weight: 800; padding: 0.8rem 1.4rem; transition: all 0.15s; }
.att .att-btn-gold { background: rgb(var(--saffron)); color: #231703; box-shadow: 0 10px 24px -12px rgb(245 176 36 / 0.8); }
.att .att-btn-gold:hover { transform: translateY(-2px); }
.att .att-btn-solid { background: rgb(var(--hero)); color: #fff; }
.att .att-btn-line { border: 1px solid rgb(var(--line)); color: rgb(var(--text)); background: rgb(var(--card)); }
.att .att-btn-line:hover { border-color: rgb(var(--lapis) / 0.6); }
.att .att-btn-save { background: rgb(var(--aqua)); color: #fff; box-shadow: 0 10px 24px -12px rgb(var(--aqua) / 0.8); }
.att .att-btn-save:hover:not(:disabled) { transform: translateY(-1px); filter: brightness(1.05); }
.att .att-btn-save:disabled { opacity: 0.45; cursor: not-allowed; box-shadow: none; }
:is(.dark, [data-theme='dark']) .att .att-btn-save { color: #04201c; }

/* التاريخ والاجتماع */
.att .att-label { display: block; font-size: 0.8rem; font-weight: 800; margin-bottom: 0.4rem; }
.att .att-sq { width: 2.4rem; height: 2.6rem; border-radius: 0.8rem; border: 1px solid rgb(var(--line)); background: rgb(var(--card)); color: rgb(var(--text)); font-weight: 800; transition: all 0.15s; }
.att .att-sq:hover { background: rgb(var(--hero)); border-color: rgb(var(--hero)); color: #fff; }
.att .att-today { padding: 0 0.85rem; height: 2.6rem; border-radius: 0.8rem; font-size: 0.75rem; font-weight: 800; background: rgb(var(--lapis) / 0.12); color: rgb(var(--lapis)); }
.att .att-pill-soft { display: inline-flex; align-items: center; padding: 0.12rem 0.6rem; border-radius: 99px; font-size: 0.7rem; font-weight: 800; background: rgb(var(--tone) / 0.13); color: rgb(var(--tone)); }
.att .att-tabs { display: inline-flex; flex-wrap: wrap; gap: 4px; padding: 4px; border-radius: 1.1rem; background: rgb(var(--page)); border: 1px solid rgb(var(--line)); }
.att .att-tab { padding: 0.5rem 1rem; border-radius: 0.8rem; font-size: 0.85rem; font-weight: 800; color: rgb(var(--muted)); transition: all 0.15s; }
.att .att-tab.on { background: rgb(var(--hero)); color: #fff; }
.att .att-note { border-radius: 1rem; padding: 0.65rem 0.9rem; font-size: 0.78rem; font-weight: 700; background: rgb(var(--lapis) / 0.1); border: 1px solid rgb(var(--lapis) / 0.25); color: rgb(var(--lapis)); }

/* الحقول */
.att .att-input { width: 100%; border-radius: 1rem; border: 1px solid rgb(var(--line)); background: rgb(var(--card)); color: rgb(var(--text)); padding: 0.7rem 0.95rem; font-size: 0.875rem; transition: border-color 0.15s, box-shadow 0.15s; }
.att .att-input-search { padding-inline-start: 2.6rem; }
.att .att-input::placeholder { color: rgb(var(--muted)); }
.att .att-input:focus { outline: none; border-color: rgb(var(--lapis)); box-shadow: 0 0 0 3px rgb(var(--lapis) / 0.18); }

/* بطاقات الملخص */
.att .att-tile { text-align: center; padding: 0.9rem 0.5rem; border-radius: 1.4rem; background: rgb(var(--card)); border: 1px solid rgb(var(--line)); position: relative; overflow: hidden; transition: all 0.15s; }
.att .att-tile::before { content: ''; position: absolute; inset-inline: 0; top: 0; height: 3px; background: rgb(var(--tone)); }
.att .att-tile:hover { border-color: rgb(var(--tone) / 0.6); }
.att .att-tile.on { border-color: rgb(var(--tone)); box-shadow: 0 0 0 3px rgb(var(--tone) / 0.2); }

/* شريط التقدم */
.att .att-bar { display: flex; height: 10px; border-radius: 99px; overflow: hidden; background: rgb(var(--line)); }
.att .att-bar > i { display: block; height: 100%; background: rgb(var(--tone)); transition: width 0.4s ease; }

/* أزرار جماعية */
.att .att-bulk { padding: 0.55rem 0.9rem; border-radius: 0.85rem; font-size: 0.75rem; font-weight: 800; background: rgb(var(--tone) / 0.12); border: 1px solid rgb(var(--tone) / 0.3); color: rgb(var(--tone)); transition: all 0.15s; }
.att .att-bulk:hover { background: rgb(var(--tone) / 0.22); }
.att .att-bulk-line { background: rgb(var(--card)); border-color: rgb(var(--line)); color: rgb(var(--text)); }
.att .att-bulk-line:hover { background: rgb(var(--page)); }

/* صفوف المخدومين */
.att .att-row { position: relative; overflow: hidden; display: flex; align-items: center; gap: 0.8rem; padding: 0.7rem 0.85rem; border-radius: 1.2rem; background: rgb(var(--card)); border: 1px solid rgb(var(--line)); transition: border-color 0.15s, box-shadow 0.2s, background-color 0.2s; }
.att .att-row::before { content: ''; position: absolute; inset-block: 0; inset-inline-start: 0; width: 4px; background: rgb(var(--tone)); opacity: 0.85; }
.att .att-row.t-muted::before { opacity: 0.35; }
.att .att-row.flash { box-shadow: 0 0 0 3px rgb(var(--aqua) / 0.45); }
.att .att-avatar { width: 2.6rem; height: 2.6rem; border-radius: 0.95rem; display: grid; place-items: center; flex-shrink: 0; font-size: 0.9rem; font-weight: 800; background: rgb(var(--tone) / 0.14); color: rgb(var(--tone)); }

/* حاضر / غائب */
.att .att-seg { display: inline-flex; flex-shrink: 0; padding: 3px; gap: 3px; border-radius: 1rem; background: rgb(var(--page)); border: 1px solid rgb(var(--line)); }
.att .att-seg-btn { min-width: 3.4rem; padding: 0.55rem 0.85rem; border-radius: 0.75rem; font-size: 0.8rem; font-weight: 800; color: rgb(var(--muted)); transition: all 0.15s; }
.att .att-seg-btn.is-present:hover { background: rgb(var(--aqua) / 0.14); color: rgb(var(--aqua)); }
.att .att-seg-btn.is-absent:hover { background: rgb(var(--coral) / 0.14); color: rgb(var(--coral)); }
.att .att-seg-btn.is-present.on { background: rgb(var(--aqua)); color: #fff; }
.att .att-seg-btn.is-absent.on { background: rgb(var(--coral)); color: #fff; }
:is(.dark, [data-theme='dark']) .att .att-seg-btn.is-present.on { color: #04201c; }
:is(.dark, [data-theme='dark']) .att .att-seg-btn.is-absent.on { color: #2b0707; }

/* شريط الحفظ */
.att .att-savebar { display: flex; align-items: center; justify-content: space-between; gap: 0.75rem; padding: 0.7rem 0.8rem 0.7rem 0.9rem; border-radius: 1.5rem; background: rgb(var(--card) / 0.92); border: 1px solid rgb(var(--line)); backdrop-filter: blur(14px); box-shadow: 0 20px 40px -18px rgb(11 27 58 / 0.55); }

/* إشعار + نافذة */
.att .att-toast { padding: 0.75rem 1.1rem; border-radius: 1rem; font-size: 0.875rem; font-weight: 800; background: rgb(var(--card)); border: 1px solid rgb(var(--tone)); color: rgb(var(--tone)); box-shadow: 0 16px 32px -14px rgb(0 0 0 / 0.4); }
.att .att-overlay { position: fixed; inset: 0; z-index: 50; display: flex; align-items: flex-end; justify-content: center; padding: 1rem; background: rgb(6 12 28 / 0.6); backdrop-filter: blur(6px); }
@media (min-width: 640px) { .att .att-overlay { align-items: center; } }
.att .att-modal { width: 100%; max-width: 28rem; border-radius: 1.75rem; padding: 1.5rem; background: rgb(var(--card)); border: 1px solid rgb(var(--line)); box-shadow: 0 30px 60px -20px rgb(0 0 0 / 0.5); }

.att .fade-enter-active, .att .fade-leave-active { transition: opacity 0.25s ease; }
.att .fade-enter-from, .att .fade-leave-to { opacity: 0; }
.att a:focus-visible, .att button:focus-visible, .att input:focus-visible, .att select:focus-visible { outline: 2px solid rgb(var(--lapis)); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) { .att * { transition: none !important; } }
</style>