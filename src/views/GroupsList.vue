<template>
  <div class="grl min-h-screen px-4 sm:px-6 py-6 sm:py-9 pb-24" dir="rtl">
    <div class="max-w-6xl mx-auto">

      <!-- الهيدر -->
      <header class="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6">
        <div class="min-w-0">
          <p class="grl-muted text-xs font-semibold mb-1">إدارة</p>
          <h1 class="text-3xl font-extrabold leading-tight truncate">المجموعات</h1>
          <p class="grl-muted text-sm mt-1">إجمالي {{ groups.length }} مجموعة</p>
        </div>
        <div class="flex gap-2 flex-wrap self-start sm:self-auto">
          <button v-if="isAdmin" @click="exportExcel" :disabled="groups.length === 0" class="grl-btn-line disabled:opacity-50">تصدير Excel</button>
          <button @click="goBack" class="grl-btn-line">رجوع</button>
          <button v-if="isAdmin" @click="openAdd" class="grl-btn-solid">
            <svg viewBox="0 0 24 24" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
            مجموعة جديدة
          </button>
        </div>
      </header>

      <transition name="fade">
        <div v-if="successMessage" class="grl-toast" role="status">{{ successMessage }}</div>
      </transition>

      <!-- ملخص -->
      <section v-if="!loading && groups.length" class="grid grid-cols-3 gap-3 mb-5">
        <div class="grl-stat t-lapis">
          <p class="grl-muted text-xs font-semibold mb-2">المجموعات</p>
          <p class="grl-num text-3xl font-extrabold tabular-nums leading-none">{{ groups.length }}</p>
        </div>
        <div class="grl-stat t-saffron">
          <p class="grl-muted text-xs font-semibold mb-2">إجمالي الأعضاء</p>
          <p class="grl-num text-3xl font-extrabold tabular-nums leading-none">{{ totalMembers }}</p>
        </div>
        <div class="grl-stat" :class="avgRate >= 70 ? 't-aqua' : 't-coral'">
          <p class="grl-muted text-xs font-semibold mb-2">متوسط الحضور</p>
          <p class="grl-num text-3xl font-extrabold tabular-nums leading-none">{{ avgRate }}%</p>
        </div>
      </section>

      <SkeletonCard v-if="loading" :count="6" />

      <div v-else-if="groups.length === 0" class="grl-card">
        <EmptyState icon="📁" title="مفيش مجموعات لسه" description="ابدأ بإنشاء أول مجموعة" tone="brand">
          <template #actions>
            <button v-if="isAdmin" @click="openAdd" class="grl-btn-solid">اعمل أول مجموعة</button>
          </template>
        </EmptyState>
      </div>

      <!-- كروت المجموعات -->
      <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <article v-for="g in groups" :key="g.id" class="grl-card grl-group" :class="g.attendance_rate >= 70 ? 't-aqua' : 't-coral'">

          <div class="flex items-center gap-3.5 mb-4">
            <span class="grl-avatar">{{ (g.name || '?').charAt(0) }}</span>
            <div class="min-w-0 flex-1">
              <h2 class="font-extrabold text-lg truncate">{{ g.name }}</h2>
              <p class="grl-muted text-xs truncate mt-0.5">{{ g.servant_name || 'بدون خادم' }}</p>
            </div>
          </div>

          <p v-if="g.description" class="grl-muted text-sm mb-4 grl-clamp">{{ g.description }}</p>

          <div class="grid grid-cols-3 gap-2 mb-4 text-center">
            <div class="grl-tile">
              <p class="grl-muted text-[11px] font-semibold">أعضاء</p>
              <p class="font-extrabold text-xl tabular-nums">{{ g.members_count }}</p>
            </div>
            <div class="grl-tile">
              <p class="grl-muted text-[11px] font-semibold">حضور</p>
              <p class="grl-num font-extrabold text-xl tabular-nums">{{ g.attendance_rate }}%</p>
            </div>
            <div class="grl-tile t-saffron">
              <p class="grl-muted text-[11px] font-semibold">نقاط</p>
              <p class="grl-num font-extrabold text-xl tabular-nums">{{ g.score }}</p>
            </div>
          </div>

          <div class="grl-bar mb-4"><i :style="{ width: Math.min(100, Number(g.attendance_rate) || 0) + '%' }"></i></div>

          <div class="flex items-center justify-end gap-1.5 pt-3 grl-top-line">
            <router-link :to="`/groups/${g.id}`" class="grl-act t-lapis">عرض</router-link>
            <button v-if="isAdmin" @click="openEdit(g)" class="grl-act t-saffron">تعديل</button>
            <button v-if="isAdmin" @click="remove(g.id, g.name)" class="grl-act t-coral">حذف</button>
          </div>
        </article>
      </div>
    </div>

    <!-- نافذة الإضافة / التعديل -->
    <div v-if="showModal" class="grl-overlay" @click.self="showModal = false">
      <div class="grl-modal">
        <h2 class="text-xl font-extrabold mb-4">{{ editingId ? 'تعديل مجموعة' : 'إضافة مجموعة' }}</h2>
        <form @submit.prevent="save" class="space-y-3.5">
          <div>
            <label class="grl-label">اسم المجموعة <span class="grl-req">*</span></label>
            <input v-model.trim="form.name" class="grl-input" :class="{ 'grl-err': errors.name }" />
            <p v-if="errors.name" class="grl-err-text">{{ errors.name }}</p>
          </div>
          <div>
            <label class="grl-label">الوصف</label>
            <textarea v-model.trim="form.description" rows="2" class="grl-input resize-none"></textarea>
          </div>
          <div>
            <label class="grl-label">الخادم الرئيسي</label>
            <select v-model="form.servant_id" class="grl-input">
              <option value="">بدون</option>
              <option v-for="s in servants" :key="s.id" :value="s.id">{{ s.name }}</option>
            </select>
          </div>
          <div>
            <label class="grl-label">الخادم المساعد</label>
            <select v-model="form.co_servant_id" class="grl-input">
              <option value="">بدون</option>
              <option v-for="s in servants" :key="s.id" :value="s.id">{{ s.name }}</option>
            </select>
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" @click="showModal = false" class="grl-btn-line" :disabled="saving">إلغاء</button>
            <button type="submit" :disabled="saving" class="grl-btn-solid disabled:opacity-50">
              <span v-if="saving" class="grl-spin"></span>
              {{ saving ? 'جاري الحفظ...' : (editingId ? 'حفظ' : 'إضافة') }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import * as XLSX from 'xlsx'
import api from '../api/client'
import SkeletonCard from '../components/SkeletonCard.vue'
import EmptyState from '../components/EmptyState.vue'

const router = useRouter()
const me = JSON.parse(localStorage.getItem('user') || '{}')
const isAdmin = me.role === 'admin'

const groups = ref([])
const servants = ref([])
const loading = ref(true)
const saving = ref(false)
const showModal = ref(false)
const editingId = ref(null)
const errors = reactive({})
const successMessage = ref('')

const form = reactive({ name: '', description: '', servant_id: '', co_servant_id: '' })

// ملخص
const totalMembers = computed(() => groups.value.reduce((s, g) => s + (Number(g.members_count) || 0), 0))
const avgRate = computed(() => {
  if (!groups.value.length) return 0
  return Math.round(groups.value.reduce((s, g) => s + (Number(g.attendance_rate) || 0), 0) / groups.value.length)
})

function goBack() {
  if (window.history.length > 1) router.back()
  else router.push('/')
}

function openAdd() {
  editingId.value = null
  Object.assign(form, { name: '', description: '', servant_id: '', co_servant_id: '' })
  Object.keys(errors).forEach((k) => delete errors[k])
  showModal.value = true
}

function openEdit(g) {
  editingId.value = g.id
  Object.assign(form, { name: g.name, description: g.description || '', servant_id: g.servant_id || '', co_servant_id: g.co_servant_id || '' })
  Object.keys(errors).forEach((k) => delete errors[k])
  showModal.value = true
}

function validate() {
  Object.keys(errors).forEach((k) => delete errors[k])
  if (!form.name) errors.name = 'الاسم مطلوب'
  return Object.keys(errors).length === 0
}

async function save() {
  if (!validate()) return
  saving.value = true
  try {
    const payload = {
      name: form.name,
      description: form.description || null,
      servant_id: form.servant_id ? Number(form.servant_id) : null,
      co_servant_id: form.co_servant_id ? Number(form.co_servant_id) : null,
    }
    if (editingId.value) {
      await api.put(`/groups/${editingId.value}`, payload)
      successMessage.value = 'تم حفظ التعديلات ✅'
    } else {
      await api.post('/groups', payload)
      successMessage.value = 'تم إنشاء المجموعة ✅'
    }
    await loadData()
    setTimeout(() => (successMessage.value = ''), 2500)
    showModal.value = false
    editingId.value = null
  } catch (e) {
    alert(e.response?.data?.message || 'فشل الحفظ')
  } finally {
    saving.value = false
  }
}

async function remove(id, name) {
  if (!confirm(`متأكد من حذف "${name}"؟`)) return
  try {
    await api.delete(`/groups/${id}`)
    groups.value = groups.value.filter((g) => g.id !== id)
    successMessage.value = 'تم الحذف ✅'
    setTimeout(() => (successMessage.value = ''), 2500)
  } catch (e) {
    alert(e.response?.data?.message || 'فشل الحذف')
  }
}

function exportExcel() {
  const rows = groups.value.map((g) => ({
    'اسم المجموعة': g.name,
    'الخادم الرئيسي': g.servant_name || '',
    'الخادم المساعد': g.co_servant_name || '',
    'عدد الأعضاء': g.members_count,
    'نسبة الحضور': `${g.attendance_rate}%`,
    'النقاط': g.score,
  }))
  const ws = XLSX.utils.json_to_sheet(rows)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'المجموعات')
  XLSX.writeFile(wb, `المجموعات_${new Date().toISOString().slice(0, 10)}.xlsx`)
}

async function loadData() {
  loading.value = true
  try {
    const [groupsRes, servantsRes] = await Promise.all([
      api.get('/groups/stats'),
      api.get('/users').catch(() => ({ data: [] })),
    ])
    groups.value = groupsRes.data
    servants.value = servantsRes.data.filter(
      (s) => ['servant', 'co_servant', 'group_leader'].includes(s.role) && s.status === 'active'
    )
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
.grl {
  --hero: 11 27 58; --lapis: 47 91 255; --aqua: 14 165 146; --saffron: 232 163 23; --coral: 226 85 88;
  --page: 243 246 252; --card: 255 255 255; --line: 228 233 243; --text: 14 27 51; --muted: 99 112 140;
  background: rgb(var(--page)); color: rgb(var(--text));
}
:is(.dark, [data-theme='dark']) .grl {
  --hero: 20 36 84; --lapis: 125 154 255; --aqua: 45 212 191; --saffron: 251 191 36; --coral: 255 120 120;
  --page: 8 14 30; --card: 15 25 50; --line: 33 47 84; --text: 232 238 251; --muted: 142 158 192;
}
.grl .t-lapis { --tone: var(--lapis); }
.grl .t-aqua { --tone: var(--aqua); }
.grl .t-saffron { --tone: var(--saffron); }
.grl .t-coral { --tone: var(--coral); }
.grl .grl-muted { color: rgb(var(--muted)); }
.grl .grl-num { color: rgb(var(--tone, var(--text))); }

.grl .grl-card { background: rgb(var(--card)); border: 1px solid rgb(var(--line)); border-radius: 1.5rem; padding: 1.1rem; }
.grl .grl-group { position: relative; overflow: hidden; padding: 1.25rem; transition: transform 0.15s ease, border-color 0.15s, box-shadow 0.15s; }
.grl .grl-group::before { content: ''; position: absolute; inset-block: 0; inset-inline-start: 0; width: 4px; background: rgb(var(--tone)); }
.grl .grl-group:hover { transform: translateY(-2px); border-color: rgb(var(--tone) / 0.55); box-shadow: 0 14px 30px -18px rgb(var(--tone) / 0.7); }
.grl .grl-top-line { border-top: 1px solid rgb(var(--line)); }
.grl .grl-avatar { width: 3rem; height: 3rem; border-radius: 1rem; display: grid; place-items: center; flex-shrink: 0; font-size: 1.25rem; font-weight: 800; background: rgb(var(--tone) / 0.14); color: rgb(var(--tone)); }
.grl .grl-tile { border-radius: 1rem; padding: 0.6rem 0.4rem; background: rgb(var(--page)); border: 1px solid rgb(var(--line)); }
.grl .grl-bar { height: 7px; border-radius: 99px; background: rgb(var(--line)); overflow: hidden; }
.grl .grl-bar > i { display: block; height: 100%; border-radius: inherit; background: rgb(var(--tone)); transition: width 0.6s ease; }
.grl .grl-clamp { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }

.grl .grl-stat { position: relative; overflow: hidden; background: rgb(var(--card)); border: 1px solid rgb(var(--line)); border-radius: 1.5rem; padding: 1.1rem 1.2rem; }
.grl .grl-stat::before { content: ''; position: absolute; inset-inline: 0; top: 0; height: 3px; background: rgb(var(--tone)); }

.grl .grl-btn-solid, .grl .grl-btn-line { display: inline-flex; align-items: center; justify-content: center; gap: 0.45rem; border-radius: 0.95rem; font-size: 0.85rem; font-weight: 800; padding: 0.65rem 1.15rem; transition: all 0.15s; }
.grl .grl-btn-solid { background: rgb(var(--hero)); color: #fff; }
.grl .grl-btn-solid:hover:not(:disabled) { transform: translateY(-1px); box-shadow: 0 10px 22px -12px rgb(var(--hero) / 0.8); }
.grl .grl-btn-line { border: 1px solid rgb(var(--line)); color: rgb(var(--muted)); background: rgb(var(--card)); }
.grl .grl-btn-line:hover:not(:disabled) { color: rgb(var(--lapis)); border-color: rgb(var(--lapis) / 0.6); }
.grl .grl-act { padding: 0.35rem 0.85rem; border-radius: 0.75rem; font-size: 0.75rem; font-weight: 800; background: rgb(var(--tone) / 0.12); color: rgb(var(--tone)); transition: all 0.15s; }
.grl .grl-act:hover { background: rgb(var(--tone)); color: #fff; }

.grl .grl-toast { margin-bottom: 1rem; border-radius: 1rem; padding: 0.75rem 1rem; font-size: 0.875rem; font-weight: 700; background: rgb(var(--aqua) / 0.13); border: 1px solid rgb(var(--aqua) / 0.4); color: rgb(var(--aqua)); }

.grl .grl-input { width: 100%; border-radius: 1rem; border: 1px solid rgb(var(--line)); background: rgb(var(--card)); color: rgb(var(--text)); padding: 0.7rem 0.95rem; font-size: 0.875rem; transition: border-color 0.15s, box-shadow 0.15s; }
.grl .grl-input:focus { outline: none; border-color: rgb(var(--lapis)); box-shadow: 0 0 0 3px rgb(var(--lapis) / 0.18); }
.grl .grl-input.grl-err { border-color: rgb(var(--coral)); }
.grl .grl-label { display: block; font-size: 0.8rem; font-weight: 700; margin-bottom: 0.35rem; }
.grl .grl-req { color: rgb(var(--coral)); }
.grl .grl-err-text { color: rgb(var(--coral)); font-size: 0.75rem; margin-top: 0.25rem; }
.grl .grl-spin { width: 1rem; height: 1rem; border-radius: 99px; border: 2px solid rgb(255 255 255 / 0.3); border-top-color: #fff; animation: grl-spin 0.8s linear infinite; }
@keyframes grl-spin { to { transform: rotate(360deg); } }

.grl .grl-overlay { position: fixed; inset: 0; z-index: 50; display: flex; align-items: center; justify-content: center; padding: 1rem; overflow-y: auto; background: rgb(6 12 28 / 0.6); backdrop-filter: blur(6px); }
.grl .grl-modal { width: 100%; max-width: 28rem; margin: 2rem 0; border-radius: 1.75rem; padding: 1.5rem; background: rgb(var(--card)); border: 1px solid rgb(var(--line)); box-shadow: 0 30px 60px -20px rgb(0 0 0 / 0.5); }

.grl .fade-enter-active, .grl .fade-leave-active { transition: opacity 0.25s ease; }
.grl .fade-enter-from, .grl .fade-leave-to { opacity: 0; }
.grl a:focus-visible, .grl button:focus-visible, .grl input:focus-visible, .grl select:focus-visible, .grl textarea:focus-visible { outline: 2px solid rgb(var(--lapis)); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) { .grl * { transition: none !important; animation: none !important; } }
</style>