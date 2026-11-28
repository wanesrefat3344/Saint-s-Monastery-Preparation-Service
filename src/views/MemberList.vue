<template>
  <div class="min-h-screen bg-page" dir="rtl">
    <div class="max-w-7xl mx-auto py-8 px-4 pb-24">

      <!-- Header -->
      <PageHeader
        title="قائمة المخدومين"
        :subtitle="`إجمالي: ${members.length} مخدوم ${filtered.length !== members.length ? '· معروض: ' + filtered.length : ''}`"
      >
        <template #actions>
          <button
            @click="exportExcel"
            :disabled="filtered.length === 0"
            class="px-4 py-2 rounded-lg border border-border text-navy bg-card hover:bg-navy/5 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm"
          >
            تصدير Excel
          </button>
          <router-link
            to="/members/new"
            class="px-4 py-2 rounded-lg bg-navy text-white font-medium hover:bg-navy/90 transition-colors text-sm flex items-center gap-1"
          >
            + تسجيل مخدوم
          </router-link>
        </template>
      </PageHeader>

      <!-- Search & Filters -->
      <SearchFilter
        v-model="search"
        search-placeholder="ابحث بالاسم أو الهاتف..."
        :filters="filterDefs"
        :filters-values="{
          grade: filterGrade,
          gender: filterGender,
          address: filterAddress,
          servant: filterServant
        }"
        @update:filter="updateFilter"
        @clear="clearFilters"
      />

      <!-- Risk filter -->
      <div class="card mb-4 flex items-center gap-2 flex-wrap">
        <span class="text-sm text-navy/60">فلتر الخطر:</span>
        <button
          @click="filterRisk = ''"
          class="px-3 py-1.5 rounded-full text-xs font-medium transition-colors"
          :class="filterRisk === '' ? 'bg-navy text-white' : 'bg-page text-navy hover:bg-navy/10'"
        >
          الكل
        </button>
        <button
          @click="filterRisk = 'high'"
          class="px-3 py-1.5 rounded-full text-xs font-medium transition-colors"
          :class="filterRisk === 'high' ? 'bg-danger text-white' : 'bg-danger/10 text-danger hover:bg-danger/20'"
        >
          خطر عالي ({{ highRiskCount }})
        </button>
        <button
          @click="filterRisk = 'medium'"
          class="px-3 py-1.5 rounded-full text-xs font-medium transition-colors"
          :class="filterRisk === 'medium' ? 'bg-gold text-white' : 'bg-gold/20 text-gold hover:bg-gold/30'"
        >
          متوسط
        </button>
      </div>

      <!-- Success -->
      <transition name="fade">
        <div v-if="successMessage" class="mb-4 rounded-lg bg-success/10 border border-success text-success px-4 py-3 text-sm">
          {{ successMessage }}
        </div>
      </transition>

      <!-- Loading -->
      <SkeletonTable v-if="loading" :rows="10" :columns="7" />

      <!-- Empty -->
      <div v-else-if="filtered.length === 0" class="card">
        <EmptyState
          icon="👥"
          :title="members.length === 0 ? 'لا يوجد مخدومين بعد' : 'لا توجد نتائج مطابقة'"
          :description="members.length === 0 ? 'ابدأ بتسجيل أول مخدوم في الخدمة' : 'جرّب تغيير الفلاتر أو البحث بكلمة تانية'"
          :tone="members.length === 0 ? 'brand' : 'navy'"
        >
          <template #actions>
            <router-link v-if="members.length === 0" to="/members/new" class="btn-primary">
              + سجّل أول مخدوم
            </router-link>
            <button v-else @click="clearFilters" class="btn-cancel">مسح الفلاتر</button>
          </template>
        </EmptyState>
      </div>

      <!-- Content: Desktop Table + Mobile Cards -->
      <template v-else>
        <!-- Desktop Table -->
        <div class="card overflow-hidden p-0 hidden md:block">
          <div class="overflow-x-auto">
            <table class="w-full text-sm">
              <thead class="bg-navy text-white dark:bg-slate-800 dark:text-slate-100">
                <tr>
                  <th class="text-right px-3 py-3 font-medium">#</th>
                  <th class="text-right px-3 py-3 font-medium">الاسم</th>
                  <th class="text-center px-3 py-3 font-medium">الخطر</th>
                  <th class="text-right px-3 py-3 font-medium">الصف</th>
                  <th class="text-right px-3 py-3 font-medium hidden lg:table-cell">المجموعة</th>
                  <th class="text-right px-3 py-3 font-medium hidden lg:table-cell">ولي الأمر</th>
                  <th class="text-right px-3 py-3 font-medium">الهاتف</th>
                  <th class="text-right px-3 py-3 font-medium">البلد</th>
                  <th class="text-right px-3 py-3 font-medium hidden xl:table-cell">الخادم</th>
                  <th class="text-right px-3 py-3 font-medium">إجراءات</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="(m, i) in paginatedItems"
                  :key="m.id"
                  class="border-b border-border last:border-0 hover:bg-page/60 transition-colors"
                >
                  <td class="px-3 py-3 text-navy/50 text-xs">{{ (currentPage - 1) * pageSize + i + 1 }}</td>
                  <td class="px-3 py-3">
                    <router-link :to="`/members/${m.id}`" class="font-medium text-navy hover:text-brand">
                      {{ m.full_name }}
                    </router-link>
                  </td>
                  <td class="px-3 py-3 text-center">
                    <span class="text-[10px] px-2 py-0.5 rounded-full font-medium" :class="riskColorClass(riskMap[m.id]?.level)">
                      {{ riskLabel(riskMap[m.id]?.level) }}
                    </span>
                  </td>
                  <td class="px-3 py-3">
                    <span class="inline-block px-2 py-0.5 rounded bg-gold/20 text-gold text-xs whitespace-nowrap">{{ m.grade }}</span>
                  </td>
                  <td class="px-3 py-3 text-xs hidden lg:table-cell">
                    <span v-if="m.group_name" class="inline-block px-2 py-0.5 rounded bg-brand/10 text-brand">{{ m.group_name }}</span>
                    <span v-else class="text-navy/40">—</span>
                  </td>
                  <td class="px-3 py-3 text-navy hidden lg:table-cell">{{ m.parent_name }}</td>
                  <td class="px-3 py-3 font-mono text-xs">
                    <span dir="ltr" class="text-navy/80">{{ m.parent_phone }}</span>
                  </td>
                  <td class="px-3 py-3 text-xs text-navy/70">{{ m.address || '—' }}</td>
                  <td class="px-3 py-3 text-xs text-navy/70 hidden xl:table-cell">{{ m.servant_name || '—' }}</td>
                  <td class="px-3 py-3">
                    <div class="flex items-center gap-1">
                      <router-link :to="`/members/${m.id}`" class="text-brand hover:bg-brand/10 px-2 py-1 rounded text-xs">عرض</router-link>
                      <button v-if="user.role === 'admin'" @click="remove(m.id, m.full_name)" class="text-danger hover:bg-danger/10 px-2 py-1 rounded text-xs">حذف</button>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <!-- Mobile Cards — كل المعلومات -->
        <div class="md:hidden space-y-3">
          <router-link
            v-for="m in paginatedItems"
            :key="m.id"
            :to="`/members/${m.id}`"
            class="card block hover:border-brand transition-colors"
          >
            <!-- Header: اسم + خطر -->
            <div class="flex items-start gap-3 mb-3">
              <div class="w-12 h-12 rounded-xl bg-brand/10 text-brand text-lg font-bold flex items-center justify-center shrink-0">
                {{ m.full_name.charAt(0) }}
              </div>
              <div class="flex-1 min-w-0">
                <div class="flex items-start justify-between gap-2 mb-1">
                  <h3 class="font-semibold text-navy truncate">{{ m.full_name }}</h3>
                  <span class="text-[10px] px-2 py-0.5 rounded-full font-medium whitespace-nowrap" :class="riskColorClass(riskMap[m.id]?.level)">
                    {{ riskLabel(riskMap[m.id]?.level) }}
                  </span>
                </div>
                <p class="text-xs text-navy/60">{{ m.grade }}</p>
              </div>
            </div>

            <!-- معلومات كاملة -->
            <div class="space-y-1.5 text-xs">
              <div v-if="m.group_name" class="flex items-center gap-2">
                <span class="text-navy/50 shrink-0">المجموعة:</span>
                <span class="bg-brand/10 text-brand px-2 py-0.5 rounded truncate">{{ m.group_name }}</span>
              </div>

              <div v-if="m.parent_name" class="flex items-center gap-2">
                <span class="text-navy/50 shrink-0">ولي الأمر:</span>
                <span class="text-navy truncate">{{ m.parent_name }}</span>
                <span v-if="m.relation" class="text-navy/40">({{ m.relation }})</span>
              </div>

              <div v-if="m.parent_phone" class="flex items-center gap-2">
                <span class="text-navy/50 shrink-0">📞</span>
                <span class="text-navy font-mono" dir="ltr">{{ m.parent_phone }}</span>
                <a
                  :href="`https://wa.me/2${m.parent_phone}`"
                  target="_blank"
                  @click.stop
                  class="text-success hover:bg-success/10 px-1.5 py-0.5 rounded"
                  title="واتساب"
                >
                  💬
                </a>
              </div>

              <div v-if="m.member_phone" class="flex items-center gap-2">
                <span class="text-navy/50 shrink-0">📱</span>
                <span class="text-navy font-mono" dir="ltr">{{ m.member_phone }}</span>
              </div>

              <div v-if="m.address" class="flex items-start gap-2">
                <span class="text-navy/50 shrink-0">📍</span>
                <span class="text-navy">{{ m.address }}</span>
              </div>

              <div v-if="m.servant_name" class="flex items-center gap-2">
                <span class="text-navy/50 shrink-0">👤</span>
                <span class="text-navy">{{ m.servant_name }}</span>
              </div>
            </div>
          </router-link>
        </div>
      </template>

      <!-- Pagination -->
      <Pagination
        v-if="!loading && filtered.length > pageSize"
        :current-page="currentPage"
        :total-pages="totalPages"
        @prev="prevPage"
        @next="nextPage"
        @go="goToPage"
      />

      <!-- Footer stats -->
      <p v-if="!loading && filtered.length > 0" class="text-center text-xs text-navy/40 mt-4">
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
import PageHeader from '../components/PageHeader.vue'
import SkeletonTable from '../components/SkeletonTable.vue'
import EmptyState from '../components/EmptyState.vue'
import SearchFilter from '../components/SearchFilter.vue'
import Pagination from '../components/Pagination.vue'
import { RISK_LEVELS, GRADES, RELATIONS, AREAS } from '../constants/app'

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

// قائمة البلدان المستخرجة ديناميكياً من الداتا (مرتبة أبجدياً بالعربي)
const addressOptions = computed(() =>
  [...new Set(members.value.map((m) => m.address).filter(Boolean))]
    .sort((a, b) => a.localeCompare(b, 'ar'))
    .map((a) => ({ value: a, label: a }))
)

const filterDefs = computed(() => [
  {
    key: 'grade',
    label: 'الصف',
    placeholder: 'كل الصفوف',
    options: GRADES.map((g) => ({ value: g, label: g })),
  },
  {
    key: 'gender',
    label: 'النوع',
    placeholder: 'كل الأنواع',
    options: [
      { value: 'male', label: 'ذكر' },
      { value: 'female', label: 'أنثى' },
    ],
  },
  {
    key: 'address',
    label: 'البلد',
    placeholder: 'كل البلدان',
    options: addressOptions.value,
  },
  {
    key: 'servant',
    label: 'الخادم',
    placeholder: 'كل الخدام',
    options: servants.value.map((s) => ({ value: String(s.id), label: s.name })),
  },
])

/* Используем унифицированные вычисления для risk */
const { memberRows: calculatedMemberRows, highRiskList, CONSECUTIVE_ABSENT_THRESHOLD, FOLLOWUP_THRESHOLD_DAYS } = useCalculations(
  members,
  attendanceData,
  followupsMap
)

// Создаем мапу рисков для быстрого доступа в фильтрах
const riskMap = computed(() => {
  const map = {}
  for (const m of calculatedMemberRows.value) {
    map[m.id] = { level: m.riskLevel, score: m.riskScore }
  }
  return map
})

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
      if (!r) return false
      if (filterRisk.value === 'high' && r.level !== 'high') return false
      if (filterRisk.value === 'medium' && r.level !== 'medium') return false
    }
    return true
  })
})

const { currentPage, totalPages, paginatedItems, nextPage, prevPage, goToPage, reset } = usePagination(filtered, { pageSize })

watch([search, filterGrade, filterGender, filterAddress, filterServant, filterRisk], () => reset())

const highRiskCount = computed(() => highRiskList.value.length)

function updateFilter(key, value) {
  if (key === 'grade') filterGrade.value = value
  else if (key === 'gender') filterGender.value = value
  else if (key === 'address') filterAddress.value = value
  else if (key === 'servant') filterServant.value = value
}

function riskColorClass(riskLevel) {
  const level = RISK_LEVELS[riskLevel] || RISK_LEVELS.low
  return level.bg + ' ' + level.text
}

function riskLabel(riskLevel) {
  const level = RISK_LEVELS[riskLevel] || RISK_LEVELS.low
  return `${level.icon} ${level.label}`
}

function getRisk(member) {
  // Для обратной совместимости (если где-то вызывается)
  const r = riskMap.value[member.id]
  return r ? { level: r.level, score: r.score } : { level: 'low', score: 0 }
}

function clearFilters() {
  search.value = ''
  filterGrade.value = ''
  filterGender.value = ''
  filterAddress.value = ''
  filterServant.value = ''
  filterRisk.value = ''
}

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

<style scoped>
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.25s ease;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>