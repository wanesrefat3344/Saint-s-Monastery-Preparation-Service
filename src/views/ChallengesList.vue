<template>
  <div class="act min-h-screen px-4 sm:px-6 py-6 sm:py-9 pb-24" dir="rtl">
    <div class="max-w-6xl mx-auto">

      <!-- الهيرو -->
      <section class="act-hero mb-5">
        <svg viewBox="0 0 200 200" class="absolute -start-16 -bottom-20 w-72 h-72 pointer-events-none" aria-hidden="true">
          <circle cx="100" cy="100" r="96" fill="none" stroke="rgb(255 255 255 / .07)" stroke-width="1.5" />
          <circle cx="100" cy="100" r="68" fill="none" stroke="rgb(255 255 255 / .07)" stroke-width="1.5" />
          <path fill="rgb(255 255 255 / .06)" d="M92 52h16v40h40v16h-40v40H92v-40H52V92h40z" />
        </svg>

        <div class="relative p-6 sm:p-9 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-7">
          <div class="min-w-0">
            <router-link to="/" class="act-pill hover:bg-white/20 transition-colors">
              <svg viewBox="0 0 24 24" class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /></svg>
              رجوع
            </router-link>
            <h1 class="mt-4 text-3xl sm:text-5xl font-extrabold leading-tight">التحديات</h1>
            <p class="mt-2 text-[15px] leading-relaxed max-w-md" style="color: rgb(255 255 255 / .78)">{{ heroLine }}</p>

            <div v-if="isAdmin" class="mt-6 flex items-center gap-2.5 flex-wrap">
              <button @click="openAdd" class="act-btn-gold">
                <svg viewBox="0 0 24 24" class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
                تحدي جديد
              </button>
              <router-link v-if="pendingCount > 0" to="/challenges-approval" class="act-btn-glass relative">
                الموافقات
                <span class="act-badge">{{ pendingCount }}</span>
              </router-link>
            </div>
          </div>

          <div v-if="!loading && challenges.length" class="act-glass self-start sm:self-center flex items-center gap-5">
            <div class="text-center">
              <p class="text-4xl font-extrabold tabular-nums leading-none">{{ challenges.length }}</p>
              <p class="text-xs mt-2" style="color: rgb(255 255 255 / .75)">إجمالي التحديات</p>
            </div>
            <span class="w-px self-stretch" style="background: rgb(255 255 255 / .2)"></span>
            <div class="text-center">
              <p class="text-4xl font-extrabold tabular-nums leading-none" style="color: rgb(var(--saffron))">{{ activeCount }}</p>
              <p class="text-xs mt-2" style="color: rgb(255 255 255 / .75)">نشطة دلوقتي</p>
            </div>
          </div>
        </div>
      </section>

      <!-- الأرقام -->
      <div v-if="!loading && challenges.length" class="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
        <div class="act-card act-stat t-lapis">
          <p class="act-muted text-xs font-semibold">إجمالي</p>
          <p class="act-stat-n">{{ challenges.length }}</p>
        </div>
        <div class="act-card act-stat t-aqua">
          <p class="act-muted text-xs font-semibold">نشطة</p>
          <p class="act-stat-n">{{ activeCount }}</p>
        </div>
        <div class="act-card act-stat t-muted">
          <p class="act-muted text-xs font-semibold">منتهية</p>
          <p class="act-stat-n">{{ endedCount }}</p>
        </div>
        <div class="act-card act-stat t-saffron">
          <p class="act-muted text-xs font-semibold">{{ isAdmin ? 'معلقة' : 'مشترك فيها' }}</p>
          <p class="act-stat-n">{{ isAdmin ? pendingCount : myParticipationCount }}</p>
        </div>
      </div>

      <!-- رسالة نجاح -->
      <transition name="fade">
        <div v-if="successMessage" class="act-alert mb-4" role="status">{{ successMessage }}</div>
      </transition>

      <SkeletonCard v-if="loading" :count="4" />

      <div v-else-if="challenges.length === 0" class="act-card">
        <EmptyState icon="🏆" title="مفيش تحديات لسه" description="التحديات هتظهر هنا لما الأدمن يضيفها" tone="gold">
          <template #actions>
            <button v-if="isAdmin" @click="openAdd" class="act-btn-gold">+ اعمل أول تحدي</button>
          </template>
        </EmptyState>
      </div>

      <!-- الكروت -->
      <div v-else class="grid grid-cols-1 md:grid-cols-2 gap-4">
        <article v-for="c in challenges" :key="c.id" class="act-card act-person" :class="c.status === 'active' ? 't-aqua' : 't-muted'">
          <div class="flex items-start justify-between gap-3 mb-3">
            <div class="flex items-center gap-3.5 min-w-0">
              <span class="act-avatar text-2xl">{{ c.icon || '🏆' }}</span>
              <div class="min-w-0">
                <h2 class="font-extrabold truncate">{{ c.name }}</h2>
                <p class="act-muted text-xs mt-0.5 tabular-nums">{{ c.total_points }} نقطة</p>
              </div>
            </div>
            <span class="act-pill-soft shrink-0">{{ c.status === 'active' ? 'نشط' : 'منتهي' }}</span>
          </div>

          <p v-if="c.description" class="text-sm leading-relaxed mb-3" style="color: rgb(var(--text) / .8)">{{ c.description }}</p>

          <div class="act-tile flex items-center justify-between gap-2 text-xs mb-3">
            <span class="act-muted font-semibold">من</span>
            <span class="font-extrabold">{{ formatDate(c.start_date) }}</span>
            <span class="act-muted font-semibold">إلى</span>
            <span class="font-extrabold">{{ formatDate(c.end_date) }}</span>
          </div>

          <div v-if="c.status === 'active' && timeProgress(c) !== null" class="mb-3">
            <div class="flex items-center justify-between text-[11px] mb-1.5">
              <span class="act-muted font-semibold">الوقت اللي عدّى</span>
              <span class="font-extrabold tabular-nums" style="color: rgb(var(--tone))">{{ timeProgress(c) }}%</span>
            </div>
            <div class="act-bar"><i :style="{ width: timeProgress(c) + '%' }"></i></div>
          </div>

          <div v-if="c.prize" class="text-xs mb-3 act-muted">🎁 الجايزة: <span class="font-bold" style="color: rgb(var(--text))">{{ c.prize }}</span></div>

          <div class="flex justify-end gap-1.5 pt-3 act-top-line">
            <router-link :to="`/challenges/${c.id}`" class="act-act t-lapis">عرض</router-link>
            <button v-if="isAdmin" @click="openEdit(c)" class="act-act t-saffron">تعديل</button>
            <button v-if="isAdmin" @click="remove(c.id, c.name)" class="act-act t-coral">حذف</button>
          </div>
        </article>
      </div>
    </div>

    <!-- المودال -->
    <div v-if="showModal && isAdmin" class="act-overlay" @click.self="showModal = false">
      <div class="act-modal" role="dialog" aria-modal="true">
        <h2 class="text-xl font-extrabold mb-4">{{ editingId ? 'تعديل تحدي' : 'إضافة تحدي' }}</h2>
        <form @submit.prevent="save" class="space-y-3.5">
          <div>
            <label class="act-label">الاسم <span class="t-coral" style="color: rgb(var(--coral))">*</span></label>
            <input v-model.trim="form.name" class="act-input" :class="{ bad: errors.name }" />
            <p v-if="errors.name" class="act-err">{{ errors.name }}</p>
          </div>
          <div>
            <label class="act-label">الوصف</label>
            <textarea v-model.trim="form.description" rows="2" class="act-input resize-none"></textarea>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="act-label">النقاط <span style="color: rgb(var(--coral))">*</span></label>
              <input v-model.number="form.total_points" type="number" min="1" class="act-input" :class="{ bad: errors.total_points }" />
              <p v-if="errors.total_points" class="act-err">{{ errors.total_points }}</p>
            </div>
            <div>
              <label class="act-label">الحالة</label>
              <select v-model="form.status" class="act-input">
                <option value="active">🟢 نشط</option>
                <option value="ended">⚪ منتهي</option>
              </select>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="act-label">البداية</label>
              <input v-model="form.start_date" type="date" class="act-input" />
            </div>
            <div>
              <label class="act-label">النهاية</label>
              <input v-model="form.end_date" type="date" class="act-input" />
            </div>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="act-label">الأيقونة</label>
              <select v-model="form.icon" class="act-input">
                <option value="🏆">🏆 كأس</option>
                <option value="🎯">🎯 هدف</option>
                <option value="📞">📞 افتقاد</option>
                <option value="⭐">⭐ نجمة</option>
                <option value="🔥">🔥 حماس</option>
              </select>
            </div>
            <div>
              <label class="act-label">الجايزة</label>
              <input v-model.trim="form.prize" class="act-input" placeholder="مثال: رحلة" />
            </div>
          </div>
          <div class="flex justify-end gap-2 pt-2">
            <button type="button" @click="showModal = false" class="act-act t-muted !px-5 !py-2.5">إلغاء</button>
            <button type="submit" :disabled="saving" class="act-btn-gold !py-2.5 disabled:opacity-60">{{ saving ? '...' : (editingId ? 'حفظ' : 'إضافة') }}</button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import api from '../api/client'
import SkeletonCard from '../components/SkeletonCard.vue'
import EmptyState from '../components/EmptyState.vue'

const user = JSON.parse(localStorage.getItem('user') || '{}')
const isAdmin = user.role === 'admin'

const challenges = ref([])
const allParticipants = ref([])
const loading = ref(false)
const saving = ref(false)
const showModal = ref(false)
const editingId = ref(null)
const errors = reactive({})
const successMessage = ref('')
const form = reactive({ name: '', description: '', total_points: 50, start_date: '', end_date: '', status: 'active', icon: '🏆', prize: '' })

/* ---------- Summary ---------- */
const activeCount = computed(() => challenges.value.filter((c) => c.status === 'active').length)
const endedCount = computed(() => challenges.value.filter((c) => c.status === 'ended').length)
const pendingCount = computed(() => challenges.value.reduce((s, c) => s + Number(c.pending_count || 0), 0))
const myParticipationCount = computed(() => {
  if (isAdmin) return 0
  return allParticipants.value.filter((p) => p.requested_by === user.id).length
})

const heroLine = computed(() => {
  if (loading.value || !challenges.value.length) return 'تحديات الخدمة: شارك، اكسب نقاط، وتابع الجوايز.'
  if (isAdmin && pendingCount.value > 0) return `فيه ${pendingCount.value} طلب مشاركة مستني موافقتك.`
  if (activeCount.value > 0) return `فيه ${activeCount.value} تحدي شغال دلوقتي.`
  return 'مفيش تحديات نشطة حاليًا.'
})

/* ---------- Helpers ---------- */
function formatDate(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('ar-EG', { day: 'numeric', month: 'short', year: 'numeric' })
}

function timeProgress(c) {
  if (!c.start_date || !c.end_date) return null
  const start = new Date(c.start_date).getTime()
  const end = new Date(c.end_date).getTime()
  if (!(end > start)) return null
  const pct = ((Date.now() - start) / (end - start)) * 100
  return Math.round(Math.max(0, Math.min(100, pct)))
}

/* ---------- Form ---------- */
function openAdd() {
  editingId.value = null
  Object.assign(form, { name: '', description: '', total_points: 50, start_date: '', end_date: '', status: 'active', icon: '🏆', prize: '' })
  Object.keys(errors).forEach((k) => delete errors[k])
  showModal.value = true
}

function openEdit(c) {
  editingId.value = c.id
  Object.assign(form, {
    name: c.name, description: c.description || '', total_points: c.total_points,
    start_date: c.start_date?.slice(0, 10) || '', end_date: c.end_date?.slice(0, 10) || '',
    status: c.status, icon: c.icon || '🏆', prize: c.prize || '',
  })
  Object.keys(errors).forEach((k) => delete errors[k])
  showModal.value = true
}

function validate() {
  Object.keys(errors).forEach((k) => delete errors[k])
  if (!form.name) errors.name = 'اسم التحدي مطلوب'
  if (!form.total_points || form.total_points <= 0) errors.total_points = 'النقاط مطلوبة'
  return Object.keys(errors).length === 0
}

async function save() {
  if (!validate()) return
  saving.value = true
  try {
    const payload = {
      name: form.name, description: form.description, total_points: Number(form.total_points),
      start_date: form.start_date || null, end_date: form.end_date || null,
      status: form.status, icon: form.icon, prize: form.prize,
    }
    if (editingId.value) {
      await api.put(`/challenges/${editingId.value}`, payload)
      successMessage.value = 'تم حفظ التعديلات ✅'
    } else {
      await api.post('/challenges', payload)
      successMessage.value = 'تم إنشاء التحدي ✅'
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
  if (!confirm(`حذف "${name}"؟`)) return
  try {
    await api.delete(`/challenges/${id}`)
    challenges.value = challenges.value.filter((c) => c.id !== id)
    successMessage.value = 'تم الحذف ✅'
    setTimeout(() => (successMessage.value = ''), 2500)
  } catch (e) {
    alert(e.response?.data?.message || 'فشل الحذف')
  }
}

/* ---------- Data loading ---------- */
async function loadData() {
  loading.value = true
  try {
    const { data } = await api.get('/challenges')
    challenges.value = data
    if (!isAdmin) {
      const participants = []
      for (const c of data) {
        try {
          const res = await api.get(`/challenges/${c.id}/participants`)
          participants.push(...res.data)
        } catch {}
      }
      allParticipants.value = participants
    }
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
.act .act-btn-glass:hover { background: rgb(255 255 255 / 0.22); transform: translateY(-2px); }
.act .act-badge { position: absolute; top: -0.4rem; inset-inline-start: -0.4rem; min-width: 1.3rem; text-align: center; padding: 0.05rem 0.4rem; border-radius: 99px; font-size: 0.65rem; font-weight: 800; background: rgb(var(--coral)); color: #fff; }

/* رسالة نجاح */
.act .act-alert { padding: 0.8rem 1rem; border-radius: 1rem; font-size: 0.85rem; font-weight: 700; background: rgb(var(--aqua) / 0.12); border: 1px solid rgb(var(--aqua) / 0.4); color: rgb(var(--aqua)); }

/* الكروت */
.act .act-card { background: rgb(var(--card)); border: 1px solid rgb(var(--line)); border-radius: 1.5rem; padding: 1.1rem; }
.act .act-stat { position: relative; overflow: hidden; }
.act .act-stat::before { content: ''; position: absolute; inset-block: 0; inset-inline-start: 0; width: 4px; background: rgb(var(--tone)); }
.act .act-stat-n { margin-top: 0.25rem; font-size: 1.75rem; font-weight: 800; line-height: 1; font-variant-numeric: tabular-nums; color: rgb(var(--tone)); }
.act .act-person { position: relative; overflow: hidden; padding: 1.25rem; transition: transform 0.15s ease, border-color 0.15s, box-shadow 0.15s; }
.act .act-person::before { content: ''; position: absolute; inset-block: 0; inset-inline-start: 0; width: 4px; background: rgb(var(--tone)); }
.act .act-person:hover { transform: translateY(-2px); border-color: rgb(var(--tone) / 0.55); box-shadow: 0 14px 30px -18px rgb(var(--tone) / 0.7); }
.act .act-top-line { border-top: 1px solid rgb(var(--line)); }
.act .act-avatar { width: 3rem; height: 3rem; border-radius: 1rem; display: grid; place-items: center; flex-shrink: 0; font-size: 1.2rem; font-weight: 800; background: rgb(var(--tone) / 0.14); color: rgb(var(--tone)); }
.act .act-pill-soft { display: inline-flex; align-items: center; padding: 0.18rem 0.65rem; border-radius: 99px; font-size: 0.7rem; font-weight: 800; background: rgb(var(--tone) / 0.13); color: rgb(var(--tone)); }
.act .act-bar { height: 8px; border-radius: 99px; background: rgb(var(--line)); overflow: hidden; }
.act .act-bar > i { display: block; height: 100%; border-radius: inherit; background: rgb(var(--tone)); transition: width 0.6s ease; }
.act .act-tile { border-radius: 1rem; padding: 0.6rem 0.8rem; background: rgb(var(--page)); border: 1px solid rgb(var(--line)); }
.act .act-act { display: inline-flex; align-items: center; padding: 0.35rem 0.85rem; border-radius: 0.75rem; font-size: 0.75rem; font-weight: 800; background: rgb(var(--tone) / 0.12); color: rgb(var(--tone)); transition: all 0.15s; }
.act .act-act:hover { background: rgb(var(--tone)); color: #fff; }

/* المودال والحقول */
.act .act-overlay { position: fixed; inset: 0; z-index: 50; display: flex; align-items: flex-start; justify-content: center; padding: 1rem; overflow-y: auto; background: rgb(8 14 30 / 0.6); backdrop-filter: blur(4px); }
.act .act-modal { width: 100%; max-width: 32rem; margin: 2rem 0; padding: 1.5rem; border-radius: 1.75rem; background: rgb(var(--card)); border: 1px solid rgb(var(--line)); box-shadow: 0 30px 60px -30px rgb(0 0 0 / 0.5); }
.act .act-label { display: block; margin-bottom: 0.35rem; font-size: 0.78rem; font-weight: 800; }
.act .act-input { width: 100%; padding: 0.65rem 0.85rem; border-radius: 0.9rem; font-size: 0.875rem; background: rgb(var(--page)); border: 1px solid rgb(var(--line)); color: rgb(var(--text)); outline: none; transition: border-color 0.15s; }
.act .act-input:focus { border-color: rgb(var(--lapis)); }
.act .act-input.bad { border-color: rgb(var(--coral)); }
.act .act-err { margin-top: 0.3rem; font-size: 0.72rem; font-weight: 700; color: rgb(var(--coral)); }

.fade-enter-active, .fade-leave-active { transition: opacity 0.25s ease; }
.fade-enter-from, .fade-leave-to { opacity: 0; }

.act a:focus-visible, .act button:focus-visible, .act input:focus-visible, .act select:focus-visible { outline: 2px solid rgb(var(--lapis)); outline-offset: 2px; }
@media (prefers-reduced-motion: reduce) { .act * { transition: none !important; } }
</style>