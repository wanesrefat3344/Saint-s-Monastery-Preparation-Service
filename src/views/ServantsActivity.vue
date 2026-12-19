<template>
  <div class="act min-h-screen px-4 sm:px-6 py-6 sm:py-9 pb-24" dir="rtl">
    <div class="max-w-7xl mx-auto">

      <!-- الهيرو -->
      <section class="act-hero mb-5">
        <svg viewBox="0 0 200 200" class="absolute -start-16 -bottom-20 w-72 h-72 pointer-events-none" aria-hidden="true">
          <circle cx="100" cy="100" r="96" fill="none" stroke="rgb(255 255 255 / .07)" stroke-width="1.5" />
          <circle cx="100" cy="100" r="68" fill="none" stroke="rgb(255 255 255 / .07)" stroke-width="1.5" />
          <path fill="rgb(255 255 255 / .06)" d="M92 52h16v40h40v16h-40v40H92v-40H52V92h40z" />
        </svg>

        <div class="relative p-6 sm:p-9 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-7">
          <div class="min-w-0">
            <button @click="goBack" class="act-pill hover:bg-white/20 transition-colors">
              <svg viewBox="0 0 24 24" class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
              رجوع
            </button>
            <h1 class="mt-4 text-3xl sm:text-5xl font-extrabold leading-tight">نشاط الخدام</h1>
            <p class="mt-2 text-[15px] leading-relaxed max-w-md" style="color: rgb(255 255 255 / .78)">
              {{ heroLine }}
            </p>
            <router-link to="/servant-attendance" class="act-btn-gold mt-6">
              <svg viewBox="0 0 24 24" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5" /></svg>
              تسجيل الحضور
            </router-link>
          </div>

          <div v-if="!loading && servants.length" class="act-glass self-start sm:self-center flex items-center gap-4">
            <div class="relative w-24 h-24 shrink-0">
              <svg viewBox="0 0 100 100" class="w-full h-full -rotate-90" aria-hidden="true">
                <circle cx="50" cy="50" r="42" fill="none" stroke="rgb(255 255 255 / .2)" stroke-width="9" />
                <circle cx="50" cy="50" r="42" fill="none" stroke="rgb(var(--saffron))" stroke-width="9" stroke-linecap="round"
                  :stroke-dasharray="RING_C" :stroke-dashoffset="ringOffset" style="transition: stroke-dashoffset 0.9s ease" />
              </svg>
              <span class="absolute inset-0 flex items-center justify-center text-2xl font-extrabold tabular-nums">{{ avgRate }}%</span>
            </div>
            <div>
              <p class="font-extrabold">متوسط الحضور</p>
              <p class="text-xs mt-1.5" style="color: rgb(255 255 255 / .75)">{{ withData.length }} خادم عندهم بيانات</p>
            </div>
          </div>
        </div>
      </section>

      <!-- الفلاتر -->
      <div v-if="!loading && servants.length > 0" class="flex gap-2 mb-5 flex-wrap">
        <button
          v-for="f in filters"
          :key="f.key"
          @click="activeFilter = f.key"
          class="act-chip"
          :class="{ on: activeFilter === f.key }"
        >
          {{ f.label }}
          <span class="act-chip-n">{{ f.count }}</span>
        </button>
      </div>

      <SkeletonCard v-if="loading" :count="6" />

      <div v-else-if="servants.length === 0" class="act-card">
        <EmptyState icon="👤" title="مفيش خدامين" description="لسه مفيش خدامين نشطين" tone="brand" />
      </div>

      <div v-else-if="filteredServants.length === 0" class="act-card text-center py-10">
        <p class="act-muted text-sm">مفيش خدامين في التصنيف ده</p>
      </div>

      <!-- الكروت -->
      <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <article v-for="s in filteredServants" :key="s.id" class="act-card act-person" :class="'t-' + statusTone(s)">

          <div class="flex items-start justify-between gap-3 mb-4">
            <div class="flex items-center gap-3.5 min-w-0">
              <span class="act-avatar">{{ (s.name || '?').charAt(0) }}</span>
              <div class="min-w-0">
                <h2 class="font-extrabold truncate">{{ s.name }}</h2>
                <p class="act-muted text-xs truncate mt-0.5" dir="ltr">{{ s.email }}</p>
                <p class="act-muted text-[11px] mt-0.5 opacity-80">{{ lastSeenText(s.last_attended) }}</p>
              </div>
            </div>
            <div class="flex flex-col items-end gap-1.5 shrink-0">
              <span class="act-pill-soft" :class="'t-' + levelTone(s.level)">{{ levelLabel(s.level) }}</span>
              <span v-if="s.total_meetings === 0" class="act-pill-soft t-muted">لسه متسجلش</span>
              <span v-else-if="s.attendance_rate === 100" class="act-pill-soft t-aqua">حاضر</span>
              <span v-else class="act-pill-soft t-coral">غايب</span>
            </div>
          </div>

          <!-- نسبة الحضور -->
          <div class="mb-4">
            <div class="flex items-center justify-between text-xs mb-1.5">
              <span class="act-muted font-semibold">نسبة الحضور</span>
              <span class="font-extrabold tabular-nums" :class="'t-' + rateTone(s.attendance_rate)" style="color: rgb(var(--tone))">{{ s.attendance_rate }}%</span>
            </div>
            <div class="act-bar" :class="'t-' + rateTone(s.attendance_rate)">
              <i :style="{ width: s.attendance_rate + '%' }"></i>
            </div>
          </div>

          <!-- أرقام -->
          <div class="grid grid-cols-3 gap-2 mb-4 text-center">
            <div class="act-tile">
              <p class="act-muted text-[11px] font-semibold">مخدومين</p>
              <p class="font-extrabold text-xl tabular-nums">{{ s.members_count }}</p>
            </div>
            <div class="act-tile">
              <p class="act-muted text-[11px] font-semibold">مجموعات</p>
              <p class="font-extrabold text-xl tabular-nums">{{ s.groups_count }}</p>
            </div>
            <div class="act-tile">
              <p class="act-muted text-[11px] font-semibold">افتقاد</p>
              <p class="font-extrabold text-xl tabular-nums">{{ s.followups_count }}</p>
            </div>
          </div>

          <!-- تحديات + تقييم -->
          <div class="flex items-center justify-between text-xs mb-4 act-muted gap-2">
            <span v-if="s.challenges_count > 0" class="font-semibold">🏆 {{ s.challenges_count }} تحدي</span>
            <span v-else class="opacity-60">🏆 مفيش تحديات</span>
            <span v-if="s.avg_score" class="font-semibold">
              ⭐ {{ s.avg_score }}/5
              <span class="opacity-70">({{ s.evaluations_count }} تقييم)</span>
            </span>
            <span v-else class="opacity-60">⭐ مفيش تقييم</span>
          </div>

          <!-- تفاصيل الحضور -->
          <div class="flex items-center gap-2 text-xs mb-4 flex-wrap">
            <span class="act-pill-soft t-aqua">{{ s.present_count }} حاضر</span>
            <span v-if="s.late_count > 0" class="act-pill-soft t-saffron">{{ s.late_count }} متأخر</span>
            <span v-if="s.absent_count > 0" class="act-pill-soft t-coral">{{ s.absent_count }} غايب</span>
          </div>

          <!-- التواصل -->
          <div v-if="s.phone" class="flex items-center gap-1.5 mb-3 flex-wrap">
            <a :href="`tel:${cleanPhone(s.phone)}`" class="act-act t-lapis">اتصال</a>
            <a :href="`https://wa.me/${waPhone(s.phone)}`" target="_blank" rel="noopener" class="act-act t-aqua">واتساب</a>
            <span class="act-muted text-[11px]" dir="ltr">{{ s.phone }}</span>
          </div>

          <!-- أزرار -->
          <div class="flex justify-end gap-1.5 pt-3 act-top-line">
            <router-link :to="`/servant-evaluation?servant=${s.id}`" class="act-act t-saffron">تقييم</router-link>
            <router-link :to="`/servants/${s.id}`" class="act-act t-lapis">عرض</router-link>
          </div>
        </article>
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

/* ---------- Summary ---------- */
const RING_C = 2 * Math.PI * 42
const withData = computed(() => servants.value.filter((s) => s.total_meetings > 0))
const avgRate = computed(() => {
  if (!withData.value.length) return 0
  const sum = withData.value.reduce((a, s) => a + (Number(s.attendance_rate) || 0), 0)
  return Math.round(sum / withData.value.length)
})
const ringOffset = computed(() => RING_C * (1 - Math.max(0, Math.min(100, avgRate.value)) / 100))
const needsCount = computed(
  () => servants.value.filter((s) => s.level === 'at_risk' || s.level === 'needs_attention').length
)
const heroLine = computed(() => {
  if (loading.value || !servants.value.length) return 'تقرير شامل لكل خادم: مين شغال ومين لا.'
  if (needsCount.value > 0) return `فيه ${needsCount.value} خدام محتاجين متابعة. تقرير شامل لكل خادم.`
  return 'كل الخدام ماشيين تمام. تقرير شامل لكل خادم.'
})

/* ---------- Filters ---------- */
const filters = computed(() => [
  { key: 'all', label: 'الكل', count: servants.value.length },
  { key: 'present', label: 'حاضر', count: servants.value.filter((s) => s.attendance_rate === 100).length },
  { key: 'absent', label: 'غايب', count: servants.value.filter((s) => s.total_meetings > 0 && s.attendance_rate < 100).length },
  { key: 'nodata', label: 'مفيش بيانات', count: servants.value.filter((s) => s.total_meetings === 0).length },
])

const filteredServants = computed(() => {
  if (activeFilter.value === 'all') return servants.value
  return servants.value.filter((s) => {
    if (activeFilter.value === 'present') return s.attendance_rate === 100
    if (activeFilter.value === 'absent') return s.total_meetings > 0 && s.attendance_rate < 100
    if (activeFilter.value === 'nodata') return s.total_meetings === 0
    return true
  })
})

/* ---------- Status helpers ---------- */
function statusTone(s) {
  if (s.total_meetings === 0) return 'muted'
  if (s.attendance_rate === 100) return 'aqua'
  if (s.attendance_rate >= 50) return 'saffron'
  return 'coral'
}

function levelLabel(level) {
  return {
    excellent: 'ممتاز',
    good: 'جيد',
    needs_attention: 'محتاج متابعة',
    at_risk: 'في خطر',
    no_data: 'مفيش بيانات',
  }[level] || level
}

function levelTone(level) {
  return { excellent: 'aqua', good: 'lapis', needs_attention: 'saffron', at_risk: 'coral', no_data: 'muted' }[level] || 'muted'
}

function rateTone(rate) {
  if (rate >= 80) return 'aqua'
  if (rate >= 60) return 'lapis'
  if (rate >= 40) return 'saffron'
  return 'coral'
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

<style>
/* نفس هوية الداشبورد: حبر + لازورد + زعفران + أكوا + مرجاني */
.act {
  --hero: 11 27 58; --lapis: 47 91 255; --aqua: 14 165 146; --saffron: 232 163 23; --coral: 226 85 88;
  --page: 243 246 252; --card: 255 255 255; --line: 228 233 243; --text: 14 27 51; --muted: 99 112 140;
  background: rgb(var(--page)); color: rgb(var(--text));
}
:is(.dark, [data-theme='dark']) .act {
  --hero: 20 36 84; --lapis: 125 154 255; --aqua: 45 212 191; --saffron: 251 191 36; --coral: 255 120 120;
  --page: 8 14 30; --card: 15 25 50; --line: 33 47 84; --text: 232 238 251; --muted: 142 158 192;
}
.act .t-lapis { --tone: var(--lapis); }
.act .t-aqua { --tone: var(--aqua); }
.act .t-saffron { --tone: var(--saffron); }
.act .t-coral { --tone: var(--coral); }
.act .t-muted { --tone: var(--muted); }
.act .act-muted { color: rgb(var(--muted)); }

/* الهيرو */
.act .act-hero {
  position: relative; overflow: hidden; border-radius: 2rem; color: #fff;
  background:
    radial-gradient(55% 90% at 100% 0%, rgb(47 91 255 / 0.5), transparent 62%),
    radial-gradient(50% 80% at 0% 100%, rgb(20 184 166 / 0.32), transparent 62%),
    rgb(var(--hero));
}
.act .act-pill { display: inline-flex; align-items: center; gap: 0.3rem; padding: 0.35rem 0.9rem; border-radius: 99px; font-size: 0.75rem; font-weight: 700; background: rgb(255 255 255 / 0.12); border: 1px solid rgb(255 255 255 / 0.18); color: #fff; }
.act .act-glass { border-radius: 1.75rem; padding: 1rem 1.25rem; background: rgb(255 255 255 / 0.1); border: 1px solid rgb(255 255 255 / 0.2); backdrop-filter: blur(8px); }
.act .act-btn-gold { display: inline-flex; align-items: center; gap: 0.5rem; border-radius: 1rem; padding: 0.8rem 1.5rem; font-size: 0.875rem; font-weight: 800; background: rgb(var(--saffron)); color: #231703; box-shadow: 0 10px 24px -10px rgb(245 176 36 / 0.7); transition: transform 0.15s; }
.act .act-btn-gold:hover { transform: translateY(-2px); }

/* الفلاتر */
.act .act-chip { display: inline-flex; align-items: center; gap: 0.5rem; padding: 0.5rem 0.95rem; border-radius: 99px; font-size: 0.8rem; font-weight: 800; background: rgb(var(--card)); border: 1px solid rgb(var(--line)); color: rgb(var(--muted)); transition: all 0.15s; }
.act .act-chip:hover { border-color: rgb(var(--lapis) / 0.6); color: rgb(var(--text)); }
.act .act-chip.on { background: rgb(var(--hero)); border-color: rgb(var(--hero)); color: #fff; }
.act .act-chip-n { min-width: 1.4rem; text-align: center; padding: 0 0.4rem; border-radius: 99px; font-size: 0.7rem; background: rgb(var(--line)); color: rgb(var(--text)); }
.act .act-chip.on .act-chip-n { background: rgb(255 255 255 / 0.2); color: #fff; }

/* الكروت */
.act .act-card { background: rgb(var(--card)); border: 1px solid rgb(var(--line)); border-radius: 1.5rem; padding: 1.1rem; }
.act .act-person { position: relative; overflow: hidden; padding: 1.25rem 1.25rem 1.25rem 1.25rem; transition: transform 0.15s ease, border-color 0.15s, box-shadow 0.15s; }
.act .act-person::before { content: ''; position: absolute; inset-block: 0; inset-inline-start: 0; width: 4px; background: rgb(var(--tone)); }
.act .act-person:hover { transform: translateY(-2px); border-color: rgb(var(--tone) / 0.55); box-shadow: 0 14px 30px -18px rgb(var(--tone) / 0.7); }
.act .act-top-line { border-top: 1px solid rgb(var(--line)); }
.act .act-avatar { width: 3rem; height: 3rem; border-radius: 1rem; display: grid; place-items: center; flex-shrink: 0; font-size: 1.2rem; font-weight: 800; background: rgb(var(--tone) / 0.14); color: rgb(var(--tone)); }
.act .act-pill-soft { display: inline-flex; align-items: center; padding: 0.18rem 0.65rem; border-radius: 99px; font-size: 0.7rem; font-weight: 800; background: rgb(var(--tone) / 0.13); color: rgb(var(--tone)); }
.act .act-bar { height: 8px; border-radius: 99px; background: rgb(var(--line)); overflow: hidden; }
.act .act-bar > i { display: block; height: 100%; border-radius: inherit; background: rgb(var(--tone)); transition: width 0.6s ease; }
.act .act-tile { border-radius: 1rem; padding: 0.6rem 0.4rem; background: rgb(var(--page)); border: 1px solid rgb(var(--line)); }
.act .act-act { display: inline-flex; align-items: center; padding: 0.35rem 0.85rem; border-radius: 0.75rem; font-size: 0.75rem; font-weight: 800; background: rgb(var(--tone) / 0.12); color: rgb(var(--tone)); transition: all 0.15s; }
.act .act-act:hover { background: rgb(var(--tone)); color: #fff; }

.act a:focus-visible, .act button:focus-visible { outline: 2px solid rgb(var(--lapis)); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) { .act * { transition: none !important; } }
</style>