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
            <h1 class="mt-4 text-3xl sm:text-5xl font-extrabold leading-tight">قائمة المخدومين</h1>
            <p class="mt-2 text-[15px] leading-relaxed max-w-md" style="color: rgb(255 255 255 / .78)">
              {{ heroLine }}
            </p>
            <div class="mt-6 flex items-center gap-2.5 flex-wrap">
              <router-link to="/members/new" class="act-btn-gold">
                <svg viewBox="0 0 24 24" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
                تسجيل مخدوم
              </router-link>
              <button @click="exportExcel" :disabled="filtered.length === 0" class="act-btn-glass">
                <svg viewBox="0 0 24 24" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12m0 0-4-4m4 4 4-4M5 21h14" /></svg>
                تصدير Excel
              </button>
            </div>
          </div>

          <div v-if="!loading && members.length" class="act-glass self-start sm:self-center flex items-center gap-5">
            <div class="text-center">
              <p class="text-4xl font-extrabold tabular-nums leading-none">{{ members.length }}</p>
              <p class="text-xs mt-2" style="color: rgb(255 255 255 / .75)">إجمالي المخدومين</p>
            </div>
            <span class="w-px self-stretch" style="background: rgb(255 255 255 / .2)"></span>
            <div class="text-center">
              <p class="text-4xl font-extrabold tabular-nums leading-none" style="color: rgb(var(--saffron))">{{ highRiskCount }}</p>
              <p class="text-xs mt-2" style="color: rgb(255 255 255 / .75)">خطر عالي</p>
            </div>
          </div>
        </div>
      </section>

      <!-- البحث والفلاتر -->
      <div class="act-card mb-4">
        <div class="act-search">
          <svg viewBox="0 0 24 24" class="w-4 h-4 shrink-0 act-muted" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
          <input v-model="search" type="text" placeholder="ابحث بالاسم أو الهاتف..." aria-label="بحث" />
          <button v-if="search" @click="search = ''" class="act-muted text-xs font-bold" aria-label="مسح البحث">✕</button>
        </div>

        <div class="grid grid-cols-2 lg:grid-cols-5 gap-2.5 mt-3">
          <select
            v-for="f in filterDefs"
            :key="f.key"
            class="act-field"
            :value="filterValues[f.key]"
            :aria-label="f.label"
            @change="updateFilter(f.key, $event.target.value)"
          >
            <option value="">{{ f.placeholder }}</option>
            <option v-for="o in f.options" :key="o.value" :value="o.value">{{ o.label }}</option>
          </select>
          <button v-if="hasActiveFilters" @click="clearFilters" class="act-act t-coral justify-center">مسح الفلاتر</button>
        </div>
      </div>

      <!-- فلتر الخطر -->
      <div class="flex gap-2 mb-5 flex-wrap">
        <button
          v-for="r in riskFilters"
          :key="r.key"
          @click="filterRisk = r.key"
          class="act-chip"
          :class="{ on: filterRisk === r.key }"
        >
          {{ r.label }}
          <span class="act-chip-n">{{ r.count }}</span>
        </button>
      </div>

      <!-- رسالة نجاح -->
      <transition name="fade">
        <div v-if="successMessage" class="act-alert mb-4" role="status">{{ successMessage }}</div>
      </transition>

      <SkeletonTable v-if="loading" :rows="10" :columns="7" />

      <div v-else-if="filtered.length === 0" class="act-card">
        <EmptyState
          icon="👥"
          :title="members.length === 0 ? 'مفيش مخدومين لسه' : 'مفيش نتائج مطابقة'"
          :description="members.length === 0 ? 'ابدأ بتسجيل أول مخدوم في الخدمة' : 'جرّب تغيّر الفلاتر أو تدوّر بكلمة تانية'"
          :tone="members.length === 0 ? 'brand' : 'navy'"
        >
          <template #actions>
            <router-link v-if="members.length === 0" to="/members/new" class="act-btn-gold">+ سجّل أول مخدوم</router-link>
            <button v-else @click="clearFilters" class="act-act t-lapis">مسح الفلاتر</button>
          </template>
        </EmptyState>
      </div>

      <template v-else>
        <!-- جدول الديسكتوب -->
        <div class="act-card act-table-wrap hidden md:block">
          <div class="overflow-x-auto">
            <table class="act-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>الاسم</th>
                  <th class="text-center">الخطر</th>
                  <th>الصف</th>
                  <th class="hidden lg:table-cell">المجموعة</th>
                  <th class="hidden lg:table-cell">ولي الأمر</th>
                  <th>الهاتف</th>
                  <th>البلد</th>
                  <th class="hidden xl:table-cell">الخادم</th>
                  <th>إجراءات</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(m, i) in paginatedItems" :key="m.id" :class="'t-' + riskTone(riskMap[m.id]?.level)">
                  <td class="act-muted text-xs tabular-nums">{{ (currentPage - 1) * pageSize + i + 1 }}</td>
                  <td>
                    <router-link :to="`/members/${m.id}`" class="flex items-center gap-2.5 min-w-0">
                      <span class="act-avatar act-avatar-sm">{{ (m.full_name || '?').charAt(0) }}</span>
                      <span class="font-extrabold truncate">{{ m.full_name }}</span>
                    </router-link>
                  </td>
                  <td class="text-center">
                    <span class="act-pill-soft">{{ riskLabel(riskMap[m.id]?.level) }}</span>
                  </td>
                  <td><span class="act-pill-soft t-saffron whitespace-nowrap">{{ m.grade }}</span></td>
                  <td class="hidden lg:table-cell">
                    <span v-if="m.group_name" class="act-pill-soft t-lapis">{{ m.group_name }}</span>
                    <span v-else class="act-muted">—</span>
                  </td>
                  <td class="hidden lg:table-cell">{{ m.parent_name }}</td>
                  <td class="text-xs tabular-nums"><span dir="ltr">{{ m.parent_phone }}</span></td>
                  <td class="act-muted text-xs">{{ m.address || '—' }}</td>
                  <td class="act-muted text-xs hidden xl:table-cell">{{ m.servant_name || '—' }}</td>
                  <td>
                    <div class="flex items-center gap-1.5">
                      <router-link :to="`/members/${m.id}`" class="act-act t-lapis">عرض</router-link>
                      <button v-if="user.role === 'admin'" @click="remove(m.id, m.full_name)" class="act-act t-coral">حذف</button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- كروت الموبايل -->
        <div class="md:hidden grid grid-cols-1 gap-3">
          <article v-for="m in paginatedItems" :key="m.id" class="act-card act-person" :class="'t-' + riskTone(riskMap[m.id]?.level)">
            <router-link :to="`/members/${m.id}`" class="flex items-start justify-between gap-3 mb-3">
              <div class="flex items-center gap-3.5 min-w-0">
                <span class="act-avatar">{{ (m.full_name || '?').charAt(0) }}</span>
                <div class="min-w-0">
                  <h2 class="font-extrabold truncate">{{ m.full_name }}</h2>
                  <p class="act-muted text-xs mt-0.5">{{ m.grade }}</p>
                </div>
              </div>
              <span class="act-pill-soft shrink-0">{{ riskLabel(riskMap[m.id]?.level) }}</span>
            </router-link>

            <div class="space-y-2 text-xs mb-3">
              <div v-if="m.group_name" class="flex items-center gap-2">
                <span class="act-muted shrink-0">المجموعة:</span>
                <span class="act-pill-soft t-lapis truncate">{{ m.group_name }}</span>
              </div>
              <div v-if="m.parent_name" class="flex items-center gap-2">
                <span class="act-muted shrink-0">ولي الأمر:</span>
                <span class="font-bold truncate">{{ m.parent_name }}</span>
                <span v-if="m.relation" class="act-muted">({{ m.relation }})</span>
              </div>
              <div v-if="m.member_phone" class="flex items-center gap-2">
                <span class="act-muted shrink-0">هاتف المخدوم:</span>
                <span class="tabular-nums" dir="ltr">{{ m.member_phone }}</span>
              </div>
              <div v-if="m.address" class="flex items-center gap-2">
                <span class="act-muted shrink-0">البلد:</span>
                <span>{{ m.address }}</span>
              </div>
              <div v-if="m.servant_name" class="flex items-center gap-2">
                <span class="act-muted shrink-0">الخادم:</span>
                <span>{{ m.servant_name }}</span>
              </div>
            </div>

            <div class="flex items-center justify-between gap-2 pt-3 act-top-line flex-wrap">
              <div v-if="m.parent_phone" class="flex items-center gap-1.5">
                <a :href="`tel:${cleanPhone(m.parent_phone)}`" class="act-act t-lapis">اتصال</a>
                <a :href="`https://wa.me/${waPhone(m.parent_phone)}`" target="_blank" rel="noopener" class="act-act t-aqua">واتساب</a>
                <span class="act-muted text-[11px] tabular-nums" dir="ltr">{{ m.parent_phone }}</span>
              </div>
              <div class="flex items-center gap-1.5 ms-auto">
                <router-link :to="`/members/${m.id}`" class="act-act t-lapis">عرض</router-link>
                <button v-if="user.role === 'admin'" @click="remove(m.id, m.full_name)" class="act-act t-coral">حذف</button>
              </div>
            </div>
          </article>
        </div>
      </template>

      <Pagination
        v-if="!loading && filtered.length > pageSize"
        :current-page="currentPage"
        :total-pages="totalPages"
        @prev="prevPage"
        @next="nextPage"
        @go="goToPage"
      />

      <p v-if="!loading && filtered.length > 0" class="text-center text-xs act-muted mt-4">
        صفحة {{ currentPage }} من {{ totalPages }} · {{ filtered.length }} مخدوم
      </p>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import * as XLSX from 'xlsx'
import api from '../api/client'
import { useCalculations } from '../composables/useCalculations'
import { usePagination } from '../composables/usePagination'
import SkeletonTable from '../components/SkeletonTable.vue'
import EmptyState from '../components/EmptyState.vue'
import Pagination from '../components/Pagination.vue'
import { RISK_LEVELS, GRADES } from '../constants/app'

const router = useRouter()
const user = JSON.parse(localStorage.getItem('user') || '{}')

const members = ref([])
const servants = ref([])
const followupsMap = ref({})
const attendanceData = ref({})
const loading = ref(false)
const successMessage = ref('')

const search = ref('')
const filterGrade = ref('')
const filterGender = ref('')
const filterAddress = ref('')
const filterServant = ref('')
const filterRisk = ref('')

const pageSize = 10

/* ---------- Filters ---------- */
// قائمة البلدان مستخرجة من الداتا (مرتبة أبجديًا بالعربي)
const addressOptions = computed(() =>
  [...new Set(members.value.map((m) => m.address).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, 'ar'))
    .map((a) => ({ value: a, label: a }))
)

const filterDefs = computed(() => [
  { key: 'grade', label: 'الصف', placeholder: 'كل الصفوف', options: GRADES.map((g) => ({ value: g, label: g })) },
  {
    key: 'gender',
    label: 'النوع',
    placeholder: 'كل الأنواع',
    options: [
      { value: 'male', label: 'ذكر' },
      { value: 'female', label: 'أنثى' },
    ],
  },
  { key: 'address', label: 'البلد', placeholder: 'كل البلدان', options: addressOptions.value },
  { key: 'servant', label: 'الخادم', placeholder: 'كل الخدام', options: servants.value.map((s) => ({ value: String(s.id), label: s.name })) },
])

const filterValues = computed(() => ({
  grade: filterGrade.value,
  gender: filterGender.value,
  address: filterAddress.value,
  servant: filterServant.value,
}))

const hasActiveFilters = computed(
  () => !!(search.value || filterGrade.value || filterGender.value || filterAddress.value || filterServant.value || filterRisk.value)
)

function updateFilter(key, value) {
  if (key === 'grade') filterGrade.value = value
  else if (key === 'gender') filterGender.value = value
  else if (key === 'address') filterAddress.value = value
  else if (key === 'servant') filterServant.value = value
}

function clearFilters() {
  search.value = ''
  filterGrade.value = ''
  filterGender.value = ''
  filterAddress.value = ''
  filterServant.value = ''
  filterRisk.value = ''
}

/* ---------- Risk ---------- */
const { memberRows: calculatedMemberRows, highRiskList } = useCalculations(members, attendanceData, followupsMap)

const riskMap = computed(() => {
  const map = {}
  for (const m of calculatedMemberRows.value) {
    map[m.id] = { level: m.riskLevel, score: m.riskScore }
  }
  return map
})

const highRiskCount = computed(() => highRiskList.value.length)
const mediumRiskCount = computed(() => calculatedMemberRows.value.filter((m) => m.riskLevel === 'medium').length)

const riskFilters = computed(() => [
  { key: '', label: 'الكل', count: members.value.length },
  { key: 'high', label: 'خطر عالي', count: highRiskCount.value },
  { key: 'medium', label: 'متوسط', count: mediumRiskCount.value },
])

function riskTone(level) {
  return { high: 'coral', medium: 'saffron', low: 'aqua' }[level] || 'aqua'
}

function riskLabel(level) {
  const l = RISK_LEVELS[level] || RISK_LEVELS.low
  return `${l.icon} ${l.label}`
}

const heroLine = computed(() => {
  if (loading.value || !members.value.length) return 'كل المخدومين في مكان واحد: ابحث، فلتر، وتابع حالتهم.'
  if (filtered.value.length !== members.value.length) return `معروض ${filtered.value.length} من ${members.value.length} مخدوم.`
  if (highRiskCount.value > 0) return `فيه ${highRiskCount.value} مخدوم في خطر عالي محتاجين افتقاد.`
  return 'كل المخدومين ماشيين تمام.'
})

/* ---------- Filtering + pagination ---------- */
const filtered = computed(() => {
  const q = search.value.toLowerCase()
  return members.value.filter((m) => {
    if (q && !m.full_name?.toLowerCase().includes(q) && !m.parent_phone?.includes(q) && !m.member_phone?.includes(q)) return false
    if (filterGrade.value && m.grade !== filterGrade.value) return false
    if (filterGender.value && m.gender !== filterGender.value) return false
    if (filterAddress.value && m.address !== filterAddress.value) return false
    if (filterServant.value && m.servant_id !== Number(filterServant.value)) return false
    if (filterRisk.value) {
      const r = riskMap.value[m.id]
      if (!r || r.level !== filterRisk.value) return false
    }
    return true
  })
})

const { currentPage, totalPages, paginatedItems, nextPage, prevPage, goToPage, reset } = usePagination(filtered, { pageSize })

watch([search, filterGrade, filterGender, filterAddress, filterServant, filterRisk], () => reset())

/* ---------- Phone helpers ---------- */
function cleanPhone(phone) {
  return String(phone || '').replace(/\D/g, '')
}

function waPhone(phone) {
  const digits = cleanPhone(phone)
  if (digits.startsWith('20')) return digits
  if (digits.startsWith('0')) return '20' + digits.slice(1)
  return digits
}

/* ---------- Actions ---------- */
function goBack() {
  if (window.history.length > 1) router.back()
  else router.push('/dashboard')
}

async function remove(id, name) {
  if (!confirm(`متأكد من حذف "${name}"؟`)) return
  try {
    await api.delete(`/members/${id}`)
    members.value = members.value.filter((m) => m.id !== id)
    successMessage.value = 'تم الحذف ✅'
    setTimeout(() => (successMessage.value = ''), 2500)
  } catch (e) {
    alert(e.response?.data?.message || 'فشل الحذف')
  }
}

function exportExcel() {
  const rows = filtered.value.map((m) => ({
    'الاسم': m.full_name,
    'تاريخ الميلاد': m.birth_date,
    'النوع': m.gender === 'male' ? 'ذكر' : 'أنثى',
    'الصف': m.grade,
    'المجموعة': m.group_name || '',
    'هاتف المخدوم': m.member_phone || '',
    'ولي الأمر': m.parent_name,
    'صلة القرابة': m.relation || '',
    'هاتف ولي الأمر': m.parent_phone,
    'هاتف بديل': m.alt_phone || '',
    'البلد': m.address || '',
    'الخادم المسؤول': m.servant_name || '',
  }))
  const ws = XLSX.utils.json_to_sheet(rows)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'المخدومين')
  XLSX.writeFile(wb, `المخدومين_${new Date().toISOString().slice(0, 10)}.xlsx`)
}

/* ---------- Data loading ---------- */
async function loadData() {
  loading.value = true
  try {
    const [membersRes, servantsRes, followupsRes, attendanceRes] = await Promise.all([
      api.get('/members'),
      api.get('/users').catch(() => ({ data: [] })),
      api.get('/followups').catch(() => ({ data: [] })),
      api.get('/attendance').catch(() => ({ data: [] })),
    ])
    members.value = membersRes.data
    servants.value = servantsRes.data.filter(
      (s) => ['servant', 'co_servant', 'group_leader'].includes(s.role) && s.status === 'active'
    )

    const fmap = {}
    followupsRes.data.forEach((f) => {
      if (!fmap[f.member_id]) fmap[f.member_id] = []
      fmap[f.member_id].push(f)
    })
    followupsMap.value = fmap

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
.act .act-glass { border-radius: 1.75rem; padding: 1.1rem 1.5rem; background: rgb(255 255 255 / 0.1); border: 1px solid rgb(255 255 255 / 0.2); backdrop-filter: blur(8px); }
.act .act-btn-gold { display: inline-flex; align-items: center; gap: 0.5rem; border-radius: 1rem; padding: 0.8rem 1.5rem; font-size: 0.875rem; font-weight: 800; background: rgb(var(--saffron)); color: #231703; box-shadow: 0 10px 24px -10px rgb(245 176 36 / 0.7); transition: transform 0.15s; }
.act .act-btn-gold:hover { transform: translateY(-2px); }
.act .act-btn-glass { display: inline-flex; align-items: center; gap: 0.5rem; border-radius: 1rem; padding: 0.8rem 1.3rem; font-size: 0.875rem; font-weight: 800; background: rgb(255 255 255 / 0.12); border: 1px solid rgb(255 255 255 / 0.22); color: #fff; transition: background 0.15s, transform 0.15s; }
.act .act-btn-glass:hover:not(:disabled) { background: rgb(255 255 255 / 0.22); transform: translateY(-2px); }
.act .act-btn-glass:disabled { opacity: 0.45; cursor: not-allowed; }

/* البحث والحقول */
.act .act-search { display: flex; align-items: center; gap: 0.6rem; padding: 0.65rem 0.95rem; border-radius: 1rem; background: rgb(var(--page)); border: 1px solid rgb(var(--line)); transition: border-color 0.15s; }
.act .act-search:focus-within { border-color: rgb(var(--lapis)); }
.act .act-search input { flex: 1; min-width: 0; background: transparent; outline: none; font-size: 0.875rem; color: rgb(var(--text)); }
.act .act-search input::placeholder { color: rgb(var(--muted)); }
.act .act-field { width: 100%; padding: 0.6rem 0.85rem; border-radius: 0.9rem; font-size: 0.8rem; font-weight: 700; background: rgb(var(--page)); border: 1px solid rgb(var(--line)); color: rgb(var(--text)); outline: none; transition: border-color 0.15s; }
.act .act-field:focus { border-color: rgb(var(--lapis)); }

/* الفلاتر */
.act .act-chip { display: inline-flex; align-items: center; gap: 0.5rem; padding: 0.5rem 0.95rem; border-radius: 99px; font-size: 0.8rem; font-weight: 800; background: rgb(var(--card)); border: 1px solid rgb(var(--line)); color: rgb(var(--muted)); transition: all 0.15s; }
.act .act-chip:hover { border-color: rgb(var(--lapis) / 0.6); color: rgb(var(--text)); }
.act .act-chip.on { background: rgb(var(--hero)); border-color: rgb(var(--hero)); color: #fff; }
.act .act-chip-n { min-width: 1.4rem; text-align: center; padding: 0 0.4rem; border-radius: 99px; font-size: 0.7rem; background: rgb(var(--line)); color: rgb(var(--text)); }
.act .act-chip.on .act-chip-n { background: rgb(255 255 255 / 0.2); color: #fff; }

/* رسالة نجاح */
.act .act-alert { padding: 0.8rem 1rem; border-radius: 1rem; font-size: 0.85rem; font-weight: 700; background: rgb(var(--aqua) / 0.12); border: 1px solid rgb(var(--aqua) / 0.4); color: rgb(var(--aqua)); }

/* الكروت */
.act .act-card { background: rgb(var(--card)); border: 1px solid rgb(var(--line)); border-radius: 1.5rem; padding: 1.1rem; }
.act .act-person { position: relative; overflow: hidden; padding: 1.25rem; transition: transform 0.15s ease, border-color 0.15s, box-shadow 0.15s; }
.act .act-person::before { content: ''; position: absolute; inset-block: 0; inset-inline-start: 0; width: 4px; background: rgb(var(--tone)); }
.act .act-person:hover { transform: translateY(-2px); border-color: rgb(var(--tone) / 0.55); box-shadow: 0 14px 30px -18px rgb(var(--tone) / 0.7); }
.act .act-top-line { border-top: 1px solid rgb(var(--line)); }
.act .act-avatar { width: 3rem; height: 3rem; border-radius: 1rem; display: grid; place-items: center; flex-shrink: 0; font-size: 1.2rem; font-weight: 800; background: rgb(var(--tone) / 0.14); color: rgb(var(--tone)); }
.act .act-avatar-sm { width: 2.2rem; height: 2.2rem; border-radius: 0.75rem; font-size: 0.95rem; }
.act .act-pill-soft { display: inline-flex; align-items: center; padding: 0.18rem 0.65rem; border-radius: 99px; font-size: 0.7rem; font-weight: 800; background: rgb(var(--tone) / 0.13); color: rgb(var(--tone)); }
.act .act-act { display: inline-flex; align-items: center; padding: 0.35rem 0.85rem; border-radius: 0.75rem; font-size: 0.75rem; font-weight: 800; background: rgb(var(--tone) / 0.12); color: rgb(var(--tone)); transition: all 0.15s; }
.act .act-act:hover { background: rgb(var(--tone)); color: #fff; }

/* الجدول */
.act .act-table-wrap { padding: 0; overflow: hidden; }
.act .act-table { width: 100%; font-size: 0.85rem; border-collapse: collapse; }
.act .act-table thead th { text-align: right; padding: 0.85rem 0.8rem; font-size: 0.72rem; font-weight: 800; color: #fff; background: rgb(var(--hero)); white-space: nowrap; }
.act .act-table thead th.text-center { text-align: center; }
.act .act-table tbody td { padding: 0.75rem 0.8rem; border-bottom: 1px solid rgb(var(--line)); vertical-align: middle; }
.act .act-table tbody tr:last-child td { border-bottom: 0; }
.act .act-table tbody tr { transition: background 0.15s; }
.act .act-table tbody tr:hover { background: rgb(var(--tone) / 0.06); }
.act .act-table tbody tr td:first-child { box-shadow: inset -3px 0 0 rgb(var(--tone)); }

.fade-enter-active, .fade-leave-active { transition: opacity 0.25s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }

.act a:focus-visible, .act button:focus-visible, .act select:focus-visible { outline: 2px solid rgb(var(--lapis)); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) { .act * { transition: none !important; } }
</style>