<template>
  <div class="srv min-h-screen px-4 sm:px-6 py-6 sm:py-9 pb-24" dir="rtl">
    <div class="max-w-6xl mx-auto">

      <!-- الهيدر -->
      <header class="flex items-start justify-between gap-4 flex-wrap mb-6">
        <div>
          <p class="srv-muted text-xs font-semibold mb-1">الفريق</p>
          <h1 class="text-3xl font-extrabold leading-tight">الخدام</h1>
          <p class="srv-muted text-sm mt-1">إجمالي {{ servants.length }} خادم</p>
        </div>
        <div class="flex items-center gap-2 flex-wrap">
          <router-link to="/servants-activity" class="srv-btn-line">نشاط الخدام</router-link>
          <router-link to="/servant-attendance" class="srv-btn-line">حضور الخدام</router-link>
          <button v-if="isAdmin" @click="exportExcel" class="srv-btn-line">تصدير Excel</button>
          <router-link to="/" class="srv-btn-line">الرئيسية</router-link>
          <button @click="openAdd" class="srv-btn-solid">
            <svg viewBox="0 0 24 24" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
            إضافة خادم
          </button>
        </div>
      </header>

      <div v-if="successMessage" class="srv-toast" role="status">{{ successMessage }}</div>

      <!-- الإحصائيات -->
      <section class="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        <StatCard label="إجمالي" :value="servants.length" tone="lapis" />
        <StatCard label="نشط" :value="activeCount" tone="aqua" />
        <StatCard label="قيد المراجعة" :value="pendingCount" tone="saffron" />
        <StatCard v-if="isAdmin" label="متوقف" :value="stoppedCount" tone="coral" />
        <StatCard v-else label="أضفتهم" :value="myAddedCount" tone="saffron" />
      </section>

      <!-- الفلاتر -->
      <div class="srv-card p-3 sm:p-4 mb-5 grid grid-cols-1 md:grid-cols-3 gap-3">
        <label class="relative block">
          <span class="sr-only">بحث</span>
          <svg viewBox="0 0 24 24" class="srv-muted absolute top-1/2 -translate-y-1/2 start-3.5 w-4 h-4 pointer-events-none" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.35-4.35" /></svg>
          <input v-model.trim="search" type="text" class="srv-input srv-input-search" placeholder="ابحث بالاسم أو البريد…" />
        </label>
        <select v-model="filterStatus" class="srv-input">
          <option value="">كل الحالات</option>
          <option value="active">نشط</option>
          <option value="pending">قيد المراجعة</option>
          <option value="inactive">معطّل</option>
          <option value="rejected">مرفوض</option>
          <option value="on_leave">إجازة</option>
          <option value="stopped">متوقف</option>
        </select>
        <select v-model="filterRole" class="srv-input">
          <option value="">كل الأدوار</option>
          <option value="admin">أدمن</option>
          <option value="group_leader">ليدر</option>
          <option value="co_servant">مساعد</option>
          <option value="servant">خادم</option>
          <option value="reader">مسجل قراءات</option>
        </select>
      </div>

      <SkeletonCard v-if="loading" :count="6" />

      <div v-else-if="filtered.length === 0" class="srv-card">
        <EmptyState
          icon="👤"
          :title="servants.length === 0 ? 'مفيش خدامين' : 'لا توجد نتائج مطابقة'"
          :description="servants.length === 0 ? 'ابدأ بإضافة أول خادم' : 'جرّب تغيير الفلاتر'"
          tone="brand"
        >
          <template #actions>
            <button @click="openAdd" class="srv-btn-solid">إضافة خادم</button>
          </template>
        </EmptyState>
      </div>

      <!-- كروت الخدام -->
      <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <article v-for="s in filtered" :key="s.id" class="srv-card srv-person" :class="'t-' + roleTone(s.role)">
          <div class="flex items-start gap-3.5 mb-4">
            <span class="srv-avatar">{{ (s.name || '?').charAt(0) }}</span>
            <div class="flex-1 min-w-0">
              <h2 class="font-extrabold truncate">{{ s.name }}</h2>
              <p class="srv-muted text-xs truncate mt-0.5" dir="ltr">{{ s.email }}</p>
            </div>
          </div>

          <div class="flex flex-wrap gap-1.5 mb-4">
            <span class="srv-pill" :class="'t-' + statusInfo(s.status).tone">
              <i class="srv-dot"></i>{{ statusInfo(s.status).label }}
            </span>
            <span class="srv-pill" :class="'t-' + roleTone(s.role)">{{ roleName(s.role) }}</span>
            <span v-if="s.id === myId" class="srv-pill t-lapis">أنت</span>
          </div>

          <div class="srv-muted text-xs space-y-1.5 mb-4">
            <p v-if="s.phone">📱 <span dir="ltr">{{ s.phone }}</span></p>
            <p v-if="s.joined_at">📅 انضم {{ formatDate(s.joined_at) }}</p>
            <p v-if="s.added_by_name">👤 أضافه: {{ s.added_by_name }}</p>
          </div>

          <div class="flex gap-1.5 justify-end flex-wrap pt-3 srv-top-line">
            <router-link
              v-if="s.role !== 'reader' && s.status === 'active'"
              :to="`/servant-evaluation?servant=${s.id}`"
              class="srv-act t-saffron"
              title="تقييم الخادم"
            >تقييم</router-link>
            <router-link v-if="s.role !== 'reader' && isAdmin" :to="`/servants/${s.id}`" class="srv-act t-lapis">عرض</router-link>
            <button v-if="canEdit(s)" @click="openEdit(s)" class="srv-act t-saffron">تعديل</button>
            <button v-if="isAdmin && s.status === 'pending'" @click="approve(s.id)" class="srv-act t-aqua">موافقة</button>
            <button v-if="isAdmin && s.status === 'pending'" @click="reject(s.id)" class="srv-act t-coral">رفض</button>
            <button v-if="isAdmin" @click="remove(s.id, s.name)" class="srv-act t-coral">حذف</button>
          </div>
        </article>
      </div>
    </div>

    <!-- نافذة الإضافة / التعديل -->
    <div v-if="showModal" class="srv-overlay" @click.self="showModal = false">
      <div class="srv-modal">
        <h2 class="text-xl font-extrabold mb-4">{{ editingId ? 'تعديل خادم' : 'إضافة خادم جديد' }}</h2>
        <form @submit.prevent="save" class="space-y-3.5">
          <div>
            <label class="srv-label">الاسم <span class="srv-req">*</span></label>
            <input v-model.trim="form.name" class="srv-input" :class="{ 'srv-err': errors.name }" />
            <p v-if="errors.name" class="srv-err-text">{{ errors.name }}</p>
          </div>
          <div>
            <label class="srv-label">البريد <span class="srv-req">*</span></label>
            <input v-model.trim="form.email" type="email" class="srv-input" :class="{ 'srv-err': errors.email }" dir="ltr" />
            <p v-if="errors.email" class="srv-err-text">{{ errors.email }}</p>
          </div>
          <div>
            <label class="srv-label">رقم التليفون</label>
            <input v-model.trim="form.phone" type="tel" class="srv-input" dir="ltr" />
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="srv-label">الدور</label>
              <select v-model="form.role" class="srv-input" :disabled="!isAdmin">
                <option value="servant">خادم</option>
                <option v-if="isAdmin" value="co_servant">مساعد</option>
                <option v-if="isAdmin" value="reader">مسجل قراءات</option>
                <option v-if="isAdmin" value="group_leader">ليدر</option>
                <option v-if="isAdmin" value="admin">أدمن</option>
              </select>
            </div>
            <div v-if="isAdmin">
              <label class="srv-label">الحالة</label>
              <select v-model="form.status" class="srv-input">
                <option value="active">نشط</option>
                <option value="inactive">معطّل</option>
                <option value="on_leave">إجازة</option>
                <option value="stopped">متوقف</option>
              </select>
            </div>
          </div>
          <div v-if="!editingId">
            <label class="srv-label">كلمة المرور <span class="srv-req">*</span></label>
            <input v-model="form.password" type="password" class="srv-input" :class="{ 'srv-err': errors.password }" />
            <p v-if="errors.password" class="srv-err-text">{{ errors.password }}</p>
          </div>
          <div v-if="!isAdmin" class="srv-note">
            الخادم اللي هتضيفه هيفضل "قيد المراجعة" لحد ما الأدمن يوافق عليه.
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" @click="showModal = false" class="srv-btn-line">إلغاء</button>
            <button type="submit" :disabled="saving" class="srv-btn-solid disabled:opacity-50">{{ saving ? '…' : (editingId ? 'حفظ' : 'إضافة') }}</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted, h } from 'vue'
import * as XLSX from 'xlsx'
import api from '../api/client'
import SkeletonCard from '../components/SkeletonCard.vue'
import EmptyState from '../components/EmptyState.vue'

// بطاقة إحصائية
const StatCard = {
  props: ['label', 'value', 'tone'],
  setup(props) {
    return () =>
      h('div', { class: ['srv-stat', 't-' + (props.tone || 'lapis')] }, [
        h('p', { class: 'srv-muted text-xs font-semibold mb-2' }, props.label),
        h('p', { class: 'srv-num text-3xl font-extrabold tabular-nums leading-none' }, String(props.value)),
      ])
  },
}

const me = JSON.parse(localStorage.getItem('user') || '{}')
const isAdmin = me.role === 'admin'
const myId = me.id
const myEmail = me.email

const servants = ref([])
const loading = ref(false)
const saving = ref(false)
const search = ref('')
const filterStatus = ref('')
const filterRole = ref('')
const showModal = ref(false)
const editingId = ref(null)
const errors = reactive({})
const successMessage = ref('')

const form = reactive({ name: '', email: '', phone: '', role: 'servant', status: 'active', password: '' })

const activeCount = computed(() => servants.value.filter((s) => s.status === 'active').length)
const pendingCount = computed(() => servants.value.filter((s) => s.status === 'pending').length)
const stoppedCount = computed(() => servants.value.filter((s) => s.status === 'stopped').length)
const myAddedCount = computed(() => servants.value.filter((s) => s.added_by === myEmail).length)

const filtered = computed(() => {
  const q = search.value.toLowerCase()
  return servants.value.filter((s) => {
    if (q && !s.name?.toLowerCase().includes(q) && !s.email?.toLowerCase().includes(q)) return false
    if (filterStatus.value && s.status !== filterStatus.value) return false
    if (filterRole.value && s.role !== filterRole.value) return false
    return true
  })
})

function canEdit(s) {
  if (isAdmin) return true
  return s.added_by === myEmail && s.status === 'pending'
}

function statusInfo(status) {
  return {
    active: { tone: 'aqua', label: 'نشط' },
    on_leave: { tone: 'saffron', label: 'إجازة' },
    stopped: { tone: 'coral', label: 'متوقف' },
    inactive: { tone: 'muted', label: 'معطّل' },
    pending: { tone: 'saffron', label: 'قيد المراجعة' },
    rejected: { tone: 'coral', label: 'مرفوض' },
  }[status] || { tone: 'muted', label: status }
}

function roleTone(role) {
  return { admin: 'saffron', group_leader: 'lapis', co_servant: 'muted', servant: 'aqua', reader: 'saffron' }[role] || 'muted'
}

function roleName(role) {
  return { admin: 'أدمن', group_leader: 'ليدر', co_servant: 'مساعد', servant: 'خادم', reader: 'مسجل قراءات' }[role] || role
}

function roleLabel(role) {
  return {
    admin: '👑 أدمن', group_leader: '⭐ ليدر', co_servant: '🧑‍🏫 مساعد',
    servant: '🧑‍🏫 خادم', reader: '📖 مسجل قراءات',
  }[role] || role
}

function formatDate(d) {
  if (!d) return ''
  return new Date(d).toLocaleDateString('ar-EG', { year: 'numeric', month: 'short' })
}

function openAdd() {
  editingId.value = null
  Object.assign(form, { name: '', email: '', phone: '', role: 'servant', status: isAdmin ? 'active' : 'pending', password: '' })
  Object.keys(errors).forEach((k) => delete errors[k])
  showModal.value = true
}

function openEdit(s) {
  editingId.value = s.id
  Object.assign(form, { name: s.name, email: s.email, phone: s.phone || '', role: s.role, status: s.status, password: '' })
  Object.keys(errors).forEach((k) => delete errors[k])
  showModal.value = true
}

function validate() {
  Object.keys(errors).forEach((k) => delete errors[k])
  if (!form.name) errors.name = 'الاسم مطلوب'
  if (!form.email) errors.email = 'البريد مطلوب'
  else if (!/^\S+@\S+\.\S+$/.test(form.email)) errors.email = 'بريد غير صحيح'
  if (!editingId.value && (!form.password || form.password.length < 6)) errors.password = '6 أحرف على الأقل'
  return Object.keys(errors).length === 0
}

async function save() {
  if (!validate()) return
  saving.value = true
  try {
    const payload = { name: form.name, email: form.email, phone: form.phone }
    if (isAdmin) {
      payload.role = form.role
      payload.status = form.status
    }
    if (editingId.value) {
      await api.put(`/users/${editingId.value}`, payload)
      successMessage.value = 'تم حفظ التعديلات ✅'
    } else {
      payload.password = form.password
      await api.post('/users', payload)
      successMessage.value = isAdmin ? 'تم إضافة الخادم ✅' : 'تم إرسال الطلب ⏳'
    }
    await loadData()
    setTimeout(() => (successMessage.value = ''), 3000)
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
    await api.delete(`/users/${id}`)
    servants.value = servants.value.filter((s) => s.id !== id)
    successMessage.value = 'تم الحذف ✅'
    setTimeout(() => (successMessage.value = ''), 2500)
  } catch (e) {
    alert(e.response?.data?.message || 'فشل الحذف')
  }
}

async function approve(id) {
  try {
    await api.patch(`/users/${id}/approve`, { status: 'active' })
    await loadData()
    successMessage.value = 'تمت الموافقة ✅'
    setTimeout(() => (successMessage.value = ''), 2500)
  } catch (e) {
    alert(e.response?.data?.message || 'فشل')
  }
}

async function reject(id) {
  try {
    await api.patch(`/users/${id}/approve`, { status: 'rejected' })
    await loadData()
    successMessage.value = 'تم الرفض ✅'
    setTimeout(() => (successMessage.value = ''), 2500)
  } catch (e) {
    alert(e.response?.data?.message || 'فشل')
  }
}

function exportExcel() {
  const rows = filtered.value.map((s) => ({
    'الاسم': s.name, 'البريد': s.email, 'التليفون': s.phone || '',
    'الدور': roleLabel(s.role), 'الحالة': statusInfo(s.status).label,
    'مضاف بواسطة': s.added_by_name || '',
  }))
  const ws = XLSX.utils.json_to_sheet(rows)
  const wb = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(wb, ws, 'الخدام')
  XLSX.writeFile(wb, `الخدام_${new Date().toISOString().slice(0, 10)}.xlsx`)
}

async function loadData() {
  loading.value = true
  try {
    const { data } = await api.get('/users')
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
/* نفس هوية الداشبورد: حبر + لازورد + زعفران + أكوا + مرجاني (بدرجات هادية) */
.srv {
  --hero: 11 27 58; --lapis: 47 91 255; --aqua: 14 165 146; --saffron: 232 163 23; --coral: 226 85 88;
  --page: 243 246 252; --card: 255 255 255; --line: 228 233 243; --text: 14 27 51; --muted: 99 112 140;
  background: rgb(var(--page)); color: rgb(var(--text));
}
:is(.dark, [data-theme='dark']) .srv {
  --hero: 20 36 84; --lapis: 125 154 255; --aqua: 45 212 191; --saffron: 251 191 36; --coral: 255 120 120;
  --page: 8 14 30; --card: 15 25 50; --line: 33 47 84; --text: 232 238 251; --muted: 142 158 192;
}
.srv .t-lapis { --tone: var(--lapis); }
.srv .t-aqua { --tone: var(--aqua); }
.srv .t-saffron { --tone: var(--saffron); }
.srv .t-coral { --tone: var(--coral); }
.srv .t-muted { --tone: var(--muted); }
.srv .srv-muted { color: rgb(var(--muted)); }
.srv .srv-card { background: rgb(var(--card)); border: 1px solid rgb(var(--line)); border-radius: 1.5rem; padding: 1.1rem; }
.srv .srv-card.srv-person { padding: 1.25rem; transition: transform 0.15s ease, border-color 0.15s, box-shadow 0.15s; }
.srv .srv-card.srv-person:hover { transform: translateY(-2px); border-color: rgb(var(--tone) / 0.6); box-shadow: 0 14px 30px -18px rgb(var(--tone) / 0.7); }
.srv .srv-top-line { border-top: 1px solid rgb(var(--line)); }

.srv .srv-stat { position: relative; overflow: hidden; background: rgb(var(--card)); border: 1px solid rgb(var(--line)); border-radius: 1.5rem; padding: 1.1rem 1.2rem; }
.srv .srv-stat::before { content: ''; position: absolute; inset-inline: 0; top: 0; height: 3px; background: rgb(var(--tone)); }
.srv .srv-num { color: rgb(var(--tone)); }

.srv .srv-avatar { width: 3rem; height: 3rem; border-radius: 1rem; display: grid; place-items: center; flex-shrink: 0; font-size: 1.2rem; font-weight: 800; background: rgb(var(--tone) / 0.14); color: rgb(var(--tone)); }
.srv .srv-pill { display: inline-flex; align-items: center; gap: 0.35rem; padding: 0.2rem 0.65rem; border-radius: 99px; font-size: 0.7rem; font-weight: 800; background: rgb(var(--tone) / 0.13); color: rgb(var(--tone)); }
.srv .srv-dot { width: 6px; height: 6px; border-radius: 99px; background: currentColor; }
.srv .srv-act { padding: 0.35rem 0.8rem; border-radius: 0.75rem; font-size: 0.75rem; font-weight: 800; background: rgb(var(--tone) / 0.12); color: rgb(var(--tone)); transition: all 0.15s; }
.srv .srv-act:hover { background: rgb(var(--tone)); color: #fff; }

.srv .srv-btn-solid, .srv .srv-btn-line { display: inline-flex; align-items: center; justify-content: center; gap: 0.45rem; border-radius: 0.95rem; font-size: 0.85rem; font-weight: 800; padding: 0.65rem 1.15rem; transition: all 0.15s; }
.srv .srv-btn-solid { background: rgb(var(--hero)); color: #fff; }
.srv .srv-btn-solid:hover { transform: translateY(-1px); box-shadow: 0 10px 22px -12px rgb(var(--hero) / 0.8); }
.srv .srv-btn-line { border: 1px solid rgb(var(--line)); color: rgb(var(--muted)); background: rgb(var(--card)); }
.srv .srv-btn-line:hover { color: rgb(var(--lapis)); border-color: rgb(var(--lapis) / 0.6); }

.srv .srv-input { width: 100%; border-radius: 1rem; border: 1px solid rgb(var(--line)); background: rgb(var(--card)); color: rgb(var(--text)); padding: 0.7rem 0.95rem; font-size: 0.875rem; transition: border-color 0.15s, box-shadow 0.15s; }
.srv .srv-input-search { padding-inline-start: 2.6rem; }
.srv .srv-input::placeholder { color: rgb(var(--muted)); }
.srv .srv-input:focus { outline: none; border-color: rgb(var(--lapis)); box-shadow: 0 0 0 3px rgb(var(--lapis) / 0.18); }
.srv .srv-input.srv-err { border-color: rgb(var(--coral)); }
.srv .srv-input:disabled { opacity: 0.6; }
.srv .srv-label { display: block; font-size: 0.8rem; font-weight: 700; margin-bottom: 0.35rem; }
.srv .srv-req { color: rgb(var(--coral)); }
.srv .srv-err-text { color: rgb(var(--coral)); font-size: 0.75rem; margin-top: 0.25rem; }
.srv .srv-note { font-size: 0.8rem; border-radius: 1rem; padding: 0.7rem 0.9rem; background: rgb(var(--saffron) / 0.14); border: 1px solid rgb(var(--saffron) / 0.35); }
.srv .srv-toast { margin-bottom: 1rem; border-radius: 1rem; padding: 0.75rem 1rem; font-size: 0.875rem; font-weight: 700; background: rgb(var(--aqua) / 0.13); border: 1px solid rgb(var(--aqua) / 0.4); color: rgb(var(--aqua)); }

.srv .srv-overlay { position: fixed; inset: 0; z-index: 50; display: flex; align-items: center; justify-content: center; padding: 1rem; overflow-y: auto; background: rgb(6 12 28 / 0.6); backdrop-filter: blur(6px); }
.srv .srv-modal { width: 100%; max-width: 32rem; margin: 2rem 0; border-radius: 1.75rem; padding: 1.5rem; background: rgb(var(--card)); border: 1px solid rgb(var(--line)); box-shadow: 0 30px 60px -20px rgb(0 0 0 / 0.5); }

.srv a:focus-visible, .srv button:focus-visible, .srv input:focus-visible, .srv select:focus-visible { outline: 2px solid rgb(var(--lapis)); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) { .srv * { transition: none !important; } }
</style>