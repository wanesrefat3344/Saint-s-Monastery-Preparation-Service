<template>
  <div class="rep min-h-screen px-4 sm:px-6 py-6 sm:py-9 pb-24" dir="rtl">
    <div class="max-w-6xl mx-auto">

      <!-- الهيرو -->
      <section class="rep-hero mb-5">
        <svg viewBox="0 0 200 200" class="absolute -start-16 -bottom-20 w-72 h-72 pointer-events-none" aria-hidden="true">
          <circle cx="100" cy="100" r="96" fill="none" stroke="rgb(255 255 255 / .07)" stroke-width="1.5" />
          <circle cx="100" cy="100" r="68" fill="none" stroke="rgb(255 255 255 / .07)" stroke-width="1.5" />
          <path fill="rgb(255 255 255 / .06)" d="M92 52h16v40h40v16h-40v40H92v-40H52V92h40z" />
        </svg>

        <div class="relative p-6 sm:p-9 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-7">
          <div class="min-w-0">
            <router-link to="/" class="rep-pill rep-noprint hover:bg-white/20 transition-colors">
              <svg viewBox="0 0 24 24" class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
              الرئيسية
            </router-link>
            <h1 class="mt-4 text-3xl sm:text-5xl font-extrabold leading-tight">التقارير</h1>
            <p class="mt-2 text-[15px] leading-relaxed max-w-md" style="color: rgb(255 255 255 / .78)">نظرة شاملة على الخدمة خلال آخر {{ weeksLimit }} اجتماعات.</p>
            <button @click="exportPDF" class="rep-btn-gold rep-noprint mt-6">
              <svg viewBox="0 0 24 24" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9V3h12v6M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2M6 14h12v7H6z" /></svg>
              تصدير PDF
            </button>
          </div>

          <div v-if="!loading" class="rep-glass self-start sm:self-center flex items-center gap-4">
            <div class="relative w-24 h-24 shrink-0">
              <svg viewBox="0 0 100 100" class="w-full h-full -rotate-90" aria-hidden="true">
                <circle cx="50" cy="50" r="42" fill="none" stroke="rgb(255 255 255 / .2)" stroke-width="9" />
                <circle cx="50" cy="50" r="42" fill="none" stroke="rgb(var(--saffron))" stroke-width="9" stroke-linecap="round"
                  :stroke-dasharray="RING_C" :stroke-dashoffset="ringOffset" style="transition: stroke-dashoffset 0.9s ease" />
              </svg>
              <span class="absolute inset-0 flex items-center justify-center text-2xl font-extrabold tabular-nums">{{ avgAttendance }}%</span>
            </div>
            <div>
              <p class="font-extrabold">متوسط الحضور</p>
              <p class="text-xs mt-1.5" style="color: rgb(255 255 255 / .75)">{{ weekDates.length }} اجتماع</p>
            </div>
          </div>
        </div>
      </section>

      <!-- فترة التقرير -->
      <div class="rep-card p-3 sm:p-4 mb-5 flex items-center gap-3 flex-wrap rep-noprint">
        <span class="rep-muted text-sm font-semibold">آخر</span>
        <div class="rep-tabs" role="group" aria-label="عدد الأسابيع">
          <button
            v-for="n in [4, 8, 12]"
            :key="n"
            @click="weeksLimit = n"
            class="rep-tab"
            :class="{ on: weeksLimit === n }"
            :aria-pressed="weeksLimit === n"
          >{{ n }} أسابيع</button>
        </div>
      </div>

      <div v-if="loading" class="rep-card text-center py-16 rep-muted">
        <div class="rep-spin mb-3"></div>
        جارٍ التحميل...
      </div>

      <template v-else>
        <!-- الإحصائيات -->
        <section class="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
          <StatCard label="إجمالي المخدومين" :value="members.length" tone="lapis" />
          <StatCard label="متوسط الحضور" :value="`${avgAttendance}%`" :tone="avgAttendance >= 70 ? 'aqua' : 'coral'" />
          <StatCard label="أكثر الملتزمين" :value="topAttendees.length" tone="aqua" />
          <StatCard label="أكثر الغايبين" :value="topAbsentees.length" tone="coral" />
        </section>

        <!-- خريطة الحرارة -->
        <section class="rep-card p-5 sm:p-6 mb-5">
          <div class="flex items-center justify-between gap-3 flex-wrap mb-4">
            <h2 class="text-xl font-extrabold">خريطة حرارة الحضور</h2>
            <div class="flex items-center gap-3 text-xs rep-muted font-semibold">
              <span class="inline-flex items-center gap-1.5"><i class="rep-key t-aqua"></i>حاضر</span>
              <span class="inline-flex items-center gap-1.5"><i class="rep-key t-coral"></i>غايب</span>
              <span class="inline-flex items-center gap-1.5"><i class="rep-key t-muted"></i>غير مسجل</span>
            </div>
          </div>

          <div v-if="weekDates.length === 0" class="text-center rep-muted py-8 text-sm">مفيش بيانات حضور لسه</div>
          <div v-else class="overflow-x-auto rep-scroll">
            <table class="w-full text-xs border-separate" style="border-spacing: 0 4px">
              <thead>
                <tr>
                  <th class="rep-sticky text-start px-3 py-2 font-extrabold">الاسم</th>
                  <th v-for="d in weekDates" :key="d" class="text-center px-1 py-2 font-bold rep-muted min-w-[48px]">{{ formatShortDate(d) }}</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="m in members" :key="m.id" class="rep-tr">
                  <td class="rep-sticky px-3 py-1.5">
                    <router-link :to="`/members/${m.id}`" class="font-bold hover:underline whitespace-nowrap">{{ m.full_name }}</router-link>
                  </td>
                  <td v-for="d in weekDates" :key="d" class="text-center px-1 py-1.5">
                    <span class="rep-cell" :class="cellTone(m.id, d)">{{ cellIcon(m.id, d) }}</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <!-- القوائم -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <section class="rep-card p-5 sm:p-6">
            <h2 class="text-xl font-extrabold mb-4 flex items-center gap-2">
              <span class="rep-chip t-aqua">🏆</span>
              أكثر الملتزمين
            </h2>
            <div v-if="topAttendees.length === 0" class="text-center rep-muted py-6 text-sm">مفيش بيانات</div>
            <ul v-else class="rep-divide">
              <li v-for="(m, i) in topAttendees" :key="m.id" class="py-3">
                <div class="flex items-center justify-between gap-3 text-sm">
                  <div class="flex items-center gap-3 min-w-0">
                    <span class="rep-rank t-aqua">{{ i + 1 }}</span>
                    <router-link :to="`/members/${m.id}`" class="font-extrabold truncate hover:underline">{{ m.full_name }}</router-link>
                  </div>
                  <span class="rep-pill-soft t-aqua tabular-nums">{{ m.attended }} / {{ m.total }}</span>
                </div>
                <div class="rep-bar t-aqua mt-2"><i :style="{ width: Math.round((m.attended / m.total) * 100) + '%' }"></i></div>
              </li>
            </ul>
          </section>

          <section class="rep-card p-5 sm:p-6">
            <h2 class="text-xl font-extrabold mb-4 flex items-center gap-2">
              <span class="rep-chip t-coral">🚨</span>
              أكثر الغايبين
            </h2>
            <div v-if="topAbsentees.length === 0" class="text-center rep-muted py-6 text-sm">مفيش بيانات</div>
            <ul v-else class="rep-divide">
              <li v-for="(m, i) in topAbsentees" :key="m.id" class="py-3">
                <div class="flex items-center justify-between gap-3 text-sm">
                  <div class="flex items-center gap-3 min-w-0">
                    <span class="rep-rank t-coral">{{ i + 1 }}</span>
                    <router-link :to="`/members/${m.id}`" class="font-extrabold truncate hover:underline">{{ m.full_name }}</router-link>
                  </div>
                  <span class="rep-pill-soft t-coral tabular-nums">{{ m.absent }} غياب</span>
                </div>
                <div class="rep-bar t-coral mt-2"><i :style="{ width: Math.round((m.absent / topAbsentees[0].absent) * 100) + '%' }"></i></div>
              </li>
            </ul>
          </section>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, h } from 'vue'
import api from '../api/client'

// بطاقة إحصائية
const StatCard = {
  props: ['label', 'value', 'tone'],
  setup(props) {
    return () =>
      h('div', { class: ['rep-stat', 't-' + (props.tone || 'lapis')] }, [
        h('p', { class: 'rep-muted text-xs font-semibold mb-2' }, props.label),
        h('p', { class: 'rep-num text-3xl font-extrabold tabular-nums leading-none' }, String(props.value)),
      ])
  },
}

const members = ref([])
const attendanceData = ref({})
const loading = ref(false)
const weeksLimit = ref(8)

const RING_C = 2 * Math.PI * 42

// أول سجل لكل تاريخ (نفس سلوك البحث القديم لكن بدون تكرار المسح)
const recordsByDate = computed(() => {
  const map = {}
  for (const k of Object.keys(attendanceData.value)) {
    const d = k.split('_')[0]
    if (!(d in map)) map[d] = attendanceData.value[k]
  }
  return map
})

const weekDates = computed(() => {
  return Object.keys(attendanceData.value)
    .map((k) => k.split('_')[0])
    .filter((v, i, a) => a.indexOf(v) === i)
    .sort()
    .reverse()
    .slice(0, weeksLimit.value)
    .reverse()
})

function getRecordsForDate(d) {
  return recordsByDate.value[d] || null
}

function cellTone(memberId, date) {
  const records = getRecordsForDate(date)
  if (!records || records[memberId] === undefined) return 't-muted rep-cell-none'
  return records[memberId] ? 't-aqua' : 't-coral'
}

function cellIcon(memberId, date) {
  const records = getRecordsForDate(date)
  if (!records || records[memberId] === undefined) return '·'
  return records[memberId] ? '✓' : '✗'
}

const avgAttendance = computed(() => {
  let total = 0, present = 0
  weekDates.value.forEach((d) => {
    const records = getRecordsForDate(d)
    if (!records) return
    Object.values(records).forEach((v) => { total++; if (v) present++ })
  })
  return total === 0 ? 0 : Math.round((present / total) * 100)
})

const ringOffset = computed(() => RING_C * (1 - Math.max(0, Math.min(100, avgAttendance.value)) / 100))

const topAttendees = computed(() => {
  return members.value.map((m) => {
    let attended = 0, total = 0
    weekDates.value.forEach((d) => {
      const records = getRecordsForDate(d)
      if (records && records[m.id] !== undefined) {
        total++
        if (records[m.id]) attended++
      }
    })
    return { ...m, attended, total }
  })
  .filter((m) => m.total > 0)
  .sort((a, b) => (b.attended / b.total) - (a.attended / a.total))
  .slice(0, 5)
})

const topAbsentees = computed(() => {
  return members.value.map((m) => {
    let absent = 0
    weekDates.value.forEach((d) => {
      const records = getRecordsForDate(d)
      if (records && records[m.id] === false) absent++
    })
    return { ...m, absent }
  })
  .filter((m) => m.absent > 0)
  .sort((a, b) => b.absent - a.absent)
  .slice(0, 5)
})

function formatShortDate(d) {
  if (!d) return ''
  const date = new Date(d)
  return `${date.getDate()}/${date.getMonth() + 1}`
}

function exportPDF() { window.print() }

async function loadData() {
  loading.value = true
  try {
    const [membersRes, attendanceRes] = await Promise.all([
      api.get('/members'),
      api.get('/attendance'),
    ])
    members.value = membersRes.data

    const amap = {}
    attendanceRes.data.forEach((a) => {
      const key = `${a.date.slice(0, 10)}_${a.meeting_type}`
      if (!amap[key]) amap[key] = {}
      amap[key][a.member_id] = a.present
    })
    attendanceData.value = amap
  } catch (e) {
    console.error(e)
  } finally {
    loading.value = false
  }
}

onMounted(loadData)
</script>

<style>
/* نفس هوية الداشبورد: حبر + لازورد + زعفران + أكوا + مرجاني */
.rep {
  --hero: 11 27 58; --lapis: 47 91 255; --aqua: 14 165 146; --saffron: 232 163 23; --coral: 226 85 88;
  --page: 243 246 252; --card: 255 255 255; --line: 228 233 243; --text: 14 27 51; --muted: 99 112 140;
  background: rgb(var(--page)); color: rgb(var(--text));
}
:is(.dark, [data-theme='dark']) .rep {
  --hero: 20 36 84; --lapis: 125 154 255; --aqua: 45 212 191; --saffron: 251 191 36; --coral: 255 120 120;
  --page: 8 14 30; --card: 15 25 50; --line: 33 47 84; --text: 232 238 251; --muted: 142 158 192;
}
.rep .t-lapis { --tone: var(--lapis); }
.rep .t-aqua { --tone: var(--aqua); }
.rep .t-saffron { --tone: var(--saffron); }
.rep .t-coral { --tone: var(--coral); }
.rep .t-muted { --tone: var(--muted); }
.rep .rep-muted { color: rgb(var(--muted)); }
.rep .rep-num { color: rgb(var(--tone)); }
.rep .rep-card { background: rgb(var(--card)); border: 1px solid rgb(var(--line)); border-radius: 1.75rem; }
.rep .rep-divide > * + * { border-top: 1px solid rgb(var(--line)); }

/* الهيرو */
.rep .rep-hero {
  position: relative; overflow: hidden; border-radius: 2rem; color: #fff;
  background:
    radial-gradient(55% 90% at 100% 0%, rgb(47 91 255 / 0.5), transparent 62%),
    radial-gradient(50% 80% at 0% 100%, rgb(20 184 166 / 0.32), transparent 62%),
    rgb(var(--hero));
}
.rep .rep-pill { display: inline-flex; align-items: center; gap: 0.3rem; padding: 0.35rem 0.9rem; border-radius: 99px; font-size: 0.75rem; font-weight: 700; background: rgb(255 255 255 / 0.12); border: 1px solid rgb(255 255 255 / 0.18); color: #fff; }
.rep .rep-glass { border-radius: 1.75rem; padding: 1rem 1.25rem; background: rgb(255 255 255 / 0.1); border: 1px solid rgb(255 255 255 / 0.2); backdrop-filter: blur(8px); }
.rep .rep-btn-gold { display: inline-flex; align-items: center; gap: 0.5rem; border-radius: 1rem; padding: 0.8rem 1.5rem; font-size: 0.875rem; font-weight: 800; background: rgb(var(--saffron)); color: #231703; box-shadow: 0 10px 24px -10px rgb(245 176 36 / 0.7); transition: transform 0.15s; }
.rep .rep-btn-gold:hover { transform: translateY(-2px); }

/* التبويبات */
.rep .rep-tabs { display: inline-flex; padding: 4px; border-radius: 1.1rem; background: rgb(var(--page)); border: 1px solid rgb(var(--line)); }
.rep .rep-tab { padding: 0.5rem 1rem; border-radius: 0.85rem; font-size: 0.8rem; font-weight: 800; color: rgb(var(--muted)); transition: all 0.15s; }
.rep .rep-tab.on { background: rgb(var(--hero)); color: #fff; }

/* الإحصائيات */
.rep .rep-stat { position: relative; overflow: hidden; background: rgb(var(--card)); border: 1px solid rgb(var(--line)); border-radius: 1.5rem; padding: 1.1rem 1.2rem; }
.rep .rep-stat::before { content: ''; position: absolute; inset-inline: 0; top: 0; height: 3px; background: rgb(var(--tone)); }

/* خريطة الحرارة */
.rep .rep-sticky { position: sticky; inset-inline-start: 0; z-index: 10; background: rgb(var(--card)); }
.rep .rep-tr:hover td { background: rgb(var(--page) / 0.7); }
.rep .rep-cell { display: inline-grid; place-items: center; width: 1.65rem; height: 1.65rem; border-radius: 0.55rem; font-size: 0.75rem; font-weight: 800; background: rgb(var(--tone) / 0.16); color: rgb(var(--tone)); }
.rep .rep-cell-none { background: rgb(var(--muted) / 0.1); }
.rep .rep-key { display: inline-block; width: 0.8rem; height: 0.8rem; border-radius: 0.3rem; background: rgb(var(--tone) / 0.5); }
.rep .rep-scroll { scrollbar-width: thin; }

/* القوائم */
.rep .rep-chip { width: 2.25rem; height: 2.25rem; border-radius: 0.8rem; display: grid; place-items: center; background: rgb(var(--tone) / 0.14); font-size: 1rem; }
.rep .rep-rank { width: 1.8rem; height: 1.8rem; border-radius: 0.6rem; display: grid; place-items: center; flex-shrink: 0; font-size: 0.8rem; font-weight: 800; background: rgb(var(--tone) / 0.14); color: rgb(var(--tone)); }
.rep .rep-pill-soft { display: inline-flex; align-items: center; padding: 0.15rem 0.65rem; border-radius: 99px; font-size: 0.72rem; font-weight: 800; background: rgb(var(--tone) / 0.13); color: rgb(var(--tone)); white-space: nowrap; }
.rep .rep-bar { height: 6px; border-radius: 99px; background: rgb(var(--line)); overflow: hidden; }
.rep .rep-bar > i { display: block; height: 100%; border-radius: inherit; background: rgb(var(--tone)); transition: width 0.6s ease; }
.rep .rep-spin { width: 1.8rem; height: 1.8rem; margin: 0 auto; border-radius: 99px; border: 2px solid rgb(var(--line)); border-top-color: rgb(var(--lapis)); animation: rep-spin 0.8s linear infinite; }
@keyframes rep-spin { to { transform: rotate(360deg); } }

.rep a:focus-visible, .rep button:focus-visible { outline: 2px solid rgb(var(--lapis)); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) { .rep * { transition: none !important; animation: none !important; } }

/* الطباعة: ورقة بيضاء من غير أزرار */
@media print {
  .rep .rep-noprint { display: none !important; }
  .rep { --page: 255 255 255; background: #fff !important; }
  .rep .rep-hero { background: rgb(var(--hero)) !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .rep .rep-card, .rep .rep-stat { break-inside: avoid; }
  .rep .rep-cell, .rep .rep-bar > i, .rep .rep-rank, .rep .rep-pill-soft { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
}
</style>